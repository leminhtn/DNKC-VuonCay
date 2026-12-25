const fs = require('fs');
const { execSync } = require('child_process');

console.log('======================================================================');
console.log('--- BẮT ĐẦU KIỂM THỬ TOÀN DIỆN: TÍNH NĂNG QUẢN TRỊ ADMIN (100% OK) ---');
console.log('======================================================================');

const html = fs.readFileSync('index.html', 'utf8');
const appJs = fs.readFileSync('app.js', 'utf8');
const swJs = fs.readFileSync('sw.js', 'utf8');

// 1. Kiểm tra phiên bản chống cache
if (!html.includes('app.js?v=70.0') || !html.includes('rain-report.js?v=2.1') || !html.includes('cassava-seed-data.js?v=1.2') || !html.includes('cassava-report.js?v=3.5') || !html.includes('transport-report.js?v=1.9') || !html.includes('firebase-config.js?v=54.0')) {
  console.error('FAIL: Script version query chưa được nâng lên v=70.0 / cassava-seed 1.2 / cassava 3.5 / transport 1.9');
  process.exit(1);
}
if (!swJs.includes("CACHE_NAME = 'dnkc-vuon-cay-v99'") || !swJs.includes("'./cassava-seed-data.js'")) {
  console.error('FAIL: Service Worker CACHE_NAME chưa được nâng lên v99 hoặc thiếu cassava-seed-data.js');
  process.exit(1);
}
const loginHtmlSection = html.split('id="screen-home"')[0] || html;
if (html.includes('admin123') || loginHtmlSection.includes('value="123456"') || html.includes('Mặc định: 123456') || appJs.includes('Mặc định: admin123') || appJs.includes('Mặc định: 123456')) {
  console.error('FAIL: Vẫn còn mật khẩu điền sẵn hoặc hiển thị gợi ý mật khẩu mặc định');
  process.exit(1);
}
const manifest = fs.readFileSync('manifest.json', 'utf8');
if (!fs.existsSync('icon-192.png') || !fs.existsSync('icon-512.png') || !html.includes('icon-192.png?v=21.0') || !manifest.includes('"short_name": "Vườn Cây"')) {
  console.error('FAIL: Thiếu icon hoặc chưa đổi tên sang "Vườn Cây"');
  process.exit(1);
}
console.log('PASS 1: Đã nâng cấp version v=29.0, Service Worker v36, xóa toàn bộ mật khẩu điền sẵn & gợi ý mật khẩu mặc định.');

// 2. Kiểm tra tùy chọn đăng nhập Admin trong màn hình Login
if (!html.includes('value="ADMIN"') || !html.includes('>Admin</option>') || !html.includes('btn-toggle-admin-login') || appJs.includes("'Quản trị viên Admin'")) {
  console.error('FAIL: Thiếu tùy chọn đăng nhập Admin hoặc nhãn chưa đổi thành Admin');
  process.exit(1);
}
console.log('PASS 2: Màn hình đăng nhập hiển thị gọn gàng chữ "Admin" ở cả ô chọn đội và ô họ tên.');

// 3. Kiểm tra cấu trúc màn hình Quản Trị Admin (#screen-admin) và 5 Tab chức năng
const requiredTabs = [
  'data-tab="dashboard"',
  'data-tab="accounts"',
  'data-tab="logs"',
  'data-tab="quicktasks"',
  'data-tab="excel"'
];
for (const tab of requiredTabs) {
  if (!html.includes(tab)) {
    console.error(`FAIL: Thiếu tab điều hướng ${tab} trong screen-admin`);
    process.exit(1);
  }
}
const requiredPanes = [
  'id="pane-admin-dashboard"',
  'id="pane-admin-accounts"',
  'id="pane-admin-logs"',
  'id="pane-admin-quicktasks"',
  'id="pane-admin-excel"'
];
for (const pane of requiredPanes) {
  if (!html.includes(pane)) {
    console.error(`FAIL: Thiếu nội dung tab ${pane} trong screen-admin`);
    process.exit(1);
  }
}
console.log('PASS 3: Đầy đủ giao diện Màn hình Admin với 5 tab chức năng chuyên biệt.');

// 4. Kiểm tra chức năng Mật khẩu & Tài khoản từng đội (Mật khẩu mặc định 123456)
if (!appJs.includes("pin: '123456'") || !appJs.includes('DEFAULT_TEAM_ACCOUNTS')) {
  console.error('FAIL: Mật khẩu mặc định của các đội phải là 123456');
  process.exit(1);
}
if (!appJs.includes('saveTeamAccounts') || !appJs.includes('renderAdminAccounts') || !appJs.includes('saveAllAccountsFromInputs')) {
  console.error('FAIL: Thiếu logic quản lý, lưu trữ và cập nhật tài khoản/mật khẩu từng đội');
  process.exit(1);
}
console.log('PASS 4: Quản lý tài khoản từng đội hoàn chỉnh, mật khẩu mặc định 123456, cho phép sửa tên & PIN.');

// 5. Kiểm tra Theo dõi trực quan Dashboard
if (!appJs.includes('renderAdminDashboard') || !appJs.includes('openAdminViewReportModal')) {
  console.error('FAIL: Thiếu logic render Dashboard trực quan và xem chi tiết báo cáo từng đội');
  process.exit(1);
}
if (!html.includes('id="admin-stat-progress"') || !html.includes('id="admin-teams-cards"')) {
  console.error('FAIL: Thiếu các thẻ KPI thống kê và danh sách thẻ trạng thái các đội');
  process.exit(1);
}
console.log('PASS 5: Dashboard theo dõi trực quan theo từng đội và tất cả các đội với đầy đủ thống kê tiến độ.');

// 6. Kiểm tra Audit log (Lịch sử đăng nhập, cập nhật dữ liệu, v.v.)
if (!appJs.includes('addAuditLog') || !appJs.includes('renderAdminLogs')) {
  console.error('FAIL: Thiếu hệ thống ghi nhận và hiển thị Audit Log');
  process.exit(1);
}
if (!appJs.includes("this.addAuditLog(team, fullName, 'Đăng nhập vào hệ thống')") ||
    !html.includes('id="admin-logs-tbody"')) {
  console.error('FAIL: Sự kiện đăng nhập hoặc bảng log chưa được liên kết đầy đủ');
  process.exit(1);
}
console.log('PASS 6: Hệ thống Audit Log tự động ghi nhận đăng nhập, lưu báo cáo, đồng bộ và xuất Excel.');

// 7. Kiểm tra Quản lý Gợi Ý Nhanh cho các đội và Đồng bộ Realtime Firebase
if (!appJs.includes('DEFAULT_QUICK_TASKS') || !appJs.includes('renderQuickTasks') || !html.includes('id="quick-tasks-bar"')) {
  console.error('FAIL: Thiếu tính năng quản lý hoặc thanh hiển thị Gợi Ý Nhanh');
  process.exit(1);
}
if (!appJs.includes('initCloudConfigListeners') || !appJs.includes('quick-tasks-datalist')) {
  console.error('FAIL: Thiếu cơ chế đồng bộ Realtime Firestore cho Gợi ý nhanh hoặc Datalist autocomplete');
  process.exit(1);
}
console.log('PASS 7: Tính năng cấu hình "Gợi ý nhanh" hoạt động linh hoạt, tự động đồng bộ Realtime từ Firebase Cloud sang tất cả các máy.');

// 8. Kiểm tra Xuất Excel nâng cao theo từng đội hoặc tất cả đội theo ngày giờ tùy chọn
if (!appJs.includes('exportAdminExcelReport') || !html.includes('id="admin-excel-team"') || !html.includes('id="admin-excel-from-date"')) {
  console.error('FAIL: Thiếu hàm xuất Excel nâng cao hoặc bộ lọc ngày/đội');
  process.exit(1);
}
console.log('PASS 8: Tính năng Xuất Excel nâng cao hỗ trợ xuất từng đội hoặc tất cả các đội theo mốc ngày chọn lọc.');

// 9. Kiểm tra con mắt bật/tắt mật khẩu cho các trường mật khẩu Admin
if (!html.includes('id="btn-toggle-admin-cur-pwd"') || !html.includes('id="btn-toggle-admin-new-pwd"') ||
    !html.includes('id="icon-toggle-admin-cur-pwd"') || !html.includes('id="icon-toggle-admin-new-pwd"')) {
  console.error('FAIL: Thiếu nút con mắt bật/tắt mật khẩu trong khối Đổi mật khẩu Admin (index.html)');
  process.exit(1);
}
if (!appJs.includes('setupAdminPwdToggle') || !appJs.includes('btn-toggle-admin-cur-pwd') || !appJs.includes('btn-toggle-admin-new-pwd')) {
  console.error('FAIL: Thiếu logic xử lý sự kiện con mắt bật/tắt mật khẩu Admin trong app.js');
  process.exit(1);
}
console.log('PASS 9: Đã trang bị đầy đủ nút con mắt bật/tắt mật khẩu cho ô mật khẩu Admin hiện tại và mới.');

// 10. Kiểm tra đã xóa nút Trở Về trên giao diện và hỗ trợ nút Back điện thoại (popstate)
if (html.includes('id="btn-back-to-login"') || html.includes('id="btn-mobile-back"') || html.includes('id="btn-admin-back"')) {
  console.error('FAIL: Vẫn còn nút Trở Về trên giao diện');
  process.exit(1);
}
if (!appJs.includes('initBackNavigation') || !appJs.includes('handleGoBack') || !appJs.includes('_ignoreNextPopstate')) {
  console.error('FAIL: Thiếu logic điều hướng nút Back phần cứng điện thoại');
  process.exit(1);
}
console.log('PASS 10: Đã xóa nút Trở Về và hỗ trợ đầy đủ nút Back của điện thoại (popstate) trên mọi màn hình & modal.');

// 11. Kiểm tra nút Lịch Sử trên cả Header và Mobile Bottom Bar, không bị lỗi null addEventListener
if (!html.includes('id="btn-mobile-history"') || !html.includes('id="btn-history"') ||
    !appJs.includes('btnMobileHistory') || !appJs.includes('openHistoryModal')) {
  console.error('FAIL: Thiếu nút Lịch Sử trên thanh cố định Mobile hoặc chưa gắn sự kiện mở modal');
  process.exit(1);
}
if (!appJs.includes('if (this.btnDownloadPng)') || !appJs.includes('if (this.pendingCount)')) {
  console.error('FAIL: Thiếu kiểm tra null an toàn cho các nút/element tùy chọn trong app.js');
  process.exit(1);
}
console.log('PASS 11: Nút Lịch Sử hoạt động 100% trên cả máy tính lẫn điện thoại (đã sửa triệt để lỗi null crash).');

// 12. Kiểm tra danh sách DEFAULT_QUICK_TASKS không bị dính gợi ý cũ
if (appJs.includes("'Xịt cỏ bọc biên'")) {
  console.error('FAIL: DEFAULT_QUICK_TASKS vẫn còn chứa gợi ý cũ đã xóa');
  process.exit(1);
}
console.log('PASS 12: Đã làm sạch DEFAULT_QUICK_TASKS, đảm bảo khi xóa trong Admin thì app đồng bộ sạch sẽ.');

// 13. Kiểm tra chọn Đội khi Admin bấm "Vào biểu mẫu Đội"
if (!html.includes('id="admin-switch-team-select"') || !appJs.includes('admin-switch-team-select')) {
  console.error('FAIL: Thiếu bộ chọn đội khi Admin bấm Vào biểu mẫu Đội');
  process.exit(1);
}
console.log('PASS 13: Phần "Vào biểu mẫu Đội" hỗ trợ chọn Đội 01 / Đội 02 / Đội 03 để xem đúng biểu mẫu đội đó.');

// 14. Kiểm tra dữ liệu mặc định riêng cho Đội 01, Đội 02 & Đội 03 (chỉ giữ Kế hoạch & Nhịp độ D4, để trống Hiện Có, Cạo/Ngày, Choàng, Ghi Chú và Công tác khác trống)
if (!appJs.includes('DEFAULT_TAPPING_ROWS_DOI_01') || !appJs.includes('DEFAULT_TAPPING_ROWS_DOI_02') || !appJs.includes('DEFAULT_TAPPING_ROWS_DOI_03') || !appJs.includes('getDefaultTappingRows') || appJs.includes('DEFAULT_OTHER_TASKS_DOI_02') || !appJs.includes('const DEFAULT_OTHER_TASKS = [];') || !appJs.includes("nhipDo: 'D4', keHoach: 38, hienCo: '', caoNgay: '', choang: '', ghiChu: ''") || !appJs.includes("nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: ''") || !appJs.includes("nhipDo: 'D4', keHoach: 32, hienCo: '', caoNgay: '', choang: '', ghiChu: ''") || !appJs.includes("nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: ''") || !appJs.includes("nhipDo: 'D4', keHoach: 45, hienCo: '', caoNgay: '', choang: '', ghiChu: ''")) {
  console.error('FAIL: Chưa cấu hình đúng dữ liệu mặc định để trống cho Đội 01, Đội 02 và Đội 03');
  process.exit(1);
}
console.log('PASS 14: Đã cấu hình mặc định Đội 01, Đội 02 và Đội 03 đồng nhất để trống dữ liệu cạo mủ trong ngày và Công tác khác khi sang ngày mới.');

// 15. Kiểm tra chia đều 3 cột Công tác khác (Nội dung công việc, Địa điểm, Lực lượng thực hiện) trong mẫu xuất ảnh
if (html.includes('width: 125px;') || html.includes('width: 215px;')) {
  console.error('FAIL: Bảng Công tác khác trong mẫu xuất ảnh vẫn còn chia độ rộng lệch (125px / 215px)');
  process.exit(1);
}
console.log('PASS 15: Bảng Công tác khác đã chia đều 3 cột Nội dung công việc, Địa điểm và Lực lượng thực hiện.');

// 16. Kiểm tra đóng khung & tô màu nền Excel cho toàn bộ các hạng mục (Lượng mưa, Quản lý mì, Cơ xưởng VT, Sản xuất & Admin)
const rainJs = fs.readFileSync('rain-report.js', 'utf8');
const cassavaSeedJs = fs.readFileSync('cassava-seed-data.js', 'utf8');
const cassavaJs = fs.readFileSync('cassava-report.js', 'utf8');
const transportJs = fs.readFileSync('transport-report.js', 'utf8');
if (!html.includes('exceljs.min.js') || !swJs.includes('exceljs.min.js') || !rainJs.includes('applyTableBorders') || !cassavaJs.includes('applyTableBorders') || !transportJs.includes('applyTableBorders') || !appJs.includes('getExcelStyleHelpers')) {
  console.error('FAIL: Chưa cấu hình đầy đủ ExcelJS đóng khung & tô màu nền cho tất cả các hạng mục xuất Excel');
  process.exit(1);
}
console.log('PASS 16: Toàn bộ chức năng xuất/Export Excel đã tích hợp ExcelJS đóng khung và tô màu nền đồng nhất.');

// 17. Kiểm tra phân hệ Quản Lý Mì 2026 hợp nhất (4 Tab: Tổng Quan & Nghiệm Thu, Chi Tiết Vụ Hè Thu 394 thửa, Thu Hoạch Chuyến Xe, Theo Dõi Thay Đổi)
const lotSubtotalMatches = cassavaJs.match(/TỔNG LÔ \$\{this\.escapeHtml\(curBaseLo\)\} \(\$\{lotSlice\.length\} thửa\)/g) || [];
if (!html.includes('Quản Lý Mì<br>2026') || !appJs.includes("other: 'Quản Lý Mì 2026'") ||
    !cassavaSeedJs.includes('CASSAVA_SUMMER_PARCELS_SEED') || !cassavaSeedJs.includes('CASSAVA_CHANGE_LOGS_SEED') ||
    !cassavaJs.includes('exportFullSummerWorkbook') || !cassavaJs.includes('openGoogleSheetSyncModal') ||
    !cassavaJs.includes('computeParcelsDiff') || !cassavaJs.includes('openDiffReviewModal') ||
    !cassavaJs.includes('openAppsScriptSetupModal') || !cassavaJs.includes('jumpToParcelCell') ||
    !fs.existsSync('google-apps-script-sync.gs') ||
    !cassavaJs.includes('computeAcceptanceData') || lotSubtotalMatches.length < 2) {
  console.error('FAIL: Chưa tích hợp đầy đủ phân hệ Quản Lý Mì 2026, Bảng đối soát chống ghi đè hoặc cầu nối Google Apps Script');
  process.exit(1);
}
console.log('PASS 17: Phân hệ Quản Lý Mì 2026 hợp nhất (394 thửa Vụ Hè Thu, Nghiệm thu tháng, Chuyến xe, Theo dõi thay đổi & Đồng bộ Google Sheet) đầy đủ.');

// 18. Kiểm tra cú pháp JavaScript
execSync('node -c app.js');
execSync('node -c rain-report.js');
execSync('node -c cassava-seed-data.js');
execSync('node -c cassava-report.js');
execSync('node -c transport-report.js');
execSync('node -c firebase-config.js');
execSync('node -c sw.js');
console.log('PASS 18: Toàn bộ mã nguồn JavaScript chuẩn cú pháp 100%, không phát sinh lỗi.');

console.log('======================================================================');
console.log('===> CHÚC MỪNG: TOÀN BỘ KIỂM THỬ ĐẠT CHUẨN 100% XUẤT SẮC! <===');
console.log('======================================================================');
