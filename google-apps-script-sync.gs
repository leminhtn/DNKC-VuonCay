/**
 * ============================================================================
 * CẦU NỐI TỰ ĐỘNG REALTIME: GOOGLE SHEET ("TỔNG-HỢP-MÌ-2026")  --->  WEB APP DNKC
 * Dự án Firebase: bc-hangngay-dnkc | Phân hệ: Quản Lý Mì 2026
 * ============================================================================
 * HƯỚNG DẪN CÀI ĐẶT TRONG 1 PHÚT TRÊN GOOGLE SHEET:
 * 1. Mở file Google Sheet "TỔNG-HỢP-MÌ-2026"
 * 2. Trên thanh menu chọn: Tiện ích mở rộng (Extensions) -> Apps Script
 * 3. Xóa mã mặc định và DÁN TOÀN BỘ mã này vào -> bấm Lưu (Ctrl + S)
 * 4. Trên thanh công cụ Apps Script, chọn hàm "caiDatTuDong1Lan" -> bấm nút "Chạy" (Run)
 * 5. Cấp quyền truy cập Google 1 lần duy nhất khi hộp thoại hiện ra.
 *
 * KẾT QUẢ:
 * - Bất kỳ ai sửa ô nào trên sheet "Chi tiết Vụ Hè thu", hệ thống tự động bắt:
 *   + Tên / Email Google của người vừa sửa
 *   + Vị trí chính xác: Tọa độ ô (VD: AV12), Đội, Lô, Thửa, Hạng mục công việc
 *   + Giá trị cũ -> Giá trị mới & Chênh lệch (+/-)
 * - Đẩy tức thì sang App DNKC (Hộp chờ duyệt chống ghi đè mù) VÀ tự ghi vào sheet "Theo dõi thay đổi".
 */

const DNKC_FIREBASE_PROJECT_ID = 'bc-hangngay-dnkc';
const DNKC_TARGET_SHEET_REGEX = /vụ\s*hè\s*thu|chi\s*tiết\s*vụ/i;
const DNKC_AUDIT_SHEET_NAME = 'Theo dõi thay đổi';

// Bảng ánh xạ chuẩn 98 cột dữ liệu kỹ thuật (Cột D = col 4 -> Cột DE = col 109)
const DNKC_COL_MAP = {
  4:  { key: 'dtUi', coord: 'D', type: 'num', title: 'Diện tích nền - DT ủi (ha)' },
  5:  { key: 'dtTrong', coord: 'E', type: 'num', title: 'Diện tích nền - DT trồng 2026 (ha)' },
  6:  { key: 'mi2025', coord: 'F', type: 'num', title: 'Diện tích nền - Mì 2025 chưa TH (ha)' },
  8:  { key: 'ngapUng', coord: 'H', type: 'num', title: 'Diện tích nền - Ngập úng (ha)' },
  9:  { key: 'ui1', coord: 'I', type: 'num', title: 'Ủi dọn đất trước cày - Ủi lần 1 (ha)' },
  10: { key: 'ui1_d', coord: 'J', type: 'date', title: 'Ủi dọn đất trước cày - Ngày Ủi L1' },
  11: { key: 'ui2', coord: 'K', type: 'num', title: 'Ủi dọn đất trước cày - Ủi lần 2 (ha)' },
  12: { key: 'ui2_d', coord: 'L', type: 'date', title: 'Ủi dọn đất trước cày - Ngày Ủi L2' },
  13: { key: 'phunTruocCay', coord: 'M', type: 'num', title: 'Phun cỏ trước cày - Phun cỏ trước cày (ha)' },
  14: { key: 'phunTruocCay_d', coord: 'N', type: 'date', title: 'Phun cỏ trước cày - Ngày phun TC' },
  15: { key: 'phunTruocCay_loai', coord: 'O', type: 'str', title: 'Phun cỏ trước cày - Loại thuốc' },
  16: { key: 'phunTruocCay_lit', coord: 'P', type: 'num', title: 'Phun cỏ trước cày - Lượng thuốc (lít)' },
  17: { key: 'cay1', coord: 'Q', type: 'num', title: 'Cày 3 chảo - Cày 3 chảo lần 1 (ha)' },
  18: { key: 'cay1_d', coord: 'R', type: 'date', title: 'Cày 3 chảo - Ngày Cày L1' },
  19: { key: 'cay2', coord: 'S', type: 'num', title: 'Cày 3 chảo - Cày 3 chảo lần 2 (ha)' },
  20: { key: 'cay2_d', coord: 'T', type: 'date', title: 'Cày 3 chảo - Ngày Cày L2' },
  21: { key: 'cay3', coord: 'U', type: 'num', title: 'Cày 3 chảo - Cày 3 chảo lần 3 (ha)' },
  22: { key: 'cay3_d', coord: 'V', type: 'date', title: 'Cày 3 chảo - Ngày Cày L3' },
  23: { key: 'upCoLot', coord: 'W', type: 'num', title: 'Úp luống - Úp luống có bón lót (ha)' },
  24: { key: 'upCoLot_d', coord: 'X', type: 'date', title: 'Úp luống - Ngày úp có lót' },
  25: { key: 'upKhongLot', coord: 'Y', type: 'num', title: 'Úp luống - Úp luống không bón lót (ha)' },
  26: { key: 'upKhongLot_d', coord: 'Z', type: 'date', title: 'Úp luống - Ngày úp K.lót' },
  27: { key: 'trongMoi', coord: 'AA', type: 'num', title: 'Công tác trồng mới - Công tác trồng mới (ha)' },
  28: { key: 'trongMoi_d', coord: 'AB', type: 'date', title: 'Công tác trồng mới - Ngày trồng mới' },
  29: { key: 'giong', coord: 'AC', type: 'str', title: 'Công tác trồng mới - Giống mì' },
  30: { key: 'trongDam', coord: 'AD', type: 'num', title: 'Công tác trồng dặm - Công tác trồng dặm (ha)' },
  31: { key: 'trongDam_d', coord: 'AE', type: 'date', title: 'Công tác trồng dặm - Ngày trồng dặm' },
  32: { key: 'trongDam_cong', coord: 'AF', type: 'num', title: 'Công tác trồng dặm - Công trồng dặm' },
  33: { key: 'benh1', coord: 'AG', type: 'num', title: 'Phòng trị bệnh Lần 1 - Diện tích (ha)' },
  34: { key: 'benh1_d', coord: 'AH', type: 'date', title: 'Phòng trị bệnh Lần 1 - Ngày phun' },
  35: { key: 'benh1_cong', coord: 'AI', type: 'num', title: 'Phòng trị bệnh Lần 1 - Công' },
  36: { key: 'benh1_loai', coord: 'AJ', type: 'str', title: 'Phòng trị bệnh Lần 1 - Loại thuốc' },
  37: { key: 'benh1_lit', coord: 'AK', type: 'num', title: 'Phòng trị bệnh Lần 1 - Lượng thuốc (lít)' },
  38: { key: 'benh2', coord: 'AL', type: 'num', title: 'Phòng trị bệnh Lần 2 - Diện tích (ha)' },
  39: { key: 'benh2_d', coord: 'AM', type: 'date', title: 'Phòng trị bệnh Lần 2 - Ngày phun' },
  40: { key: 'benh2_cong', coord: 'AN', type: 'num', title: 'Phòng trị bệnh Lần 2 - Công' },
  41: { key: 'benh2_loai', coord: 'AO', type: 'str', title: 'Phòng trị bệnh Lần 2 - Loại thuốc' },
  42: { key: 'benh2_lit', coord: 'AP', type: 'num', title: 'Phòng trị bệnh Lần 2 - Lượng thuốc (lít)' },
  43: { key: 'benh3', coord: 'AQ', type: 'num', title: 'Phòng trị bệnh Lần 3 - Diện tích (ha)' },
  44: { key: 'benh3_d', coord: 'AR', type: 'date', title: 'Phòng trị bệnh Lần 3 - Ngày phun' },
  45: { key: 'benh3_cong', coord: 'AS', type: 'num', title: 'Phòng trị bệnh Lần 3 - Công' },
  46: { key: 'benh3_loai', coord: 'AT', type: 'str', title: 'Phòng trị bệnh Lần 3 - Loại thuốc' },
  47: { key: 'benh3_lit', coord: 'AU', type: 'num', title: 'Phòng trị bệnh Lần 3 - Lượng thuốc (lít)' },
  48: { key: 'phunCo1', coord: 'AV', type: 'num', title: 'Phun diệt cỏ Lần 1 - Phun Lần 1 (ha)' },
  49: { key: 'phunCo1_d', coord: 'AW', type: 'date', title: 'Phun diệt cỏ Lần 1 - Ngày phun cỏ L1' },
  50: { key: 'phunCo1_cong', coord: 'AX', type: 'num', title: 'Phun diệt cỏ Lần 1 - Công phun cỏ L1' },
  51: { key: 'phunCo1_loai', coord: 'AY', type: 'str', title: 'Phun diệt cỏ Lần 1 - Loại thuốc cỏ L1' },
  52: { key: 'phunCo1_lit', coord: 'AZ', type: 'num', title: 'Phun diệt cỏ Lần 1 - Lượng thuốc cỏ L1 (lít)' },
  53: { key: 'phunCo2', coord: 'BA', type: 'num', title: 'Phun diệt cỏ Lần 2 - Phun Lần 2 (ha)' },
  54: { key: 'phunCo2_d', coord: 'BB', type: 'date', title: 'Phun diệt cỏ Lần 2 - Ngày phun cỏ L2' },
  55: { key: 'phunCo2_cong', coord: 'BC', type: 'num', title: 'Phun diệt cỏ Lần 2 - Công phun cỏ L2' },
  56: { key: 'phunCo2_loai', coord: 'BD', type: 'str', title: 'Phun diệt cỏ Lần 2 - Loại thuốc cỏ L2' },
  57: { key: 'phunCo2_lit', coord: 'BE', type: 'num', title: 'Phun diệt cỏ Lần 2 - Lượng thuốc cỏ L2 (lít)' },
  58: { key: 'phunCo3', coord: 'BF', type: 'num', title: 'Phun diệt cỏ Lần 3 - Phun Lần 3 (ha)' },
  59: { key: 'phunCo3_d', coord: 'BG', type: 'date', title: 'Phun diệt cỏ Lần 3 - Ngày phun cỏ L3' },
  60: { key: 'phunCo3_cong', coord: 'BH', type: 'num', title: 'Phun diệt cỏ Lần 3 - Công phun cỏ L3' },
  61: { key: 'phunCo3_loai', coord: 'BI', type: 'str', title: 'Phun diệt cỏ Lần 3 - Loại thuốc cỏ L3' },
  62: { key: 'phunCo3_lit', coord: 'BJ', type: 'num', title: 'Phun diệt cỏ Lần 3 - Lượng thuốc cỏ L3 (lít)' },
  63: { key: 'phunCo4', coord: 'BK', type: 'num', title: 'Phun diệt cỏ Lần 4 - Phun Lần 4 (ha)' },
  64: { key: 'phunCo4_d', coord: 'BL', type: 'date', title: 'Phun diệt cỏ Lần 4 - Ngày phun cỏ L4' },
  65: { key: 'phunCo4_cong', coord: 'BM', type: 'num', title: 'Phun diệt cỏ Lần 4 - Công phun cỏ L4' },
  66: { key: 'phunCo4_loai', coord: 'BN', type: 'str', title: 'Phun diệt cỏ Lần 4 - Loại thuốc cỏ L4' },
  67: { key: 'phunCo4_lit', coord: 'BO', type: 'num', title: 'Phun diệt cỏ Lần 4 - Lượng thuốc cỏ L4 (lít)' },
  68: { key: 'lamCo1', coord: 'BP', type: 'num', title: 'Làm cỏ Lần 1 - Làm cỏ Lần 1 (ha)' },
  69: { key: 'lamCo1_d', coord: 'BQ', type: 'date', title: 'Làm cỏ Lần 1 - Ngày làm cỏ L1' },
  70: { key: 'lamCo1_cong', coord: 'BR', type: 'num', title: 'Làm cỏ Lần 1 - Công làm cỏ L1' },
  71: { key: 'lamCo2', coord: 'BS', type: 'num', title: 'Làm cỏ Lần 2 - Làm cỏ Lần 2 (ha)' },
  72: { key: 'lamCo2_d', coord: 'BT', type: 'date', title: 'Làm cỏ Lần 2 - Ngày làm cỏ L2' },
  73: { key: 'lamCo2_cong', coord: 'BU', type: 'num', title: 'Làm cỏ Lần 2 - Công làm cỏ L2' },
  74: { key: 'lamCo3', coord: 'BV', type: 'num', title: 'Làm cỏ Lần 3 - Làm cỏ Lần 3 (ha)' },
  75: { key: 'lamCo3_d', coord: 'BW', type: 'date', title: 'Làm cỏ Lần 3 - Ngày làm cỏ L3' },
  76: { key: 'lamCo3_cong', coord: 'BX', type: 'num', title: 'Làm cỏ Lần 3 - Công làm cỏ L3' },
  77: { key: 'bonPhan1', coord: 'BY', type: 'num', title: 'Bón phân Lần 1 - Bón phân Lần 1 (ha)' },
  78: { key: 'bonPhan1_d', coord: 'BZ', type: 'date', title: 'Bón phân Lần 1 - Ngày bón phân L1' },
  79: { key: 'bonPhan1_loai', coord: 'CA', type: 'str', title: 'Bón phân Lần 1 - Loại phân L1' },
  80: { key: 'bonPhan1_kg', coord: 'CB', type: 'num', title: 'Bón phân Lần 1 - Lượng phân L1 (kg)' },
  81: { key: 'bonPhan1_cong', coord: 'CC', type: 'num', title: 'Bón phân Lần 1 - Công bón phân L1' },
  82: { key: 'bonPhan2', coord: 'CD', type: 'num', title: 'Bón phân Lần 2 - Bón phân Lần 2 (ha)' },
  83: { key: 'bonPhan2_d', coord: 'CE', type: 'date', title: 'Bón phân Lần 2 - Ngày bón phân L2' },
  84: { key: 'bonPhan2_loai', coord: 'CF', type: 'str', title: 'Bón phân Lần 2 - Loại phân L2' },
  85: { key: 'bonPhan2_kg', coord: 'CG', type: 'num', title: 'Bón phân Lần 2 - Lượng phân L2 (kg)' },
  86: { key: 'bonPhan2_cong', coord: 'CH', type: 'num', title: 'Bón phân Lần 2 - Công bón phân L2' },
  87: { key: 'bocBien1', coord: 'CI', type: 'num', title: 'Phun bọc biên Lần 1 - Diện tích (ha)' },
  88: { key: 'bocBien1_d', coord: 'CJ', type: 'date', title: 'Phun bọc biên Lần 1 - Ngày phun' },
  89: { key: 'bocBien1_loai', coord: 'CK', type: 'str', title: 'Phun bọc biên Lần 1 - Loại thuốc' },
  90: { key: 'bocBien1_lit', coord: 'CL', type: 'num', title: 'Phun bọc biên Lần 1 - Lượng thuốc (lít)' },
  91: { key: 'bocBien1_cong', coord: 'CM', type: 'num', title: 'Phun bọc biên Lần 1 - Công' },
  92: { key: 'bocBien2', coord: 'CN', type: 'num', title: 'Phun bọc biên Lần 2 - Diện tích (ha)' },
  93: { key: 'bocBien2_d', coord: 'CO', type: 'date', title: 'Phun bọc biên Lần 2 - Ngày phun' },
  94: { key: 'bocBien2_loai', coord: 'CP', type: 'str', title: 'Phun bọc biên Lần 2 - Loại thuốc' },
  95: { key: 'bocBien2_lit', coord: 'CQ', type: 'num', title: 'Phun bọc biên Lần 2 - Lượng thuốc (lít)' },
  96: { key: 'bocBien2_cong', coord: 'CR', type: 'num', title: 'Phun bọc biên Lần 2 - Công' },
  97: { key: 'bocBien3', coord: 'CS', type: 'num', title: 'Phun bọc biên Lần 3 - Diện tích (ha)' },
  98: { key: 'bocBien3_d', coord: 'CT', type: 'date', title: 'Phun bọc biên Lần 3 - Ngày phun' },
  99: { key: 'bocBien3_loai', coord: 'CU', type: 'str', title: 'Phun bọc biên Lần 3 - Loại thuốc' },
  100:{ key: 'bocBien3_lit', coord: 'CV', type: 'num', title: 'Phun bọc biên Lần 3 - Lượng thuốc (lít)' },
  101:{ key: 'bocBien3_cong', coord: 'CW', type: 'num', title: 'Phun bọc biên Lần 3 - Công' },
  102:{ key: 'phatDay1', coord: 'CX', type: 'num', title: 'Phát dây leo Lần 1 - Phát Lần 1 (ha)' },
  103:{ key: 'phatDay1_d', coord: 'CY', type: 'date', title: 'Phát dây leo Lần 1 - Ngày phát L1' },
  104:{ key: 'phatDay1_cong', coord: 'CZ', type: 'num', title: 'Phát dây leo Lần 1 - Công phát L1' },
  105:{ key: 'phatDay2', coord: 'DA', type: 'num', title: 'Phát dây leo Lần 2 - Phát Lần 2 (ha)' },
  106:{ key: 'phatDay2_d', coord: 'DB', type: 'date', title: 'Phát dây leo Lần 2 - Ngày phát L2' },
  107:{ key: 'phatDay2_cong', coord: 'DC', type: 'num', title: 'Phát dây leo Lần 2 - Công phát L2' },
  108:{ key: 'thuHoachSL', coord: 'DD', type: 'num', title: 'Thu hoạch Mì - Sản lượng thu hoạch (Tấn)' },
  109:{ key: 'thuHoach_d', coord: 'DE', type: 'date', title: 'Thu hoạch Mì - Ngày thu hoạch' }
};

/**
 * BƯỚC DUY NHẤT CẦN CHẠY 1 LẦN: Tự động gắn Trigger bắt sự kiện sửa ô có quyền đọc Email & gọi Firebase
 */
function caiDatTuDong1Lan() {
  const ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'onSheetEditPushToDNKC') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('onSheetEditPushToDNKC')
    .forSpreadsheet(ss)
    .onEdit()
    .create();

  // Lưu người cài đặt làm tên dự phòng nếu tài khoản ngoài miền ẩn email
  const ownerEmail = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '';
  if (ownerEmail) {
    PropertiesService.getScriptProperties().setProperty('FALLBACK_EDITOR', ownerEmail);
  }
  SpreadsheetApp.getUi().alert(
    'CÀI ĐẶT THÀNH CÔNG 100%!\n\n' +
    'Từ bây giờ, mọi chỉnh sửa trên sheet "Chi tiết Vụ Hè thu" sẽ tự động ghi nhận Email người sửa, tọa độ ô, Lô/Thửa và báo sang Web App DNKC theo thời gian thực!'
  );
}

/**
 * Tạo menu tiện ích ngay trên thanh công cụ Google Sheet
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🌱 Đồng Bộ App DNKC')
    .addItem('⚡ Kích hoạt đồng bộ tự động (Chạy 1 lần)', 'caiDatTuDong1Lan')
    .addItem('📥 Kéo Thu Hoạch Chuyến Xe từ App về Sheet', 'keoThuHoachTuAppVeSheet')
    .addItem('📤 Đẩy toàn bộ 394 thửa sang App ngay', 'dayToanBoSheetSangApp')
    .addToUi();
}

function chuanHoaTenDoi(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.indexOf('1') >= 0) return 'Đội 01';
  if (s.indexOf('2') >= 0) return 'Đội 02';
  if (s.indexOf('3') >= 0) return 'Đội 03';
  return '';
}

function chuanHoaGiaTri(cellVal, dispVal, type) {
  if (cellVal === '' || cellVal === null || cellVal === undefined || dispVal === '-') return '';
  if (type === 'date') {
    if (Object.prototype.toString.call(cellVal) === '[object Date]' && !isNaN(cellVal.getTime())) {
      return Utilities.formatDate(cellVal, Session.getScriptTimeZone() || 'Asia/Phnom_Penh', 'yyyy-MM-dd');
    }
    const m = String(dispVal || cellVal).trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return String(dispVal || cellVal).trim();
  }
  if (type === 'num') {
    if (Object.prototype.toString.call(cellVal) === '[object Date]') {
      const nDisp = parseFloat(String(dispVal || '').replace(/,/g, '').trim());
      return isFinite(nDisp) ? nDisp : '';
    }
    const n = typeof cellVal === 'number' ? cellVal : parseFloat(String(dispVal || cellVal).replace(/,/g, '').trim());
    return isFinite(n) && Math.abs(n) > 1e-9 ? Math.round(n * 1000) / 1000 : '';
  }
  return String(dispVal || cellVal).trim();
}

/**
 * Tự động kích hoạt mỗi khi có người sửa 1 hoặc nhiều ô trên Google Sheet
 */
function onSheetEditPushToDNKC(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (!DNKC_TARGET_SHEET_REGEX.test(sheet.getName())) return;

  const startRow = e.range.getRow();
  const numRows = e.range.getNumRows();
  const startCol = e.range.getColumn();
  const numCols = e.range.getNumColumns();
  if (startRow + numRows - 1 < 4) return;

  // Nhận diện chính xác Email người vừa gõ trên Google Sheet
  let editorEmail = '';
  try {
    editorEmail = (e.user && e.user.getEmail ? e.user.getEmail() : '') || Session.getActiveUser().getEmail() || '';
  } catch (err) {}
  if (!editorEmail) {
    editorEmail = 'Google Sheet (' + (PropertiesService.getScriptProperties().getProperty('FALLBACK_EDITOR') || 'Người dùng chia sẻ') + ')';
  } else {
    editorEmail = editorEmail + ' (Google Sheet)';
  }

  const tz = Session.getScriptTimeZone() || 'Asia/Phnom_Penh';
  const nowVN = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss');
  const nowIso = new Date().toISOString();

  const values = e.range.getValues();
  const dispValues = e.range.getDisplayValues();
  const events = [];
  const auditRowsForSheet = [];

  for (let rOff = 0; rOff < numRows; rOff++) {
    const r = startRow + rOff;
    if (r < 4) continue;
    const idMeta = sheet.getRange(r, 1, 1, 3).getDisplayValues()[0];
    const teamRaw = String(idMeta[0] || '').trim();
    const loRaw = String(idMeta[1] || '').trim();
    const thuaRaw = String(idMeta[2] || '').trim();
    const team = chuanHoaTenDoi(teamRaw);
    if (!team || !loRaw || /^TỔNG/i.test(loRaw) || /cộng/i.test(loRaw)) continue;

    for (let cOff = 0; cOff < numCols; cOff++) {
      const c = startCol + cOff;
      const colDef = DNKC_COL_MAP[c];
      if (!colDef) continue;

      const newVal = chuanHoaGiaTri(values[rOff][cOff], dispValues[rOff][cOff], colDef.type);
      const oldRaw = (numRows === 1 && numCols === 1 && e.oldValue !== undefined) ? e.oldValue : '';
      const oldVal = oldRaw !== '' ? chuanHoaGiaTri(oldRaw, String(oldRaw), colDef.type) : '';

      const evtId = 'GS_' + Date.now() + '_' + r + '_' + c + '_' + Math.floor(Math.random() * 900 + 100);
      const coord = colDef.coord + r;

      let diffStr = '-';
      if (colDef.type === 'num' && oldRaw !== '') {
        const d = Math.round(((parseFloat(newVal) || 0) - (parseFloat(oldVal) || 0)) * 100) / 100;
        diffStr = d > 0 ? ('+' + d) : String(d);
      }

      events.push({
        id: evtId,
        source: 'gsheet_live',
        coord: coord,
        sheetRow: r,
        team: team,
        lo: loRaw,
        thua: thuaRaw,
        fieldKey: colDef.key,
        fieldType: colDef.type,
        task: colDef.title,
        sheetOldVal: oldVal,
        newVal: newVal,
        changedAt: nowVN,
        changedAtIso: nowIso,
        user: editorEmail
      });

      auditRowsForSheet.push([coord, r, team, loRaw, thuaRaw, colDef.title, oldRaw !== '' ? oldVal : '-', newVal !== '' ? newVal : '-', diffStr, nowVN, editorEmail]);
    }
  }

  if (events.length === 0) return;

  // 1. Ghi bổ sung vào sheet "Theo dõi thay đổi" ngay trong Google Sheet (nếu có)
  try {
    const auditSheet = SpreadsheetApp.getActive().getSheetByName(DNKC_AUDIT_SHEET_NAME);
    if (auditSheet) {
      auditRowsForSheet.forEach(ar => {
        auditSheet.appendRow(['', ar[0], ar[1], ar[2], ar[3], ar[4], ar[5], ar[6], ar[7], ar[8], ar[9], ar[10]]);
      });
    }
  } catch (err) {}

  // 2. Đẩy sang Hộp thư chờ đối soát trên Firebase Firestore (cassava_harvest_2026 / gsheet_live_inbox)
  daySuKienLenFirestore(events, editorEmail, nowIso);
}

function daySuKienLenFirestore(newEvents, editorEmail, nowIso) {
  const docUrl = 'https://firestore.googleapis.com/v1/projects/' + DNKC_FIREBASE_PROJECT_ID +
    '/databases/(default)/documents/cassava_harvest_2026/gsheet_live_inbox';

  let existingEvents = [];
  try {
    const getResp = UrlFetchApp.fetch(docUrl, { method: 'get', muteHttpExceptions: true });
    if (getResp.getResponseCode() === 200) {
      const docJson = JSON.parse(getResp.getContentText());
      const rawJson = docJson && docJson.fields && docJson.fields.eventsJson && docJson.fields.eventsJson.stringValue;
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        if (Array.isArray(parsed)) existingEvents = parsed;
      }
    }
  } catch (err) {}

  // Gộp sự kiện mới lên đầu, giữ tối đa 250 sự kiện gần nhất
  const merged = newEvents.concat(existingEvents).slice(0, 250);
  const payload = {
    fields: {
      eventsJson: { stringValue: JSON.stringify(merged) },
      lastEditor: { stringValue: String(editorEmail || '') },
      lastUpdatedAt: { stringValue: String(nowIso || new Date().toISOString()) },
      totalEvents: { integerValue: String(merged.length) }
    }
  };

  UrlFetchApp.fetch(docUrl, {
    method: 'patch',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
}

/**
 * Tùy chọn trên menu Google Sheet: Đẩy toàn bộ các ô khác biệt hoặc snapshot từ Sheet sang App
 */
function dayToanBoSheetSangApp() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheets().find(s => DNKC_TARGET_SHEET_REGEX.test(s.getName()));
  if (!sheet) {
    SpreadsheetApp.getUi().alert('Không tìm thấy sheet "Chi tiết Vụ Hè thu"!');
    return;
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.min(sheet.getLastColumn(), 109);
  const vals = sheet.getRange(4, 1, lastRow - 3, lastCol).getValues();
  const disps = sheet.getRange(4, 1, lastRow - 3, lastCol).getDisplayValues();
  const snapshot = [];

  for (let i = 0; i < vals.length; i++) {
    const team = chuanHoaTenDoi(disps[i][0]);
    const lo = String(disps[i][1] || '').trim();
    const thua = String(disps[i][2] || '').trim();
    if (!team || !lo || /^TỔNG/i.test(lo) || /cộng/i.test(lo)) continue;
    const p = { id: 'P_' + (i + 4), sheetRow: i + 4, team: team, lo: lo, thua: thua };
    Object.keys(DNKC_COL_MAP).forEach(cStr => {
      const cIdx = parseInt(cStr, 10) - 1;
      if (cIdx >= lastCol) return;
      const def = DNKC_COL_MAP[cStr];
      const v = chuanHoaGiaTri(vals[i][cIdx], disps[i][cIdx], def.type);
      if (v !== '') p[def.key] = v;
    });
    snapshot.push(p);
  }

  const editorEmail = (Session.getActiveUser().getEmail() || 'Quản trị Google Sheet') + ' (Google Sheet)';
  const nowIso = new Date().toISOString();
  const docUrl = 'https://firestore.googleapis.com/v1/projects/' + DNKC_FIREBASE_PROJECT_ID +
    '/databases/(default)/documents/cassava_harvest_2026/gsheet_full_snapshot';

  UrlFetchApp.fetch(docUrl, {
    method: 'patch',
    contentType: 'application/json',
    payload: JSON.stringify({
      fields: {
        parcelsJson: { stringValue: JSON.stringify(snapshot) },
        pushedBy: { stringValue: editorEmail },
        pushedAt: { stringValue: nowIso },
        parcelCount: { integerValue: String(snapshot.length) }
      }
    }),
    muteHttpExceptions: true
  });

  SpreadsheetApp.getUi().alert('Đã đẩy toàn bộ ' + snapshot.length + ' thửa sang hộp đối soát trên Web App DNKC!\nMở App để xem bảng so sánh và duyệt cập nhật.');
}

function giaiMaFirestoreValue(v) {
  if (!v) return '';
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return '';
  if ('mapValue' in v) {
    const out = {};
    const fields = v.mapValue.fields || {};
    Object.keys(fields).forEach(k => { out[k] = giaiMaFirestoreValue(fields[k]); });
    return out;
  }
  if ('arrayValue' in v) {
    return (v.arrayValue.values || []).map(giaiMaFirestoreValue);
  }
  return '';
}

/**
 * Kéo dữ liệu "Thu Hoạch Chuyến Xe" từ Web App (Firestore cassava_harvest_2026/v2_main),
 * tổng hợp chính xác theo (Đội, Lô, Thửa) và ghi vào cột DD (Sản lượng) & DE (Ngày thu hoạch)
 * của sheet "Chi tiết Vụ Hè thu" (giữ nguyên 100% công thức cột DF Năng suất).
 */
function keoThuHoachTuAppVeSheet() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheets().find(s => DNKC_TARGET_SHEET_REGEX.test(s.getName()));
  if (!sheet) {
    Logger.log('ERROR: Không tìm thấy sheet Chi tiết Vụ Hè thu');
    return 'ERROR: Không tìm thấy sheet Chi tiết Vụ Hè thu';
  }

  const docUrl = 'https://firestore.googleapis.com/v1/projects/' + DNKC_FIREBASE_PROJECT_ID +
    '/databases/(default)/documents/cassava_harvest_2026/v2_main';
  const resp = UrlFetchApp.fetch(docUrl, { method: 'get', muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) {
    const errMsg = 'ERROR: Không đọc được dữ liệu Thu Hoạch Chuyến Xe (HTTP ' + resp.getResponseCode() + ')';
    Logger.log(errMsg);
    return errMsg;
  }

  const docJson = JSON.parse(resp.getContentText());
  const rows = giaiMaFirestoreValue(docJson && docJson.fields && docJson.fields.rows) || [];

  // Tổng hợp theo (Đội, Lô, Thửa)
  const groupMap = {};
  rows.forEach(r => {
    const team = chuanHoaTenDoi(r.team);
    const lo = String(r.lo || '').trim();
    const thua = String(r.thua || '').trim();
    const sl = parseFloat(String(r.sanLuong || '').replace(/,/g, '')) || 0;
    const dt = String(r.ngayThuHoach || '').trim();
    if (!team || !lo) return;
    const key = team + '||' + lo + '||' + thua;
    if (!groupMap[key]) {
      groupMap[key] = { team: team, lo: lo, thua: thua, trips: 0, totalSL: 0, minDate: '', maxDate: '', matched: false };
    }
    const g = groupMap[key];
    g.trips += 1;
    g.totalSL = Math.round((g.totalSL + sl) * 100) / 100;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dt)) {
      if (!g.minDate || dt < g.minDate) g.minDate = dt;
      if (!g.maxDate || dt > g.maxDate) g.maxDate = dt;
    }
  });

  const lastRow = sheet.getLastRow();
  const idCols = sheet.getRange(4, 1, lastRow - 3, 3).getDisplayValues();
  let updatedCount = 0;
  let totalPushedSL = 0;
  const details = [];

  for (let i = 0; i < idCols.length; i++) {
    const r = i + 4;
    const team = chuanHoaTenDoi(idCols[i][0]);
    const lo = String(idCols[i][1] || '').trim();
    const thua = String(idCols[i][2] || '').trim();
    if (!team || !lo || /^TỔNG/i.test(lo) || /cộng/i.test(lo)) continue;
    const key = team + '||' + lo + '||' + thua;
    const g = groupMap[key];
    if (!g) continue;

    g.matched = true;
    // Ghi cột DD (108): Sản lượng thu hoạch (Tấn)
    const cellDD = sheet.getRange(r, 108);
    cellDD.setValue(g.totalSL);
    cellDD.setNumberFormat('#,##0.00');

    // Ghi cột DE (109): Ngày thu hoạch (định dạng Date chuẩn dd/MM/yyyy để SUMIFS nhận chính xác)
    if (g.minDate) {
      const parts = g.minDate.split('-');
      const dObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      const cellDE = sheet.getRange(r, 109);
      cellDE.setValue(dObj);
      cellDE.setNumberFormat('dd/MM/yyyy');
    }

    updatedCount++;
    totalPushedSL = Math.round((totalPushedSL + g.totalSL) * 100) / 100;
    details.push('Row ' + r + ': ' + team + ' | Lô ' + lo + ' | Thửa ' + thua + ' | ' + g.trips + ' chuyến | SL=' + g.totalSL + ' T | Ngày=' + (g.minDate || ''));
  }

  SpreadsheetApp.flush();
  const unmatched = Object.keys(groupMap).filter(k => !groupMap[k].matched);
  const summary = 'HOÀN TẤT: Đã cập nhật ' + updatedCount + '/' + Object.keys(groupMap).length +
    ' thửa (Tổng ' + rows.length + ' chuyến = ' + totalPushedSL + ' Tấn, chưa khớp: ' + unmatched.length + ')';
  Logger.log(summary);
  details.forEach(d => Logger.log('  ' + d));
  if (unmatched.length > 0) Logger.log('UNMATCHED: ' + unmatched.join(', '));
  try { ss.toast(summary, '🌱 Đồng Bộ Thu Hoạch Mì DNKC', 8); } catch (e) {}
  return summary;
}
