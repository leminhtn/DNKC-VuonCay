// cassava-report.js - Phân hệ Quản Lý Mì 2026 Hợp Nhất
// Gồm 4 Tab: (1) Tổng Quan & Nghiệm Thu Tháng, (2) Chi Tiết Vụ Hè Thu (394 thửa / 13 công đoạn),
// (3) Thu Hoạch Theo Chuyến Xe, (4) Theo Dõi Thay Đổi (Đối soát biến động)
(function () {
  const HARVEST_STORAGE_KEY = 'dnkc_cassava_2026_v2';
  const PARCELS_STORAGE_KEY = 'dnkc_cassava_summer_parcels_v2';
  const LEGACY_PARCELS_STORAGE_KEY = 'dnkc_cassava_summer_parcels_v1';
  const ACCEPTANCE_STORAGE_KEY = 'dnkc_cassava_acceptance_cfg_v2';
  const LEGACY_ACCEPTANCE_STORAGE_KEY = 'dnkc_cassava_acceptance_cfg_v1';
  const CHANGES_STORAGE_KEY = 'dnkc_cassava_change_logs_v2';
  const LEGACY_CHANGES_STORAGE_KEY = 'dnkc_cassava_change_logs_v1';
  const GSHEET_URL_KEY = 'dnkc_cassava_gsheet_url';
  const APPLIED_GSHEET_EVENTS_KEY = 'dnkc_cassava_applied_gsheet_evts_v1';
  const AUTO_POLL_GSHEET_KEY = 'dnkc_cassava_auto_poll_gsheet_v1';
  const LAST_SYNCED_SNAPSHOT_TS_KEY = 'dnkc_cassava_last_snapshot_ts_v1';
  const TEAMS = ['Đội 01', 'Đội 02', 'Đội 03'];

  function formatTeamLabel(team) {
    if (!team) return '';
    return String(team).replace(/^Đội\s+/i, 'Đội sản xuất ');
  }

  // Định nghĩa chuẩn 98 trường dữ liệu kỹ thuật của từng Thửa (khớp 100% cột D..DF của sheet "Chi tiết Vụ Hè thu")
  const PARCEL_FIELDS = [
    // Nhóm nền diện tích + 1. Ủi dọn đất trước cày (Cols D..L)
    { col: 3, coord: 'D', key: 'dtUi', group: 'stage_1', groupTitle: 'Diện tích nền', label: 'DT ủi (ha)', short: 'DT ủi', type: 'num' },
    { col: 4, coord: 'E', key: 'dtTrong', group: 'stage_1', groupTitle: 'Diện tích nền', label: 'DT trồng 2026 (ha)', short: 'DT trồng', type: 'num' },
    { col: 5, coord: 'F', key: 'mi2025', group: 'stage_1', groupTitle: 'Diện tích nền', label: 'Mì 2025 chưa TH (ha)', short: 'Mì 2025', type: 'num' },
    { col: 6, coord: 'G', key: '_datTrong', group: 'stage_1', groupTitle: 'Diện tích nền', label: 'Đất trống (ha)', short: 'Đất trống', type: 'calc_empty' },
    { col: 7, coord: 'H', key: 'ngapUng', group: 'stage_1', groupTitle: 'Diện tích nền', label: 'Ngập úng (ha)', short: 'Ngập úng', type: 'num' },
    { col: 8, coord: 'I', key: 'ui1', group: 'stage_1', groupTitle: '1. Ủi dọn đất trước cày', label: 'Ủi lần 1 (ha)', short: 'Ủi L1', type: 'num' },
    { col: 9, coord: 'J', key: 'ui1_d', group: 'stage_1', groupTitle: '1. Ủi dọn đất trước cày', label: 'Ngày Ủi L1', short: 'Ngày', type: 'date' },
    { col: 10, coord: 'K', key: 'ui2', group: 'stage_1', groupTitle: '1. Ủi dọn đất trước cày', label: 'Ủi lần 2 (ha)', short: 'Ủi L2', type: 'num' },
    { col: 11, coord: 'L', key: 'ui2_d', group: 'stage_1', groupTitle: '1. Ủi dọn đất trước cày', label: 'Ngày Ủi L2', short: 'Ngày', type: 'date' },
    // 2. Phun cỏ trước cày (Cols M..P)
    { col: 12, coord: 'M', key: 'phunTruocCay', group: 'stage_2', groupTitle: '2. Phun cỏ trước cày', label: 'Phun cỏ trước cày (ha)', short: 'Phun TC', type: 'num' },
    { col: 13, coord: 'N', key: 'phunTruocCay_d', group: 'stage_2', groupTitle: '2. Phun cỏ trước cày', label: 'Ngày phun TC', short: 'Ngày', type: 'date' },
    { col: 14, coord: 'O', key: 'phunTruocCay_loai', group: 'stage_2', groupTitle: '2. Phun cỏ trước cày', label: 'Loại thuốc', short: 'Loại thuốc', type: 'str' },
    { col: 15, coord: 'P', key: 'phunTruocCay_lit', group: 'stage_2', groupTitle: '2. Phun cỏ trước cày', label: 'Lượng thuốc (lít)', short: 'Lít', type: 'num' },
    // 3. Cày 3 chảo (Cols Q..V)
    { col: 16, coord: 'Q', key: 'cay1', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Cày 3 chảo lần 1 (ha)', short: 'Cày L1', type: 'num' },
    { col: 17, coord: 'R', key: 'cay1_d', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Ngày Cày L1', short: 'Ngày', type: 'date' },
    { col: 18, coord: 'S', key: 'cay2', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Cày 3 chảo lần 2 (ha)', short: 'Cày L2', type: 'num' },
    { col: 19, coord: 'T', key: 'cay2_d', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Ngày Cày L2', short: 'Ngày', type: 'date' },
    { col: 20, coord: 'U', key: 'cay3', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Cày 3 chảo lần 3 (ha)', short: 'Cày L3', type: 'num' },
    { col: 21, coord: 'V', key: 'cay3_d', group: 'stage_3', groupTitle: '3. Cày 3 chảo', label: 'Ngày Cày L3', short: 'Ngày', type: 'date' },
    // 4. Úp luống (Cols W..Z)
    { col: 22, coord: 'W', key: 'upCoLot', group: 'stage_4', groupTitle: '4. Úp luống', label: 'Úp luống có bón lót (ha)', short: 'Úp có lót', type: 'num' },
    { col: 23, coord: 'X', key: 'upCoLot_d', group: 'stage_4', groupTitle: '4. Úp luống', label: 'Ngày úp có lót', short: 'Ngày', type: 'date' },
    { col: 24, coord: 'Y', key: 'upKhongLot', group: 'stage_4', groupTitle: '4. Úp luống', label: 'Úp luống không bón lót (ha)', short: 'Úp K.lót', type: 'num' },
    { col: 25, coord: 'Z', key: 'upKhongLot_d', group: 'stage_4', groupTitle: '4. Úp luống', label: 'Ngày úp K.lót', short: 'Ngày', type: 'date' },
    // 5. Trồng mới (Cols AA..AC)
    { col: 26, coord: 'AA', key: 'trongMoi', group: 'stage_5', groupTitle: '5. Công tác trồng mới', label: 'Công tác trồng mới (ha)', short: 'Trồng mới', type: 'num' },
    { col: 27, coord: 'AB', key: 'trongMoi_d', group: 'stage_5', groupTitle: '5. Công tác trồng mới', label: 'Ngày trồng mới', short: 'Ngày', type: 'date' },
    { col: 28, coord: 'AC', key: 'giong', group: 'stage_5', groupTitle: '5. Công tác trồng mới', label: 'Giống mì', short: 'Giống', type: 'str' },
    // 6. Trồng dặm (Cols AD..AF)
    { col: 29, coord: 'AD', key: 'trongDam', group: 'stage_6', groupTitle: '6. Công tác trồng dặm', label: 'Công tác trồng dặm (ha)', short: 'Trồng dặm', type: 'num' },
    { col: 30, coord: 'AE', key: 'trongDam_d', group: 'stage_6', groupTitle: '6. Công tác trồng dặm', label: 'Ngày trồng dặm', short: 'Ngày', type: 'date' },
    { col: 31, coord: 'AF', key: 'trongDam_cong', group: 'stage_6', groupTitle: '6. Công tác trồng dặm', label: 'Công trồng dặm', short: 'Công', type: 'num' },
    // 7. Phòng trị bệnh L1..L3 (Cols AG..AU)
    { col: 32, coord: 'AG', key: 'benh1', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 1', label: 'Phun thuốc phòng trị bệnh L1 (ha)', short: 'Bệnh L1', type: 'num' },
    { col: 33, coord: 'AH', key: 'benh1_d', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 1', label: 'Ngày phun bệnh L1', short: 'Ngày', type: 'date' },
    { col: 34, coord: 'AI', key: 'benh1_cong', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 1', label: 'Công bệnh L1', short: 'Công', type: 'num' },
    { col: 35, coord: 'AJ', key: 'benh1_loai', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 1', label: 'Loại thuốc L1', short: 'Loại thuốc', type: 'str' },
    { col: 36, coord: 'AK', key: 'benh1_lit', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 1', label: 'Lượng thuốc L1 (lít)', short: 'Lít', type: 'num' },
    { col: 37, coord: 'AL', key: 'benh2', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 2', label: 'Phun thuốc phòng trị bệnh L2 (ha)', short: 'Bệnh L2', type: 'num' },
    { col: 38, coord: 'AM', key: 'benh2_d', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 2', label: 'Ngày phun bệnh L2', short: 'Ngày', type: 'date' },
    { col: 39, coord: 'AN', key: 'benh2_cong', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 2', label: 'Công bệnh L2', short: 'Công', type: 'num' },
    { col: 40, coord: 'AO', key: 'benh2_loai', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 2', label: 'Loại thuốc L2', short: 'Loại thuốc', type: 'str' },
    { col: 41, coord: 'AP', key: 'benh2_lit', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 2', label: 'Lượng thuốc L2 (lít)', short: 'Lít', type: 'num' },
    { col: 42, coord: 'AQ', key: 'benh3', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 3', label: 'Phun thuốc phòng trị bệnh L3 (ha)', short: 'Bệnh L3', type: 'num' },
    { col: 43, coord: 'AR', key: 'benh3_d', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 3', label: 'Ngày phun bệnh L3', short: 'Ngày', type: 'date' },
    { col: 44, coord: 'AS', key: 'benh3_cong', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 3', label: 'Công bệnh L3', short: 'Công', type: 'num' },
    { col: 45, coord: 'AT', key: 'benh3_loai', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 3', label: 'Loại thuốc L3', short: 'Loại thuốc', type: 'str' },
    { col: 46, coord: 'AU', key: 'benh3_lit', group: 'stage_7', groupTitle: 'Phòng trị bệnh Lần 3', label: 'Lượng thuốc L3 (lít)', short: 'Lít', type: 'num' },
    // 8. Phun thuốc diệt cỏ L1..L4 (Cols AV..BO)
    { col: 47, coord: 'AV', key: 'phunCo1', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 1', label: 'Phun Lần 1 (ha)', short: 'Phun L1', type: 'num' },
    { col: 48, coord: 'AW', key: 'phunCo1_d', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 1', label: 'Ngày phun cỏ L1', short: 'Ngày', type: 'date' },
    { col: 49, coord: 'AX', key: 'phunCo1_cong', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 1', label: 'Công phun cỏ L1', short: 'Công', type: 'num' },
    { col: 50, coord: 'AY', key: 'phunCo1_loai', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 1', label: 'Loại thuốc cỏ L1', short: 'Loại thuốc', type: 'str' },
    { col: 51, coord: 'AZ', key: 'phunCo1_lit', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 1', label: 'Lượng thuốc cỏ L1 (lít)', short: 'Lít', type: 'num' },
    { col: 52, coord: 'BA', key: 'phunCo2', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 2', label: 'Phun Lần 2 (ha)', short: 'Phun L2', type: 'num' },
    { col: 53, coord: 'BB', key: 'phunCo2_d', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 2', label: 'Ngày phun cỏ L2', short: 'Ngày', type: 'date' },
    { col: 54, coord: 'BC', key: 'phunCo2_cong', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 2', label: 'Công phun cỏ L2', short: 'Công', type: 'num' },
    { col: 55, coord: 'BD', key: 'phunCo2_loai', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 2', label: 'Loại thuốc cỏ L2', short: 'Loại thuốc', type: 'str' },
    { col: 56, coord: 'BE', key: 'phunCo2_lit', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 2', label: 'Lượng thuốc cỏ L2 (lít)', short: 'Lít', type: 'num' },
    { col: 57, coord: 'BF', key: 'phunCo3', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 3', label: 'Phun Lần 3 (ha)', short: 'Phun L3', type: 'num' },
    { col: 58, coord: 'BG', key: 'phunCo3_d', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 3', label: 'Ngày phun cỏ L3', short: 'Ngày', type: 'date' },
    { col: 59, coord: 'BH', key: 'phunCo3_cong', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 3', label: 'Công phun cỏ L3', short: 'Công', type: 'num' },
    { col: 60, coord: 'BI', key: 'phunCo3_loai', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 3', label: 'Loại thuốc cỏ L3', short: 'Loại thuốc', type: 'str' },
    { col: 61, coord: 'BJ', key: 'phunCo3_lit', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 3', label: 'Lượng thuốc cỏ L3 (lít)', short: 'Lít', type: 'num' },
    { col: 62, coord: 'BK', key: 'phunCo4', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 4', label: 'Phun Lần 4 (ha)', short: 'Phun L4', type: 'num' },
    { col: 63, coord: 'BL', key: 'phunCo4_d', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 4', label: 'Ngày phun cỏ L4', short: 'Ngày', type: 'date' },
    { col: 64, coord: 'BM', key: 'phunCo4_cong', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 4', label: 'Công phun cỏ L4', short: 'Công', type: 'num' },
    { col: 65, coord: 'BN', key: 'phunCo4_loai', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 4', label: 'Loại thuốc cỏ L4', short: 'Loại thuốc', type: 'str' },
    { col: 66, coord: 'BO', key: 'phunCo4_lit', group: 'stage_8', groupTitle: 'Phun diệt cỏ Lần 4', label: 'Lượng thuốc cỏ L4 (lít)', short: 'Lít', type: 'num' },
    // 9. Làm cỏ thủ công L1..L3 (Cols BP..BX)
    { col: 67, coord: 'BP', key: 'lamCo1', group: 'stage_9', groupTitle: 'Làm cỏ Lần 1', label: 'Làm cỏ Lần 1 (ha)', short: 'Làm cỏ L1', type: 'num' },
    { col: 68, coord: 'BQ', key: 'lamCo1_d', group: 'stage_9', groupTitle: 'Làm cỏ Lần 1', label: 'Ngày làm cỏ L1', short: 'Ngày', type: 'date' },
    { col: 69, coord: 'BR', key: 'lamCo1_cong', group: 'stage_9', groupTitle: 'Làm cỏ Lần 1', label: 'Công làm cỏ L1', short: 'Công', type: 'num' },
    { col: 70, coord: 'BS', key: 'lamCo2', group: 'stage_9', groupTitle: 'Làm cỏ Lần 2', label: 'Làm cỏ Lần 2 (ha)', short: 'Làm cỏ L2', type: 'num' },
    { col: 71, coord: 'BT', key: 'lamCo2_d', group: 'stage_9', groupTitle: 'Làm cỏ Lần 2', label: 'Ngày làm cỏ L2', short: 'Ngày', type: 'date' },
    { col: 72, coord: 'BU', key: 'lamCo2_cong', group: 'stage_9', groupTitle: 'Làm cỏ Lần 2', label: 'Công làm cỏ L2', short: 'Công', type: 'num' },
    { col: 73, coord: 'BV', key: 'lamCo3', group: 'stage_9', groupTitle: 'Làm cỏ Lần 3', label: 'Làm cỏ Lần 3 (ha)', short: 'Làm cỏ L3', type: 'num' },
    { col: 74, coord: 'BW', key: 'lamCo3_d', group: 'stage_9', groupTitle: 'Làm cỏ Lần 3', label: 'Ngày làm cỏ L3', short: 'Ngày', type: 'date' },
    { col: 75, coord: 'BX', key: 'lamCo3_cong', group: 'stage_9', groupTitle: 'Làm cỏ Lần 3', label: 'Công làm cỏ L3', short: 'Công', type: 'num' },
    // 10. Bón phân L1..L2 (Cols BY..CH)
    { col: 76, coord: 'BY', key: 'bonPhan1', group: 'stage_10', groupTitle: 'Bón phân Lần 1', label: 'Bón phân Lần 1 (ha)', short: 'Bón phân L1', type: 'num' },
    { col: 77, coord: 'BZ', key: 'bonPhan1_d', group: 'stage_10', groupTitle: 'Bón phân Lần 1', label: 'Ngày bón phân L1', short: 'Ngày', type: 'date' },
    { col: 78, coord: 'CA', key: 'bonPhan1_loai', group: 'stage_10', groupTitle: 'Bón phân Lần 1', label: 'Loại phân L1', short: 'Loại phân', type: 'str' },
    { col: 79, coord: 'CB', key: 'bonPhan1_kg', group: 'stage_10', groupTitle: 'Bón phân Lần 1', label: 'Lượng phân L1 (kg)', short: 'Kg phân', type: 'num' },
    { col: 80, coord: 'CC', key: 'bonPhan1_cong', group: 'stage_10', groupTitle: 'Bón phân Lần 1', label: 'Công bón phân L1', short: 'Công', type: 'num' },
    { col: 81, coord: 'CD', key: 'bonPhan2', group: 'stage_10', groupTitle: 'Bón phân Lần 2', label: 'Bón phân Lần 2 (ha)', short: 'Bón phân L2', type: 'num' },
    { col: 82, coord: 'CE', key: 'bonPhan2_d', group: 'stage_10', groupTitle: 'Bón phân Lần 2', label: 'Ngày bón phân L2', short: 'Ngày', type: 'date' },
    { col: 83, coord: 'CF', key: 'bonPhan2_loai', group: 'stage_10', groupTitle: 'Bón phân Lần 2', label: 'Loại phân L2', short: 'Loại phân', type: 'str' },
    { col: 84, coord: 'CG', key: 'bonPhan2_kg', group: 'stage_10', groupTitle: 'Bón phân Lần 2', label: 'Lượng phân L2 (kg)', short: 'Kg phân', type: 'num' },
    { col: 85, coord: 'CH', key: 'bonPhan2_cong', group: 'stage_10', groupTitle: 'Bón phân Lần 2', label: 'Công bón phân L2', short: 'Công', type: 'num' },
    // 11. Phun cỏ bọc biên L1..L3 (Cols CI..CW)
    { col: 86, coord: 'CI', key: 'bocBien1', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 1', label: 'Phun bọc biên Lần 1 (ha)', short: 'Bọc biên L1', type: 'num' },
    { col: 87, coord: 'CJ', key: 'bocBien1_d', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 1', label: 'Ngày bọc biên L1', short: 'Ngày', type: 'date' },
    { col: 88, coord: 'CK', key: 'bocBien1_loai', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 1', label: 'Loại thuốc BB L1', short: 'Loại thuốc', type: 'str' },
    { col: 89, coord: 'CL', key: 'bocBien1_lit', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 1', label: 'Lượng thuốc BB L1 (lít)', short: 'Lít', type: 'num' },
    { col: 90, coord: 'CM', key: 'bocBien1_cong', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 1', label: 'Công BB L1', short: 'Công', type: 'num' },
    { col: 91, coord: 'CN', key: 'bocBien2', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 2', label: 'Phun bọc biên Lần 2 (ha)', short: 'Bọc biên L2', type: 'num' },
    { col: 92, coord: 'CO', key: 'bocBien2_d', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 2', label: 'Ngày bọc biên L2', short: 'Ngày', type: 'date' },
    { col: 93, coord: 'CP', key: 'bocBien2_loai', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 2', label: 'Loại thuốc BB L2', short: 'Loại thuốc', type: 'str' },
    { col: 94, coord: 'CQ', key: 'bocBien2_lit', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 2', label: 'Lượng thuốc BB L2 (lít)', short: 'Lít', type: 'num' },
    { col: 95, coord: 'CR', key: 'bocBien2_cong', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 2', label: 'Công BB L2', short: 'Công', type: 'num' },
    { col: 96, coord: 'CS', key: 'bocBien3', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 3', label: 'Phun bọc biên Lần 3 (ha)', short: 'Bọc biên L3', type: 'num' },
    { col: 97, coord: 'CT', key: 'bocBien3_d', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 3', label: 'Ngày bọc biên L3', short: 'Ngày', type: 'date' },
    { col: 98, coord: 'CU', key: 'bocBien3_loai', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 3', label: 'Loại thuốc BB L3', short: 'Loại thuốc', type: 'str' },
    { col: 99, coord: 'CV', key: 'bocBien3_lit', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 3', label: 'Lượng thuốc BB L3 (lít)', short: 'Lít', type: 'num' },
    { col: 100, coord: 'CW', key: 'bocBien3_cong', group: 'stage_11', groupTitle: 'Phun bọc biên Lần 3', label: 'Công BB L3', short: 'Công', type: 'num' },
    // 12. Phát dây leo L1..L2 (Cols CX..DC)
    { col: 101, coord: 'CX', key: 'phatDay1', group: 'stage_12', groupTitle: 'Phát dây leo Lần 1', label: 'Phát Lần 1 (ha)', short: 'Phát dây L1', type: 'num' },
    { col: 102, coord: 'CY', key: 'phatDay1_d', group: 'stage_12', groupTitle: 'Phát dây leo Lần 1', label: 'Ngày phát L1', short: 'Ngày', type: 'date' },
    { col: 103, coord: 'CZ', key: 'phatDay1_cong', group: 'stage_12', groupTitle: 'Phát dây leo Lần 1', label: 'Công phát L1', short: 'Công', type: 'num' },
    { col: 104, coord: 'DA', key: 'phatDay2', group: 'stage_12', groupTitle: 'Phát dây leo Lần 2', label: 'Phát Lần 2 (ha)', short: 'Phát dây L2', type: 'num' },
    { col: 105, coord: 'DB', key: 'phatDay2_d', group: 'stage_12', groupTitle: 'Phát dây leo Lần 2', label: 'Ngày phát L2', short: 'Ngày', type: 'date' },
    { col: 106, coord: 'DC', key: 'phatDay2_cong', group: 'stage_12', groupTitle: 'Phát dây leo Lần 2', label: 'Công phát L2', short: 'Công', type: 'num' },
    // 13. Thu hoạch Mì (Cols DD..DF)
    { col: 107, coord: 'DD', key: 'thuHoachSL', group: 'stage_13', groupTitle: '13. Thu hoạch Mì', label: 'Sản lượng thu hoạch (Tấn)', short: 'Sản lượng (T)', type: 'num' },
    { col: 108, coord: 'DE', key: 'thuHoach_d', group: 'stage_13', groupTitle: '13. Thu hoạch Mì', label: 'Ngày thu hoạch', short: 'Ngày TH', type: 'date' },
    { col: 109, coord: 'DF', key: '_nangSuat', group: 'stage_13', groupTitle: '13. Thu hoạch Mì', label: 'Năng suất (Tấn/ha)', short: 'N.Suất (T/ha)', type: 'calc_yield' }
  ];

  // Đầy đủ 13 hạng mục công việc riêng biệt (khớp 100% STT 1..13 của Bảng Nghiệm Thu & Google Sheet) + Tóm tắt & Đầy đủ 110 cột
  const STAGE_TABS = [
    { id: 'summary', label: 'Tóm tắt 13 khâu', icon: 'fa-table-columns', special: true },
    { id: 'stage_1', label: '1. Diện tích & Ủi', icon: 'fa-tractor' },
    { id: 'stage_2', label: '2. Phun cỏ trước cày', icon: 'fa-spray-can' },
    { id: 'stage_3', label: '3. Cày 3 chảo', icon: 'fa-tractor' },
    { id: 'stage_4', label: '4. Úp luống', icon: 'fa-mound' },
    { id: 'stage_5', label: '5. Trồng mới', icon: 'fa-seedling' },
    { id: 'stage_6', label: '6. Trồng dặm', icon: 'fa-spa' },
    { id: 'stage_7', label: '7. Phòng bệnh (L1–3)', icon: 'fa-shield-virus' },
    { id: 'stage_8', label: '8. Phun cỏ (L1–4)', icon: 'fa-spray-can-sparkles' },
    { id: 'stage_9', label: '9. Làm cỏ (L1–3)', icon: 'fa-hands-holding-circle' },
    { id: 'stage_10', label: '10. Bón phân (L1–2)', icon: 'fa-wheat-awn' },
    { id: 'stage_11', label: '11. Bọc biên (L1–3)', icon: 'fa-border-all' },
    { id: 'stage_12', label: '12. Phát dây leo', icon: 'fa-scissors' },
    { id: 'stage_13', label: '13. Thu hoạch mì', icon: 'fa-boxes-packing' },
    { id: 'all', label: 'Đầy đủ 110 cột', icon: 'fa-table-cells', special: true }
  ];

  // Danh mục chuẩn 13 hạng mục của Sheet "TỔNG NGHIỆM THU THÁNG"
  const ACCEPTANCE_TREE = [
    {
      stt: '1', name: 'Ủi', unit: 'Ha',
      children: [
        { stt: '1.1', code: 'ui1', name: 'Ủi lần 1', unit: 'Ha', valKey: 'ui1', dateKey: 'ui1_d', defaultRate: 0 },
        { stt: '1.2', code: 'ui2', name: 'Ủi lần 2', unit: 'Ha', valKey: 'ui2', dateKey: 'ui2_d', defaultRate: 0 }
      ]
    },
    {
      stt: '2', name: 'Phun thuốc diệt cỏ trước khi cày', unit: 'Ha',
      children: [
        { stt: '2.1', code: 'phunTruocCay', name: 'Phun thuốc diệt cỏ trước khi cày', unit: 'Ha', valKey: 'phunTruocCay', dateKey: 'phunTruocCay_d', defaultRate: 0 }
      ]
    },
    {
      stt: '3', name: 'Cày 3 chảo', unit: 'Ha',
      children: [
        { stt: '3.1', code: 'cay1', name: 'Cày 3 chảo lần 1', unit: 'Ha', valKey: 'cay1', dateKey: 'cay1_d', defaultRate: 0 },
        { stt: '3.2', code: 'cay2', name: 'Cày 3 chảo lần 2', unit: 'Ha', valKey: 'cay2', dateKey: 'cay2_d', defaultRate: 0 },
        { stt: '3.3', code: 'cay3', name: 'Cày 3 chảo lần 3', unit: 'Ha', valKey: 'cay3', dateKey: 'cay3_d', defaultRate: 0 }
      ]
    },
    {
      stt: '4', name: 'Úp luống', unit: 'Ha',
      children: [
        { stt: '4.1', code: 'upCoLot', name: 'Úp luống có bón lót', unit: 'Ha', valKey: 'upCoLot', dateKey: 'upCoLot_d', defaultRate: 0 },
        { stt: '4.2', code: 'upKhongLot', name: 'Úp luống không bón lót', unit: 'Ha', valKey: 'upKhongLot', dateKey: 'upKhongLot_d', defaultRate: 0 }
      ]
    },
    {
      stt: '5', name: 'Công tác trồng mới', unit: 'Ha',
      children: [
        { stt: '5.1', code: 'trongMoi', name: 'Công tác trồng mới', unit: 'Ha', valKey: 'trongMoi', dateKey: 'trongMoi_d', defaultRate: 0 }
      ]
    },
    {
      stt: '6', name: 'Công tác trồng dặm', unit: 'Ha',
      children: [
        { stt: '6.1', code: 'trongDam', name: 'Công tác trồng dặm', unit: 'Ha', valKey: 'trongDam', dateKey: 'trongDam_d', defaultRate: 0 }
      ]
    },
    {
      stt: '7', name: 'Phun thuốc phòng trị bệnh', unit: 'Ha',
      children: [
        { stt: '7.1', code: 'benh1', name: 'Phun thuốc phòng trị bệnh L1', unit: 'Ha', valKey: 'benh1', dateKey: 'benh1_d', defaultRate: 0 },
        { stt: '7.2', code: 'benh2', name: 'Phun thuốc phòng trị bệnh L2', unit: 'Ha', valKey: 'benh2', dateKey: 'benh2_d', defaultRate: 0 },
        { stt: '7.3', code: 'benh3', name: 'Phun thuốc phòng trị bệnh L3', unit: 'Ha', valKey: 'benh3', dateKey: 'benh3_d', defaultRate: 0 }
      ]
    },
    {
      stt: '8', name: 'Phun thuốc diệt cỏ', unit: 'Ha',
      children: [
        { stt: '8.1', code: 'phunCo1', name: 'Phun Lần 1', unit: 'Ha', valKey: 'phunCo1', dateKey: 'phunCo1_d', defaultRate: 75000, autoPlanFromArea: true, defaultMonthPlanD1: 2.92 },
        { stt: '8.2', code: 'phunCo2', name: 'Phun Lần 2', unit: 'Ha', valKey: 'phunCo2', dateKey: 'phunCo2_d', defaultRate: 70000, autoPlanFromArea: true, defaultMonthPlanD1: 14.96 },
        { stt: '8.3', code: 'phunCo3', name: 'Phun Lần 3', unit: 'Ha', valKey: 'phunCo3', dateKey: 'phunCo3_d', defaultRate: 70000, autoPlanFromArea: true, defaultMonthPlanD1: 50.19 },
        { stt: '8.4', code: 'phunCo4', name: 'Phun Lần 4', unit: 'Ha', valKey: 'phunCo4', dateKey: 'phunCo4_d', defaultRate: 70000, autoPlanFromArea: true, defaultMonthPlanD1: 50.19 }
      ]
    },
    {
      stt: '9', name: 'Làm cỏ thủ công', unit: 'Ha',
      children: [
        { stt: '9.1', code: 'lamCo1', name: 'Làm cỏ Lần 1', unit: 'Ha', valKey: 'lamCo1', dateKey: 'lamCo1_d', defaultRate: 0, autoPlanFromArea: true },
        { stt: '9.2', code: 'lamCo2', name: 'Làm cỏ Lần 2', unit: 'Ha', valKey: 'lamCo2', dateKey: 'lamCo2_d', defaultRate: 198000, autoPlanFromArea: true, defaultMonthPlanD1: 16.4 },
        { stt: '9.3', code: 'lamCo3', name: 'Làm cỏ Lần 3', unit: 'Ha', valKey: 'lamCo3', dateKey: 'lamCo3_d', defaultRate: 0, autoPlanFromArea: true }
      ]
    },
    {
      stt: '10', name: 'Bón phân', unit: 'Ha',
      children: [
        { stt: '10.1', code: 'bonPhan1', name: 'Bón phân Lần 1', unit: 'Ha', valKey: 'bonPhan1', dateKey: 'bonPhan1_d', defaultRate: 0, autoPlanFromArea: true },
        { stt: '10.2', code: 'bonPhan2', name: 'Bón phân Lần 2', unit: 'Ha', valKey: 'bonPhan2', dateKey: 'bonPhan2_d', defaultRate: 0, autoPlanFromArea: true }
      ]
    },
    {
      stt: '11', name: 'Phun thuốc diệt cỏ bọc biên', unit: 'Ha',
      children: [
        { stt: '11.1', code: 'bocBien1', name: 'Phun bọc biên Lần 1', unit: 'Ha', valKey: 'bocBien1', dateKey: 'bocBien1_d', defaultRate: 0 },
        { stt: '11.2', code: 'bocBien2', name: 'Phun bọc biên Lần 2', unit: 'Ha', valKey: 'bocBien2', dateKey: 'bocBien2_d', defaultRate: 55000 },
        { stt: '11.3', code: 'bocBien3', name: 'Phun bọc biên Lần 3', unit: 'Ha', valKey: 'bocBien3', dateKey: 'bocBien3_d', defaultRate: 0 }
      ]
    },
    {
      stt: '12', name: 'Phát dây leo', unit: 'Ha',
      children: [
        { stt: '12.1', code: 'phatDay1', name: 'Phát Lần 1', unit: 'Ha', valKey: 'phatDay1', dateKey: 'phatDay1_d', defaultRate: 66000 },
        { stt: '12.2', code: 'phatDay2', name: 'Phát Lần 2', unit: 'Ha', valKey: 'phatDay2', dateKey: 'phatDay2_d', defaultRate: 0 }
      ]
    },
    {
      stt: '13', name: 'Thu hoạch mì', unit: 'Tấn',
      children: [
        { stt: '13.1', code: 'thuHoachSL', name: 'Sản lượng', unit: 'Tấn', valKey: 'thuHoachSL', dateKey: 'thuHoach_d', defaultRate: 0 }
      ]
    }
  ];

  function getDefaultAcceptanceConfig() {
    return {
      cumStart: '2025-10-01',
      cumEnd: '2026-10-31',
      periodStart: '2026-11-01',
      periodEnd: '2026-12-31',
      reportMonthLabel: '11 - 12',
      onlyActive: false,
      includeUndatedInCum: true,
      overrides: {}, // key: `${teamScope}__${code}` => { khNam, khThang, dinhMuc, nhienLieu, ghiChu }
      signers: {
        doiTruong: '',
        qlkt: 'Nguyễn Lập Trường',
        tcld: '',
        qldtxd: '',
        tckt: '',
        giamDoc: ''
      }
    };
  }

  class CassavaReportController {
    constructor() {
      // Tab chính: 'overview' (Tổng quan & Nghiệm thu) | 'summer' (Chi tiết Vụ Hè Thu) | 'harvest' (Thu hoạch chuyến xe) | 'changes' (Theo dõi thay đổi)
      this.activeMainTab = 'overview';
      this.activeStageGroup = 'summary';
      this.showLotSubtotals = true;
      this.parcelSearch = '';
      this.parcelStatusFilter = 'ALL'; // 'ALL' | 'FLOODED' | 'HARVESTED' | 'UNHARVESTED'
      this.changeSearch = '';
      this.acceptanceSearch = '';
      this.acceptanceSelectedGroups = new Set(); // Rỗng = hiện tất cả 13 hạng mục; có giá trị (VD: '8','10') = chỉ hiện các mục đã chọn

      this.rows = this.loadRows();
      this.parcels = this.loadParcels();
      this.acceptanceCfg = this.loadAcceptanceCfg();
      this.changeLogs = this.loadChangeLogs();
      this.syncHarvestTripsToParcels();
      this.gsheetUrl = localStorage.getItem(GSHEET_URL_KEY) || window.CASSAVA_DEFAULT_GSHEET_URL || 'https://docs.google.com/spreadsheets/d/1HlXpaIAE4QJ17EGI3kMSdYI5P8LxO2D3cQiC67Pk0nc/edit?gid=81708809#gid=81708809';

      // Trạng thái Đồng bộ Thông minh, Hộp chờ đối soát Google Sheet & Đánh dấu vị trí ô mới
      this.appliedGsheetEventIds = this.loadAppliedGsheetEventIds();
      this.pendingLiveEvents = [];
      this.pendingFullSnapshot = null;
      this.recentCellHighlights = new Map(); // key: `${team}||${lo}||${thua}||${fieldKey}` => { user, changedAt, oldVal, newVal }
      this.recentParcelHighlights = new Map(); // key: `${team}||${lo}||${thua}` => count
      this.focusedCellTarget = null; // { team, lo, thua, fieldKey }
      this.autoPollUrlEnabled = localStorage.getItem(AUTO_POLL_GSHEET_KEY) === '1';
      this._autoPollTimer = null;
      this._liveInboxUnsub = null;
      this._fullSnapshotUnsub = null;

      this.filterTeam = 'ALL';
      this.imageMode = 'detail';
      this.mountedContainers = new Map();
      this.cloudLoaded = false;

      if (window.syncManager && typeof window.syncManager.subscribe === 'function') {
        window.syncManager.subscribe((type) => {
          if (type === 'firebase_initialized') {
            this.loadFromCloudIfNeeded();
            this.startRealtimeGsheetInboxListener();
          }
        });
      }
      if (this.autoPollUrlEnabled) {
        this.startAutoUrlPolling();
      }
    }

    loadAppliedGsheetEventIds() {
      try {
        const raw = localStorage.getItem(APPLIED_GSHEET_EVENTS_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) return new Set(arr);
        }
      } catch (e) {}
      return new Set();
    }

    saveAppliedGsheetEventIds() {
      try {
        const arr = Array.from(this.appliedGsheetEventIds).slice(-600);
        localStorage.setItem(APPLIED_GSHEET_EVENTS_KEY, JSON.stringify(arr));
      } catch (e) {}
    }

    parcelKey(team, lo, thua) {
      return `${String(team || '').trim()}||${String(lo || '').trim()}||${String(thua || '').trim()}`;
    }

    markCellRecentlyUpdated(team, lo, thua, fieldKey, meta = {}) {
      const pKey = this.parcelKey(team, lo, thua);
      const cKey = `${pKey}||${fieldKey}`;
      this.recentCellHighlights.set(cKey, {
        user: meta.user || '',
        changedAt: meta.changedAt || this.nowDateTimeVN(),
        oldVal: meta.oldVal ?? '',
        newVal: meta.newVal ?? ''
      });
      this.recentParcelHighlights.set(pKey, (this.recentParcelHighlights.get(pKey) || 0) + 1);
    }

    // Lắng nghe Realtime (0 giây độ trễ) từ cầu nối Google Apps Script đẩy lên Firestore
    startRealtimeGsheetInboxListener() {
      if (this._liveInboxUnsub) return;
      if (!window.syncManager || !window.syncManager.isInitialized || !window.syncManager.db) return;
      const col = window.syncManager.db.collection('cassava_harvest_2026');
      if (typeof col.doc('gsheet_live_inbox').onSnapshot !== 'function') return;

      try {
        this._liveInboxUnsub = col.doc('gsheet_live_inbox').onSnapshot((docSnap) => {
          if (!docSnap || !docSnap.exists) return;
          const data = docSnap.data() || {};
          let events = [];
          if (typeof data.eventsJson === 'string' && data.eventsJson) {
            try { events = JSON.parse(data.eventsJson); } catch (e) {}
          } else if (Array.isArray(data.events)) {
            events = data.events;
          }
          if (!Array.isArray(events)) return;

          // Chỉ giữ lại các sự kiện chưa từng duyệt/bỏ qua và thực sự khác với giá trị hiện tại trên App
          const fresh = events.filter(ev => {
            if (!ev || !ev.id || this.appliedGsheetEventIds.has(ev.id)) return false;
            const matched = this.parcels.find(p =>
              p.team === ev.team &&
              String(p.lo).trim() === String(ev.lo).trim() &&
              String(p.thua).trim() === String(ev.thua).trim()
            );
            if (!matched) return true;
            const curVal = matched[ev.fieldKey] === undefined || matched[ev.fieldKey] === null ? '' : String(matched[ev.fieldKey]);
            const nextVal = ev.newVal === undefined || ev.newVal === null ? '' : String(ev.newVal);
            return curVal !== nextVal;
          });

          const prevLen = this.pendingLiveEvents.length;
          this.pendingLiveEvents = fresh;
          if (fresh.length !== prevLen) {
            this.refreshAllMounted();
            if (fresh.length > prevLen && fresh[0]) {
              this.notify(`Google Sheet vừa có ${fresh.length} cập nhật mới từ ${fresh[0].user || 'Google Sheet'}! Bấm thanh thông báo để kiểm tra & duyệt.`, 'info');
            }
          }
        }, () => {});

        this._fullSnapshotUnsub = col.doc('gsheet_full_snapshot').onSnapshot((docSnap) => {
          if (!docSnap || !docSnap.exists) return;
          const data = docSnap.data() || {};
          const pushedAt = String(data.pushedAt || '');
          const lastSeen = localStorage.getItem(LAST_SYNCED_SNAPSHOT_TS_KEY) || '';
          if (!pushedAt || pushedAt <= lastSeen || !data.parcelsJson) return;
          try {
            const incomingParcels = JSON.parse(data.parcelsJson);
            if (Array.isArray(incomingParcels) && incomingParcels.length > 0) {
              const diffs = this.computeParcelsDiff(incomingParcels, true, 'ADMIN', data.pushedBy || 'Google Sheet');
              if (diffs.totalChanges > 0) {
                this.pendingFullSnapshot = {
                  incomingParcels,
                  pushedBy: data.pushedBy || 'Google Sheet',
                  pushedAt
                };
                this.refreshAllMounted();
                this.notify(`Phát hiện bản đẩy toàn bộ (${diffs.totalChanges} ô thay đổi) từ ${data.pushedBy || 'Google Sheet'}!`, 'info');
              } else {
                localStorage.setItem(LAST_SYNCED_SNAPSHOT_TS_KEY, pushedAt);
              }
            }
          } catch (e) {}
        }, () => {});
      } catch (err) {
        console.warn('Không thể mở kênh Realtime Inbox Google Sheet:', err);
      }
    }

    startAutoUrlPolling() {
      this.stopAutoUrlPolling();
      if (!this.autoPollUrlEnabled) return;
      // Kiểm tra ngầm mỗi 3 phút khi bật chế độ Tự động kiểm tra Link công khai
      this._autoPollTimer = setInterval(() => {
        this.silentCheckPublicGsheetDiff();
      }, 180000);
    }

    stopAutoUrlPolling() {
      if (this._autoPollTimer) {
        clearInterval(this._autoPollTimer);
        this._autoPollTimer = null;
      }
    }

    async silentCheckPublicGsheetDiff() {
      if (!this.autoPollUrlEnabled || typeof XLSX === 'undefined' || typeof fetch === 'undefined') return;
      const m = String(this.gsheetUrl || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!m) return;
      try {
        const resp = await fetch(`https://docs.google.com/spreadsheets/d/${m[1]}/export?format=xlsx`);
        if (!resp.ok) return;
        const buf = await resp.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array', cellDates: false });
        const sName = (wb.SheetNames || []).find(n => /vụ\s*hè\s*thu|vu[_\s]*he[_\s]*thu|chi\s*tiết\s*vụ/i.test(n));
        if (!sName) return;
        const incoming = this.parseSummerWorksheet(wb.Sheets[sName]);
        const diffReport = this.computeParcelsDiff(incoming, true, 'ADMIN', 'Tự động quét Link Google Sheet');
        if (diffReport.totalChanges > 0) {
          this.pendingFullSnapshot = {
            incomingParcels: incoming,
            pushedBy: 'Link Google Sheet (Tự động phát hiện)',
            pushedAt: new Date().toISOString()
          };
          this.refreshAllMounted();
        }
      } catch (e) {}
    }

    // ==================== STORAGE & FIRESTORE SYNC ====================
    loadRows() {
      try {
        const raw = localStorage.getItem(HARVEST_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {}
      return [];
    }

    saveRowsLocal() {
      try {
        localStorage.setItem(HARVEST_STORAGE_KEY, JSON.stringify(this.rows));
      } catch (e) {}
    }

    loadParcels() {
      try {
        localStorage.removeItem(LEGACY_PARCELS_STORAGE_KEY);
        const raw = localStorage.getItem(PARCELS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
      const seed = Array.isArray(window.CASSAVA_SUMMER_PARCELS_SEED) ? window.CASSAVA_SUMMER_PARCELS_SEED : [];
      return JSON.parse(JSON.stringify(seed));
    }

    saveParcelsLocal() {
      try {
        localStorage.setItem(PARCELS_STORAGE_KEY, JSON.stringify(this.parcels));
      } catch (e) {}
    }

    loadAcceptanceCfg() {
      const def = getDefaultAcceptanceConfig();
      try {
        localStorage.removeItem(LEGACY_ACCEPTANCE_STORAGE_KEY);
        const raw = localStorage.getItem(ACCEPTANCE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            ...def,
            ...parsed,
            overrides: { ...(def.overrides || {}), ...((parsed && parsed.overrides) || {}) },
            signers: { ...(def.signers || {}), ...((parsed && parsed.signers) || {}) }
          };
        }
      } catch (e) {}
      return def;
    }

    saveAcceptanceLocal() {
      try {
        localStorage.setItem(ACCEPTANCE_STORAGE_KEY, JSON.stringify(this.acceptanceCfg));
      } catch (e) {}
    }

    loadChangeLogs() {
      try {
        localStorage.removeItem(LEGACY_CHANGES_STORAGE_KEY);
        const raw = localStorage.getItem(CHANGES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return parsed.filter(l => !String(l && l.id || '').startsWith('CHG_SEED_'));
          }
        }
      } catch (e) {}
      return [];
    }

    saveChangeLogsLocal() {
      try {
        localStorage.setItem(CHANGES_STORAGE_KEY, JSON.stringify(this.changeLogs.slice(0, 600)));
      } catch (e) {}
    }

    compactParcel(p) {
      const clean = { id: p.id, team: p.team, lo: String(p.lo ?? '').trim(), thua: String(p.thua ?? '').trim() };
      if (p.sheetRow) clean.sheetRow = p.sheetRow;
      PARCEL_FIELDS.forEach(f => {
        if (f.type.startsWith('calc_')) return;
        const v = p[f.key];
        if (v !== '' && v !== null && v !== undefined) {
          clean[f.key] = v;
        }
      });
      return clean;
    }

    // Tự động đồng bộ 100% số liệu Thu Hoạch Chuyến Xe (Tab 3) -> Chi Tiết Vụ Hè Thu (Tab 2) & Tổng Quan/Nghiệm Thu (Tab 1)
    syncHarvestTripsToParcels() {
      if (!Array.isArray(this.rows) || this.rows.length === 0 || !Array.isArray(this.parcels) || this.parcels.length === 0) {
        return false;
      }
      const groupMap = new Map();
      this.rows.forEach(r => {
        const team = this.normalizeTeamName(r.team, '');
        const lo = String(r.lo || '').trim();
        const thua = String(r.thua || '').trim();
        const sl = parseFloat(String(r.sanLuong || '').replace(/,/g, '')) || 0;
        const dt = this.normalizeDateValue(r.ngayThuHoach);
        if (!team || !lo) return;
        const key = this.parcelKey(team, lo, thua);
        if (!groupMap.has(key)) groupMap.set(key, { totalSL: 0, minDate: '' });
        const g = groupMap.get(key);
        g.totalSL = Math.round((g.totalSL + sl) * 100) / 100;
        if (dt && (!g.minDate || dt < g.minDate)) g.minDate = dt;
      });

      let modified = false;
      this.parcels.forEach(p => {
        const key = this.parcelKey(p.team, p.lo, p.thua);
        const g = groupMap.get(key);
        if (!g) return;
        const curSL = parseFloat(p.thuHoachSL) || 0;
        if (Math.abs(curSL - g.totalSL) > 1e-6) {
          p.thuHoachSL = g.totalSL;
          modified = true;
        }
        if (g.minDate && p.thuHoach_d !== g.minDate) {
          p.thuHoach_d = g.minDate;
          modified = true;
        }
      });

      if (modified) this.saveParcelsLocal();
      return modified;
    }

    async syncToCloud() {
      this.saveRowsLocal();
      const parcelsChanged = this.syncHarvestTripsToParcels();
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        try {
          await window.syncManager.withTimeout(
            window.syncManager.db.collection('cassava_harvest_2026').doc('v2_main').set({
              rows: this.rows,
              updatedAt: new Date().toISOString()
            }),
            5000
          );
        } catch (e) {
          console.warn('Chưa đồng bộ được Thu Hoạch Mì lên Firebase:', e);
        }
      }
      if (parcelsChanged) {
        await this.syncParcelsToCloud();
      }
    }

    async syncParcelsToCloud(targetTeam = null) {
      this.parcels = this.parcels.map(p => this.compactParcel(p));
      this.saveParcelsLocal();
      this.saveAcceptanceLocal();
      this.saveChangeLogsLocal();

      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        const col = window.syncManager.db.collection('cassava_harvest_2026');
        const now = new Date().toISOString();
        const teamMap = { 'Đội 01': 'summer_d1', 'Đội 02': 'summer_d2', 'Đội 03': 'summer_d3' };
        const teamsToSync = targetTeam && teamMap[targetTeam] ? [targetTeam] : TEAMS;
        try {
          const writes = teamsToSync.map(t =>
            col.doc(teamMap[t]).set({
              team: t,
              parcels: this.parcels.filter(p => p.team === t),
              updatedAt: now
            })
          );
          writes.push(col.doc('acceptance_v1').set({ config: this.acceptanceCfg, updatedAt: now }));
          writes.push(col.doc('changes_v1').set({ logs: this.changeLogs.slice(0, 400), updatedAt: now }));
          await window.syncManager.withTimeout(Promise.all(writes), 6000);
        } catch (e) {
          console.warn('Chưa đồng bộ được dữ liệu Quản Lý Mì lên Firebase, đã lưu cục bộ:', e);
        }
      }
    }

    async loadFromCloudIfNeeded() {
      if (this.cloudLoaded) return;
      if (!window.syncManager || !window.syncManager.isOnline || !window.syncManager.isInitialized || !window.syncManager.db) {
        return;
      }
      try {
        const col = window.syncManager.db.collection('cassava_harvest_2026');
        const [docHarvest, d1, d2, d3, docAcc, docChg] = await window.syncManager.withTimeout(
          Promise.all([
            col.doc('v2_main').get(),
            col.doc('summer_d1').get(),
            col.doc('summer_d2').get(),
            col.doc('summer_d3').get(),
            col.doc('acceptance_v1').get(),
            col.doc('changes_v1').get()
          ]),
          5500
        );
        this.cloudLoaded = true;
        let changed = false;

        if (docHarvest && docHarvest.exists) {
          const data = docHarvest.data();
          if (Array.isArray(data.rows)) {
            this.rows = data.rows;
            this.saveRowsLocal();
            changed = true;
          }
        }

        const hasCloudParcels = (d1 && d1.exists) || (d2 && d2.exists) || (d3 && d3.exists);
        if (hasCloudParcels) {
          const seed = Array.isArray(window.CASSAVA_SUMMER_PARCELS_SEED) ? window.CASSAVA_SUMMER_PARCELS_SEED : [];
          const pickTeam = (docSnap, teamName) => {
            if (docSnap && docSnap.exists && Array.isArray(docSnap.data().parcels)) {
              return docSnap.data().parcels;
            }
            return seed.filter(p => p.team === teamName);
          };
          this.parcels = [
            ...pickTeam(d1, 'Đội 01'),
            ...pickTeam(d2, 'Đội 02'),
            ...pickTeam(d3, 'Đội 03')
          ];
          this.saveParcelsLocal();
          changed = true;
        }

        if (docAcc && docAcc.exists && docAcc.data().config) {
          const def = getDefaultAcceptanceConfig();
          const cfg = docAcc.data().config;
          this.acceptanceCfg = {
            ...def,
            ...cfg,
            overrides: { ...def.overrides, ...(cfg.overrides || {}) },
            signers: { ...def.signers, ...(cfg.signers || {}) }
          };
          this.saveAcceptanceLocal();
          changed = true;
        }

        if (docChg && docChg.exists && Array.isArray(docChg.data().logs)) {
          const cleanCloudLogs = docChg.data().logs.filter(l => !String(l && l.id || '').startsWith('CHG_SEED_'));
          this.changeLogs = cleanCloudLogs;
          this.saveChangeLogsLocal();
          changed = true;
        }

        if (this.syncHarvestTripsToParcels()) {
          changed = true;
        }

        this.startRealtimeGsheetInboxListener();
        if (changed) this.refreshAllMounted();
      } catch (e) {}
    }

    // ==================== HELPERS & CALCULATIONS ====================
    calcAmount(sanLuong, donGia) {
      const qty = parseFloat(sanLuong) || 0;
      const price = parseFloat(donGia) || 0;
      if (qty <= 0 || price <= 0) return 0;
      return Math.round(qty * price);
    }

    calcParcelEmptyArea(p) {
      const diff = (parseFloat(p.dtUi) || 0) - (parseFloat(p.dtTrong) || 0);
      return Math.abs(diff) < 1e-6 ? 0 : Math.round(diff * 100) / 100;
    }

    calcParcelYield(p) {
      const sl = parseFloat(p.thuHoachSL) || 0;
      const dt = parseFloat(p.dtTrong) || 0;
      if (sl <= 0 || dt <= 0) return 0;
      return Math.round((sl / dt) * 100) / 100;
    }

    getFieldValue(p, fieldDef) {
      if (fieldDef.type === 'calc_empty') return this.calcParcelEmptyArea(p);
      if (fieldDef.type === 'calc_yield') return this.calcParcelYield(p);
      return p[fieldDef.key];
    }

    fmtNum(val, decimals = 2) {
      const n = parseFloat(val);
      if (!isFinite(n) || Math.abs(n) < 1e-9) return '-';
      return n.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
      });
    }

    fmtInt(val) {
      const n = parseFloat(val);
      if (!isFinite(n) || Math.abs(n) < 1e-9) return '-';
      return Math.round(n).toLocaleString('en-US');
    }

    fmtInputInt(val) {
      const n = this.parseNumberInput(val);
      if (n === '' || n === 0) return '';
      return Math.round(n).toLocaleString('en-US');
    }

    fmtDateVN(isoDate) {
      if (!isoDate) return '';
      const parts = String(isoDate).split('-');
      if (parts.length !== 3) return isoDate;
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    nowDateTimeVN() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }

    currentActorName() {
      if (window.app && window.app.currentUser) {
        return window.app.currentUser.fullName || window.app.currentUser.team || 'Người dùng App';
      }
      return 'Quản trị viên';
    }

    recordParcelChange(parcel, fieldDef, oldVal, newVal, customActor = '', customChangedAt = '') {
      const sOld = oldVal === undefined || oldVal === null ? '' : String(oldVal);
      const sNew = newVal === undefined || newVal === null ? '' : String(newVal);
      if (sOld === sNew) return;

      let diffStr = '-';
      if (fieldDef.type === 'num') {
        const n1 = parseFloat(oldVal) || 0;
        const n2 = parseFloat(newVal) || 0;
        const delta = Math.round((n2 - n1) * 100) / 100;
        diffStr = delta > 0 ? `+${delta}` : String(delta);
      }

      const dispOld = fieldDef.type === 'date' ? this.fmtDateVN(sOld) : sOld;
      const dispNew = fieldDef.type === 'date' ? this.fmtDateVN(sNew) : sNew;
      const rowNum = parcel.sheetRow || '';
      const actor = customActor || this.currentActorName();
      const when = customChangedAt || this.nowDateTimeVN();

      this.markCellRecentlyUpdated(parcel.team, parcel.lo, parcel.thua, fieldDef.key, {
        user: actor,
        changedAt: when,
        oldVal: dispOld,
        newVal: dispNew
      });

      this.changeLogs.unshift({
        id: 'CHG_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        coord: rowNum ? `${fieldDef.coord}${rowNum}` : fieldDef.coord,
        rowNo: rowNum,
        team: parcel.team,
        lo: parcel.lo,
        thua: parcel.thua,
        fieldKey: fieldDef.key,
        stageGroup: fieldDef.group,
        task: `${fieldDef.groupTitle} - ${fieldDef.label}`,
        oldVal: dispOld,
        newVal: dispNew,
        diff: diffStr,
        changedAt: when,
        user: actor
      });
    }

    jumpToParcelCell(team, lo, thua, fieldKey, containerId) {
      let fDef = PARCEL_FIELDS.find(f => f.key === fieldKey);
      if (!fDef && fieldKey) {
        // Thử suy ra từ tọa độ chữ cái đầu (VD: AV12 -> AV)
        const coordLetters = String(fieldKey).replace(/[0-9]/g, '').toUpperCase();
        fDef = PARCEL_FIELDS.find(f => f.coord === coordLetters);
      }
      this.activeMainTab = 'summer';
      this.activeStageGroup = fDef ? fDef.group : 'summary';
      this.parcelSearch = String(lo || '').trim();
      this.parcelStatusFilter = 'ALL';
      if (team && this.filterTeam !== 'ALL' && this.filterTeam !== team) {
        this.filterTeam = team;
      }
      this.focusedCellTarget = {
        team: String(team || '').trim(),
        lo: String(lo || '').trim(),
        thua: String(thua || '').trim(),
        fieldKey: fDef ? fDef.key : ''
      };
      this.render(containerId);
      setTimeout(() => {
        const container = document.getElementById(containerId);
        if (!container) return;
        const targetEl = container.querySelector('[data-cassava-focused="1"]');
        if (targetEl && typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
          const inp = targetEl.querySelector('input');
          if (inp && typeof inp.focus === 'function') inp.focus();
        }
      }, 80);
    }

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    notify(msg, type = 'info') {
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast(msg, type);
      }
    }

    getEffectiveTeamScope(canViewAll, userTeam) {
      if (!canViewAll) return userTeam;
      return this.filterTeam || 'ALL';
    }

    getScopedParcels(canViewAll, userTeam) {
      const scope = this.getEffectiveTeamScope(canViewAll, userTeam);
      return this.parcels
        .map((p, idx) => ({ ...p, _idx: idx }))
        .filter(p => scope === 'ALL' || p.team === scope);
    }

    getFilteredParcels(canViewAll, userTeam) {
      const list = this.getScopedParcels(canViewAll, userTeam);
      const q = String(this.parcelSearch || '').trim().toLowerCase();
      return list.filter(p => {
        if (this.parcelStatusFilter === 'RECENT_UPDATED') {
          if (!this.recentParcelHighlights.has(this.parcelKey(p.team, p.lo, p.thua))) return false;
        }
        if (this.parcelStatusFilter === 'FLOODED' && !(parseFloat(p.ngapUng) > 0)) return false;
        if (this.parcelStatusFilter === 'HARVESTED' && !(parseFloat(p.thuHoachSL) > 0)) return false;
        if (this.parcelStatusFilter === 'UNHARVESTED' && (parseFloat(p.thuHoachSL) > 0)) return false;
        if (!q) return true;
        const hay = `${p.team || ''} ${p.lo || ''} ${p.thua || ''} ${p.giong || ''} ${p.bonPhan1_loai || ''} ${p.bonPhan2_loai || ''} ${p.phunCo1_loai || ''} ${p.phunCo2_loai || ''}`.toLowerCase();
        return hay.includes(q);
      });
    }

    // Tính toán bảng Tổng Nghiệm Thu Tháng (tương đương công thức SUMIFS & SUBTOTAL trên Sheet 2)
    computeAcceptanceData(teamScope) {
      const cfg = this.acceptanceCfg;
      const parcels = this.parcels.filter(p => teamScope === 'ALL' || p.team === teamScope);
      const plantedArea = parcels.reduce((s, p) => s + (parseFloat(p.dtTrong) || 0), 0);
      const d1Factor = teamScope === 'Đội 01' ? 1 : (teamScope === 'ALL' ? 1 : 0);

      const groups = ACCEPTANCE_TREE.map(parent => {
        const children = parent.children.map(child => {
          const ovKey = `${teamScope}__${child.code}`;
          const ov = (cfg.overrides && cfg.overrides[ovKey]) || {};
          const defaultKhNam = child.autoPlanFromArea ? Math.round(plantedArea * 100) / 100 : 0;
          const defaultKhThang = child.defaultMonthPlanD1 ? Math.round(child.defaultMonthPlanD1 * d1Factor * 100) / 100 : 0;

          const khNam = ov.khNam !== undefined && ov.khNam !== '' ? (parseFloat(ov.khNam) || 0) : defaultKhNam;
          const khThang = ov.khThang !== undefined && ov.khThang !== '' ? (parseFloat(ov.khThang) || 0) : defaultKhThang;
          const dinhMuc = ov.dinhMuc !== undefined && ov.dinhMuc !== '' ? (parseFloat(ov.dinhMuc) || 0) : (child.defaultRate || 0);
          const nhienLieu = ov.nhienLieu !== undefined && ov.nhienLieu !== '' ? (parseFloat(ov.nhienLieu) || 0) : 0;
          const ghiChu = ov.ghiChu || '';

          let cumQty = 0;
          let periodQty = 0;
          let totalAllTime = 0;

          parcels.forEach(p => {
            const val = parseFloat(p[child.valKey]) || 0;
            if (val <= 0) return;
            totalAllTime += val;
            const dt = p[child.dateKey] || '';
            if (dt) {
              const inPeriod = (!cfg.periodStart || dt >= cfg.periodStart) && (!cfg.periodEnd || dt <= cfg.periodEnd);
              const inCum = (!cfg.cumStart || dt >= cfg.cumStart) && (!cfg.cumEnd || dt <= cfg.cumEnd);
              // Ưu tiên tính vào Thực hiện trong kỳ để tuyệt đối không bị cộng trùng 2 lần vào cả Lũy kế lẫn Kỳ
              if (inPeriod) {
                periodQty += val;
              } else if (inCum) {
                cumQty += val;
              }
            } else if (cfg.includeUndatedInCum) {
              cumQty += val;
            }
          });

          cumQty = Math.round(cumQty * 100) / 100;
          periodQty = Math.round(periodQty * 100) / 100;
          totalAllTime = Math.round(totalAllTime * 100) / 100;
          const thanhTien = Math.round(periodQty * dinhMuc);
          const pct = khNam > 0 && periodQty > 0 ? (periodQty / khNam) * 100 : 0;

          return {
            isParent: false,
            stt: child.stt,
            code: child.code,
            name: child.name,
            unit: child.unit,
            khNam,
            cumQty,
            totalAllTime,
            khThang,
            periodQty,
            dinhMuc,
            thanhTien,
            nhienLieu,
            pct,
            ghiChu,
            isOk: periodQty > 0
          };
        });

        const sumField = (k) => Math.round(children.reduce((s, c) => s + (c[k] || 0), 0) * 100) / 100;
        const pKhNam = sumField('khNam');
        const pPeriod = sumField('periodQty');
        const pCum = sumField('cumQty');
        const pAllTime = sumField('totalAllTime');
        const pThanhTien = Math.round(children.reduce((s, c) => s + (c.thanhTien || 0), 0));
        const pPct = pKhNam > 0 && pPeriod > 0 ? (pPeriod / pKhNam) * 100 : 0;

        return {
          parentRow: {
            isParent: true,
            stt: parent.stt,
            name: parent.name,
            unit: parent.unit,
            khNam: pKhNam,
            cumQty: pCum,
            totalAllTime: pAllTime,
            khThang: sumField('khThang'),
            periodQty: pPeriod,
            dinhMuc: 0,
            thanhTien: pThanhTien,
            nhienLieu: sumField('nhienLieu'),
            pct: pPct,
            ghiChu: '',
            isOk: pPeriod > 0
          },
          children
        };
      });

      // Tách rõ đơn vị Ha (hạng mục 1..12) và Tấn (hạng mục 13 Thu hoạch mì) để không cộng gộp sai đơn vị
      const haGroups = groups.filter(g => g.parentRow.unit !== 'Tấn');
      const tonGroups = groups.filter(g => g.parentRow.unit === 'Tấn');
      const grandTotal = {
        khNam: Math.round(haGroups.reduce((s, g) => s + g.parentRow.khNam, 0) * 100) / 100,
        cumQty: Math.round(haGroups.reduce((s, g) => s + g.parentRow.cumQty, 0) * 100) / 100,
        totalAllTime: Math.round(haGroups.reduce((s, g) => s + g.parentRow.totalAllTime, 0) * 100) / 100,
        khThang: Math.round(haGroups.reduce((s, g) => s + g.parentRow.khThang, 0) * 100) / 100,
        periodQty: Math.round(haGroups.reduce((s, g) => s + g.parentRow.periodQty, 0) * 100) / 100,
        harvestCumTons: Math.round(tonGroups.reduce((s, g) => s + g.parentRow.cumQty, 0) * 100) / 100,
        harvestPeriodTons: Math.round(tonGroups.reduce((s, g) => s + g.parentRow.periodQty, 0) * 100) / 100,
        harvestTotalTons: Math.round(tonGroups.reduce((s, g) => s + g.parentRow.totalAllTime, 0) * 100) / 100,
        thanhTien: Math.round(groups.reduce((s, g) => s + g.parentRow.thanhTien, 0)),
        nhienLieu: Math.round(groups.reduce((s, g) => s + g.parentRow.nhienLieu, 0) * 100) / 100
      };
      grandTotal.pct = grandTotal.khNam > 0 && grandTotal.periodQty > 0
        ? (grandTotal.periodQty / grandTotal.khNam) * 100
        : 0;

      return { groups, grandTotal, plantedArea, parcelCount: parcels.length };
    }

    // Lọc các hạng mục công việc trong Bảng Tổng Nghiệm Thu Tháng theo mục đã chọn + ô tìm kiếm + cờ "OK"
    getFilteredAcceptanceView(acc) {
      const cfg = this.acceptanceCfg;
      const hasGroupFilter = this.acceptanceSelectedGroups && this.acceptanceSelectedGroups.size > 0;
      const q = String(this.acceptanceSearch || '').trim().toLowerCase();
      const isFiltered = hasGroupFilter || !!q || !!cfg.onlyActive;

      const visibleGroups = [];
      (acc.groups || []).forEach(g => {
        const p = g.parentRow;
        if (hasGroupFilter && !this.acceptanceSelectedGroups.has(String(p.stt))) return;
        if (cfg.onlyActive && !p.isOk) return;

        let matchedChildren = g.children.filter(c => !(cfg.onlyActive && !c.isOk));
        if (q) {
          const parentHay = `${p.stt} ${p.name}`.toLowerCase();
          if (!parentHay.includes(q)) {
            matchedChildren = matchedChildren.filter(c => `${c.stt} ${c.name} ${c.ghiChu || ''}`.toLowerCase().includes(q));
            if (matchedChildren.length === 0) return;
          }
        }

        // Nếu đang tìm kiếm con cụ thể (VD: "Lần 2"), tính lại dòng tổng nhóm cha đúng theo các con đang hiển thị
        const sumC = (k) => Math.round(matchedChildren.reduce((s, c) => s + (c[k] || 0), 0) * 100) / 100;
        const pKhNam = q ? sumC('khNam') : p.khNam;
        const pPeriod = q ? sumC('periodQty') : p.periodQty;
        const pThanhTien = q ? Math.round(matchedChildren.reduce((s, c) => s + (c.thanhTien || 0), 0)) : p.thanhTien;
        const pPct = pKhNam > 0 && pPeriod > 0 ? (pPeriod / pKhNam) * 100 : 0;

        visibleGroups.push({
          parentRow: q ? {
            ...p,
            khNam: pKhNam,
            cumQty: sumC('cumQty'),
            totalAllTime: sumC('totalAllTime'),
            khThang: sumC('khThang'),
            periodQty: pPeriod,
            thanhTien: pThanhTien,
            nhienLieu: sumC('nhienLieu'),
            pct: pPct,
            isOk: pPeriod > 0
          } : p,
          children: matchedChildren
        });
      });

      const haGroups = visibleGroups.filter(g => g.parentRow.unit !== 'Tấn');
      const tonGroups = visibleGroups.filter(g => g.parentRow.unit === 'Tấn');
      const onlyTonsVisible = haGroups.length === 0 && tonGroups.length > 0;
      const qtySource = onlyTonsVisible ? tonGroups : haGroups;

      const visibleTotals = {
        unitLabel: onlyTonsVisible ? 'Tấn' : 'Ha',
        khNam: Math.round(qtySource.reduce((s, g) => s + g.parentRow.khNam, 0) * 100) / 100,
        cumQty: Math.round(qtySource.reduce((s, g) => s + g.parentRow.cumQty, 0) * 100) / 100,
        khThang: Math.round(qtySource.reduce((s, g) => s + g.parentRow.khThang, 0) * 100) / 100,
        periodQty: Math.round(qtySource.reduce((s, g) => s + g.parentRow.periodQty, 0) * 100) / 100,
        thanhTien: Math.round(visibleGroups.reduce((s, g) => s + g.parentRow.thanhTien, 0)),
        nhienLieu: Math.round(visibleGroups.reduce((s, g) => s + g.parentRow.nhienLieu, 0) * 100) / 100
      };
      visibleTotals.pct = visibleTotals.khNam > 0 && visibleTotals.periodQty > 0
        ? (visibleTotals.periodQty / visibleTotals.khNam) * 100
        : 0;

      return { visibleGroups, visibleTotals, isFiltered, hasGroupFilter };
    }

    // ==================== MOUNT & MAIN SHELL RENDER ====================
    mount(containerId, context = {}) {
      const isAdmin = context.mode === 'admin' || context.team === 'ADMIN';
      const readOnly = !!context.readOnly;
      const viewAllTeams = !!(isAdmin || context.viewAllTeams);
      const userTeam = viewAllTeams ? 'ADMIN' : (context.team || 'Đội 02');
      this.mountedContainers.set(containerId, { isAdmin, readOnly, viewAllTeams, userTeam });
      this.render(containerId);
      this.loadFromCloudIfNeeded();
    }

    refreshAllMounted() {
      this.mountedContainers.forEach((_, cid) => {
        if (document.getElementById(cid)) {
          this.render(cid);
        }
      });
    }

    getTeamRank(team) {
      const s = String(team || '').trim();
      const m = s.match(/(\d+)/);
      if (m) return parseInt(m[1], 10);
      const idx = TEAMS.indexOf(s);
      return idx !== -1 ? idx + 1 : 999;
    }

    getVisibleRows(isAdmin, userTeam) {
      let list;
      if (isAdmin) {
        list = this.filterTeam === 'ALL'
          ? this.rows.map((r, i) => ({ ...r, _idx: i }))
          : this.rows.map((r, i) => ({ ...r, _idx: i })).filter(r => r.team === this.filterTeam);
      } else {
        list = this.rows.map((r, i) => ({ ...r, _idx: i })).filter(r => r.team === userTeam);
      }
      // Sắp xếp cố định theo thứ tự Đội 01 -> Đội 02 -> Đội 03 từ trên xuống (giữ nguyên thứ tự nhập trong cùng Đội)
      return list.sort((a, b) => {
        const ra = this.getTeamRank(a.team);
        const rb = this.getTeamRank(b.team);
        if (ra !== rb) return ra - rb;
        return a._idx - b._idx;
      });
    }

    isUnfinishedNote(text) {
      const raw = String(text || '').trim();
      if (!raw) return false;
      const lower = raw.toLowerCase();
      const unfinishedPattern = /(^|[\s,.;:/()\-])(chưa|chua|không|khong|ko|đang|dang|còn|con|thiếu|thieu|chờ|cho|lỗi|loi|dở|chậm|cham|hủy|huy|trễ|tre|tạm|tam)(?=$|[\s,.;:/()\-])/i;
      if (unfinishedPattern.test(lower)) return true;
      const parts = lower
        .split(/[;,]+/)
        .map(p => p.replace(/^[.!\s]+|[.!\s]+$/g, ''))
        .filter(Boolean);
      if (parts.length === 0) return false;
      const donePattern = /^(đã\s+|da\s+)?(ok|xong|hoàn\s*thành|hoan\s*thanh|đạt|dat|đủ|du)$/i;
      return !parts.every(p => donePattern.test(p));
    }

    buildLotGroups(visible) {
      const groupMap = new Map();
      visible.forEach(r => {
        const qty = parseFloat(r.sanLuong) || 0;
        const amt = this.calcAmount(r.sanLuong, r.donGia);
        const loKey = String(r.lo || '').trim();
        const thuaKey = String(r.thua || '').trim();
        const key = `${r.team || ''}||${loKey}||${thuaKey}`;
        if (!groupMap.has(key)) {
          groupMap.set(key, {
            team: r.team || '',
            lo: loKey,
            thua: thuaKey,
            dienTich: parseFloat(r.dienTich) || 0,
            trips: 0,
            sanLuong: 0,
            thanhTien: 0,
            notesSet: new Set()
          });
        }
        const g = groupMap.get(key);
        const rowArea = parseFloat(r.dienTich) || 0;
        if (rowArea > 0 && g.dienTich === 0) g.dienTich = rowArea;
        g.trips += 1;
        g.sanLuong += qty;
        g.thanhTien += amt;
        const note = String(r.ghiChu || '').trim();
        if (note) g.notesSet.add(note);
      });
      return Array.from(groupMap.values())
        .map(g => ({
          team: g.team,
          lo: g.lo,
          thua: g.thua,
          dienTich: g.dienTich,
          trips: g.trips,
          sanLuong: g.sanLuong,
          thanhTien: g.thanhTien,
          ghiChu: Array.from(g.notesSet).join('; ')
        }))
        .sort((a, b) => {
          const ra = this.getTeamRank(a.team);
          const rb = this.getTeamRank(b.team);
          if (ra !== rb) return ra - rb;
          const loCmp = String(a.lo || '').localeCompare(String(b.lo || ''), 'vi', { numeric: true });
          if (loCmp !== 0) return loCmp;
          return String(a.thua || '').localeCompare(String(b.thua || ''), 'vi', { numeric: true });
        });
    }

    buildTeamTripTotals(visible, lotGroups) {
      const map = new Map();
      const ensure = (team) => {
        const key = String(team || '').trim() || 'Khác';
        if (!map.has(key)) {
          map.set(key, { team: key, trips: 0, sanLuong: 0, thanhTien: 0, dienTich: 0, lotCount: 0 });
        }
        return map.get(key);
      };
      visible.forEach(r => {
        const t = ensure(r.team);
        t.trips += 1;
        t.sanLuong += parseFloat(r.sanLuong) || 0;
        t.thanhTien += this.calcAmount(r.sanLuong, r.donGia);
      });
      (lotGroups || []).forEach(g => {
        const t = ensure(g.team);
        t.dienTich += parseFloat(g.dienTich) || 0;
        t.lotCount += 1;
      });
      return Array.from(map.values()).sort((a, b) => this.getTeamRank(a.team) - this.getTeamRank(b.team));
    }

    renderTeamKpiBreakdownHtml(teamTotals, mode) {
      if (!teamTotals || teamTotals.length === 0) return '';
      return teamTotals.map(t => {
        let valText = '';
        if (mode === 'qty') valText = `${this.fmtNum(t.sanLuong)} Tấn`;
        else if (mode === 'amount') valText = `${this.fmtInt(t.thanhTien)} Riel`;
        else valText = `${t.trips} chuyến`;
        return `<span class="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 whitespace-nowrap">${this.escapeHtml(t.team)}: <span>${valText}</span></span>`;
      }).join('<span class="text-red-300 select-none">•</span>');
    }

    renderLotSummaryRowsHtml(lotGroups) {
      if (!lotGroups || lotGroups.length === 0) {
        return `<tr><td colspan="8" class="p-4 text-center text-slate-400 italic">Chưa có dữ liệu chuyến xe.</td></tr>`;
      }
      const byTeam = new Map();
      lotGroups.forEach(g => {
        const key = String(g.team || '').trim() || 'Khác';
        if (!byTeam.has(key)) byTeam.set(key, []);
        byTeam.get(key).push(g);
      });
      const orderedTeams = Array.from(byTeam.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b));
      let html = '';
      orderedTeams.forEach(team => {
        const items = byTeam.get(team);
        let tArea = 0, tTrips = 0, tQty = 0;
        items.forEach(g => {
          const yld = g.dienTich > 0 ? (g.sanLuong / g.dienTich) : 0;
          const noteRed = this.isUnfinishedNote(g.ghiChu);
          tArea += g.dienTich || 0;
          tTrips += g.trips || 0;
          tQty += g.sanLuong || 0;
          html += `
            <tr class="border-b border-slate-100 hover:bg-slate-50 text-center">
              <td class="p-2 border-r border-slate-200 font-semibold text-slate-700">${this.escapeHtml(g.team || '-')}</td>
              <td class="p-2 border-r border-slate-200 font-bold text-slate-800">${this.escapeHtml(g.lo || '-')}</td>
              <td class="p-2 border-r border-slate-200 font-bold text-slate-800">${this.escapeHtml(g.thua || '-')}</td>
              <td class="p-2 border-r border-slate-200">${this.fmtNum(g.dienTich)}</td>
              <td class="p-2 border-r border-slate-200 text-slate-600">${g.trips}</td>
              <td class="p-2 border-r border-slate-200 font-extrabold text-emerald-700">${this.fmtNum(g.sanLuong)}</td>
              <td class="p-2 border-r border-slate-200 font-semibold text-sky-700">${this.fmtNum(yld)}</td>
              <td class="p-2 text-left ${noteRed ? 'text-red-600 font-semibold' : 'text-slate-900'}">${this.escapeHtml(g.ghiChu || '')}</td>
            </tr>
          `;
        });
        const tYld = tArea > 0 ? (tQty / tArea) : 0;
        html += `
          <tr class="bg-rose-50/70 font-extrabold text-red-600 border-b border-rose-200 text-center">
            <td colspan="3" class="p-2 border-r border-rose-200">Tổng ${this.escapeHtml(team)} (${items.length} lô/thửa)</td>
            <td class="p-2 border-r border-rose-200">${this.fmtNum(tArea)}</td>
            <td class="p-2 border-r border-rose-200">${tTrips}</td>
            <td class="p-2 border-r border-rose-200">${this.fmtNum(tQty)}</td>
            <td class="p-2 border-r border-rose-200">${this.fmtNum(tYld)}</td>
            <td class="p-2"></td>
          </tr>
        `;
      });
      return html;
    }

    render(containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;

      // Lưu vị trí cuộn của mọi bảng trước khi render lại để không bị nhảy về hàng đầu tiên
      const savedScrolls = [];
      container.querySelectorAll('.sticky-table-wrap').forEach((wrap, i) => {
        const key = wrap.getAttribute('data-scroll-key') || `idx_${i}`;
        savedScrolls.push({ key, top: wrap.scrollTop, left: wrap.scrollLeft });
      });

      const ctx = this.mountedContainers.get(containerId) || { isAdmin: false, readOnly: false, viewAllTeams: false, userTeam: 'Đội 02' };
      const { isAdmin, readOnly, viewAllTeams, userTeam } = ctx;
      const canViewAll = !!(viewAllTeams || isAdmin);
      const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
      const scopedParcels = this.getScopedParcels(canViewAll, userTeam);
      const scopedLogs = this.changeLogs.filter(l => teamScope === 'ALL' || l.team === teamScope);
      const visibleTrips = this.getVisibleRows(canViewAll, userTeam);

      const mainTabs = [
        { id: 'overview', label: 'Tổng Quan & Nghiệm Thu Tháng', badge: '13 khâu', icon: 'fa-chart-pie' },
        { id: 'summer', label: 'Chi Tiết Vụ Hè Thu (Lô / Thửa)', badge: `${scopedParcels.length} thửa`, icon: 'fa-table-list' },
        { id: 'harvest', label: 'Thu Hoạch Chuyến Xe', badge: `${visibleTrips.length}`, icon: 'fa-truck-ramp-box' },
        { id: 'changes', label: 'Theo Dõi Thay Đổi', badge: `${scopedLogs.length}`, icon: 'fa-clock-rotate-left' }
      ];

      let activeBodyHtml = '';
      if (this.activeMainTab === 'summer') {
        activeBodyHtml = this.renderSummerParcelsTab(canViewAll, readOnly, userTeam);
      } else if (this.activeMainTab === 'harvest') {
        activeBodyHtml = this.renderHarvestTripsTab(canViewAll, readOnly, userTeam);
      } else if (this.activeMainTab === 'changes') {
        activeBodyHtml = this.renderChangesTab(canViewAll, readOnly, userTeam);
      } else {
        activeBodyHtml = this.renderOverviewAndAcceptanceTab(canViewAll, readOnly, userTeam);
      }

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Header Tổng Phân Hệ Quản Lý Mì 2026 -->
          <div class="bg-white rounded-2xl shadow-sm border border-emerald-200/80 overflow-hidden">
            <div class="p-4 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white">
              <div class="flex items-center gap-3">
                <span class="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center text-xl shadow-inner shrink-0">
                  <i class="fa-solid fa-seedling"></i>
                </span>
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="font-extrabold text-sm sm:text-base uppercase tracking-wide">Quản Lý Vụ Mì 2026</h2>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                      ${teamScope === 'ALL' ? 'Toàn Công Ty • 3 Đội' : formatTeamLabel(teamScope)}
                    </span>
                    ${readOnly ? `
                      <span class="bg-amber-400/20 text-amber-200 border border-amber-300/40 text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <i class="fa-regular fa-eye"></i> Chỉ xem
                      </span>
                    ` : ''}
                  </div>
                  <p class="text-[11px] text-emerald-200/85 mt-0.5">
                    Canh tác Vụ Hè Thu (13 công đoạn) • Tổng nghiệm thu tháng • Thu hoạch chuyến xe • Đối soát biến động
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                ${canViewAll ? `
                  <select data-cassava-role="filter-team" aria-label="Chọn đội hiển thị"
                    class="bg-white/10 hover:bg-white/15 border border-emerald-400/30 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none cursor-pointer">
                    <option value="ALL" class="text-slate-800" ${this.filterTeam === 'ALL' ? 'selected' : ''}>Tất cả 3 Đội</option>
                    ${TEAMS.map(t => `<option value="${t}" class="text-slate-800" ${this.filterTeam === t ? 'selected' : ''}>${formatTeamLabel(t)}</option>`).join('')}
                  </select>
                ` : ''}

                ${!readOnly ? `
                  <button type="button" data-cassava-action="open-gsheet-sync"
                    class="relative bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                    <i class="fa-solid fa-cloud-arrow-down"></i>
                    <span>Đồng bộ Google Sheet / Import</span>
                    ${(this.pendingLiveEvents.length > 0 || this.pendingFullSnapshot) ? `
                      <span class="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse">
                        ${this.pendingLiveEvents.length || '!'}
                      </span>
                    ` : ''}
                  </button>
                  <button type="button" data-cassava-action="save-master"
                    class="bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                    <i class="fa-solid fa-floppy-disk"></i>
                    <span>Lưu Firebase</span>
                  </button>
                ` : ''}

                <button type="button" data-cassava-action="export-master-excel"
                  class="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-file-excel"></i>
                  <span>Export Excel</span>
                </button>

                <button type="button" data-cassava-action="export-master-image"
                  class="bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition active:scale-95">
                  <i class="fa-solid fa-image"></i>
                  <span>Xuất Ảnh</span>
                </button>
              </div>
            </div>

            <!-- Thanh 4 Tab Chính -->
            <div class="bg-slate-50 border-t border-emerald-950/10 px-3 py-2 flex overflow-x-auto gap-1.5 scrollbar-none">
              ${mainTabs.map(tab => {
                const active = this.activeMainTab === tab.id;
                return `
                  <button type="button" data-cassava-maintab="${tab.id}"
                    class="${active
                      ? 'bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-800'
                      : 'bg-white hover:bg-emerald-50 text-slate-700 border border-slate-200'} px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer">
                    <i class="fa-solid ${tab.icon} ${active ? 'text-emerald-200' : 'text-emerald-600'}"></i>
                    <span>${tab.label}</span>
                    <span class="${active ? 'bg-emerald-900/60 text-emerald-100' : 'bg-slate-100 text-slate-600'} text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">${tab.badge}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          ${!readOnly ? this.renderPendingGsheetBanner(canViewAll, userTeam) : ''}

          <!-- Nội dung Tab đang chọn -->
          ${activeBodyHtml}
        </div>
      `;

      const defaultTeamForNew = canViewAll ? (this.filterTeam !== 'ALL' ? this.filterTeam : 'Đội 01') : userTeam;
      this.bindShellAndTabEvents(containerId, defaultTeamForNew, canViewAll, readOnly, userTeam);

      // Khôi phục vị trí cuộn cho các bảng sau khi render lại
      if (savedScrolls.length > 0) {
        const scrollMap = new Map(savedScrolls.map(s => [s.key, s]));
        container.querySelectorAll('.sticky-table-wrap').forEach((wrap, i) => {
          const key = wrap.getAttribute('data-scroll-key') || `idx_${i}`;
          const pos = scrollMap.get(key);
          if (pos) {
            wrap.scrollTop = pos.top;
            wrap.scrollLeft = pos.left;
          }
        });
      }
    }

    // ==================== TAB 1: TỔNG QUAN & NGHIỆM THU THÁNG ====================
    renderOverviewAndAcceptanceTab(canViewAll, readOnly, userTeam) {
      const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
      const parcels = this.getScopedParcels(canViewAll, userTeam);
      const lotSet = new Set(parcels.map(p => `${p.team}||${p.lo}`));

      const sumKey = (k) => parcels.reduce((s, p) => s + (parseFloat(p[k]) || 0), 0);
      const dtUi = sumKey('dtUi');
      const dtTrong = sumKey('dtTrong');
      const ngapUng = sumKey('ngapUng');
      const trongMoi = sumKey('trongMoi');
      const trongDam = sumKey('trongDam');
      const thuHoachSL = sumKey('thuHoachSL');
      const harvestedArea = parcels.filter(p => (parseFloat(p.thuHoachSL) || 0) > 0).reduce((s, p) => s + (parseFloat(p.dtTrong) || 0), 0);
      const avgYield = harvestedArea > 0 ? thuHoachSL / harvestedArea : 0;

      // Dữ liệu theo 3 Đội để so sánh nhanh
      const teamBreakdown = TEAMS.map(t => {
        const tp = this.parcels.filter(p => p.team === t);
        const tArea = tp.reduce((s, p) => s + (parseFloat(p.dtTrong) || 0), 0);
        const tLots = new Set(tp.map(p => p.lo)).size;
        return { team: t, parcels: tp.length, lots: tLots, area: tArea };
      });

      // Thanh tiến độ đủ 13 hạng mục công việc (khớp 1..13)
      const progressStages = [
        { label: '1. Ủi đất (L1+L2)', val: Math.min(dtTrong, sumKey('ui1') + sumKey('ui2')), raw: sumKey('ui1') + sumKey('ui2'), stage: 'stage_1', color: 'bg-amber-500' },
        { label: '2. Phun cỏ trước cày', val: Math.min(dtTrong, sumKey('phunTruocCay')), raw: sumKey('phunTruocCay'), stage: 'stage_2', color: 'bg-cyan-600' },
        { label: '3. Cày 3 chảo (L1/L2)', val: Math.min(dtTrong, Math.max(sumKey('cay1'), sumKey('cay2'))), raw: sumKey('cay1') + sumKey('cay2') + sumKey('cay3'), stage: 'stage_3', color: 'bg-emerald-600' },
        { label: '4. Úp luống', val: Math.min(dtTrong, sumKey('upCoLot') + sumKey('upKhongLot')), raw: sumKey('upCoLot') + sumKey('upKhongLot'), stage: 'stage_4', color: 'bg-teal-600' },
        { label: '5. Trồng mới', val: Math.min(dtTrong, trongMoi), raw: trongMoi, stage: 'stage_5', color: 'bg-green-600' },
        { label: '6. Trồng dặm', val: Math.min(dtTrong, trongDam), raw: trongDam, stage: 'stage_6', color: 'bg-lime-600' },
        { label: '7. Phòng trị bệnh', val: Math.min(dtTrong, sumKey('benh1') + sumKey('benh2') + sumKey('benh3')), raw: sumKey('benh1') + sumKey('benh2') + sumKey('benh3'), stage: 'stage_7', color: 'bg-rose-500' },
        { label: '8. Phun thuốc diệt cỏ', val: Math.min(dtTrong, Math.max(sumKey('phunCo1'), sumKey('phunCo2'), sumKey('phunCo3'))), raw: sumKey('phunCo1') + sumKey('phunCo2') + sumKey('phunCo3') + sumKey('phunCo4'), stage: 'stage_8', color: 'bg-sky-600' },
        { label: '9. Làm cỏ thủ công', val: Math.min(dtTrong, Math.max(sumKey('lamCo1'), sumKey('lamCo2'))), raw: sumKey('lamCo1') + sumKey('lamCo2') + sumKey('lamCo3'), stage: 'stage_9', color: 'bg-lime-500' },
        { label: '10. Bón phân (L1+L2)', val: Math.min(dtTrong, Math.max(sumKey('bonPhan1'), sumKey('bonPhan2'))), raw: sumKey('bonPhan1') + sumKey('bonPhan2'), stage: 'stage_10', color: 'bg-orange-500' },
        { label: '11. Phun cỏ bọc biên', val: Math.min(dtTrong, sumKey('bocBien1') + sumKey('bocBien2') + sumKey('bocBien3')), raw: sumKey('bocBien1') + sumKey('bocBien2') + sumKey('bocBien3'), stage: 'stage_11', color: 'bg-indigo-500' },
        { label: '12. Phát dây leo', val: Math.min(dtTrong, sumKey('phatDay1') + sumKey('phatDay2')), raw: sumKey('phatDay1') + sumKey('phatDay2'), stage: 'stage_12', color: 'bg-purple-500' }
      ];

      const acc = this.computeAcceptanceData(teamScope);
      const cfg = this.acceptanceCfg;

      return `
        <div class="space-y-4">
          <!-- 4 Thẻ KPI Tổng Quan -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-400 uppercase">Diện Tích Trồng 2026</span>
                <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center"><i class="fa-solid fa-map-location-dot"></i></span>
              </div>
              <div class="text-2xl font-black text-emerald-700 mt-1">${this.fmtNum(dtTrong)} <span class="text-xs font-bold text-slate-500">ha</span></div>
              <div class="text-[11px] text-slate-500 mt-1 font-medium">
                <b>${parcels.length}</b> thửa • <b>${lotSet.size}</b> lô • DT ủi: <b>${this.fmtNum(dtUi)} ha</b>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-400 uppercase">Trồng Mới & Trồng Dặm</span>
                <span class="w-8 h-8 rounded-lg bg-green-50 text-green-700 flex items-center justify-center"><i class="fa-solid fa-seedling"></i></span>
              </div>
              <div class="text-2xl font-black text-slate-800 mt-1">${this.fmtNum(trongMoi)} <span class="text-xs font-bold text-slate-500">ha (${dtTrong > 0 ? Math.round((trongMoi / dtTrong) * 100) : 0}%)</span></div>
              <div class="text-[11px] text-slate-500 mt-1 font-medium">
                Trồng dặm: <b class="text-amber-700">${this.fmtNum(trongDam)} ha</b> • Ngập úng: <b class="text-rose-600">${this.fmtNum(ngapUng)} ha</b>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-400 uppercase">Giá Trị Nghiệm Thu Kỳ</span>
                <span class="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center"><i class="fa-solid fa-file-invoice-dollar"></i></span>
              </div>
              <div class="text-2xl font-black text-sky-700 mt-1">${this.fmtInt(acc.grandTotal.thanhTien)} <span class="text-xs font-bold text-slate-500">Riel</span></div>
              <div class="text-[11px] text-slate-500 mt-1 font-medium">
                Khối lượng kỳ: <b class="text-slate-800">${this.fmtNum(acc.grandTotal.periodQty)} ha</b>${acc.grandTotal.harvestPeriodTons > 0 ? ` • <b class="text-amber-700">${this.fmtNum(acc.grandTotal.harvestPeriodTons)} tấn mì</b>` : ''} (${this.fmtDateVN(cfg.periodStart)} → ${this.fmtDateVN(cfg.periodEnd)})
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold text-slate-400 uppercase">Sản Lượng Thu Hoạch</span>
                <span class="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center"><i class="fa-solid fa-scale-balanced"></i></span>
              </div>
              <div class="text-2xl font-black text-amber-700 mt-1">${this.fmtNum(thuHoachSL)} <span class="text-xs font-bold text-slate-500">Tấn</span></div>
              <div class="text-[11px] text-slate-500 mt-1 font-medium">
                Đã TH: <b>${this.fmtNum(harvestedArea)} ha</b> • Năng suất BQ: <b class="text-emerald-700">${this.fmtNum(avgYield)} T/ha</b>
              </div>
            </div>
          </div>

          <!-- Bảng Tiến Độ Trực Quan Theo Đội & Theo 12 Công Đoạn Chính -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
            ${teamScope === 'ALL' ? `
              <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 class="text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <i class="fa-solid fa-people-group text-emerald-600"></i>
                    <span>Cơ Cấu Diện Tích 3 Đội</span>
                  </h3>
                  <div class="space-y-2.5">
                    ${teamBreakdown.map(tb => {
                      const pct = dtTrong > 0 ? Math.round((tb.area / dtTrong) * 100) : 0;
                      return `
                        <button type="button" data-cassava-jump-team="${tb.team}"
                          class="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition group cursor-pointer">
                          <div class="flex items-center justify-between text-xs font-bold text-slate-800">
                            <span class="group-hover:text-emerald-800">${formatTeamLabel(tb.team)}</span>
                            <span class="text-emerald-700 font-black">${this.fmtNum(tb.area)} ha (${pct}%)</span>
                          </div>
                          <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                            <div class="h-full bg-emerald-500 rounded-full" style="width:${Math.min(100, pct)}%"></div>
                          </div>
                          <div class="text-[11px] text-slate-500 mt-1 flex justify-between">
                            <span>${tb.lots} lô • ${tb.parcels} thửa</span>
                            <span class="text-emerald-600 font-semibold">Xem chi tiết →</span>
                          </div>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
                <div class="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                  Bấm vào từng Đội hoặc từng Công đoạn bên cạnh để mở nhanh bảng Lô / Thửa tương ứng.
                </div>
              </div>
            ` : ''}

            <div class="${teamScope === 'ALL' ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 class="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <i class="fa-solid fa-bars-progress text-sky-600"></i>
                  <span>Tiến Độ Thực Hiện Các Công Đoạn Canh Tác (So với ${this.fmtNum(dtTrong)} ha trồng)</span>
                </h3>
                <span class="text-[11px] text-slate-400">Bấm vào công đoạn để mở bảng chi tiết</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                ${progressStages.map(st => {
                  const pct = dtTrong > 0 ? Math.min(100, Math.round((st.val / dtTrong) * 100)) : 0;
                  return `
                    <button type="button" data-cassava-jump-stage="${st.stage}"
                      class="text-left p-2.5 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/30 transition cursor-pointer">
                      <div class="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-700">
                        <span class="truncate">${st.label}</span>
                        <span class="text-slate-900 shrink-0">${pct}%</span>
                      </div>
                      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden my-1.5">
                        <div class="h-full ${st.color} rounded-full" style="width:${pct}%"></div>
                      </div>
                      <div class="text-[11px] font-extrabold text-slate-800">${this.fmtNum(st.raw)} <span class="font-normal text-slate-400">/ ${this.fmtNum(dtTrong)} ha</span></div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- BẢNG TỔNG NGHIỆM THU THÁNG (Tương đương Sheet 2 "TỔNG NGHIỆM THU THÁNG") -->
          ${(() => {
            const viewAcc = this.getFilteredAcceptanceView(acc);
            const shortAccNames = {
              '1': '1. Ủi đất',
              '2': '2. Phun trước cày',
              '3': '3. Cày 3 chảo',
              '4': '4. Úp luống',
              '5': '5. Trồng mới',
              '6': '6. Trồng dặm',
              '7': '7. Phòng bệnh',
              '8': '8. Phun diệt cỏ',
              '9': '9. Làm cỏ tay',
              '10': '10. Bón phân',
              '11': '11. Phun bọc biên',
              '12': '12. Phát dây leo',
              '13': '13. Thu hoạch mì'
            };
            const selectedCount = this.acceptanceSelectedGroups.size;
            return `
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <!-- Khung điều khiển chuyên nghiệp & gọn gàng -->
            <div class="p-3.5 sm:p-4 bg-slate-50/90 border-b border-slate-200 space-y-3">
              <!-- Hàng 1: Tiêu đề & Công tắc nhanh -->
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="font-extrabold text-sm text-slate-800 uppercase flex items-center gap-2">
                    <i class="fa-solid fa-clipboard-check text-emerald-600"></i>
                    <span>Bảng Tổng Hợp Công Việc Thực Hiện & Nghiệm Thu Mì Năm 2026</span>
                  </h3>
                  <p class="text-[11px] text-slate-500 mt-0.5">
                    Tự động tổng hợp (SUMIFS) trực tiếp từ <b>${acc.parcelCount} thửa</b> Vụ Hè Thu
                    ${viewAcc.isFiltered ? `• <span class="text-emerald-700 font-bold">Đang hiển thị ${viewAcc.visibleGroups.length}/13 hạng mục</span>` : ''}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <label class="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:border-emerald-400 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer transition">
                    <input type="checkbox" data-acc-filter="onlyActive" ${cfg.onlyActive ? 'checked' : ''} class="accent-emerald-600 rounded">
                    <span>Chỉ mục phát sinh ("OK")</span>
                  </label>
                  <label class="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:border-sky-400 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer transition" title="Cộng cả các thửa đã nhập diện tích nhưng bỏ trống cột Ngày thực hiện vào cột Lũy kế">
                    <input type="checkbox" data-acc-filter="includeUndatedInCum" ${cfg.includeUndatedInCum ? 'checked' : ''} class="accent-sky-600 rounded">
                    <span>Gộp thửa chưa ghi ngày</span>
                  </label>
                </div>
              </div>

              <!-- Hàng 2: 3 khối chọn thời gian (Lũy kế | Kỳ nghiệm thu | Chọn nhanh tháng) -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs">
                <div class="lg:col-span-4 bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 flex flex-wrap items-center gap-1.5">
                  <span class="font-extrabold text-emerald-900 uppercase text-[10px] tracking-wide w-full">1. Mốc Lũy Kế Đã Thực Hiện</span>
                  <input type="date" data-acc-date="cumStart" value="${cfg.cumStart}" class="flex-1 min-w-[110px] bg-white border border-emerald-300 rounded-lg px-2 py-1 font-bold text-slate-800 outline-none">
                  <span class="text-slate-400 font-bold">→</span>
                  <input type="date" data-acc-date="cumEnd" value="${cfg.cumEnd}" class="flex-1 min-w-[110px] bg-white border border-emerald-300 rounded-lg px-2 py-1 font-bold text-slate-800 outline-none">
                </div>

                <div class="lg:col-span-4 bg-amber-50/80 border border-amber-200 rounded-xl p-2.5 flex flex-wrap items-center gap-1.5">
                  <span class="font-extrabold text-amber-900 uppercase text-[10px] tracking-wide w-full">2. Kỳ Nghiệm Thu Tháng Đang Xem</span>
                  <input type="date" data-acc-date="periodStart" value="${cfg.periodStart}" class="flex-1 min-w-[110px] bg-white border border-amber-300 rounded-lg px-2 py-1 font-bold text-slate-800 outline-none">
                  <span class="text-slate-400 font-bold">→</span>
                  <input type="date" data-acc-date="periodEnd" value="${cfg.periodEnd}" class="flex-1 min-w-[110px] bg-white border border-amber-300 rounded-lg px-2 py-1 font-bold text-slate-800 outline-none">
                </div>

                <div class="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col justify-center">
                  <span class="font-extrabold text-slate-500 uppercase text-[10px] tracking-wide mb-1.5">Chọn nhanh tháng 2026</span>
                  <div class="grid grid-cols-6 gap-1">
                    ${Array.from({ length: 12 }, (_, i) => i + 1).map(m => {
                      const isCurM = String(cfg.reportMonthLabel) === String(m);
                      return `
                        <button type="button" data-acc-quick-month="${m}"
                          class="py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${isCurM ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700'}">
                          T${m}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>

              <!-- Hàng 3: Bộ Lọc & Tìm Kiếm Hạng Mục Công Việc Cụ Thể (Chọn 1 hoặc nhiều mục, ẩn hết mục khác) -->
              <div class="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-extrabold text-slate-700 uppercase text-[11px] flex items-center gap-1.5">
                      <i class="fa-solid fa-filter text-emerald-600"></i>
                      <span>Lọc Hạng Mục Công Việc</span>
                    </span>
                    <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${viewAcc.isFiltered ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
                      ${selectedCount > 0 ? `Đã chọn ${selectedCount} mục` : `Tất cả 13 mục`}
                    </span>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
                    <div class="relative w-full sm:w-64">
                      <i class="fa-solid fa-magnifying-glass text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px]"></i>
                      <input type="text" data-acc-search="1" value="${this.escapeHtml(this.acceptanceSearch)}"
                        placeholder="Tìm tên hạng mục (VD: bón phân, phun cỏ, thu hoạch)..."
                        class="w-full pl-7 pr-7 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none">
                      ${this.acceptanceSearch ? `
                        <button type="button" data-acc-clear-search="1" title="Xóa từ khóa"
                          class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 cursor-pointer">
                          <i class="fa-solid fa-circle-xmark"></i>
                        </button>
                      ` : ''}
                    </div>
                    ${(selectedCount > 0 || this.acceptanceSearch || cfg.onlyActive) ? `
                      <button type="button" data-acc-reset-filters="1"
                        class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 transition cursor-pointer shrink-0">
                        <i class="fa-solid fa-rotate-left text-[10px]"></i>
                        <span>Hiện tất cả</span>
                      </button>
                    ` : ''}
                  </div>
                </div>

                <!-- Lưới 14 nút chọn gọn gàng (Tất cả + 13 hạng mục công việc) — bấm chọn 1 hoặc nhiều mục cùng lúc -->
                <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-1.5">
                  <button type="button" data-acc-group-toggle="ALL"
                    class="border px-2 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition cursor-pointer ${selectedCount === 0 ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm' : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200'}">
                    <i class="fa-solid fa-layer-group text-[10px]"></i>
                    <span>Tất cả (13)</span>
                  </button>
                  ${acc.groups.map(g => {
                    const stt = String(g.parentRow.stt);
                    const isSelected = this.acceptanceSelectedGroups.has(stt);
                    const hasPeriodData = g.parentRow.isOk;
                    return `
                      <button type="button" data-acc-group-toggle="${stt}"
                        title="Bấm để chỉ xem (hoặc gộp thêm) hạng mục ${this.escapeHtml(g.parentRow.name)}"
                        class="border px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-between gap-1 transition cursor-pointer min-w-0 ${isSelected
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-1 ring-emerald-700'
                          : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 hover:border-emerald-300'}">
                        <span class="truncate">${shortAccNames[stt] || (stt + '. ' + g.parentRow.name)}</span>
                        ${hasPeriodData ? `<span class="w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? 'bg-amber-300' : 'bg-emerald-500'}" title="Có phát sinh trong kỳ"></span>` : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>

            <!-- Bảng Nghiệm Thu -->
            <div class="sticky-table-wrap">
              <table class="w-full text-xs border-collapse">
                <thead class="sticky top-0 z-20">
                  <tr class="bg-amber-100 text-slate-900 font-extrabold text-center border-b border-slate-300">
                    <th rowspan="2" class="p-2 border-r border-b border-slate-300 w-12 bg-amber-100">STT</th>
                    <th rowspan="2" class="p-2 border-r border-b border-slate-300 min-w-[210px] text-left bg-amber-100">Nội dung công việc</th>
                    <th rowspan="2" class="p-2 border-r border-b border-slate-300 w-12 bg-amber-100">ĐVT</th>
                    <th class="p-2 border-r border-b border-slate-300 w-24 bg-amber-100">KẾ HOẠCH<br>NĂM</th>
                    <th class="p-2 border-r border-b border-slate-300 w-28 bg-amber-100">LŨY KẾ ĐÃ<br>THỰC HIỆN</th>
                    <th class="p-2 border-r border-b border-slate-300 w-24 bg-amber-100">KẾ HOẠCH<br>THÁNG</th>
                    <th colspan="4" class="p-2 border-r border-b border-slate-300 bg-amber-200">THỰC HIỆN TRONG KỲ NGHIỆM THU</th>
                    <th rowspan="2" class="p-2 border-r border-b border-slate-300 w-20 bg-amber-100">% So KH<br>Năm</th>
                    <th rowspan="2" class="p-2 border-r border-b border-slate-300 min-w-[130px] bg-amber-100">Ghi chú</th>
                    <th rowspan="2" class="p-2 border-b border-slate-300 w-14 bg-amber-100">Trạng<br>thái</th>
                  </tr>
                  <tr class="bg-amber-50 text-slate-700 font-bold text-center border-b border-slate-300 text-[11px]">
                    <th class="p-1.5 border-r border-b border-slate-300 bg-amber-50">S.Lượng</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-amber-50">S.Lượng</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-amber-50">S.Lượng</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-sky-50 text-sky-900">S.Lượng</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-amber-50">Định mức (Riel)</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-emerald-50 text-emerald-900">Thành tiền (Riel)</th>
                    <th class="p-1.5 border-r border-b border-slate-300 bg-amber-50">Nhiên liệu (lít)</th>
                  </tr>
                </thead>
                <tbody>
                  ${viewAcc.visibleGroups.length === 0 ? `
                    <tr>
                      <td colspan="13" class="p-8 text-center text-slate-400 italic">
                        Không có hạng mục công việc nào khớp với bộ lọc hiện tại. Bấm <b>"Hiện tất cả"</b> để xem lại toàn bộ 13 hạng mục.
                      </td>
                    </tr>
                  ` : viewAcc.visibleGroups.map(g => {
                    const p = g.parentRow;
                    const parentHtml = `
                      <tr class="bg-cyan-50/90 font-extrabold text-slate-900 border-b border-slate-300 text-center">
                        <td class="p-2 border-r border-slate-200">${p.stt}</td>
                        <td class="p-2 border-r border-slate-200 text-left uppercase text-[11px] tracking-wide">${this.escapeHtml(p.name)}</td>
                        <td class="p-2 border-r border-slate-200">${p.unit}</td>
                        <td class="p-2 border-r border-slate-200 text-right">${this.fmtNum(p.khNam)}</td>
                        <td class="p-2 border-r border-slate-200 text-right" title="Tổng toàn vụ (kể cả chưa ghi ngày): ${this.fmtNum(p.totalAllTime)}">${this.fmtNum(p.cumQty)}</td>
                        <td class="p-2 border-r border-slate-200 text-right">${this.fmtNum(p.khThang)}</td>
                        <td class="p-2 border-r border-slate-200 text-right text-sky-900 bg-sky-100/50">${this.fmtNum(p.periodQty)}</td>
                        <td class="p-2 border-r border-slate-200 text-right text-slate-400">-</td>
                        <td class="p-2 border-r border-slate-200 text-right text-emerald-800">${this.fmtInt(p.thanhTien)}</td>
                        <td class="p-2 border-r border-slate-200 text-right">${this.fmtNum(p.nhienLieu)}</td>
                        <td class="p-2 border-r border-slate-200">${p.pct > 0 ? p.pct.toFixed(1) + '%' : '-'}</td>
                        <td class="p-2 border-r border-slate-200"></td>
                        <td class="p-2">${p.isOk ? '<span class="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">OK</span>' : ''}</td>
                      </tr>
                    `;

                    const childrenHtml = g.children.map(c => {
                      return `
                        <tr class="hover:bg-slate-50 border-b border-slate-200 text-center">
                          <td class="p-1.5 border-r border-slate-200 text-slate-500 font-semibold">${c.stt}</td>
                          <td class="p-1.5 border-r border-slate-200 text-left pl-4 font-medium text-slate-800">
                            ${this.escapeHtml(c.name)}
                            ${c.totalAllTime > c.cumQty + c.periodQty ? `<span class="ml-1 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1 rounded" title="Tổng toàn vụ trên bảng thửa: ${this.fmtNum(c.totalAllTime)} ${c.unit}">Tổng vụ: ${this.fmtNum(c.totalAllTime)}</span>` : ''}
                          </td>
                          <td class="p-1.5 border-r border-slate-200 text-slate-500">${c.unit}</td>
                          <td class="p-1 border-r border-slate-200">
                            ${readOnly ? `<span class="block text-right pr-1">${this.fmtNum(c.khNam)}</span>` : `
                              <input type="number" step="0.01" min="0" value="${c.khNam || ''}" placeholder="-"
                                data-acc-code="${c.code}" data-acc-field="khNam"
                                class="w-full text-right px-1.5 py-1 rounded border border-transparent hover:border-slate-300 focus:border-emerald-500 bg-transparent focus:bg-white outline-none">
                            `}
                          </td>
                          <td class="p-1.5 border-r border-slate-200 text-right font-semibold text-slate-700">${this.fmtNum(c.cumQty)}</td>
                          <td class="p-1 border-r border-slate-200">
                            ${readOnly ? `<span class="block text-right pr-1">${this.fmtNum(c.khThang)}</span>` : `
                              <input type="number" step="0.01" min="0" value="${c.khThang || ''}" placeholder="-"
                                data-acc-code="${c.code}" data-acc-field="khThang"
                                class="w-full text-right px-1.5 py-1 rounded border border-transparent hover:border-slate-300 focus:border-emerald-500 bg-transparent focus:bg-white outline-none">
                            `}
                          </td>
                          <td class="p-1.5 border-r border-slate-200 text-right font-extrabold ${c.periodQty > 0 ? 'text-sky-800 bg-sky-50/60' : 'text-slate-400'}">${this.fmtNum(c.periodQty)}</td>
                          <td class="p-1 border-r border-slate-200">
                            ${readOnly ? `<span class="block text-right pr-1">${this.fmtInt(c.dinhMuc)}</span>` : `
                              <input type="text" inputmode="numeric" value="${c.dinhMuc > 0 ? Math.round(c.dinhMuc).toLocaleString('en-US') : ''}" placeholder="-"
                                data-acc-code="${c.code}" data-acc-field="dinhMuc"
                                class="w-full text-right px-1.5 py-1 rounded border border-transparent hover:border-slate-300 focus:border-emerald-500 bg-transparent focus:bg-white font-medium outline-none">
                            `}
                          </td>
                          <td class="p-1.5 border-r border-slate-200 text-right font-bold ${c.thanhTien > 0 ? 'text-emerald-700 bg-emerald-50/40' : 'text-slate-400'}">${this.fmtInt(c.thanhTien)}</td>
                          <td class="p-1 border-r border-slate-200">
                            ${readOnly ? `<span class="block text-right pr-1">${this.fmtNum(c.nhienLieu)}</span>` : `
                              <input type="number" step="0.1" min="0" value="${c.nhienLieu || ''}" placeholder="-"
                                data-acc-code="${c.code}" data-acc-field="nhienLieu"
                                class="w-full text-right px-1.5 py-1 rounded border border-transparent hover:border-slate-300 focus:border-emerald-500 bg-transparent focus:bg-white outline-none">
                            `}
                          </td>
                          <td class="p-1.5 border-r border-slate-200 font-semibold text-slate-600">${c.pct > 0 ? c.pct.toFixed(1) + '%' : '-'}</td>
                          <td class="p-1 border-r border-slate-200">
                            ${readOnly ? `<span class="block text-left pl-1">${this.escapeHtml(c.ghiChu)}</span>` : `
                              <input type="text" value="${this.escapeHtml(c.ghiChu)}" placeholder="Ghi chú..."
                                data-acc-code="${c.code}" data-acc-field="ghiChu"
                                class="w-full text-left px-1.5 py-1 rounded border border-transparent hover:border-slate-300 focus:border-emerald-500 bg-transparent focus:bg-white outline-none">
                            `}
                          </td>
                          <td class="p-1.5">${c.isOk ? '<span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">OK</span>' : ''}</td>
                        </tr>
                      `;
                    }).join('');

                    return parentHtml + childrenHtml;
                  }).join('')}
                </tbody>
                <tfoot>
                  <tr class="bg-emerald-100 text-emerald-950 font-black border-t-2 border-emerald-700 text-center">
                    <td colspan="3" class="p-2.5 border-r border-slate-300 uppercase">
                      ${viewAcc.isFiltered
                        ? `Tổng cộng (${viewAcc.visibleTotals.unitLabel} • ${viewAcc.visibleGroups.length}/13 mục)`
                        : `Tổng cộng (${viewAcc.visibleTotals.unitLabel})`}
                    </td>
                    <td class="p-2.5 border-r border-slate-300 text-right">${this.fmtNum(viewAcc.visibleTotals.khNam)}</td>
                    <td class="p-2.5 border-r border-slate-300 text-right">${this.fmtNum(viewAcc.visibleTotals.cumQty)}</td>
                    <td class="p-2.5 border-r border-slate-300 text-right">${this.fmtNum(viewAcc.visibleTotals.khThang)}</td>
                    <td class="p-2.5 border-r border-slate-300 text-right text-sky-900">${this.fmtNum(viewAcc.visibleTotals.periodQty)}</td>
                    <td class="p-2.5 border-r border-slate-300"></td>
                    <td class="p-2.5 border-r border-slate-300 text-right text-emerald-900 text-sm">${this.fmtInt(viewAcc.visibleTotals.thanhTien)}</td>
                    <td class="p-2.5 border-r border-slate-300 text-right">${this.fmtNum(viewAcc.visibleTotals.nhienLieu)}</td>
                    <td class="p-2.5 border-r border-slate-300">${viewAcc.visibleTotals.pct > 0 ? viewAcc.visibleTotals.pct.toFixed(1) + '%' : '-'}</td>
                    <td colspan="2" class="p-2.5"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
            `;
          })()}

            <!-- Khung Chữ Ký Nghiệm Thu 6 Bên -->
            <div class="p-4 bg-slate-50/60 border-t border-slate-200">
              <div class="text-[11px] font-bold text-slate-500 uppercase mb-2.5">Thông tin chữ ký biên bản nghiệm thu (in trên ảnh & Excel):</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                ${[
                  { key: 'doiTruong', label: 'ĐỘI TRƯỞNG' },
                  { key: 'qlkt', label: 'PHÒNG QLKT' },
                  { key: 'tcld', label: 'PHÒNG TCLĐ' },
                  { key: 'qldtxd', label: 'PHÒNG QLĐT-XD' },
                  { key: 'tckt', label: 'PHÒNG TC-KT' },
                  { key: 'giamDoc', label: 'GIÁM ĐỐC CÔNG TY' }
                ].map(sig => `
                  <div class="bg-white border border-slate-200 rounded-lg p-2 text-center">
                    <div class="text-[10px] font-extrabold text-slate-500 uppercase mb-1">${sig.label}</div>
                    <input type="text" data-acc-signer="${sig.key}" value="${this.escapeHtml(cfg.signers[sig.key] || '')}"
                      ${readOnly ? 'disabled' : ''} placeholder="Họ và tên..."
                      class="w-full text-center font-bold text-slate-800 text-xs border-b border-dashed border-slate-300 focus:border-emerald-500 py-0.5 outline-none bg-transparent">
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== TAB 2: CHI TIẾT VỤ HÈ THU (394 THỬA / 13 KHÂU) ====================
    renderSummerParcelsTab(canViewAll, readOnly, userTeam) {
      const filtered = this.getFilteredParcels(canViewAll, userTeam);
      const stageId = this.activeStageGroup || 'summary';

      return `
        <div class="space-y-3.5">
          <!-- Khung Chọn Đầy Đủ 13 Hạng Mục Công Việc (Hiển thị trọn vẹn 100% không bị che khuất) -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 space-y-2.5">
            <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-1.5">
              ${STAGE_TABS.map(st => {
                const active = stageId === st.id;
                const baseCls = active
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-1 ring-emerald-700'
                  : (st.special
                    ? 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
                    : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200/90 hover:border-emerald-300');
                return `
                  <button type="button" data-cassava-stage="${st.id}"
                    class="${baseCls} border px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-start gap-1.5 transition cursor-pointer min-w-0"
                    title="${this.escapeHtml(st.label)}">
                    <i class="fa-solid ${st.icon} text-[10px] shrink-0 ${active ? 'text-emerald-100' : 'text-emerald-600'}"></i>
                    <span class="truncate">${st.label}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <!-- Thanh Tìm Kiếm Lô / Giống & Tùy chọn hiển thị -->
            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div class="relative flex-1 max-w-xs">
                  <i class="fa-solid fa-magnifying-glass text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
                  <input type="text" data-cassava-role="parcel-search" value="${this.escapeHtml(this.parcelSearch)}"
                    placeholder="Tìm số Lô (VD: 61, 92, 132), giống, phân/thuốc..."
                    class="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none">
                  ${this.parcelSearch ? `
                    <button type="button" data-cassava-action="clear-parcel-search" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500">
                      <i class="fa-solid fa-circle-xmark"></i>
                    </button>
                  ` : ''}
                </div>

                <select data-cassava-role="parcel-status" aria-label="Lọc trạng thái thửa"
                  class="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-700 outline-none">
                  <option value="ALL" ${this.parcelStatusFilter === 'ALL' ? 'selected' : ''}>Tất cả thửa (${filtered.length})</option>
                  ${this.recentParcelHighlights.size > 0 ? `<option value="RECENT_UPDATED" ${this.parcelStatusFilter === 'RECENT_UPDATED' ? 'selected' : ''}>✨ Thửa vừa cập nhật (${this.recentParcelHighlights.size})</option>` : ''}
                  <option value="FLOODED" ${this.parcelStatusFilter === 'FLOODED' ? 'selected' : ''}>Có ngập úng</option>
                  <option value="HARVESTED" ${this.parcelStatusFilter === 'HARVESTED' ? 'selected' : ''}>Đã thu hoạch</option>
                  <option value="UNHARVESTED" ${this.parcelStatusFilter === 'UNHARVESTED' ? 'selected' : ''}>Chưa thu hoạch</option>
                </select>

                ${this.recentCellHighlights.size > 0 ? `
                  <button type="button" data-cassava-action="clear-recent-highlights"
                    class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 transition cursor-pointer">
                    <i class="fa-solid fa-highlighter text-amber-600"></i>
                    <span>Đang đánh dấu ${this.recentCellHighlights.size} ô mới (Xóa dấu)</span>
                  </button>
                ` : ''}

                <label class="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" data-cassava-role="toggle-lot-subtotals" ${this.showLotSubtotals ? 'checked' : ''} class="accent-emerald-600 rounded">
                  <span>Hiện dòng TỔNG LÔ</span>
                </label>
              </div>

              ${!readOnly ? `
                <button type="button" data-cassava-action="add-parcel"
                  class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-plus"></i>
                  <span>Thêm Thửa Mới</span>
                </button>
              ` : ''}
            </div>
          </div>

          <!-- Bảng Dữ Liệu Lô / Thửa -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            ${stageId === 'summary'
              ? this.renderParcelsSummaryMatrix(filtered, readOnly)
              : this.renderParcelsStageTable(filtered, stageId, readOnly)}
          </div>
        </div>
      `;
    }

    // Chế độ "Tóm tắt 13 khâu": Nhìn toàn cảnh tiến độ từng Thửa & Lô trên 1 màn hình gọn gàng
    renderParcelsSummaryMatrix(filtered, readOnly) {
      if (filtered.length === 0) {
        return `<div class="p-10 text-center text-slate-400 italic text-sm">Không tìm thấy thửa đất nào phù hợp với bộ lọc hiện tại.</div>`;
      }

      const sumCols = [
        { label: 'DT ủi', calc: p => parseFloat(p.dtUi) || 0 },
        { label: 'DT trồng', calc: p => parseFloat(p.dtTrong) || 0, highlight: true },
        { label: 'Ngập úng', calc: p => parseFloat(p.ngapUng) || 0, warn: true },
        { label: 'Ủi (L1+2)', calc: p => (parseFloat(p.ui1) || 0) + (parseFloat(p.ui2) || 0) },
        { label: 'Cày L1/L2', calc: p => Math.max(parseFloat(p.cay1) || 0, parseFloat(p.cay2) || 0) },
        { label: 'Úp luống', calc: p => (parseFloat(p.upCoLot) || 0) + (parseFloat(p.upKhongLot) || 0) },
        { label: 'Trồng mới', calc: p => parseFloat(p.trongMoi) || 0 },
        { label: 'Trồng dặm', calc: p => parseFloat(p.trongDam) || 0 },
        { label: 'Phun cỏ (4L)', calc: p => (parseFloat(p.phunCo1) || 0) + (parseFloat(p.phunCo2) || 0) + (parseFloat(p.phunCo3) || 0) + (parseFloat(p.phunCo4) || 0) },
        { label: 'Làm cỏ (3L)', calc: p => (parseFloat(p.lamCo1) || 0) + (parseFloat(p.lamCo2) || 0) + (parseFloat(p.lamCo3) || 0) },
        { label: 'Bón phân (2L)', calc: p => (parseFloat(p.bonPhan1) || 0) + (parseFloat(p.bonPhan2) || 0) },
        { label: 'Bọc biên', calc: p => (parseFloat(p.bocBien1) || 0) + (parseFloat(p.bocBien2) || 0) + (parseFloat(p.bocBien3) || 0) },
        { label: 'Thu hoạch (T)', calc: p => parseFloat(p.thuHoachSL) || 0, harvest: true }
      ];

      const grandTotals = sumCols.map(() => 0);
      let rowsHtml = '';
      let idx = 0;

      while (idx < filtered.length) {
        const curTeam = filtered[idx].team;
        const curBaseLo = String(filtered[idx].lo || '').replace(/\s+Suối$/i, '').trim();
        const lotSlice = [];
        while (
          idx < filtered.length &&
          filtered[idx].team === curTeam &&
          String(filtered[idx].lo || '').replace(/\s+Suối$/i, '').trim() === curBaseLo
        ) {
          lotSlice.push(filtered[idx]);
          idx++;
        }

        const lotTotals = sumCols.map(() => 0);
        lotSlice.forEach(p => {
          const vals = sumCols.map((sc, cIdx) => {
            const v = sc.calc(p);
            lotTotals[cIdx] += v;
            grandTotals[cIdx] += v;
            return v;
          });
          const pKey = this.parcelKey(p.team, p.lo, p.thua);
          const recentCount = this.recentParcelHighlights.get(pKey) || 0;
          const isFocusedRow = this.focusedCellTarget &&
            this.focusedCellTarget.team === String(p.team).trim() &&
            this.focusedCellTarget.lo === String(p.lo).trim() &&
            this.focusedCellTarget.thua === String(p.thua).trim();

          rowsHtml += `
            <tr ${isFocusedRow ? 'data-cassava-focused="1"' : ''} class="border-b border-slate-100 hover:bg-emerald-50/30 text-center ${isFocusedRow ? 'ring-2 ring-amber-500 bg-amber-50/60' : (recentCount > 0 ? 'bg-amber-50/35' : '')}">
              <td class="p-2 border-r border-slate-200 font-semibold text-slate-600 sticky left-0 bg-white z-10">${this.escapeHtml(p.team)}</td>
              <td class="p-2 border-r border-slate-200 font-extrabold text-slate-800 sticky left-[68px] bg-white z-10">
                ${this.escapeHtml(p.lo)}
                ${recentCount > 0 ? `<span class="ml-1 px-1 py-0.2 rounded bg-amber-500 text-white text-[9px] font-black" title="Có ${recentCount} ô vừa cập nhật">MỚI</span>` : ''}
              </td>
              <td class="p-2 border-r border-slate-200 font-bold text-slate-700">${this.escapeHtml(p.thua)}</td>
              <td class="p-2 border-r border-slate-200 text-[11px] font-semibold text-emerald-700">${this.escapeHtml(p.giong || '-')}</td>
              ${vals.map((v, cIdx) => {
                const sc = sumCols[cIdx];
                const cls = sc.highlight
                  ? 'font-extrabold text-emerald-800 bg-emerald-50/40'
                  : (sc.warn && v > 0 ? 'font-bold text-rose-600 bg-rose-50/50'
                    : (sc.harvest && v > 0 ? 'font-extrabold text-amber-700 bg-amber-50/50' : 'text-slate-700'));
                return `<td class="p-2 border-r border-slate-200 text-right ${cls}">${this.fmtNum(v)}</td>`;
              }).join('')}
              <td class="p-1.5 text-center whitespace-nowrap">
                <button type="button" data-cassava-open-parcel="${p._idx}"
                  class="bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer">
                  <i class="fa-solid ${readOnly ? 'fa-eye' : 'fa-pen-to-square'}"></i> ${readOnly ? 'Xem' : 'Sửa'}
                </button>
              </td>
            </tr>
          `;
        });

        if (this.showLotSubtotals) {
          rowsHtml += `
            <tr class="bg-slate-100/90 font-extrabold text-slate-800 border-b border-slate-300 text-center text-[11px]">
              <td class="p-1.5 border-r border-slate-300 sticky left-0 bg-slate-100 z-10 whitespace-nowrap">${this.escapeHtml(curTeam)}</td>
              <td colspan="3" class="p-1.5 border-r border-slate-300 text-left pl-2 text-emerald-900 sticky left-[68px] bg-slate-100 z-10 whitespace-nowrap">TỔNG LÔ ${this.escapeHtml(curBaseLo)} (${lotSlice.length} thửa)</td>
              ${lotTotals.map(v => `<td class="p-1.5 border-r border-slate-300 text-right">${this.fmtNum(v)}</td>`).join('')}
              <td class="p-1.5"></td>
            </tr>
          `;
        }
      }

      return `
        <div class="sticky-table-wrap">
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-20">
              <tr class="bg-slate-800 text-white font-bold text-center">
                <th class="p-2.5 border-r border-slate-700 min-w-[68px] sticky left-0 bg-slate-800 z-30">Đội</th>
                <th class="p-2.5 border-r border-slate-700 min-w-[68px] sticky left-[68px] bg-slate-800 z-30">Lô</th>
                <th class="p-2.5 border-r border-slate-700 w-14">Thửa</th>
                <th class="p-2.5 border-r border-slate-700 w-20">Giống</th>
                ${sumCols.map(sc => `<th class="p-2 border-r border-slate-700 min-w-[78px]">${sc.label}</th>`).join('')}
                <th class="p-2.5 w-20">Hồ sơ</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot class="sticky bottom-0 z-20">
              <tr class="bg-emerald-100 text-emerald-950 font-black border-t-2 border-emerald-700 text-center">
                <td colspan="4" class="p-2.5 border-r border-slate-300 uppercase">Tổng cộng (${filtered.length} thửa)</td>
                ${grandTotals.map(v => `<td class="p-2.5 border-r border-slate-300 text-right">${this.fmtNum(v)}</td>`).join('')}
                <td class="p-2.5"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    }

    // Chế độ nhập & sửa trực tiếp theo Nhóm Công Đoạn (hoặc Đầy đủ 110 cột)
    renderParcelsStageTable(filtered, stageId, readOnly) {
      if (filtered.length === 0) {
        return `<div class="p-10 text-center text-slate-400 italic text-sm">Không tìm thấy thửa đất nào phù hợp với bộ lọc hiện tại.</div>`;
      }

      const fields = stageId === 'all'
        ? PARCEL_FIELDS
        : PARCEL_FIELDS.filter(f => f.group === stageId);

      // Gom header tầng 1 theo groupTitle liên tiếp
      const topGroups = [];
      fields.forEach(f => {
        const last = topGroups[topGroups.length - 1];
        if (last && last.title === f.groupTitle) {
          last.span++;
        } else {
          topGroups.push({ title: f.groupTitle, span: 1 });
        }
      });

      const showStickyArea = stageId !== 'stage_1' && stageId !== 'all';
      const grandSums = {};
      let grandDtTrong = 0;
      fields.forEach(f => { if (f.type === 'num' || f.type === 'calc_empty') grandSums[f.key] = 0; });

      let rowsHtml = '';
      let idx = 0;

      while (idx < filtered.length) {
        const curTeam = filtered[idx].team;
        const curBaseLo = String(filtered[idx].lo || '').replace(/\s+Suối$/i, '').trim();
        const lotSlice = [];
        while (
          idx < filtered.length &&
          filtered[idx].team === curTeam &&
          String(filtered[idx].lo || '').replace(/\s+Suối$/i, '').trim() === curBaseLo
        ) {
          lotSlice.push(filtered[idx]);
          idx++;
        }

        const lotSums = {};
        let lotDtTrong = 0;
        fields.forEach(f => { if (f.type === 'num' || f.type === 'calc_empty') lotSums[f.key] = 0; });

        lotSlice.forEach(p => {
          const pArea = parseFloat(p.dtTrong) || 0;
          lotDtTrong += pArea;
          grandDtTrong += pArea;
          const pKey = this.parcelKey(p.team, p.lo, p.thua);
          const recentCount = this.recentParcelHighlights.get(pKey) || 0;

          const cellsHtml = fields.map(f => {
            const val = this.getFieldValue(p, f);
            if (f.type === 'num' || f.type === 'calc_empty') {
              const n = parseFloat(val) || 0;
              lotSums[f.key] += n;
              grandSums[f.key] += n;
            }

            const cKey = `${pKey}||${f.key}`;
            const hlMeta = this.recentCellHighlights.get(cKey);
            const isFocusedCell = !!(
              this.focusedCellTarget &&
              this.focusedCellTarget.team === String(p.team).trim() &&
              this.focusedCellTarget.lo === String(p.lo).trim() &&
              this.focusedCellTarget.thua === String(p.thua).trim() &&
              (this.focusedCellTarget.fieldKey === f.key || !this.focusedCellTarget.fieldKey)
            );
            const hlCellCls = isFocusedCell
              ? 'bg-amber-100 ring-2 ring-inset ring-amber-500'
              : (hlMeta ? 'bg-amber-50 ring-1 ring-inset ring-amber-400' : '');
            const hlTitle = hlMeta
              ? `title="Mới cập nhật bởi ${this.escapeHtml(hlMeta.user || 'Hệ thống')} lúc ${this.escapeHtml(hlMeta.changedAt || '')} (Cũ: ${this.escapeHtml(hlMeta.oldVal || 'Trống')} → Mới: ${this.escapeHtml(hlMeta.newVal || 'Trống')})"`
              : '';
            const focusAttr = isFocusedCell ? 'data-cassava-focused="1"' : '';

            if (f.type.startsWith('calc_') || readOnly) {
              const disp = f.type === 'date'
                ? this.fmtDateVN(val)
                : (f.type === 'str' ? this.escapeHtml(val || '') : this.fmtNum(val));
              return `<td ${focusAttr} ${hlTitle} class="p-1.5 border-r border-slate-200 ${f.type === 'str' || f.type === 'date' ? 'text-center' : 'text-right'} ${f.type.startsWith('calc_') ? 'bg-slate-50 font-semibold text-sky-800' : ''} ${hlCellCls}">${disp}</td>`;
            }

            if (f.type === 'date') {
              return `
                <td ${focusAttr} ${hlTitle} class="p-1 border-r border-slate-200 ${hlCellCls}">
                  <input type="date" value="${this.escapeHtml(val || '')}"
                    data-p-idx="${p._idx}" data-p-key="${f.key}"
                    class="w-[116px] text-center text-[11px] px-1 py-1 border ${hlMeta ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-white'} rounded focus:border-emerald-500 outline-none">
                </td>
              `;
            }
            if (f.type === 'str') {
              return `
                <td ${focusAttr} ${hlTitle} class="p-1 border-r border-slate-200 ${hlCellCls}">
                  <input type="text" value="${this.escapeHtml(val || '')}" placeholder="-"
                    data-p-idx="${p._idx}" data-p-key="${f.key}"
                    class="w-32 text-left text-xs px-1.5 py-1 border ${hlMeta ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-white'} rounded focus:border-emerald-500 outline-none">
                </td>
              `;
            }
            return `
              <td ${focusAttr} ${hlTitle} class="p-1 border-r border-slate-200 ${hlCellCls}">
                <input type="number" step="0.01" value="${val ?? ''}" placeholder="-"
                  data-p-idx="${p._idx}" data-p-key="${f.key}"
                  class="w-20 text-right text-xs font-semibold px-1.5 py-1 border ${hlMeta ? 'border-amber-400 bg-amber-50/70' : 'border-slate-200 bg-white'} rounded focus:border-emerald-500 outline-none">
              </td>
            `;
          }).join('');

          rowsHtml += `
            <tr class="border-b border-slate-100 hover:bg-emerald-50/25 text-center ${recentCount > 0 ? 'bg-amber-50/20' : ''}">
              <td class="p-1.5 border-r border-slate-200 font-semibold text-slate-600 sticky left-0 bg-white z-10 whitespace-nowrap">${this.escapeHtml(p.team)}</td>
              <td class="p-1.5 border-r border-slate-200 font-extrabold text-slate-800 sticky left-[68px] bg-white z-10 whitespace-nowrap">
                ${this.escapeHtml(p.lo)}
                ${recentCount > 0 ? `<span class="ml-1 px-1 py-0.2 rounded bg-amber-500 text-white text-[9px] font-black">MỚI</span>` : ''}
              </td>
              <td class="p-1.5 border-r border-slate-200 font-bold text-slate-700">${this.escapeHtml(p.thua)}</td>
              ${showStickyArea ? `<td class="p-1.5 border-r border-slate-200 text-right font-bold text-emerald-700 bg-emerald-50/30">${this.fmtNum(pArea)}</td>` : ''}
              ${cellsHtml}
              <td class="p-1 whitespace-nowrap">
                <button type="button" data-cassava-open-parcel="${p._idx}" title="Mở phiếu 13 công đoạn"
                  class="text-emerald-700 hover:bg-emerald-100 px-2 py-1 rounded font-bold text-[11px] cursor-pointer">
                  <i class="fa-solid fa-pen-to-square"></i>
                </button>
                ${!readOnly ? `
                  <button type="button" data-cassava-del-parcel="${p._idx}" title="Xóa thửa này"
                    class="text-rose-500 hover:bg-rose-50 px-1.5 py-1 rounded text-[11px] cursor-pointer">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                ` : ''}
              </td>
            </tr>
          `;
        });

        if (this.showLotSubtotals) {
          rowsHtml += `
            <tr class="bg-slate-100/90 font-extrabold text-slate-800 border-b border-slate-300 text-[11px]">
              <td class="p-1.5 border-r border-slate-300 text-center sticky left-0 bg-slate-100 z-10 whitespace-nowrap">${this.escapeHtml(curTeam)}</td>
              <td colspan="2" class="p-1.5 border-r border-slate-300 text-left pl-2 text-emerald-900 sticky left-[68px] bg-slate-100 z-10 whitespace-nowrap">TỔNG LÔ ${this.escapeHtml(curBaseLo)} (${lotSlice.length} thửa)</td>
              ${showStickyArea ? `<td class="p-1.5 border-r border-slate-300 text-right">${this.fmtNum(lotDtTrong)}</td>` : ''}
              ${fields.map(f => {
                if (f.type === 'num' || f.type === 'calc_empty') {
                  return `<td class="p-1.5 border-r border-slate-300 text-right">${this.fmtNum(lotSums[f.key])}</td>`;
                }
                return `<td class="p-1.5 border-r border-slate-300"></td>`;
              }).join('')}
              <td class="p-1.5"></td>
            </tr>
          `;
        }
      }

      return `
        <div class="sticky-table-wrap">
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-20">
              <tr class="bg-slate-800 text-white font-bold text-center">
                <th rowspan="2" class="p-2 border-r border-slate-700 min-w-[68px] sticky left-0 bg-slate-800 z-30">Đội</th>
                <th rowspan="2" class="p-2 border-r border-slate-700 min-w-[78px] sticky left-[68px] bg-slate-800 z-30">Lô</th>
                <th rowspan="2" class="p-2 border-r border-slate-700 min-w-[64px]">Thửa</th>
                ${showStickyArea ? `<th rowspan="2" class="p-2 border-r border-slate-700 w-20 bg-emerald-900">DT trồng<br>(ha)</th>` : ''}
                ${topGroups.map(tg => `<th colspan="${tg.span}" class="p-1.5 border-r border-b border-slate-700 bg-slate-900 text-emerald-300 text-[11px] uppercase">${this.escapeHtml(tg.title)}</th>`).join('')}
                <th rowspan="2" class="p-2 w-16">Thao<br>tác</th>
              </tr>
              <tr class="bg-slate-700 text-slate-100 font-semibold text-center text-[11px]">
                ${fields.map(f => `<th class="p-1.5 border-r border-slate-600 whitespace-nowrap">${this.escapeHtml(f.short)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot class="sticky bottom-0 z-20">
              <tr class="bg-emerald-100 text-emerald-950 font-black border-t-2 border-emerald-700">
                <td colspan="3" class="p-2.5 border-r border-slate-300 text-center uppercase whitespace-nowrap">Tổng cộng (${filtered.length} thửa)</td>
                ${showStickyArea ? `<td class="p-2 border-r border-slate-300 text-right">${this.fmtNum(grandDtTrong)}</td>` : ''}
                ${fields.map(f => {
                  if (f.type === 'num' || f.type === 'calc_empty') {
                    return `<td class="p-2 border-r border-slate-300 text-right">${this.fmtNum(grandSums[f.key])}</td>`;
                  }
                  return `<td class="p-2 border-r border-slate-300"></td>`;
                }).join('')}
                <td class="p-2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    }

    // ==================== TAB 3: THU HOẠCH THEO CHUYẾN XE (100% GIỮ NGUYÊN) ====================
    renderHarvestTripsTab(canViewAll, readOnly, userTeam) {
      const visible = this.getVisibleRows(canViewAll, userTeam);
      let totalQty = 0;
      let totalAmount = 0;
      visible.forEach(r => {
        totalQty += parseFloat(r.sanLuong) || 0;
        totalAmount += this.calcAmount(r.sanLuong, r.donGia);
      });
      const lotGroups = this.buildLotGroups(visible);
      const totalGroupArea = lotGroups.reduce((s, g) => s + (g.dienTich || 0), 0);
      const teamTotals = this.buildTeamTripTotals(visible, lotGroups);

      // Nhóm các dòng chi tiết theo Đội (đã sắp xếp Đội 01 -> Đội 02 -> Đội 03) để chèn dòng Tổng Đội chữ đỏ
      const detailByTeam = new Map();
      visible.forEach(row => {
        const key = String(row.team || '').trim() || 'Khác';
        if (!detailByTeam.has(key)) detailByTeam.set(key, []);
        detailByTeam.get(key).push(row);
      });
      const detailTeamsOrder = Array.from(detailByTeam.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b));

      return `
        <div class="space-y-4">
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-bold text-slate-800 text-sm uppercase">Bảng Theo Dõi Thu Hoạch Mì Theo Chuyến Xe</h3>
              <p class="text-[11px] text-slate-500">Thành tiền (Riel) = Sản lượng (Tấn) × Đơn giá (Riel)</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              ${!readOnly ? `
                <button type="button" data-cassava-action="add-row"
                  class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-plus"></i> Thêm chuyến xe
                </button>
                <input type="file" data-cassava-role="import-file" accept=".xlsx,.xls,.csv" class="hidden">
                <button type="button" data-cassava-action="import-excel"
                  class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-file-import"></i> Import Chuyến Xe
                </button>
              ` : ''}
              <div class="flex items-center bg-blue-50 border border-blue-200 rounded-lg p-0.5">
                <select data-cassava-role="image-mode" title="Chọn nội dung xuất ảnh chuyến xe"
                  class="bg-transparent text-blue-800 text-xs font-bold px-2 py-1 outline-none cursor-pointer">
                  <option value="detail" ${this.imageMode === 'detail' ? 'selected' : ''}>Ảnh: Chi tiết</option>
                  <option value="summary" ${this.imageMode === 'summary' ? 'selected' : ''}>Ảnh: Tổng Lô + Thửa</option>
                  <option value="both" ${this.imageMode === 'both' ? 'selected' : ''}>Ảnh: Cả 2 bảng</option>
                </select>
              </div>
              ${!readOnly ? `
                <button type="button" data-cassava-action="clear-all"
                  class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-trash-can"></i> Xóa tất cả
                </button>
              ` : ''}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Sản Lượng Chuyến Xe</div>
              <div class="text-lg font-black text-emerald-700 mt-0.5"><span data-harvest-role="kpi-qty">${this.fmtNum(totalQty)}</span> <span class="text-xs font-semibold text-slate-500">Tấn</span></div>
              <div data-harvest-role="kpi-qty-teams" class="mt-2 pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-0.5">${this.renderTeamKpiBreakdownHtml(teamTotals, 'qty')}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Thành Tiền</div>
              <div class="text-lg font-black text-amber-700 mt-0.5"><span data-harvest-role="kpi-amount">${this.fmtInt(totalAmount)}</span> <span class="text-xs font-semibold text-slate-500">Riel</span></div>
              <div data-harvest-role="kpi-amount-teams" class="mt-2 pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-0.5">${this.renderTeamKpiBreakdownHtml(teamTotals, 'amount')}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Số Chuyến / Dòng</div>
              <div class="text-lg font-black text-sky-700 mt-0.5"><span data-harvest-role="kpi-trips">${visible.length}</span> <span class="text-xs font-semibold text-slate-500">chuyến</span></div>
              <div data-harvest-role="kpi-trips-teams" class="mt-2 pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-0.5">${this.renderTeamKpiBreakdownHtml(teamTotals, 'trips')}</div>
            </div>
          </div>

          <!-- Tổng sản lượng theo Lô + Thửa -->
          <div class="bg-white rounded-xl shadow-sm border border-emerald-200 overflow-hidden">
            <div class="bg-emerald-900 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div class="font-bold text-xs uppercase flex items-center gap-2">
                <i class="fa-solid fa-layer-group text-emerald-300"></i>
                <span>Tổng Sản Lượng Theo Lô + Thửa + Diện Tích</span>
              </div>
              <span data-harvest-role="lot-summary-count" class="text-[11px] text-emerald-200">${lotGroups.length} lô/thửa</span>
            </div>
            <div class="sticky-table-wrap max-h-[45vh]" data-scroll-key="harvest-summary">
              <table class="w-full text-xs border-collapse">
                <thead class="sticky top-0 z-20">
                  <tr class="bg-emerald-50 text-emerald-900 font-bold text-center border-b border-slate-200">
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Tên Đội</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Tên Lô</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Thửa</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Diện tích (ha)</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Số chuyến</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Tổng sản lượng (Tấn)</th>
                    <th class="p-2 border-r border-b border-slate-200 bg-emerald-50">Năng suất (Tấn/ha)</th>
                    <th class="p-2 border-b border-slate-200 bg-emerald-50">Ghi chú</th>
                  </tr>
                </thead>
                <tbody data-harvest-role="lot-summary-body">
                  ${this.renderLotSummaryRowsHtml(lotGroups)}
                </tbody>
                <tfoot data-harvest-role="lot-summary-foot">
                  ${lotGroups.length > 0 ? `
                    <tr class="bg-amber-50 font-extrabold text-slate-900 border-t border-slate-300 text-center">
                      <td colspan="3" class="p-2 border-r border-slate-200">Tổng cộng</td>
                      <td class="p-2 border-r border-slate-200">${this.fmtNum(totalGroupArea)}</td>
                      <td class="p-2 border-r border-slate-200">${visible.length}</td>
                      <td class="p-2 border-r border-slate-200 text-emerald-800">${this.fmtNum(totalQty)}</td>
                      <td class="p-2 border-r border-slate-200 text-sky-800">${this.fmtNum(totalGroupArea > 0 ? totalQty / totalGroupArea : 0)}</td>
                      <td class="p-2"></td>
                    </tr>
                  ` : ''}
                </tfoot>
              </table>
            </div>
          </div>

          <!-- Bảng nhập liệu 12 cột -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="sticky-table-wrap" data-scroll-key="harvest-detail">
              <table class="w-full text-xs border-collapse">
                <thead class="sticky top-0 z-20">
                  <tr style="background-color: #b8dce8;" class="text-slate-900 font-bold text-center border-b border-slate-400">
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[95px]">Tên Đội</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[70px]">Tên Lô</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[65px]">Thửa</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[80px]">Diện tích</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[80px]">Giống</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[115px]">Ngày thu hoạch</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[75px]">Xe chở</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[90px]">Sản lượng<br>(Tấn)</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[95px]">Đơn giá<br>(Riel)</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[110px]">Thành tiền<br>(Riel)</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[110px]">Nhóm thu hoạch</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-r border-b border-slate-400 min-w-[120px]">Ghi chú</th>
                    <th style="background-color: #b8dce8;" class="p-2 border-b border-slate-400 w-10">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible.length === 0 ? `
                    <tr>
                      <td colspan="13" class="p-8 text-center text-slate-400 italic">
                        Chưa có chuyến xe nào. Bấm <b>"+ Thêm chuyến xe"</b> hoặc <b>"Import Chuyến Xe"</b> để nhập dữ liệu.
                      </td>
                    </tr>
                  ` : detailTeamsOrder.map(team => {
                    const teamRows = detailByTeam.get(team) || [];
                    let tQty = 0, tAmt = 0;
                    const rowsHtml = teamRows.map(row => {
                      const amount = this.calcAmount(row.sanLuong, row.donGia);
                      tQty += parseFloat(row.sanLuong) || 0;
                      tAmt += amount;
                      return `
                        <tr class="border-b border-slate-200 hover:bg-slate-50 text-center">
                          <td class="p-1 border-r border-slate-200">
                            ${canViewAll && !readOnly ? `
                              <select data-cassava-idx="${row._idx}" data-cassava-field="team"
                                class="w-full px-1.5 py-1 bg-slate-50 border border-slate-200 rounded font-semibold text-slate-800 outline-none focus:border-emerald-500">
                                ${TEAMS.map(t => `<option value="${t}" ${row.team === t ? 'selected' : ''}>${t}</option>`).join('')}
                              </select>
                            ` : `<span class="font-bold text-slate-700">${this.escapeHtml(row.team)}</span>`}
                          </td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.lo || '')}" placeholder="Lô" data-cassava-idx="${row._idx}" data-cassava-field="lo" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.thua || '')}" placeholder="Thửa" data-cassava-idx="${row._idx}" data-cassava-field="thua" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="number" step="0.01" min="0" ${readOnly ? 'disabled' : ''} value="${row.dienTich ?? ''}" data-cassava-idx="${row._idx}" data-cassava-field="dienTich" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.giong || '')}" placeholder="Giống" data-cassava-idx="${row._idx}" data-cassava-field="giong" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="date" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.ngayThuHoach || '')}" data-cassava-idx="${row._idx}" data-cassava-field="ngayThuHoach" class="w-full text-center px-1 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.xeCho || '')}" placeholder="Xe" data-cassava-idx="${row._idx}" data-cassava-field="xeCho" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="number" step="0.01" min="0" ${readOnly ? 'disabled' : ''} value="${row.sanLuong ?? ''}" placeholder="0" data-cassava-idx="${row._idx}" data-cassava-field="sanLuong" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="text" inputmode="numeric" ${readOnly ? 'disabled' : ''} value="${this.fmtInputInt(row.donGia)}" placeholder="0" data-cassava-idx="${row._idx}" data-cassava-field="donGia" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500"></td>
                          <td data-harvest-amount-idx="${row._idx}" class="p-1 border-r border-slate-200 font-bold text-slate-800 bg-sky-50/40">${this.fmtInt(amount)}</td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.nhomThuHoach || '')}" placeholder="Nhóm" data-cassava-idx="${row._idx}" data-cassava-field="nhomThuHoach" class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500"></td>
                          <td class="p-1 border-r border-slate-200"><input type="text" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(row.ghiChu || '')}" placeholder="Ghi chú" data-cassava-idx="${row._idx}" data-cassava-field="ghiChu" class="w-full text-left px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500 ${this.isUnfinishedNote(row.ghiChu) ? 'text-red-600 font-semibold' : 'text-slate-900'}"></td>
                          <td class="p-1">
                            ${!readOnly ? `<button type="button" data-cassava-del="${row._idx}" class="text-rose-500 hover:text-rose-700 p-1" title="Xóa dòng"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                          </td>
                        </tr>
                      `;
                    }).join('');
                    const subtotalRow = `
                      <tr class="bg-rose-50/70 font-extrabold text-red-600 border-b-2 border-rose-200 text-center">
                        <td colspan="7" class="p-2 border-r border-rose-200">Tổng ${this.escapeHtml(team)} (${teamRows.length} chuyến)</td>
                        <td data-harvest-team-qty="${this.escapeHtml(team)}" class="p-2 border-r border-rose-200">${this.fmtNum(tQty)}</td>
                        <td class="p-2 border-r border-rose-200"></td>
                        <td data-harvest-team-amount="${this.escapeHtml(team)}" class="p-2 border-r border-rose-200">${this.fmtInt(tAmt)}</td>
                        <td class="p-2 border-r border-rose-200"></td>
                        <td class="p-2 border-r border-rose-200"></td>
                        <td class="p-2"></td>
                      </tr>
                    `;
                    return rowsHtml + subtotalRow;
                  }).join('')}
                </tbody>
                ${visible.length > 0 ? `
                  <tfoot>
                    <tr style="background-color: #ffff00;" class="font-extrabold text-red-600 border-t-2 border-slate-600 text-center">
                      <td colspan="7" class="p-2 border-r border-slate-400">Tổng cộng</td>
                      <td data-harvest-role="detail-total-qty" class="p-2 border-r border-slate-400">${this.fmtNum(totalQty)}</td>
                      <td class="p-2 border-r border-slate-400"></td>
                      <td data-harvest-role="detail-total-amount" class="p-2 border-r border-slate-400">${this.fmtInt(totalAmount)}</td>
                      <td class="p-2 border-r border-slate-400"></td>
                      <td class="p-2 border-r border-slate-400"></td>
                      <td class="p-2"></td>
                    </tr>
                  </tfoot>
                ` : ''}
              </table>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== TAB 4: THEO DÕI THAY ĐỔI (ĐỐI SOÁT BIẾN ĐỘNG) ====================
    renderChangesTab(canViewAll, readOnly, userTeam) {
      const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
      const q = String(this.changeSearch || '').trim().toLowerCase();
      const logs = this.changeLogs.filter(l => {
        if (teamScope !== 'ALL' && l.team !== teamScope) return false;
        if (!q) return true;
        return `${l.coord || ''} ${l.team || ''} ${l.lo || ''} ${l.thua || ''} ${l.task || ''} ${l.oldVal || ''} ${l.newVal || ''} ${l.user || ''}`.toLowerCase().includes(q);
      });

      return `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div class="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-extrabold text-sm text-slate-800 uppercase flex items-center gap-2">
                <i class="fa-solid fa-code-compare text-emerald-600"></i>
                <span>Bảng Theo Dõi Biến Động Số Liệu Vụ Hè Thu 2026</span>
              </h3>
              <p class="text-[11px] text-slate-500 mt-0.5">Tự động ghi nhận mọi chỉnh sửa số liệu với giá trị cũ, giá trị mới, chênh lệch và người cập nhật</p>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="bg-emerald-100 text-emerald-800 font-extrabold px-3 py-1.5 rounded-lg">
                Tổng biến động: ${logs.length} ô
              </span>
              ${(!readOnly && logs.length > 0) ? `
                <button type="button" data-cassava-action="clear-change-logs"
                  class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition cursor-pointer">
                  <i class="fa-solid fa-trash-can"></i>
                  <span>Xóa trống lịch sử</span>
                </button>
              ` : ''}
              <div class="relative w-64 max-w-full">
                <i class="fa-solid fa-magnifying-glass text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
                <input type="text" data-cassava-role="change-search" value="${this.escapeHtml(this.changeSearch)}"
                  placeholder="Tìm Lô, Hạng mục, Người sửa..."
                  class="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium outline-none focus:ring-2 focus:ring-emerald-500">
              </div>
            </div>
          </div>

          <div class="sticky-table-wrap max-h-[68vh]">
            <table class="w-full text-xs border-collapse">
              <thead class="sticky top-0 z-20">
                <tr class="bg-emerald-900 text-white font-bold text-center">
                  <th class="p-2.5 border-r border-emerald-800 w-16">Tọa độ</th>
                  <th class="p-2.5 border-r border-emerald-800 w-20">Đội</th>
                  <th class="p-2.5 border-r border-emerald-800 w-16">Lô</th>
                  <th class="p-2.5 border-r border-emerald-800 w-14">Thửa</th>
                  <th class="p-2.5 border-r border-emerald-800 text-left min-w-[210px]">Hạng mục công việc</th>
                  <th class="p-2.5 border-r border-emerald-800 w-28">Số liệu cũ</th>
                  <th class="p-2.5 border-r border-emerald-800 w-28">Số liệu mới</th>
                  <th class="p-2.5 border-r border-emerald-800 w-24">Chênh lệch</th>
                  <th class="p-2.5 border-r border-emerald-800 w-36">Thời gian thay đổi</th>
                  <th class="p-2.5 border-r border-emerald-800 min-w-[150px]">Người cập nhật</th>
                  <th class="p-2.5 w-24">Vị trí ô</th>
                </tr>
              </thead>
              <tbody>
                ${logs.length === 0 ? `
                  <tr><td colspan="11" class="p-8 text-center text-slate-400 italic">Chưa có bản ghi thay đổi nào khớp bộ lọc.</td></tr>
                ` : logs.map(l => {
                  const numDiff = parseFloat(l.diff);
                  const diffCls = isFinite(numDiff) && numDiff !== 0
                    ? (numDiff > 0 ? 'text-emerald-700 bg-emerald-50 font-extrabold' : 'text-rose-600 bg-rose-50 font-extrabold')
                    : 'text-slate-400';
                  const isGsheetActor = /google\s*sheet|@/i.test(String(l.user || ''));
                  return `
                    <tr class="border-b border-slate-100 hover:bg-slate-50 text-center">
                      <td class="p-2 border-r border-slate-200 font-mono font-bold text-slate-600">${this.escapeHtml(l.coord || '-')}</td>
                      <td class="p-2 border-r border-slate-200 font-semibold text-slate-700">${this.escapeHtml(l.team || '')}</td>
                      <td class="p-2 border-r border-slate-200 font-extrabold text-slate-800">${this.escapeHtml(l.lo || '')}</td>
                      <td class="p-2 border-r border-slate-200 font-bold text-slate-700">${this.escapeHtml(l.thua || '')}</td>
                      <td class="p-2 border-r border-slate-200 text-left font-medium text-slate-800">${this.escapeHtml(l.task || '')}</td>
                      <td class="p-2 border-r border-slate-200 text-slate-500 line-through">${this.escapeHtml(l.oldVal || '-')}</td>
                      <td class="p-2 border-r border-slate-200 font-extrabold text-sky-800 bg-sky-50/40">${this.escapeHtml(l.newVal || '-')}</td>
                      <td class="p-2 border-r border-slate-200 ${diffCls}">${this.escapeHtml(l.diff || '-')}</td>
                      <td class="p-2 border-r border-slate-200 text-slate-600 whitespace-nowrap">${this.escapeHtml(l.changedAt || '')}</td>
                      <td class="p-2 border-r border-slate-200 font-semibold ${isGsheetActor ? 'text-emerald-800' : 'text-slate-700'}">
                        ${isGsheetActor ? '<i class="fa-solid fa-table text-emerald-600 mr-1"></i>' : ''}
                        ${this.escapeHtml(l.user || '')}
                      </td>
                      <td class="p-1.5 whitespace-nowrap">
                        <button type="button"
                          data-cassava-locate-team="${this.escapeHtml(l.team || '')}"
                          data-cassava-locate-lo="${this.escapeHtml(l.lo || '')}"
                          data-cassava-locate-thua="${this.escapeHtml(l.thua || '')}"
                          data-cassava-locate-field="${this.escapeHtml(l.fieldKey || l.coord || '')}"
                          class="bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-slate-950 border border-amber-300 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer">
                          <i class="fa-solid fa-location-crosshairs"></i> Đi tới ô
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==================== MODAL PHIẾU HỒ SƠ THỬA 13 CÔNG ĐOẠN ====================
    openParcelDetailModal(parcelIdx, readOnly, canViewAll) {
      const p = this.parcels[parcelIdx];
      if (!p) return;
      const existing = document.getElementById('cassava-parcel-detail-modal');
      if (existing) existing.remove();

      // Gom các field theo groupTitle để hiển thị thẻ rõ ràng
      const sections = [];
      PARCEL_FIELDS.forEach(f => {
        if (f.type.startsWith('calc_')) return;
        let sec = sections.find(s => s.title === f.groupTitle);
        if (!sec) {
          sec = { title: f.groupTitle, fields: [] };
          sections.push(sec);
        }
        sec.fields.push(f);
      });

      const modal = document.createElement('div');
      modal.id = 'cassava-parcel-detail-modal';
      modal.className = 'fixed inset-0 z-[9998] bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5';
      modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
          <div class="px-5 py-3.5 bg-emerald-900 text-white flex items-center justify-between gap-3">
            <div>
              <h3 class="font-extrabold text-sm sm:text-base uppercase flex items-center gap-2">
                <i class="fa-solid fa-seedling text-emerald-300"></i>
                <span>Hồ Sơ Kỹ Thuật Thửa Đất — ${this.escapeHtml(p.team)} • Lô ${this.escapeHtml(p.lo)} • Thửa ${this.escapeHtml(p.thua)}</span>
              </h3>
              <p class="text-[11px] text-emerald-200 mt-0.5">
                Đất trống tự tính: <b>${this.fmtNum(this.calcParcelEmptyArea(p))} ha</b> • Năng suất thu hoạch: <b>${this.fmtNum(this.calcParcelYield(p))} Tấn/ha</b>
              </p>
            </div>
            <button type="button" data-pmodal-close="1" class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-lg leading-none cursor-pointer">&times;</button>
          </div>

          <div class="p-4 sm:p-5 overflow-y-auto space-y-4 bg-slate-50 flex-1 text-xs">
            <!-- Thông tin định danh Lô / Thửa -->
            <div class="bg-white p-3.5 rounded-xl border border-emerald-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Đội sản xuất</label>
                ${canViewAll && !readOnly ? `
                  <select data-pmodal-meta="team" class="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-800">
                    ${TEAMS.map(t => `<option value="${t}" ${p.team === t ? 'selected' : ''}>${formatTeamLabel(t)}</option>`).join('')}
                  </select>
                ` : `<div class="p-2 bg-slate-100 rounded-lg font-bold text-slate-800">${this.escapeHtml(formatTeamLabel(p.team))}</div>`}
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Số Lô</label>
                <input type="text" data-pmodal-meta="lo" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(p.lo || '')}"
                  class="w-full p-2 border border-slate-300 rounded-lg font-extrabold text-slate-800 focus:border-emerald-500 outline-none">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-500 uppercase mb-1">Thửa số</label>
                <input type="text" data-pmodal-meta="thua" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(p.thua || '')}"
                  class="w-full p-2 border border-slate-300 rounded-lg font-extrabold text-slate-800 focus:border-emerald-500 outline-none">
              </div>
            </div>

            <!-- Các nhóm công đoạn -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              ${sections.map(sec => `
                <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
                  <div class="font-extrabold text-emerald-900 uppercase text-[11px] pb-2 mb-2.5 border-b border-slate-100 flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>${this.escapeHtml(sec.title)}</span>
                  </div>
                  <div class="grid grid-cols-2 gap-2.5">
                    ${sec.fields.map(f => `
                      <div class="${f.type === 'str' ? 'col-span-2' : ''}">
                        <label class="block text-[11px] font-semibold text-slate-500 mb-1">${this.escapeHtml(f.label)}</label>
                        ${f.type === 'date' ? `
                          <input type="date" data-pmodal-key="${f.key}" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(p[f.key] || '')}"
                            class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-semibold text-slate-800 focus:border-emerald-500 outline-none">
                        ` : (f.type === 'str' ? `
                          <input type="text" data-pmodal-key="${f.key}" ${readOnly ? 'disabled' : ''} value="${this.escapeHtml(p[f.key] || '')}" placeholder="Nhập ${this.escapeHtml(f.short.toLowerCase())}..."
                            class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-semibold text-slate-800 focus:border-emerald-500 outline-none">
                        ` : `
                          <input type="number" step="0.01" data-pmodal-key="${f.key}" ${readOnly ? 'disabled' : ''} value="${p[f.key] ?? ''}" placeholder="0"
                            class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-800 focus:border-emerald-500 outline-none">
                        `)}
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-end gap-2">
            <button type="button" data-pmodal-close="1" class="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Đóng</button>
            ${!readOnly ? `
              <button type="button" data-pmodal-save="1" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer">
                <i class="fa-solid fa-check"></i> Lưu Hồ Sơ Thửa
              </button>
            ` : ''}
          </div>
        </div>
      `;

      modal.addEventListener('click', async (e) => {
        if (e.target === modal || e.target.closest('[data-pmodal-close]')) {
          modal.remove();
          return;
        }
        if (e.target.closest('[data-pmodal-save]')) {
          const teamEl = modal.querySelector('[data-pmodal-meta="team"]');
          const loEl = modal.querySelector('[data-pmodal-meta="lo"]');
          const thuaEl = modal.querySelector('[data-pmodal-meta="thua"]');
          if (teamEl) p.team = teamEl.value;
          if (loEl) p.lo = loEl.value.trim();
          if (thuaEl) p.thua = thuaEl.value.trim();

          modal.querySelectorAll('[data-pmodal-key]').forEach(inp => {
            const k = inp.getAttribute('data-pmodal-key');
            const fDef = PARCEL_FIELDS.find(f => f.key === k);
            if (!fDef) return;
            const prev = p[k] ?? '';
            let next = inp.value.trim();
            if (fDef.type === 'num') next = next === '' ? '' : (this.parseNumberInput(next));
            if (String(prev) !== String(next)) {
              this.recordParcelChange(p, fDef, prev, next);
              if (next === '') delete p[k];
              else p[k] = next;
            }
          });

          modal.remove();
          await this.syncParcelsToCloud(p.team);
          this.refreshAllMounted();
          this.notify(`Đã cập nhật hồ sơ Lô ${p.lo} - Thửa ${p.thua}!`, 'success');
        }
      });

      document.body.appendChild(modal);
    }

    // ==================== HỆ THỐNG ĐỐI SOÁT CHỐNG GHI ĐÈ & CẦU NỐI GOOGLE APPS SCRIPT REALTIME ====================
    renderPendingGsheetBanner(canViewAll, userTeam) {
      const scopedEvents = this.pendingLiveEvents.filter(ev => canViewAll || ev.team === userTeam);
      const hasLive = scopedEvents.length > 0;
      const hasSnap = !!this.pendingFullSnapshot;
      if (!hasLive && !hasSnap) return '';

      const latestUser = hasLive
        ? (scopedEvents[0].user || 'Google Sheet')
        : (this.pendingFullSnapshot.pushedBy || 'Google Sheet');
      const latestTime = hasLive
        ? (scopedEvents[0].changedAt || '')
        : this.fmtDateVN((this.pendingFullSnapshot.pushedAt || '').slice(0, 10));

      return `
        <div class="bg-amber-50 border-2 border-amber-400 rounded-2xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-start sm:items-center gap-3">
            <span class="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center text-lg font-black shrink-0 shadow-sm">
              <i class="fa-solid fa-bell"></i>
            </span>
            <div class="text-xs">
              <div class="font-extrabold text-amber-950 text-sm flex flex-wrap items-center gap-2">
                <span>Phát hiện dữ liệu mới từ Google Sheet đang chờ duyệt!</span>
                <span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  ${hasLive ? `${scopedEvents.length} ô vừa sửa trực tiếp` : 'Bản đồng bộ toàn bảng'}
                </span>
              </div>
              <p class="text-amber-900/90 mt-0.5">
                Người cập nhật gần nhất: <b>${this.escapeHtml(latestUser)}</b> ${latestTime ? `• Lúc: <b>${this.escapeHtml(latestTime)}</b>` : ''} —
                <i>Dữ liệu cũ trên App vẫn được bảo vệ an toàn cho tới khi bạn bấm Kiểm tra & Duyệt.</i>
              </p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-cassava-action="review-pending-gsheet"
              class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm flex items-center gap-1.5 transition cursor-pointer">
              <i class="fa-solid fa-code-compare"></i>
              <span>Xem Bảng Đối Soát & Duyệt</span>
            </button>
            <button type="button" data-cassava-action="dismiss-pending-gsheet"
              class="bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl transition cursor-pointer">
              Bỏ qua đợt này
            </button>
          </div>
        </div>
      `;
    }

    // So sánh chi tiết từng ô giữa dữ liệu hiện tại trên App và dữ liệu mới từ Google Sheet / File Excel
    computeParcelsDiff(incomingParcels, canViewAll, userTeam, actorLabel = 'Đồng bộ Google Sheet') {
      const scopedCurrent = this.parcels.filter(p => canViewAll || p.team === userTeam);
      const scopedIncoming = (incomingParcels || []).filter(p => canViewAll || p.team === userTeam);

      const curMap = new Map();
      scopedCurrent.forEach((p) => {
        curMap.set(this.parcelKey(p.team, p.lo, p.thua), p);
      });

      const cellDiffs = []; // { id, kind: 'fill_empty' | 'overwrite' | 'clear_old', team, lo, thua, sheetRow, fieldDef, oldVal, newVal, actor, changedAt }
      const newParcels = [];

      scopedIncoming.forEach((inc) => {
        const pk = this.parcelKey(inc.team, inc.lo, inc.thua);
        const cur = curMap.get(pk);
        if (!cur) {
          newParcels.push(inc);
          return;
        }
        PARCEL_FIELDS.forEach((f) => {
          if (f.type.startsWith('calc_')) return;
          const vOld = cur[f.key] === undefined || cur[f.key] === null ? '' : String(cur[f.key]).trim();
          const vNew = inc[f.key] === undefined || inc[f.key] === null ? '' : String(inc[f.key]).trim();
          if (vOld === vNew) return;
          if (f.type === 'num') {
            const n1 = vOld === '' ? NaN : parseFloat(vOld);
            const n2 = vNew === '' ? NaN : parseFloat(vNew);
            if (isFinite(n1) && isFinite(n2) && Math.abs(n1 - n2) < 1e-6) return;
          }

          let kind = 'overwrite'; // Mặc định: cả 2 bên đều có số khác nhau (Xung đột / Ghi đè)
          if (vOld === '' && vNew !== '') kind = 'fill_empty'; // Điền mới vào ô đang trống (An toàn 100%)
          else if (vOld !== '' && vNew === '') kind = 'clear_old'; // Bên Sheet trống nhưng trên App đang có dữ liệu (Nguy cơ mất số App!)

          const rowNo = inc.sheetRow || cur.sheetRow || '';
          cellDiffs.push({
            id: `DIFF_${pk}_${f.key}`,
            kind,
            team: inc.team,
            lo: inc.lo,
            thua: inc.thua,
            sheetRow: rowNo,
            coord: rowNo ? `${f.coord}${rowNo}` : f.coord,
            fieldKey: f.key,
            fieldDef: f,
            oldVal: vOld,
            newVal: vNew,
            actor: inc._actor || actorLabel,
            changedAt: inc._changedAt || this.nowDateTimeVN()
          });
        });
      });

      const fillEmptyCount = cellDiffs.filter(d => d.kind === 'fill_empty').length;
      const overwriteCount = cellDiffs.filter(d => d.kind === 'overwrite').length;
      const clearOldCount = cellDiffs.filter(d => d.kind === 'clear_old').length;

      return {
        cellDiffs,
        newParcels,
        fillEmptyCount,
        overwriteCount,
        clearOldCount,
        totalChanges: cellDiffs.length + newParcels.length
      };
    }

    // Chuyển danh sách sự kiện Live từ Google Apps Script thành cấu trúc diff chuẩn để duyệt
    buildDiffReportFromLiveEvents(canViewAll, userTeam) {
      const scopedEvents = this.pendingLiveEvents.filter(ev => canViewAll || ev.team === userTeam);
      // Gộp theo cùng (team, lo, thua, fieldKey) — lấy sự kiện mới nhất ở đầu mảng
      const seenCell = new Set();
      const cellDiffs = [];
      const eventIds = [];

      scopedEvents.forEach(ev => {
        if (ev.id) eventIds.push(ev.id);
        const fDef = PARCEL_FIELDS.find(f => f.key === ev.fieldKey);
        if (!fDef) return;
        const cKey = `${this.parcelKey(ev.team, ev.lo, ev.thua)}||${ev.fieldKey}`;
        if (seenCell.has(cKey)) return;
        seenCell.add(cKey);

        const curParcel = this.parcels.find(p =>
          p.team === ev.team &&
          String(p.lo).trim() === String(ev.lo).trim() &&
          String(p.thua).trim() === String(ev.thua).trim()
        );
        const vOld = curParcel && curParcel[fDef.key] !== undefined && curParcel[fDef.key] !== null
          ? String(curParcel[fDef.key]).trim()
          : '';
        const vNew = ev.newVal === undefined || ev.newVal === null ? '' : String(ev.newVal).trim();
        if (vOld === vNew) return;

        let kind = 'overwrite';
        if (vOld === '' && vNew !== '') kind = 'fill_empty';
        else if (vOld !== '' && vNew === '') kind = 'clear_old';

        cellDiffs.push({
          id: ev.id || `LIVE_${cKey}`,
          eventId: ev.id,
          kind,
          team: ev.team,
          lo: ev.lo,
          thua: ev.thua,
          sheetRow: ev.sheetRow || (curParcel && curParcel.sheetRow) || '',
          coord: ev.coord || fDef.coord,
          fieldKey: fDef.key,
          fieldDef: fDef,
          oldVal: vOld,
          newVal: vNew,
          actor: ev.user || 'Google Sheet',
          changedAt: ev.changedAt || this.nowDateTimeVN()
        });
      });

      return {
        isLiveEvents: true,
        allEventIds: eventIds,
        cellDiffs,
        newParcels: [],
        fillEmptyCount: cellDiffs.filter(d => d.kind === 'fill_empty').length,
        overwriteCount: cellDiffs.filter(d => d.kind === 'overwrite').length,
        clearOldCount: cellDiffs.filter(d => d.kind === 'clear_old').length,
        totalChanges: cellDiffs.length
      };
    }

    // Áp dụng danh sách các ô đã được người dùng tích chọn trong Bảng Đối Soát
    async applyApprovedDiffs(diffReport, selectedIdsSet, includeNewParcels, canViewAll, userTeam, snapshotTimestamp = '') {
      let appliedCells = 0;
      let addedParcels = 0;
      const touchedTeams = new Set();
      let firstChangedTarget = null;

      // 1. Thêm thửa mới (nếu có và được tích chọn)
      if (includeNewParcels && Array.isArray(diffReport.newParcels) && diffReport.newParcels.length > 0) {
        diffReport.newParcels.forEach(np => {
          this.parcels.push(this.compactParcel(np));
          touchedTeams.add(np.team);
          addedParcels++;
          this.recentParcelHighlights.set(this.parcelKey(np.team, np.lo, np.thua), 1);
          if (!firstChangedTarget) {
            firstChangedTarget = { team: np.team, lo: np.lo, thua: np.thua, fieldKey: 'dtTrong' };
          }
        });
      }

      // 2. Cập nhật chính xác từng ô được duyệt & tự ghi vào Tab 4 "Theo Dõi Thay Đổi"
      diffReport.cellDiffs.forEach(d => {
        if (!selectedIdsSet.has(d.id)) return;
        let targetParcel = this.parcels.find(p =>
          p.team === d.team &&
          String(p.lo).trim() === String(d.lo).trim() &&
          String(p.thua).trim() === String(d.thua).trim()
        );
        if (!targetParcel) {
          targetParcel = { id: 'P_' + (d.sheetRow || Date.now()), sheetRow: d.sheetRow || '', team: d.team, lo: d.lo, thua: d.thua };
          this.parcels.push(targetParcel);
        }
        const prevVal = targetParcel[d.fieldKey] ?? '';
        const nextVal = d.fieldDef.type === 'num'
          ? (d.newVal === '' ? '' : this.parseNumberInput(d.newVal))
          : d.newVal;

        this.recordParcelChange(targetParcel, d.fieldDef, prevVal, nextVal, d.actor, d.changedAt);
        if (nextVal === '') delete targetParcel[d.fieldKey];
        else targetParcel[d.fieldKey] = nextVal;

        touchedTeams.add(targetParcel.team);
        appliedCells++;
        if (!firstChangedTarget) {
          firstChangedTarget = { team: targetParcel.team, lo: targetParcel.lo, thua: targetParcel.thua, fieldKey: d.fieldKey };
        }
      });

      // Đánh dấu toàn bộ sự kiện Live trong đợt duyệt này là đã xử lý để không báo lặp lại
      if (diffReport.isLiveEvents && Array.isArray(diffReport.allEventIds)) {
        diffReport.allEventIds.forEach(id => this.appliedGsheetEventIds.add(id));
        this.saveAppliedGsheetEventIds();
        this.pendingLiveEvents = this.pendingLiveEvents.filter(ev => !this.appliedGsheetEventIds.has(ev.id));
      }
      if (snapshotTimestamp) {
        localStorage.setItem(LAST_SYNCED_SNAPSHOT_TS_KEY, snapshotTimestamp);
        this.pendingFullSnapshot = null;
      }

      await this.syncParcelsToCloud(touchedTeams.size === 1 ? Array.from(touchedTeams)[0] : null);

      // Chuyển thẳng sang chế độ lọc "Thửa vừa cập nhật" hoặc nhảy tới ô đầu tiên vừa đổi để nhìn thấy ngay!
      if (appliedCells > 0 || addedParcels > 0) {
        this.activeMainTab = 'summer';
        if (this.recentParcelHighlights.size > 1) {
          this.parcelStatusFilter = 'RECENT_UPDATED';
          this.activeStageGroup = 'summary';
          this.parcelSearch = '';
        } else if (firstChangedTarget) {
          const fDef = PARCEL_FIELDS.find(f => f.key === firstChangedTarget.fieldKey);
          this.activeStageGroup = fDef ? fDef.group : 'summary';
          this.focusedCellTarget = firstChangedTarget;
        }
      }

      this.refreshAllMounted();
      this.notify(
        `Đã cập nhật an toàn ${appliedCells} ô${addedParcels > 0 ? ` và ${addedParcels} thửa mới` : ''}! Đã tô sáng vị trí mới & lưu vào Theo Dõi Thay Đổi.`,
        'success'
      );
      return { appliedCells, addedParcels };
    }

    // Hộp thoại Bảng Đối Soát Chống Ghi Đè (Preview Diff Modal)
    openDiffReviewModal(diffReport, canViewAll, userTeam, options = {}) {
      const existing = document.getElementById('cassava-diff-review-modal');
      if (existing) existing.remove();

      if (!diffReport || diffReport.totalChanges === 0) {
        if (options.snapshotTimestamp) {
          localStorage.setItem(LAST_SYNCED_SNAPSHOT_TS_KEY, options.snapshotTimestamp);
          this.pendingFullSnapshot = null;
          this.refreshAllMounted();
        }
        this.notify('Dữ liệu trên App và bản Google Sheet hoàn toàn trùng khớp 100% (không có ô nào thay đổi)!', 'success');
        return Promise.resolve(false);
      }

      return new Promise((resolve) => {
        const modal = document.createElement('div');
        modal.id = 'cassava-diff-review-modal';
        modal.className = 'fixed inset-0 z-[10000] bg-slate-900/70 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5';

        const fmtVal = (v, fDef) => {
          if (v === '' || v === null || v === undefined) return '<span class="italic text-slate-400">Trống</span>';
          if (fDef.type === 'date') return this.escapeHtml(this.fmtDateVN(v));
          if (fDef.type === 'num') return this.escapeHtml(this.fmtNum(v));
          return this.escapeHtml(v);
        };

        const badgeForKind = (kind) => {
          if (kind === 'fill_empty') {
            return '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold whitespace-nowrap">Điền ô mới (An toàn)</span>';
          }
          if (kind === 'clear_old') {
            return '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold whitespace-nowrap">Sheet trống (Giữ số App!)</span>';
          }
          return '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold whitespace-nowrap">Đè dữ liệu cũ</span>';
        };

        modal.innerHTML = `
          <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <!-- Header -->
            <div class="px-5 py-3.5 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white flex items-center justify-between gap-3">
              <div>
                <h3 class="font-extrabold text-sm sm:text-base uppercase flex items-center gap-2">
                  <i class="fa-solid fa-shield-halved text-amber-300"></i>
                  <span>Bảng Đối Soát & Bảo Vệ Dữ Liệu Trước Khi Cập Nhật</span>
                </h3>
                <p class="text-[11px] text-emerald-200 mt-0.5">
                  Kiểm tra chính xác vị trí ô thay đổi, ai cập nhật và chọn chế độ duyệt để không bao giờ bị đè mất số liệu cũ ngoài ý muốn.
                </p>
              </div>
              <button type="button" data-diff-close="1" class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white text-lg leading-none cursor-pointer">&times;</button>
            </div>

            <!-- Thống kê 3 nhóm thay đổi & Nút chọn nhanh -->
            <div class="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between">
                  <div>
                    <div class="text-[10px] font-extrabold text-emerald-700 uppercase">1. Ô Điền Mới (App đang trống)</div>
                    <div class="text-base font-black text-emerald-900">${diffReport.fillEmptyCount} ô <span class="text-[11px] font-semibold text-emerald-700">• An toàn 100%</span></div>
                  </div>
                  <i class="fa-solid fa-circle-plus text-emerald-500 text-xl"></i>
                </div>

                <div class="bg-amber-50 border border-amber-300 rounded-xl p-2.5 flex items-center justify-between">
                  <div>
                    <div class="text-[10px] font-extrabold text-amber-800 uppercase">2. Ô Sửa Đè Số Cũ Trên App</div>
                    <div class="text-base font-black text-amber-950">${diffReport.overwriteCount} ô <span class="text-[11px] font-semibold text-amber-800">• Cần kiểm tra</span></div>
                  </div>
                  <i class="fa-solid fa-triangle-exclamation text-amber-500 text-xl"></i>
                </div>

                <div class="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between">
                  <div>
                    <div class="text-[10px] font-extrabold text-rose-700 uppercase">3. Ô Bên Sheet Trống (App có số)</div>
                    <div class="text-base font-black text-rose-900">${diffReport.clearOldCount} ô <span class="text-[11px] font-semibold text-rose-700">• Mặc định KHÔNG xóa</span></div>
                  </div>
                  <i class="fa-solid fa-lock text-rose-400 text-xl"></i>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-bold text-slate-600 mr-1">Chọn nhanh:</span>
                  <button type="button" data-diff-preset="safe"
                    class="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold border border-emerald-300 transition cursor-pointer">
                    Chỉ chọn ô điền mới (Không đè số cũ)
                  </button>
                  <button type="button" data-diff-preset="fill_and_overwrite"
                    class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold border border-amber-300 transition cursor-pointer">
                    Chọn ô mới + ô sửa đè (Giữ ô Sheet trống)
                  </button>
                  <button type="button" data-diff-preset="all"
                    class="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold transition cursor-pointer">
                    Chọn tất cả (${diffReport.cellDiffs.length})
                  </button>
                  <button type="button" data-diff-preset="none"
                    class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-semibold transition cursor-pointer">
                    Bỏ chọn hết
                  </button>
                </div>

                ${diffReport.newParcels.length > 0 ? `
                  <label class="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-300 text-sky-900 font-extrabold px-2.5 py-1 rounded-lg cursor-pointer">
                    <input type="checkbox" id="cb-diff-include-new-parcels" checked class="accent-sky-600 rounded">
                    <span>Thêm ${diffReport.newParcels.length} thửa mới chưa có trên App</span>
                  </label>
                ` : ''}
              </div>
            </div>

            <!-- Bảng chi tiết từng ô thay đổi -->
            <div class="overflow-y-auto flex-1">
              <table class="w-full text-xs border-collapse">
                <thead class="sticky top-0 z-10">
                  <tr class="bg-slate-800 text-white font-bold text-center">
                    <th class="p-2.5 border-r border-slate-700 w-10">Duyệt</th>
                    <th class="p-2.5 border-r border-slate-700 w-28">Phân loại</th>
                    <th class="p-2.5 border-r border-slate-700 w-16">Ô</th>
                    <th class="p-2.5 border-r border-slate-700 w-20">Đội</th>
                    <th class="p-2.5 border-r border-slate-700 w-16">Lô</th>
                    <th class="p-2.5 border-r border-slate-700 w-14">Thửa</th>
                    <th class="p-2.5 border-r border-slate-700 text-left min-w-[190px]">Hạng mục công việc</th>
                    <th class="p-2.5 border-r border-slate-700 w-28 bg-slate-900">Đang có trên App</th>
                    <th class="p-2.5 border-r border-slate-700 w-28 bg-emerald-950 text-emerald-200">Mới từ Sheet</th>
                    <th class="p-2.5 min-w-[150px]">Người sửa & Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  ${diffReport.cellDiffs.length === 0 ? `
                    <tr><td colspan="10" class="p-6 text-center text-slate-500">Không có ô lẻ nào thay đổi (chỉ có ${diffReport.newParcels.length} thửa mới).</td></tr>
                  ` : diffReport.cellDiffs.map(d => {
                    // Mặc định: tích chọn fill_empty & overwrite (nếu là sự kiện Live gõ trực tiếp thì chọn cả clear_old; nếu là import file lớn thì BỎ tích clear_old để không xóa nhầm số trên App!)
                    const defaultChecked = d.kind === 'fill_empty' || d.kind === 'overwrite' || !!diffReport.isLiveEvents;
                    const rowBg = d.kind === 'overwrite'
                      ? 'bg-amber-50/45 hover:bg-amber-50'
                      : (d.kind === 'clear_old' ? 'bg-rose-50/40 hover:bg-rose-50' : 'hover:bg-emerald-50/40');
                    return `
                      <tr class="border-b border-slate-200 text-center ${rowBg}">
                        <td class="p-2 border-r border-slate-200">
                          <input type="checkbox" class="cassava-diff-item-cb w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                            value="${this.escapeHtml(d.id)}" data-diff-kind="${d.kind}" ${defaultChecked ? 'checked' : ''}>
                        </td>
                        <td class="p-2 border-r border-slate-200">${badgeForKind(d.kind)}</td>
                        <td class="p-2 border-r border-slate-200 font-mono font-bold text-slate-700">${this.escapeHtml(d.coord)}</td>
                        <td class="p-2 border-r border-slate-200 font-semibold text-slate-700">${this.escapeHtml(d.team)}</td>
                        <td class="p-2 border-r border-slate-200 font-extrabold text-slate-900">${this.escapeHtml(d.lo)}</td>
                        <td class="p-2 border-r border-slate-200 font-bold text-slate-700">${this.escapeHtml(d.thua)}</td>
                        <td class="p-2 border-r border-slate-200 text-left font-medium text-slate-800">${this.escapeHtml(d.fieldDef.groupTitle)} — <b>${this.escapeHtml(d.fieldDef.label)}</b></td>
                        <td class="p-2 border-r border-slate-200 font-bold text-slate-600">${fmtVal(d.oldVal, d.fieldDef)}</td>
                        <td class="p-2 border-r border-slate-200 font-extrabold text-emerald-800 bg-emerald-50/50">${fmtVal(d.newVal, d.fieldDef)}</td>
                        <td class="p-2 text-left text-[11px]">
                          <div class="font-bold text-slate-800 truncate">${this.escapeHtml(d.actor)}</div>
                          <div class="text-slate-400">${this.escapeHtml(d.changedAt)}</div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

            <!-- Footer -->
            <div class="px-5 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div id="diff-selected-counter" class="font-bold text-slate-700"></div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-diff-close="1"
                  class="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer">
                  Hủy (Giữ nguyên dữ liệu cũ)
                </button>
                <button type="button" data-diff-apply="1"
                  class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer">
                  <i class="fa-solid fa-check-double"></i>
                  <span>Áp Dụng Các Ô Đã Chọn & Đánh Dấu Vị Trí</span>
                </button>
              </div>
            </div>
          </div>
        `;

        const updateCounter = () => {
          const cbs = Array.from(modal.querySelectorAll('.cassava-diff-item-cb'));
          const checked = cbs.filter(c => c.checked).length;
          const newParcelsCb = modal.querySelector('#cb-diff-include-new-parcels');
          const npCount = (newParcelsCb && newParcelsCb.checked) ? diffReport.newParcels.length : 0;
          const el = modal.querySelector('#diff-selected-counter');
          if (el) {
            el.innerHTML = `Đang chọn duyệt: <b class="text-emerald-700 text-sm">${checked}</b> / ${cbs.length} ô thay đổi` +
              (npCount > 0 ? ` + <b class="text-sky-700">${npCount} thửa mới</b>` : '');
          }
        };

        modal.addEventListener('change', updateCounter);
        modal.addEventListener('click', async (e) => {
          if (e.target === modal || e.target.closest('[data-diff-close]')) {
            modal.remove();
            resolve(false);
            return;
          }
          const presetBtn = e.target.closest('[data-diff-preset]');
          if (presetBtn) {
            const mode = presetBtn.getAttribute('data-diff-preset');
            modal.querySelectorAll('.cassava-diff-item-cb').forEach(cb => {
              const kind = cb.getAttribute('data-diff-kind');
              if (mode === 'safe') cb.checked = (kind === 'fill_empty');
              else if (mode === 'fill_and_overwrite') cb.checked = (kind === 'fill_empty' || kind === 'overwrite');
              else if (mode === 'all') cb.checked = true;
              else cb.checked = false;
            });
            updateCounter();
            return;
          }
          if (e.target.closest('[data-diff-apply]')) {
            const selectedIds = new Set(
              Array.from(modal.querySelectorAll('.cassava-diff-item-cb'))
                .filter(cb => cb.checked)
                .map(cb => cb.value)
            );
            const newParcelsCb = modal.querySelector('#cb-diff-include-new-parcels');
            const includeNew = !!(newParcelsCb && newParcelsCb.checked);
            if (selectedIds.size === 0 && (!includeNew || diffReport.newParcels.length === 0)) {
              this.notify('Bạn chưa tích chọn ô nào để áp dụng!', 'warning');
              return;
            }
            modal.remove();
            await this.applyApprovedDiffs(diffReport, selectedIds, includeNew, canViewAll, userTeam, options.snapshotTimestamp || '');
            resolve(true);
          }
        });

        document.body.appendChild(modal);
        updateCounter();
      });
    }

    // Trả về mã nguồn Google Apps Script hoàn chỉnh ngay trong trình duyệt để người dùng bấm "Sao chép 1 chạm"
    getEmbeddedGoogleAppsScriptCode() {
      const colEntries = PARCEL_FIELDS
        .filter(f => !f.type.startsWith('calc_'))
        .map(f => `  ${f.col + 1}: { key: '${f.key}', coord: '${f.coord}', type: '${f.type}', title: '${f.groupTitle} - ${f.label}' }`)
        .join(',\n');

      return [
        '/**',
        ' * CẦU NỐI TỰ ĐỘNG REALTIME: GOOGLE SHEET ("TỔNG-HỢP-MÌ-2026") ---> WEB APP DNKC',
        ' * Tự động bắt Tên/Email người sửa, Tọa độ ô, Đội, Lô, Thửa, Giá trị cũ -> mới và báo ngay sang App!',
        ' */',
        "const DNKC_FIREBASE_PROJECT_ID = 'bc-hangngay-dnkc';",
        'const DNKC_TARGET_SHEET_REGEX = /vụ\\s*hè\\s*thu|chi\\s*tiết\\s*vụ/i;',
        "const DNKC_AUDIT_SHEET_NAME = 'Theo dõi thay đổi';",
        'const DNKC_COL_MAP = {',
        colEntries,
        '};',
        '',
        'function caiDatTuDong1Lan() {',
        '  const ss = SpreadsheetApp.getActive();',
        '  ScriptApp.getProjectTriggers().forEach(t => {',
        "    if (t.getHandlerFunction() === 'onSheetEditPushToDNKC') ScriptApp.deleteTrigger(t);",
        '  });',
        "  ScriptApp.newTrigger('onSheetEditPushToDNKC').forSpreadsheet(ss).onEdit().create();",
        "  const owner = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '';",
        "  if (owner) PropertiesService.getScriptProperties().setProperty('FALLBACK_EDITOR', owner);",
        "  SpreadsheetApp.getUi().alert('CÀI ĐẶT THÀNH CÔNG 100%! Mọi chỉnh sửa trên sheet Chi tiết Vụ Hè thu sẽ tự động ghi nhận Email người sửa và đẩy sang App DNKC!');",
        '}',
        '',
        'function onOpen() {',
        "  SpreadsheetApp.getUi().createMenu('🌱 Đồng Bộ App DNKC')",
        "    .addItem('⚡ Kích hoạt đồng bộ tự động (Chạy 1 lần)', 'caiDatTuDong1Lan')",
        "    .addItem('📤 Đẩy toàn bộ 394 thửa sang App ngay', 'dayToanBoSheetSangApp')",
        '    .addToUi();',
        '}',
        '',
        'function chuanHoaTenDoi(raw) {',
        "  const s = String(raw || '').toLowerCase();",
        "  if (s.indexOf('1') >= 0) return 'Đội 01';",
        "  if (s.indexOf('2') >= 0) return 'Đội 02';",
        "  if (s.indexOf('3') >= 0) return 'Đội 03';",
        "  return '';",
        '}',
        '',
        'function chuanHoaGiaTri(cellVal, dispVal, type) {',
        "  if (cellVal === '' || cellVal === null || cellVal === undefined || dispVal === '-') return '';",
        "  if (type === 'date') {",
        "    if (Object.prototype.toString.call(cellVal) === '[object Date]' && !isNaN(cellVal.getTime())) {",
        "      return Utilities.formatDate(cellVal, Session.getScriptTimeZone() || 'Asia/Phnom_Penh', 'yyyy-MM-dd');",
        '    }',
        "    const m = String(dispVal || cellVal).trim().match(/^(\\d{1,2})[\\/\\-](\\d{1,2})[\\/\\-](\\d{4})$/);",
        "    if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);",
        '    return String(dispVal || cellVal).trim();',
        '  }',
        "  if (type === 'num') {",
        "    if (Object.prototype.toString.call(cellVal) === '[object Date]') {",
        "      const nDisp = parseFloat(String(dispVal || '').replace(/,/g, '').trim());",
        "      return isFinite(nDisp) ? nDisp : '';",
        '    }',
        "    const n = typeof cellVal === 'number' ? cellVal : parseFloat(String(dispVal || cellVal).replace(/,/g, '').trim());",
        "    return isFinite(n) && Math.abs(n) > 1e-9 ? Math.round(n * 1000) / 1000 : '';",
        '  }',
        '  return String(dispVal || cellVal).trim();',
        '}',
        '',
        'function onSheetEditPushToDNKC(e) {',
        '  if (!e || !e.range) return;',
        '  const sheet = e.range.getSheet();',
        '  if (!DNKC_TARGET_SHEET_REGEX.test(sheet.getName())) return;',
        '  const startRow = e.range.getRow(), numRows = e.range.getNumRows();',
        '  const startCol = e.range.getColumn(), numCols = e.range.getNumColumns();',
        '  if (startRow + numRows - 1 < 4) return;',
        "  let editor = '';",
        "  try { editor = (e.user && e.user.getEmail ? e.user.getEmail() : '') || Session.getActiveUser().getEmail() || ''; } catch (err) {}",
        "  editor = editor ? (editor + ' (Google Sheet)') : ('Google Sheet (' + (PropertiesService.getScriptProperties().getProperty('FALLBACK_EDITOR') || 'Người sửa') + ')');",
        "  const tz = Session.getScriptTimeZone() || 'Asia/Phnom_Penh';",
        "  const nowVN = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm:ss');",
        '  const nowIso = new Date().toISOString();',
        '  const values = e.range.getValues(), dispValues = e.range.getDisplayValues();',
        '  const events = [], auditRows = [];',
        '  for (let rOff = 0; rOff < numRows; rOff++) {',
        '    const r = startRow + rOff;',
        '    if (r < 4) continue;',
        '    const idMeta = sheet.getRange(r, 1, 1, 3).getDisplayValues()[0];',
        '    const team = chuanHoaTenDoi(idMeta[0]);',
        "    const lo = String(idMeta[1] || '').trim(), thua = String(idMeta[2] || '').trim();",
        '    if (!team || !lo || /^TỔNG/i.test(lo) || /cộng/i.test(lo)) continue;',
        '    for (let cOff = 0; cOff < numCols; cOff++) {',
        '      const c = startCol + cOff, colDef = DNKC_COL_MAP[c];',
        '      if (!colDef) continue;',
        '      const newVal = chuanHoaGiaTri(values[rOff][cOff], dispValues[rOff][cOff], colDef.type);',
        "      const oldRaw = (numRows === 1 && numCols === 1 && e.oldValue !== undefined) ? e.oldValue : '';",
        "      const oldVal = oldRaw !== '' ? chuanHoaGiaTri(oldRaw, String(oldRaw), colDef.type) : '';",
        "      const coord = colDef.coord + r, evtId = 'GS_' + Date.now() + '_' + r + '_' + c + '_' + Math.floor(Math.random() * 900 + 100);",
        "      let diffStr = '-';",
        "      if (colDef.type === 'num' && oldRaw !== '') {",
        '        const d = Math.round(((parseFloat(newVal) || 0) - (parseFloat(oldVal) || 0)) * 100) / 100;',
        "        diffStr = d > 0 ? ('+' + d) : String(d);",
        '      }',
        '      events.push({ id: evtId, source: "gsheet_live", coord: coord, sheetRow: r, team: team, lo: lo, thua: thua, fieldKey: colDef.key, fieldType: colDef.type, task: colDef.title, sheetOldVal: oldVal, newVal: newVal, changedAt: nowVN, changedAtIso: nowIso, user: editor });',
        "      auditRows.push(['', coord, r, team, lo, thua, colDef.title, oldRaw !== '' ? oldVal : '-', newVal !== '' ? newVal : '-', diffStr, nowVN, editor]);",
        '    }',
        '  }',
        '  if (!events.length) return;',
        '  try { const as = SpreadsheetApp.getActive().getSheetByName(DNKC_AUDIT_SHEET_NAME); if (as) auditRows.forEach(ar => as.appendRow(ar)); } catch (err) {}',
        "  const docUrl = 'https://firestore.googleapis.com/v1/projects/' + DNKC_FIREBASE_PROJECT_ID + '/databases/(default)/documents/cassava_harvest_2026/gsheet_live_inbox';",
        '  let existing = [];',
        '  try {',
        "    const gr = UrlFetchApp.fetch(docUrl, { method: 'get', muteHttpExceptions: true });",
        '    if (gr.getResponseCode() === 200) {',
        '      const j = JSON.parse(gr.getContentText());',
        '      if (j.fields && j.fields.eventsJson && j.fields.eventsJson.stringValue) existing = JSON.parse(j.fields.eventsJson.stringValue) || [];',
        '    }',
        '  } catch (err) {}',
        '  const merged = events.concat(existing).slice(0, 250);',
        '  UrlFetchApp.fetch(docUrl, {',
        "    method: 'patch', contentType: 'application/json', muteHttpExceptions: true,",
        '    payload: JSON.stringify({ fields: { eventsJson: { stringValue: JSON.stringify(merged) }, lastEditor: { stringValue: editor }, lastUpdatedAt: { stringValue: nowIso }, totalEvents: { integerValue: String(merged.length) } } })',
        '  });',
        '}',
        '',
        'function dayToanBoSheetSangApp() {',
        '  const sheet = SpreadsheetApp.getActive().getSheets().find(s => DNKC_TARGET_SHEET_REGEX.test(s.getName()));',
        '  if (!sheet) return;',
        '  const lastRow = sheet.getLastRow(), lastCol = Math.min(sheet.getLastColumn(), 109);',
        '  const vals = sheet.getRange(4, 1, lastRow - 3, lastCol).getValues(), disps = sheet.getRange(4, 1, lastRow - 3, lastCol).getDisplayValues();',
        '  const snapshot = [];',
        '  for (let i = 0; i < vals.length; i++) {',
        '    const team = chuanHoaTenDoi(disps[i][0]), lo = String(disps[i][1] || "").trim(), thua = String(disps[i][2] || "").trim();',
        '    if (!team || !lo || /^TỔNG/i.test(lo) || /cộng/i.test(lo)) continue;',
        '    const p = { id: "P_" + (i + 4), sheetRow: i + 4, team: team, lo: lo, thua: thua };',
        '    Object.keys(DNKC_COL_MAP).forEach(cStr => {',
        '      const cIdx = parseInt(cStr, 10) - 1; if (cIdx >= lastCol) return;',
        '      const def = DNKC_COL_MAP[cStr], v = chuanHoaGiaTri(vals[i][cIdx], disps[i][cIdx], def.type);',
        '      if (v !== "") p[def.key] = v;',
        '    });',
        '    snapshot.push(p);',
        '  }',
        '  const editor = (Session.getActiveUser().getEmail() || "Quản trị Sheet") + " (Google Sheet)";',
        '  const docUrl = "https://firestore.googleapis.com/v1/projects/" + DNKC_FIREBASE_PROJECT_ID + "/databases/(default)/documents/cassava_harvest_2026/gsheet_full_snapshot";',
        '  UrlFetchApp.fetch(docUrl, { method: "patch", contentType: "application/json", muteHttpExceptions: true, payload: JSON.stringify({ fields: { parcelsJson: { stringValue: JSON.stringify(snapshot) }, pushedBy: { stringValue: editor }, pushedAt: { stringValue: new Date().toISOString() }, parcelCount: { integerValue: String(snapshot.length) } } }) });',
        '  SpreadsheetApp.getUi().alert("Đã đẩy " + snapshot.length + " thửa sang Bảng đối soát trên Web App DNKC!");',
        '}'
      ].join('\n');
    }

    openAppsScriptSetupModal() {
      const existing = document.getElementById('cassava-apps-script-modal');
      if (existing) existing.remove();
      const code = this.getEmbeddedGoogleAppsScriptCode();

      const modal = document.createElement('div');
      modal.id = 'cassava-apps-script-modal';
      modal.className = 'fixed inset-0 z-[10001] bg-slate-900/75 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5';
      modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
          <div class="px-5 py-3.5 bg-emerald-950 text-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-bolt text-amber-300"></i>
              <h3 class="font-extrabold text-sm uppercase">Cài Đặt Cầu Nối Tự Động Realtime Từ Google Sheet (1 Phút)</h3>
            </div>
            <button type="button" data-as-close="1" class="text-white/80 hover:text-white text-xl leading-none cursor-pointer">&times;</button>
          </div>

          <div class="p-5 overflow-y-auto space-y-3.5 text-xs flex-1">
            <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-emerald-950">
              <div class="font-extrabold text-xs uppercase text-emerald-900">Chỉ cần dán 1 lần duy nhất vào file Google Sheet "TỔNG-HỢP-MÌ-2026":</div>
              <ol class="list-decimal pl-5 space-y-1 font-medium">
                <li>Mở file <a href="${this.escapeHtml(this.gsheetUrl)}" target="_blank" rel="noopener" class="text-emerald-700 font-extrabold underline">Google Sheet TỔNG-HỢP-MÌ-2026</a>, trên menu trên cùng bấm <b>Tiện ích mở rộng (Extensions) → Apps Script</b>.</li>
                <li>Bấm nút <b>"Sao Chép Toàn Bộ Mã"</b> bên dưới, xóa vài dòng mặc định trong cửa sổ Apps Script rồi dán vào và bấm <b>Lưu (Ctrl + S)</b>.</li>
                <li>Ở thanh trên cùng của Apps Script, chọn hàm <b><code>caiDatTuDong1Lan</code></b> rồi bấm nút <b>Chạy (Run)</b> → Bấm Cho phép quyền (Review Permissions → Allow).</li>
              </ol>
              <div class="pt-1 text-[11px] text-emerald-800">
                ✅ <b>Xong!</b> Từ lúc đó không cần mở quyền công khai cho file Sheet nữa: ai gõ sửa bất kỳ ô nào trên Google Sheet là App tự nhận ngay <b>Email người sửa, Tọa độ ô, Đội/Lô/Thửa, Giá trị cũ → mới</b> và hiện lên <b>Bảng Đối Soát Chống Ghi Đè</b>!
              </div>
            </div>

            <div class="flex items-center justify-between">
              <span class="font-extrabold text-slate-700 uppercase text-[11px]">Mã Google Apps Script (<code>google-apps-script-sync.gs</code>):</span>
              <button type="button" data-as-copy="1"
                class="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                <i class="fa-solid fa-copy"></i> Sao Chép Toàn Bộ Mã
              </button>
            </div>

            <textarea id="cassava-apps-script-textarea" readonly
              class="w-full h-64 p-3 bg-slate-900 text-emerald-300 font-mono text-[11px] rounded-xl border border-slate-700 outline-none">${this.escapeHtml(code)}</textarea>
          </div>

          <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button type="button" data-as-close="1" class="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 cursor-pointer">Đóng</button>
          </div>
        </div>
      `;

      modal.addEventListener('click', async (e) => {
        if (e.target === modal || e.target.closest('[data-as-close]')) {
          modal.remove();
          return;
        }
        if (e.target.closest('[data-as-copy]')) {
          const ta = modal.querySelector('#cassava-apps-script-textarea');
          try {
            await navigator.clipboard.writeText(code);
          } catch (err) {
            if (ta) { ta.select(); document.execCommand('copy'); }
          }
          this.notify('Đã sao chép mã Google Apps Script! Hãy dán vào Tiện ích mở rộng → Apps Script trên Google Sheet.', 'success');
        }
      });

      document.body.appendChild(modal);
    }

    // ==================== MODAL ĐỒNG BỘ GOOGLE SHEET / IMPORT WORKBOOK ====================
    openGoogleSheetSyncModal(canViewAll, userTeam) {
      const existing = document.getElementById('cassava-gsheet-sync-modal');
      if (existing) existing.remove();
      const pendingCount = this.pendingLiveEvents.filter(ev => canViewAll || ev.team === userTeam).length;

      const modal = document.createElement('div');
      modal.id = 'cassava-gsheet-sync-modal';
      modal.className = 'fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4';
      modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
          <div class="px-5 py-3.5 bg-emerald-900 text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-table text-emerald-300"></i>
              <h3 class="font-extrabold text-sm uppercase">Đồng Bộ Thông Minh Google Sheet & Chống Ghi Đè</h3>
            </div>
            <button type="button" data-gs-close="1" class="text-white/80 hover:text-white text-xl leading-none cursor-pointer">&times;</button>
          </div>

          <div class="p-5 overflow-y-auto space-y-3.5 text-xs">
            <!-- Khối 0: Cầu nối Realtime tự động + Biết chính xác Email người sửa -->
            <div class="p-3.5 rounded-xl bg-gradient-to-r from-sky-50 to-emerald-50 border border-sky-300 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="font-extrabold text-sky-950 flex items-center gap-1.5">
                  <i class="fa-solid fa-bolt text-amber-500"></i>
                  <span>Tự Động Báo Realtime + Biết Tên/Email Người Sửa Bên Sheet</span>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">Khuyên dùng</span>
              </div>
              <p class="text-[11px] text-slate-700">
                Gắn đoạn mã cầu nối 1 phút vào Google Sheet: hễ ai sửa 1 ô trên Sheet là App tự nhận thông báo ngay lập tức kèm <b>Email người sửa, Tọa độ ô, Giá trị cũ → mới</b> mà không cần mở quyền công khai file!
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-gs-action="open-apps-script"
                  class="bg-sky-700 hover:bg-sky-800 text-white font-extrabold px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                  <i class="fa-solid fa-code"></i> Lấy Mã Google Apps Script & Hướng Dẫn 1 Phút
                </button>
                ${(pendingCount > 0 || this.pendingFullSnapshot) ? `
                  <button type="button" data-gs-action="review-live"
                    class="bg-rose-600 hover:bg-rose-700 text-white font-extrabold px-3 py-2 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                    <i class="fa-solid fa-bell"></i> Duyệt ${pendingCount || 'bản'} cập nhật đang chờ
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Cách 1: Link Google Sheet trực tiếp + Đối soát Diff -->
            <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <div class="font-extrabold text-emerald-900 flex items-center justify-between">
                <span>1. Quét & So Sánh Đối Soát Từ Link Google Sheet</span>
                <a href="${this.escapeHtml(this.gsheetUrl)}" target="_blank" rel="noopener" class="text-emerald-700 hover:underline font-bold">
                  Mở Sheet <i class="fa-solid fa-up-right-from-square text-[10px]"></i>
                </a>
              </div>
              <input type="url" id="input-cassava-gsheet-url" value="${this.escapeHtml(this.gsheetUrl)}"
                placeholder="Dán link Google Sheet https://docs.google.com/spreadsheets/d/..."
                class="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg font-medium text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <button type="button" data-gs-action="pull-url"
                  class="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                  <i class="fa-solid fa-magnifying-glass-chart"></i> Quét Thay Đổi & Xem Bảng Đối Soát
                </button>
                <label class="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 cursor-pointer">
                  <input type="checkbox" id="cb-cassava-auto-poll" ${this.autoPollUrlEnabled ? 'checked' : ''} class="accent-emerald-600 rounded">
                  <span>Tự kiểm tra ngầm mỗi 3 phút</span>
                </label>
              </div>
              <div id="gsheet-sync-status-msg" class="hidden text-[11px] p-2.5 rounded-lg"></div>
            </div>

            <!-- Cách 2: Upload file .xlsx tải về từ Google Sheet (cũng qua Bảng đối soát chống đè!) -->
            <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
              <div class="font-extrabold text-amber-900">2. Hoặc chọn file Excel (.xlsx) tải từ Google Sheet (Có Bảng đối soát chống ghi đè)</div>
              <p class="text-[11px] text-slate-600">
                App sẽ <b>so sánh từng ô</b> với dữ liệu đang có trên hệ thống và hiện danh sách các ô khác biệt để bạn kiểm tra trước khi lưu, không lo đè mất dữ liệu cũ.
              </p>
              <input type="file" id="input-cassava-master-xlsx" accept=".xlsx,.xls,.csv" class="hidden">
              <button type="button" data-gs-action="pick-file"
                class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                <i class="fa-solid fa-file-arrow-up"></i> Chọn File Excel (.xlsx) Để Đối Soát
              </button>
            </div>

            <!-- Cách 3: Khôi phục dữ liệu chuẩn -->
            <div class="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span class="text-[11px] text-slate-500">Khôi phục bản dữ liệu gốc 394 thửa (Đội 1, 2, 3):</span>
              <button type="button" data-gs-action="reset-seed"
                class="text-rose-600 hover:bg-rose-50 border border-rose-200 font-bold px-2.5 py-1 rounded-lg transition cursor-pointer">
                Khôi phục mốc chuẩn
              </button>
            </div>
          </div>
        </div>
      `;

      const statusBox = modal.querySelector('#gsheet-sync-status-msg');
      const showStatus = (html, isErr = false) => {
        statusBox.className = `text-[11px] p-2.5 rounded-lg border ${isErr ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-100 border-emerald-300 text-emerald-900'}`;
        statusBox.innerHTML = html;
        statusBox.classList.remove('hidden');
      };

      const autoPollCb = modal.querySelector('#cb-cassava-auto-poll');
      if (autoPollCb) {
        autoPollCb.addEventListener('change', () => {
          this.autoPollUrlEnabled = autoPollCb.checked;
          localStorage.setItem(AUTO_POLL_GSHEET_KEY, this.autoPollUrlEnabled ? '1' : '0');
          if (this.autoPollUrlEnabled) this.startAutoUrlPolling();
          else this.stopAutoUrlPolling();
        });
      }

      const fileInp = modal.querySelector('#input-cassava-master-xlsx');
      fileInp.addEventListener('change', async (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        modal.remove();
        await this.importWorkbookBuffer(await f.arrayBuffer(), canViewAll, userTeam, {
          interactiveDiff: true,
          sourceActor: `${this.currentActorName()} (Import file ${f.name})`
        });
      });

      modal.addEventListener('click', async (e) => {
        if (e.target === modal || e.target.closest('[data-gs-close]')) {
          modal.remove();
          return;
        }
        const actBtn = e.target.closest('[data-gs-action]');
        if (!actBtn) return;
        const act = actBtn.getAttribute('data-gs-action');

        if (act === 'open-apps-script') {
          this.openAppsScriptSetupModal();
        } else if (act === 'review-live') {
          modal.remove();
          this.openPendingGsheetReview(canViewAll, userTeam);
        } else if (act === 'pick-file') {
          fileInp.value = '';
          fileInp.click();
        } else if (act === 'reset-seed') {
          if (!confirm('Khôi phục dữ liệu 394 thửa Vụ Hè Thu về mốc chuẩn từ Google Sheet (và làm trống lịch sử thay đổi)?')) return;
          this.parcels = JSON.parse(JSON.stringify(window.CASSAVA_SUMMER_PARCELS_SEED || []));
          this.changeLogs = [];
          this.recentCellHighlights.clear();
          this.recentParcelHighlights.clear();
          await this.syncParcelsToCloud();
          this.refreshAllMounted();
          modal.remove();
          this.notify('Đã khôi phục 394 thửa chuẩn từ Google Sheet!', 'success');
        } else if (act === 'pull-url') {
          const urlVal = modal.querySelector('#input-cassava-gsheet-url').value.trim();
          const m = urlVal.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
          if (!m) {
            showStatus('Link Google Sheet không hợp lệ. Vui lòng dán đúng link có dạng <code>docs.google.com/spreadsheets/d/...</code>', true);
            return;
          }
          this.gsheetUrl = urlVal;
          localStorage.setItem(GSHEET_URL_KEY, urlVal);
          const exportUrl = `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=xlsx`;
          showStatus('<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang kết nối Google Sheet và phân tích các ô thay đổi...');
          try {
            const resp = await fetch(exportUrl);
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const buf = await resp.arrayBuffer();
            modal.remove();
            await this.importWorkbookBuffer(buf, canViewAll, userTeam, {
              interactiveDiff: true,
              sourceActor: `${this.currentActorName()} (Đồng bộ Link Google Sheet)`
            });
          } catch (err) {
            showStatus(
              `<b>File Google Sheet hiện đang để chế độ Riêng tư</b> nên trình duyệt không đọc ẩn danh qua Link được.<br>` +
              `👉 <b>Giải pháp tối ưu nhất:</b> Bấm nút màu xanh dương <b>"Lấy Mã Google Apps Script & Hướng Dẫn 1 Phút"</b> ngay phía trên để Google Sheet tự động bắn mọi thay đổi + Email người sửa sang App mà không cần mở công khai file!`,
              true
            );
          }
        }
      });

      document.body.appendChild(modal);
    }

    openPendingGsheetReview(canViewAll, userTeam) {
      const scopedEvents = this.pendingLiveEvents.filter(ev => canViewAll || ev.team === userTeam);
      if (scopedEvents.length > 0) {
        const diffReport = this.buildDiffReportFromLiveEvents(canViewAll, userTeam);
        return this.openDiffReviewModal(diffReport, canViewAll, userTeam);
      }
      if (this.pendingFullSnapshot && Array.isArray(this.pendingFullSnapshot.incomingParcels)) {
        const snap = this.pendingFullSnapshot;
        const diffReport = this.computeParcelsDiff(snap.incomingParcels, canViewAll, userTeam, snap.pushedBy || 'Google Sheet');
        return this.openDiffReviewModal(diffReport, canViewAll, userTeam, { snapshotTimestamp: snap.pushedAt });
      }
      this.notify('Hiện không có thay đổi mới nào đang chờ duyệt.', 'info');
      return Promise.resolve(false);
    }

    dismissPendingGsheetUpdates(canViewAll, userTeam) {
      this.pendingLiveEvents.forEach(ev => {
        if ((canViewAll || ev.team === userTeam) && ev.id) {
          this.appliedGsheetEventIds.add(ev.id);
        }
      });
      this.saveAppliedGsheetEventIds();
      this.pendingLiveEvents = this.pendingLiveEvents.filter(ev => !this.appliedGsheetEventIds.has(ev.id));
      if (this.pendingFullSnapshot && this.pendingFullSnapshot.pushedAt) {
        localStorage.setItem(LAST_SYNCED_SNAPSHOT_TS_KEY, this.pendingFullSnapshot.pushedAt);
        this.pendingFullSnapshot = null;
      }
      this.refreshAllMounted();
      this.notify('Đã bỏ qua đợt thông báo thay đổi này (dữ liệu hiện tại trên App được giữ nguyên).', 'info');
    }

    async importWorkbookBuffer(buffer, canViewAll, userTeam, options = {}) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện SheetJS đang tải, vui lòng thử lại!', 'warning');
        return false;
      }
      try {
        const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
        const summerSheetName = (wb.SheetNames || []).find(n => /vụ\s*hè\s*thu|vu[_\s]*he[_\s]*thu|chi\s*tiết\s*vụ/i.test(n));

        if (summerSheetName) {
          const ws1 = wb.Sheets[summerSheetName];
          const parsedParcels = this.parseSummerWorksheet(ws1);
          if (parsedParcels.length === 0) {
            this.notify('Không tìm thấy dòng thửa đất hợp lệ trong sheet Vụ Hè Thu!', 'warning');
            return false;
          }

          // Đọc thêm sheet "Theo dõi thay đổi" (nếu có) để gán đúng tên người sửa cho từng ô tương ứng!
          const chgSheetName = (wb.SheetNames || []).find(n => /theo\s*dõi\s*thay\s*đổi|theo[_\s]*doi[_\s]*thay[_\s]*doi/i.test(n));
          const sheetLogs = chgSheetName ? this.parseChangesWorksheet(wb.Sheets[chgSheetName]) : [];

          const actorLabel = options.sourceActor || `${this.currentActorName()} (Đồng bộ Google Sheet)`;
          const diffReport = this.computeParcelsDiff(parsedParcels, canViewAll, userTeam, actorLabel);

          // Khớp thông tin người sửa từ sheet Theo dõi thay đổi nếu tìm thấy cùng tọa độ ô
          if (sheetLogs.length > 0 && diffReport.cellDiffs.length > 0) {
            const logByCoord = new Map();
            sheetLogs.forEach(l => {
              if (l.coord && !logByCoord.has(l.coord)) logByCoord.set(l.coord, l);
            });
            diffReport.cellDiffs.forEach(d => {
              const matchedLog = logByCoord.get(d.coord);
              if (matchedLog && matchedLog.user && matchedLog.user !== 'Đồng bộ Google Sheet') {
                d.actor = matchedLog.user;
                if (matchedLog.changedAt) d.changedAt = matchedLog.changedAt;
              }
            });
          }

          // Chế độ mặc định trên UI: Luôn mở Bảng Đối Soát Chống Ghi Đè để người dùng kiểm soát!
          if (options.interactiveDiff) {
            if (diffReport.totalChanges === 0) {
              this.notify(`Đã đối soát ${parsedParcels.length} thửa: Số liệu trên App và file hoàn toàn khớp 100%, không có ô nào bị thay đổi!`, 'success');
              return true;
            }
            return await this.openDiffReviewModal(diffReport, canViewAll, userTeam);
          }

          // Chế độ nạp trực tiếp (dùng cho test tự động / batch) — chỉ ghi vết các ô thực sự có thay đổi mới
          if (diffReport.totalChanges > 0) {
            const allSafeAndOverwriteIds = new Set(diffReport.cellDiffs.map(d => d.id));
            await this.applyApprovedDiffs(diffReport, allSafeAndOverwriteIds, true, canViewAll, userTeam);
          }
          this.activeMainTab = 'summer';
          this.refreshAllMounted();
          return true;
        }

        // Nếu không phải file Vụ Hè Thu -> xử lý như file Thu hoạch theo chuyến xe
        const fakeFile = { arrayBuffer: async () => buffer };
        await this.importExcel(fakeFile, canViewAll, userTeam);
        this.activeMainTab = 'harvest';
        this.refreshAllMounted();
        return true;
      } catch (err) {
        console.error('Lỗi đọc file workbook Mì 2026:', err);
        this.notify('Không đọc được cấu trúc file Excel. Vui lòng kiểm tra lại!', 'error');
        return false;
      }
    }

    parseSummerWorksheet(ws) {
      if (!ws || !ws['!ref']) return [];
      const range = XLSX.utils.decode_range(ws['!ref']);
      const toStr = (cell) => {
        if (!cell) return '';
        const s = String(cell.w !== undefined ? cell.w : (cell.v ?? '')).trim();
        return s === '-' ? '' : s;
      };
      const toNum = (cell) => {
        if (!cell) return '';
        if (typeof cell.v === 'number') {
          if (cell.v > 10000 && cell.w && /^\d+(\.\d+)?$/.test(String(cell.w).trim()) && Number(cell.w) < 1000) {
            return Math.round(Number(cell.w) * 1000) / 1000;
          }
          return Math.abs(cell.v) < 1e-9 ? '' : Math.round(cell.v * 1000) / 1000;
        }
        const n = parseFloat(String(cell.w || cell.v || '').replace(/,/g, '').trim());
        return isFinite(n) && Math.abs(n) > 1e-9 ? Math.round(n * 1000) / 1000 : '';
      };
      const toIso = (cell) => {
        if (!cell) return '';
        if (typeof cell.v === 'number' && cell.v > 30000 && cell.v < 70000) {
          const d = new Date(Math.floor(cell.v - 25569) * 86400 * 1000);
          return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
        }
        return this.normalizeDateValue(cell.w || cell.v);
      };

      const list = [];
      for (let r = 2; r <= range.e.r; r++) {
        const teamRaw = toStr(ws[XLSX.utils.encode_cell({ r, c: 0 })]);
        const loRaw = toStr(ws[XLSX.utils.encode_cell({ r, c: 1 })]);
        const thuaRaw = toStr(ws[XLSX.utils.encode_cell({ r, c: 2 })]);
        if (!teamRaw || !loRaw) continue;
        if (!/^(đội\s*(sản\s*xuất\s*)?0?[123]|0?[123])$/i.test(teamRaw)) continue;
        if (/^(lô|tên\s*lô)$/i.test(loRaw)) continue;
        if (/^TỔNG/i.test(loRaw) || /cộng/i.test(loRaw) || /cộng/i.test(teamRaw)) continue;

        const item = {
          id: `P_${r + 1}`,
          sheetRow: r + 1,
          team: this.normalizeTeamName(teamRaw, 'Đội 01'),
          lo: loRaw,
          thua: thuaRaw
        };
        PARCEL_FIELDS.forEach(f => {
          if (f.type.startsWith('calc_')) return;
          const cell = ws[XLSX.utils.encode_cell({ r, c: f.col })];
          if (!cell) return;
          const val = f.type === 'num' ? toNum(cell) : (f.type === 'date' ? toIso(cell) : toStr(cell));
          if (val !== '') item[f.key] = val;
        });
        list.push(item);
      }
      return list;
    }

    parseChangesWorksheet(ws) {
      if (!ws || !ws['!ref']) return [];
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
      const headerRowIdx = aoa.findIndex(row => Array.isArray(row) && row.some(c => /tọa\s*độ/i.test(String(c || ''))));
      const startIdx = headerRowIdx >= 0 ? headerRowIdx + 1 : 5;
      const headerRow = headerRowIdx >= 0 ? aoa[headerRowIdx] : (aoa[4] || []);
      const coordCol = Math.max(0, headerRow.findIndex(c => /tọa\s*độ/i.test(String(c || ''))));
      const hasRowNoCol = /dòng/i.test(String(headerRow[coordCol + 1] || ''));
      const step = hasRowNoCol ? 1 : 0;

      const logs = [];
      for (let i = startIdx; i < aoa.length; i++) {
        const r = aoa[i];
        if (!Array.isArray(r)) continue;
        const cVal = String(r[coordCol] || '').trim();
        if (!cVal || cVal === 'Không có dữ liệu thay đổi' || /^tổng/i.test(cVal)) continue;
        logs.push({
          id: `CHG_IMP_${i}`,
          coord: cVal,
          rowNo: hasRowNoCol ? String(r[coordCol + 1] || '').trim() : '',
          team: this.normalizeTeamName(r[coordCol + 1 + step], 'Đội 01'),
          lo: String(r[coordCol + 2 + step] || '').trim(),
          thua: String(r[coordCol + 3 + step] || '').trim(),
          task: String(r[coordCol + 4 + step] || '').trim(),
          oldVal: String(r[coordCol + 5 + step] || '').trim(),
          newVal: String(r[coordCol + 6 + step] || '').trim(),
          diff: String(r[coordCol + 7 + step] || '').trim(),
          changedAt: String(r[coordCol + 8 + step] || '').trim(),
          user: String(r[coordCol + 9 + step] || '').trim() || 'Đồng bộ Google Sheet'
        });
      }
      return hasRowNoCol ? logs.reverse() : logs;
    }

    // ==================== EVENT BINDINGS ====================
    bindShellAndTabEvents(containerId, defaultTeamForNew, canViewAll, readOnly, userTeam) {
      const container = document.getElementById(containerId);
      if (!container) return;

      // Chuyển 4 Tab chính
      container.querySelectorAll('[data-cassava-maintab]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeMainTab = btn.getAttribute('data-cassava-maintab');
          this.render(containerId);
        });
      });

      // Chọn Đội
      const filterSel = container.querySelector('[data-cassava-role="filter-team"]');
      if (filterSel) {
        filterSel.addEventListener('change', (e) => {
          this.filterTeam = e.target.value;
          this.render(containerId);
        });
      }

      // Nút mở Modal Đồng bộ Google Sheet / Import
      const btnGs = container.querySelector('[data-cassava-action="open-gsheet-sync"]');
      if (btnGs) {
        btnGs.addEventListener('click', () => this.openGoogleSheetSyncModal(canViewAll, userTeam));
      }

      // Nút Duyệt / Bỏ qua trên Thanh thông báo có cập nhật mới từ Google Sheet
      const btnReviewPending = container.querySelector('[data-cassava-action="review-pending-gsheet"]');
      if (btnReviewPending) {
        btnReviewPending.addEventListener('click', () => this.openPendingGsheetReview(canViewAll, userTeam));
      }
      const btnDismissPending = container.querySelector('[data-cassava-action="dismiss-pending-gsheet"]');
      if (btnDismissPending) {
        btnDismissPending.addEventListener('click', () => {
          if (!confirm('Bỏ qua đợt cập nhật này và giữ nguyên số liệu đang có trên App?')) return;
          this.dismissPendingGsheetUpdates(canViewAll, userTeam);
        });
      }

      // Nút xóa dấu tô sáng các ô vừa cập nhật
      const btnClearHl = container.querySelector('[data-cassava-action="clear-recent-highlights"]');
      if (btnClearHl) {
        btnClearHl.addEventListener('click', () => {
          this.recentCellHighlights.clear();
          this.recentParcelHighlights.clear();
          this.focusedCellTarget = null;
          if (this.parcelStatusFilter === 'RECENT_UPDATED') this.parcelStatusFilter = 'ALL';
          this.render(containerId);
        });
      }

      // Nút Lưu Firebase tổng
      const btnSaveMaster = container.querySelector('[data-cassava-action="save-master"]');
      if (btnSaveMaster) {
        btnSaveMaster.addEventListener('click', async () => {
          await Promise.all([this.syncToCloud(), this.syncParcelsToCloud()]);
          this.notify('Đã lưu & đồng bộ toàn bộ dữ liệu Quản Lý Mì 2026 lên Firebase!', 'success');
        });
      }

      // Nút Export Excel tổng (tự xuất đúng định dạng đóng khung cho Tab hiện tại)
      const btnExportMaster = container.querySelector('[data-cassava-action="export-master-excel"]');
      if (btnExportMaster) {
        btnExportMaster.addEventListener('click', () => {
          if (this.activeMainTab === 'harvest') {
            this.exportExcel(canViewAll, userTeam);
          } else {
            this.exportFullSummerWorkbook(canViewAll, userTeam);
          }
        });
      }

      // Nút Xuất Ảnh tổng
      const btnImgMaster = container.querySelector('[data-cassava-action="export-master-image"]');
      if (btnImgMaster) {
        btnImgMaster.addEventListener('click', () => {
          if (this.activeMainTab === 'harvest') {
            this.exportImage(canViewAll, userTeam);
          } else {
            this.exportAcceptanceOrSummerImage(canViewAll, userTeam);
          }
        });
      }

      // Các sự kiện trên Tab 1 (Overview & Nghiệm thu)
      container.querySelectorAll('[data-cassava-jump-team]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.filterTeam = btn.getAttribute('data-cassava-jump-team');
          this.activeMainTab = 'summer';
          this.render(containerId);
        });
      });

      container.querySelectorAll('[data-cassava-jump-stage]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeStageGroup = btn.getAttribute('data-cassava-jump-stage');
          this.activeMainTab = 'summer';
          this.render(containerId);
        });
      });

      container.querySelectorAll('[data-acc-date]').forEach(inp => {
        inp.addEventListener('change', () => {
          const k = inp.getAttribute('data-acc-date');
          this.acceptanceCfg[k] = inp.value;
          this.syncParcelsToCloud();
          this.render(containerId);
        });
      });

      container.querySelectorAll('[data-acc-filter]').forEach(cb => {
        cb.addEventListener('change', () => {
          const k = cb.getAttribute('data-acc-filter');
          this.acceptanceCfg[k] = cb.checked;
          this.saveAcceptanceLocal();
          this.render(containerId);
        });
      });

      // Bộ lọc chọn 1 hoặc nhiều hạng mục công việc cụ thể
      container.querySelectorAll('[data-acc-group-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const stt = btn.getAttribute('data-acc-group-toggle');
          if (stt === 'ALL') {
            this.acceptanceSelectedGroups.clear();
          } else {
            if (this.acceptanceSelectedGroups.has(stt)) {
              this.acceptanceSelectedGroups.delete(stt);
            } else {
              this.acceptanceSelectedGroups.add(stt);
            }
          }
          this.render(containerId);
        });
      });

      const accSearchInp = container.querySelector('[data-acc-search]');
      if (accSearchInp) {
        accSearchInp.addEventListener('input', () => {
          const cursorPos = accSearchInp.selectionStart;
          this.acceptanceSearch = accSearchInp.value;
          this.render(containerId);
          const nextInp = document.getElementById(containerId)?.querySelector('[data-acc-search]');
          if (nextInp) {
            nextInp.focus();
            if (typeof cursorPos === 'number') {
              try { nextInp.setSelectionRange(cursorPos, cursorPos); } catch (e) {}
            }
          }
        });
      }

      const btnClearAccSearch = container.querySelector('[data-acc-clear-search]');
      if (btnClearAccSearch) {
        btnClearAccSearch.addEventListener('click', () => {
          this.acceptanceSearch = '';
          this.render(containerId);
        });
      }

      const btnResetAccFilters = container.querySelector('[data-acc-reset-filters]');
      if (btnResetAccFilters) {
        btnResetAccFilters.addEventListener('click', () => {
          this.acceptanceSelectedGroups.clear();
          this.acceptanceSearch = '';
          this.acceptanceCfg.onlyActive = false;
          this.saveAcceptanceLocal();
          this.render(containerId);
        });
      }

      container.querySelectorAll('[data-acc-quick-month]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = parseInt(btn.getAttribute('data-acc-quick-month'), 10);
          const mm = String(m).padStart(2, '0');
          const lastDay = new Date(2026, m, 0).getDate();
          this.acceptanceCfg.periodStart = `2026-${mm}-01`;
          this.acceptanceCfg.periodEnd = `2026-${mm}-${String(lastDay).padStart(2, '0')}`;
          if (m > 1) {
            const prevM = m - 1;
            const prevLast = new Date(2026, prevM, 0).getDate();
            this.acceptanceCfg.cumStart = '2025-10-01';
            this.acceptanceCfg.cumEnd = `2026-${String(prevM).padStart(2, '0')}-${String(prevLast).padStart(2, '0')}`;
          }
          this.acceptanceCfg.reportMonthLabel = String(m);
          this.saveAcceptanceLocal();
          this.render(containerId);
        });
      });

      const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
      container.querySelectorAll('[data-acc-code]').forEach(inp => {
        inp.addEventListener('change', () => {
          const code = inp.getAttribute('data-acc-code');
          const field = inp.getAttribute('data-acc-field');
          const ovKey = `${teamScope}__${code}`;
          if (!this.acceptanceCfg.overrides[ovKey]) this.acceptanceCfg.overrides[ovKey] = {};
          if (field === 'ghiChu') {
            this.acceptanceCfg.overrides[ovKey][field] = inp.value;
          } else {
            this.acceptanceCfg.overrides[ovKey][field] = this.parseNumberInput(inp.value);
          }
          this.syncParcelsToCloud();
          this.render(containerId);
        });
      });

      container.querySelectorAll('[data-acc-signer]').forEach(inp => {
        inp.addEventListener('change', () => {
          const k = inp.getAttribute('data-acc-signer');
          this.acceptanceCfg.signers[k] = inp.value.trim();
          this.syncParcelsToCloud();
        });
      });

      // Các sự kiện trên Tab 2 (Chi tiết Vụ Hè Thu)
      container.querySelectorAll('[data-cassava-stage]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeStageGroup = btn.getAttribute('data-cassava-stage');
          this.render(containerId);
        });
      });

      const pSearch = container.querySelector('[data-cassava-role="parcel-search"]');
      if (pSearch) {
        pSearch.addEventListener('change', () => {
          this.parcelSearch = pSearch.value;
          this.render(containerId);
        });
        pSearch.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            this.parcelSearch = pSearch.value;
            this.render(containerId);
          }
        });
      }
      const btnClearPSearch = container.querySelector('[data-cassava-action="clear-parcel-search"]');
      if (btnClearPSearch) {
        btnClearPSearch.addEventListener('click', () => {
          this.parcelSearch = '';
          this.render(containerId);
        });
      }

      const pStatus = container.querySelector('[data-cassava-role="parcel-status"]');
      if (pStatus) {
        pStatus.addEventListener('change', () => {
          this.parcelStatusFilter = pStatus.value;
          this.render(containerId);
        });
      }

      const cbSub = container.querySelector('[data-cassava-role="toggle-lot-subtotals"]');
      if (cbSub) {
        cbSub.addEventListener('change', () => {
          this.showLotSubtotals = cbSub.checked;
          this.render(containerId);
        });
      }

      const btnAddParcel = container.querySelector('[data-cassava-action="add-parcel"]');
      if (btnAddParcel) {
        btnAddParcel.addEventListener('click', async () => {
          const newParcel = {
            id: 'P_NEW_' + Date.now(),
            team: defaultTeamForNew,
            lo: 'Mới',
            thua: '1',
            dtUi: 0,
            dtTrong: 0
          };
          this.parcels.unshift(newParcel);
          await this.syncParcelsToCloud(defaultTeamForNew);
          this.refreshAllMounted();
          this.openParcelDetailModal(0, false, canViewAll);
        });
      }

      container.querySelectorAll('[data-cassava-open-parcel]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pIdx = parseInt(btn.getAttribute('data-cassava-open-parcel'), 10);
          this.openParcelDetailModal(pIdx, readOnly, canViewAll);
        });
      });

      container.querySelectorAll('[data-cassava-del-parcel]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pIdx = parseInt(btn.getAttribute('data-cassava-del-parcel'), 10);
          const p = this.parcels[pIdx];
          if (!p) return;
          if (!confirm(`Xóa Thửa ${p.thua} - Lô ${p.lo} (${p.team}) khỏi danh sách Vụ Hè Thu?`)) return;
          const team = p.team;
          this.parcels.splice(pIdx, 1);
          await this.syncParcelsToCloud(team);
          this.refreshAllMounted();
          this.notify(`Đã xóa Lô ${p.lo} - Thửa ${p.thua}`, 'info');
        });
      });

      container.querySelectorAll('[data-p-idx]').forEach(inp => {
        inp.addEventListener('change', async () => {
          const pIdx = parseInt(inp.getAttribute('data-p-idx'), 10);
          const key = inp.getAttribute('data-p-key');
          const p = this.parcels[pIdx];
          const fDef = PARCEL_FIELDS.find(f => f.key === key);
          if (!p || !fDef) return;
          const prev = p[key] ?? '';
          let next = inp.value.trim();
          if (fDef.type === 'num') next = next === '' ? '' : this.parseNumberInput(next);
          if (String(prev) !== String(next)) {
            this.recordParcelChange(p, fDef, prev, next);
            if (next === '') delete p[key];
            else p[key] = next;
            await this.syncParcelsToCloud(p.team);
            this.refreshAllMounted();
          }
        });
      });

      // Các sự kiện trên Tab 4 (Theo dõi thay đổi)
      const btnClearLogs = container.querySelector('[data-cassava-action="clear-change-logs"]');
      if (btnClearLogs) {
        btnClearLogs.addEventListener('click', async () => {
          const scopeLabel = teamScope === 'ALL' ? 'toàn bộ 3 Đội' : formatTeamLabel(teamScope);
          if (!confirm(`Xóa trống toàn bộ danh sách Theo Dõi Thay Đổi của ${scopeLabel}?`)) return;
          if (teamScope === 'ALL') {
            this.changeLogs = [];
            this.recentCellHighlights.clear();
            this.recentParcelHighlights.clear();
          } else {
            this.changeLogs = this.changeLogs.filter(l => l.team !== teamScope);
          }
          await this.syncParcelsToCloud(teamScope === 'ALL' ? null : teamScope);
          this.refreshAllMounted();
          this.notify('Đã xóa trống danh sách Theo Dõi Thay Đổi!', 'info');
        });
      }

      const cSearch = container.querySelector('[data-cassava-role="change-search"]');
      if (cSearch) {
        cSearch.addEventListener('change', () => {
          this.changeSearch = cSearch.value;
          this.render(containerId);
        });
        cSearch.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            this.changeSearch = cSearch.value;
            this.render(containerId);
          }
        });
      }

      container.querySelectorAll('[data-cassava-locate-lo]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.jumpToParcelCell(
            btn.getAttribute('data-cassava-locate-team'),
            btn.getAttribute('data-cassava-locate-lo'),
            btn.getAttribute('data-cassava-locate-thua'),
            btn.getAttribute('data-cassava-locate-field'),
            containerId
          );
        });
      });

      // Các sự kiện trên Tab 3 (Thu hoạch theo chuyến xe)
      if (this.activeMainTab === 'harvest') {
        this.bindHarvestTripEvents(container, defaultTeamForNew, canViewAll, userTeam);
      }
    }

    updateHarvestTripSummaryDOM(container, changedIdx, isAdmin, userTeam) {
      const visible = this.getVisibleRows(isAdmin, userTeam);
      let totalQty = 0;
      let totalAmount = 0;
      visible.forEach(r => {
        totalQty += parseFloat(r.sanLuong) || 0;
        totalAmount += this.calcAmount(r.sanLuong, r.donGia);
      });

      // Cập nhật Thành tiền của riêng dòng đang sửa
      if (changedIdx !== null && changedIdx !== undefined && this.rows[changedIdx]) {
        const amtCell = container.querySelector(`[data-harvest-amount-idx="${changedIdx}"]`);
        if (amtCell) {
          const r = this.rows[changedIdx];
          amtCell.textContent = this.fmtInt(this.calcAmount(r.sanLuong, r.donGia));
        }
      }

      // Cập nhật 3 thẻ KPI & dòng Tổng cộng bảng chi tiết
      const kpiQty = container.querySelector('[data-harvest-role="kpi-qty"]');
      if (kpiQty) kpiQty.textContent = this.fmtNum(totalQty);
      const kpiAmt = container.querySelector('[data-harvest-role="kpi-amount"]');
      if (kpiAmt) kpiAmt.textContent = this.fmtInt(totalAmount);
      const kpiTrips = container.querySelector('[data-harvest-role="kpi-trips"]');
      if (kpiTrips) kpiTrips.textContent = String(visible.length);
      const detailQty = container.querySelector('[data-harvest-role="detail-total-qty"]');
      if (detailQty) detailQty.textContent = this.fmtNum(totalQty);
      const detailAmt = container.querySelector('[data-harvest-role="detail-total-amount"]');
      if (detailAmt) detailAmt.textContent = this.fmtInt(totalAmount);

      // Cập nhật bảng Tổng Sản Lượng Theo Lô + Thửa & Tổng từng Đội (chữ đỏ) mà không chạm vào bảng nhập liệu
      const lotGroups = this.buildLotGroups(visible);
      const totalGroupArea = lotGroups.reduce((s, g) => s + (g.dienTich || 0), 0);
      const teamTotals = this.buildTeamTripTotals(visible, lotGroups);

      const kpiQtyTeams = container.querySelector('[data-harvest-role="kpi-qty-teams"]');
      if (kpiQtyTeams) kpiQtyTeams.innerHTML = this.renderTeamKpiBreakdownHtml(teamTotals, 'qty');
      const kpiAmtTeams = container.querySelector('[data-harvest-role="kpi-amount-teams"]');
      if (kpiAmtTeams) kpiAmtTeams.innerHTML = this.renderTeamKpiBreakdownHtml(teamTotals, 'amount');
      const kpiTripsTeams = container.querySelector('[data-harvest-role="kpi-trips-teams"]');
      if (kpiTripsTeams) kpiTripsTeams.innerHTML = this.renderTeamKpiBreakdownHtml(teamTotals, 'trips');

      // Cập nhật dòng Tổng Đội trong bảng chi tiết chuyến xe
      teamTotals.forEach(t => {
        const tQtyEl = container.querySelector(`[data-harvest-team-qty="${t.team}"]`);
        if (tQtyEl) tQtyEl.textContent = this.fmtNum(t.sanLuong);
        const tAmtEl = container.querySelector(`[data-harvest-team-amount="${t.team}"]`);
        if (tAmtEl) tAmtEl.textContent = this.fmtInt(t.thanhTien);
      });

      const countEl = container.querySelector('[data-harvest-role="lot-summary-count"]');
      if (countEl) countEl.textContent = `${lotGroups.length} lô/thửa`;

      const sumBody = container.querySelector('[data-harvest-role="lot-summary-body"]');
      if (sumBody) {
        sumBody.innerHTML = this.renderLotSummaryRowsHtml(lotGroups);
      }

      const sumFoot = container.querySelector('[data-harvest-role="lot-summary-foot"]');
      if (sumFoot) {
        sumFoot.innerHTML = lotGroups.length > 0 ? `
          <tr class="bg-amber-50 font-extrabold text-slate-900 border-t border-slate-300 text-center">
            <td colspan="3" class="p-2 border-r border-slate-200">Tổng cộng</td>
            <td class="p-2 border-r border-slate-200">${this.fmtNum(totalGroupArea)}</td>
            <td class="p-2 border-r border-slate-200">${visible.length}</td>
            <td class="p-2 border-r border-slate-200 text-emerald-800">${this.fmtNum(totalQty)}</td>
            <td class="p-2 border-r border-slate-200 text-sky-800">${this.fmtNum(totalGroupArea > 0 ? totalQty / totalGroupArea : 0)}</td>
            <td class="p-2"></td>
          </tr>
        ` : '';
      }
    }

    bindHarvestTripEvents(container, defaultTeamForNew, isAdmin, userTeam) {
      const btnAdd = container.querySelector('[data-cassava-action="add-row"]');
      if (btnAdd) {
        btnAdd.addEventListener('click', () => {
          const today = new Date();
          const yyyy = today.getFullYear();
          const mm = String(today.getMonth() + 1).padStart(2, '0');
          const dd = String(today.getDate()).padStart(2, '0');
          const newIdx = this.rows.length;
          this.rows.push({
            team: defaultTeamForNew,
            lo: '',
            thua: '',
            dienTich: '',
            giong: '',
            ngayThuHoach: `${yyyy}-${mm}-${dd}`,
            xeCho: '',
            sanLuong: '',
            donGia: '',
            nhomThuHoach: '',
            ghiChu: ''
          });
          this.syncToCloud();
          this.refreshAllMounted();
          // Tự động cuộn tới đúng dòng mới thêm và đặt con trỏ vào ô Lô
          const cid = container.id;
          const freshContainer = cid ? document.getElementById(cid) : container;
          if (freshContainer) {
            const loInput = freshContainer.querySelector(`[data-cassava-idx="${newIdx}"][data-cassava-field="lo"]`);
            if (loInput) {
              loInput.scrollIntoView({ block: 'center', behavior: 'auto' });
              loInput.focus();
            }
          }
        });
      }

      container.querySelectorAll('[data-cassava-idx]').forEach(el => {
        const field = el.getAttribute('data-cassava-field');
        if (field === 'donGia') {
          el.addEventListener('focus', () => {
            const raw = this.parseNumberInput(el.value);
            el.value = raw === '' || raw === 0 ? '' : String(Math.round(raw));
          });
          el.addEventListener('blur', () => {
            const idx = parseInt(el.getAttribute('data-cassava-idx'), 10);
            const val = this.rows[idx] ? this.rows[idx].donGia : el.value;
            el.value = this.fmtInputInt(val);
          });
        }
        if (field === 'ghiChu') {
          el.addEventListener('input', () => {
            const isRed = this.isUnfinishedNote(el.value);
            el.classList.toggle('text-red-600', isRed);
            el.classList.toggle('font-semibold', isRed);
            el.classList.toggle('text-slate-900', !isRed);
          });
        }
        el.addEventListener('change', () => {
          const idx = parseInt(el.getAttribute('data-cassava-idx'), 10);
          if (!this.rows[idx]) return;
          this.rows[idx][field] = field === 'donGia' ? this.parseNumberInput(el.value) : el.value;
          if (field === 'ghiChu') {
            const isRed = this.isUnfinishedNote(el.value);
            el.classList.toggle('text-red-600', isRed);
            el.classList.toggle('font-semibold', isRed);
            el.classList.toggle('text-slate-900', !isRed);
          }
          this.syncToCloud();
          // Khi đổi Tên Đội -> render lại để dòng tự động xếp đúng vị trí theo thứ tự Đội 01 -> Đội 02 -> Đội 03
          // Mọi thao tác nhập liệu khác cập nhật tại chỗ để không nhảy cuộn và không mất con trỏ!
          if (field === 'team') {
            this.refreshAllMounted();
          } else {
            this.updateHarvestTripSummaryDOM(container, idx, isAdmin, userTeam);
          }
        });
      });

      container.querySelectorAll('[data-cassava-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-cassava-del'), 10);
          if (!confirm('Xóa dòng chuyến xe Thu Hoạch Mì này?')) return;
          this.rows.splice(idx, 1);
          this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa dòng chuyến xe', 'info');
        });
      });

      const btnImport = container.querySelector('[data-cassava-action="import-excel"]');
      const fileInput = container.querySelector('[data-cassava-role="import-file"]');
      if (btnImport && fileInput) {
        btnImport.addEventListener('click', () => {
          fileInput.value = '';
          fileInput.click();
        });
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) this.importExcel(file, isAdmin, userTeam);
        });
      }

      const imgModeSel = container.querySelector('[data-cassava-role="image-mode"]');
      if (imgModeSel) {
        imgModeSel.addEventListener('change', (e) => {
          this.imageMode = e.target.value;
        });
      }

      const btnClearAll = container.querySelector('[data-cassava-action="clear-all"]');
      if (btnClearAll) {
        btnClearAll.addEventListener('click', async () => {
          const targetLabel = isAdmin ? 'toàn bộ 3 đội' : formatTeamLabel(userTeam);
          if (!confirm(`Bạn có chắc muốn xóa tất cả chuyến xe Thu Hoạch Mì của ${targetLabel} không?`)) return;
          if (isAdmin && this.filterTeam === 'ALL') {
            this.rows = [];
          } else {
            const targetTeam = isAdmin ? this.filterTeam : userTeam;
            this.rows = this.rows.filter(r => r.team !== targetTeam);
          }
          await this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa sạch dữ liệu chuyến xe!', 'info');
        });
      }
    }

    // ==================== EXPORT TRỌN BỘ 3 SHEET VỤ HÈ THU + NGHIỆM THU + BIẾN ĐỘNG (ĐÓNG KHUNG CHUẨN) ====================
    getExcelHelpers() {
      const FONT_NAME = 'Times New Roman';
      const makeBorder = () => ({
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      });
      const makeFill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
      const applyTableBorders = (ws, rStart, rEnd, cStart, cEnd) => {
        for (let r = rStart; r <= rEnd; r++) {
          for (let c = cStart; c <= cEnd; c++) {
            const cell = ws.getCell(r, c);
            cell.border = makeBorder();
            if (!cell.font || !cell.font.name) {
              cell.font = { name: FONT_NAME, size: 11, ...(cell.font || {}) };
            }
          }
        }
      };
      const setCell = (ws, r, c, val, opts = {}) => {
        const cell = ws.getCell(r, c);
        cell.value = val;
        cell.font = {
          name: FONT_NAME,
          size: opts.size || 11,
          bold: !!opts.bold,
          italic: !!opts.italic,
          ...(opts.color ? { color: { argb: opts.color } } : {})
        };
        cell.alignment = {
          horizontal: opts.align || 'center',
          vertical: opts.valign || 'middle',
          wrapText: opts.wrap !== undefined ? opts.wrap : false
        };
        if (opts.fill) cell.fill = makeFill(opts.fill);
        if (opts.numFmt) cell.numFmt = opts.numFmt;
        return cell;
      };
      const downloadWb = async (wb, fileName) => {
        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      };
      return { applyTableBorders, setCell, downloadWb };
    }

    async exportFullSummerWorkbook(canViewAll, userTeam) {
      if (typeof ExcelJS === 'undefined') {
        this.notify('Thư viện ExcelJS đang tải, vui lòng thử lại sau giây lát!', 'warning');
        return;
      }

      try {
        const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
        const parcels = this.getScopedParcels(canViewAll, userTeam);
        const acc = this.computeAcceptanceData(teamScope);
        const cfg = this.acceptanceCfg;
        const logs = this.changeLogs.filter(l => teamScope === 'ALL' || l.team === teamScope);
        const { applyTableBorders, setCell, downloadWb } = this.getExcelHelpers();
        const wb = new ExcelJS.Workbook();

        // ==================== SHEET 1: Tong_Nghiem_Thu_Thang ====================
        const wsAcc = wb.addWorksheet('Tong_Nghiem_Thu_Thang');
        [8, 30, 8, 15, 16, 15, 15, 15, 18, 14, 13, 22].forEach((w, i) => { wsAcc.getColumn(i + 1).width = w; });

        // Tiêu đề quốc hiệu & tên công ty (KHÔNG đóng khung)
        wsAcc.mergeCells(1, 1, 1, 5);
        setCell(wsAcc, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
        wsAcc.mergeCells(2, 1, 2, 5);
        setCell(wsAcc, 2, 1, teamScope === 'ALL' ? 'PHÒNG QUẢN LÝ KỸ THUẬT' : formatTeamLabel(teamScope).toUpperCase(), { bold: true, align: 'left' });
        wsAcc.mergeCells(1, 8, 1, 12);
        setCell(wsAcc, 1, 8, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
        wsAcc.mergeCells(2, 8, 2, 12);
        setCell(wsAcc, 2, 8, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });

        wsAcc.mergeCells(4, 1, 4, 12);
        setCell(wsAcc, 4, 1, 'BẢNG TỔNG HỢP CÔNG VIỆC THỰC HIỆN & NGHIỆM THU MÌ NĂM 2026', { bold: true, size: 14, align: 'center' });
        wsAcc.getRow(4).height = 24;

        wsAcc.mergeCells(5, 1, 5, 12);
        setCell(wsAcc, 5, 1, `Đơn vị: ${teamScope === 'ALL' ? 'Toàn Công Ty' : formatTeamLabel(teamScope)} | Lũy kế: ${this.fmtDateVN(cfg.cumStart)} - ${this.fmtDateVN(cfg.cumEnd)} | Kỳ nghiệm thu: ${this.fmtDateVN(cfg.periodStart)} - ${this.fmtDateVN(cfg.periodEnd)}`, { italic: true, align: 'center' });

        const aStart = 7;
        wsAcc.mergeCells(7, 1, 8, 1); setCell(wsAcc, 7, 1, 'STT', { bold: true, fill: 'FFF1F5F9' });
        wsAcc.mergeCells(7, 2, 8, 2); setCell(wsAcc, 7, 2, 'Nội dung công việc', { bold: true, fill: 'FFF1F5F9' });
        wsAcc.mergeCells(7, 3, 8, 3); setCell(wsAcc, 7, 3, 'ĐVT', { bold: true, fill: 'FFF1F5F9' });
        setCell(wsAcc, 7, 4, 'KẾ HOẠCH NĂM', { bold: true, fill: 'FFF1F5F9', wrap: true });
        setCell(wsAcc, 7, 5, 'LŨY KẾ ĐÃ THỰC HIỆN', { bold: true, fill: 'FFF1F5F9', wrap: true });
        setCell(wsAcc, 7, 6, 'KẾ HOẠCH THÁNG', { bold: true, fill: 'FFF1F5F9', wrap: true });
        wsAcc.mergeCells(7, 7, 7, 10); setCell(wsAcc, 7, 7, 'THỰC HIỆN TRONG KỲ NGHIỆM THU', { bold: true, fill: 'FFE0F2FE' });
        wsAcc.mergeCells(7, 11, 8, 11); setCell(wsAcc, 7, 11, 'Tỉ lệ % so KH năm', { bold: true, fill: 'FFF1F5F9', wrap: true });
        wsAcc.mergeCells(7, 12, 8, 12); setCell(wsAcc, 7, 12, 'Ghi chú', { bold: true, fill: 'FFF1F5F9' });

        setCell(wsAcc, 8, 4, 'S.Lượng', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(wsAcc, 8, 5, 'S.Lượng', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(wsAcc, 8, 6, 'S.Lượng', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(wsAcc, 8, 7, 'S.Lượng', { bold: true, size: 10, fill: 'FFE0F2FE' });
        setCell(wsAcc, 8, 8, 'Định mức (Riel)', { bold: true, size: 10, fill: 'FFF8FAFC', wrap: true });
        setCell(wsAcc, 8, 9, 'Thành tiền (Riel)', { bold: true, size: 10, fill: 'FFECFDF5', wrap: true });
        setCell(wsAcc, 8, 10, 'Nhiên liệu (lít)', { bold: true, size: 10, fill: 'FFF8FAFC', wrap: true });
        wsAcc.getRow(7).height = 22;
        wsAcc.getRow(8).height = 20;

        let ar = 9;
        const viewAccXlsx = this.getFilteredAcceptanceView(acc);
        viewAccXlsx.visibleGroups.forEach(g => {
          const p = g.parentRow;
          setCell(wsAcc, ar, 1, p.stt, { bold: true, fill: 'FFE0F2FE' });
          setCell(wsAcc, ar, 2, p.name, { bold: true, align: 'left', fill: 'FFE0F2FE' });
          setCell(wsAcc, ar, 3, p.unit, { bold: true, fill: 'FFE0F2FE' });
          setCell(wsAcc, ar, 4, p.khNam || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0.##' });
          setCell(wsAcc, ar, 5, p.cumQty || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0.##' });
          setCell(wsAcc, ar, 6, p.khThang || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0.##' });
          setCell(wsAcc, ar, 7, p.periodQty || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0.##' });
          setCell(wsAcc, ar, 8, '', { fill: 'FFE0F2FE' });
          setCell(wsAcc, ar, 9, p.thanhTien || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0' });
          setCell(wsAcc, ar, 10, p.nhienLieu || '', { bold: true, align: 'right', fill: 'FFE0F2FE', numFmt: '#,##0.##' });
          setCell(wsAcc, ar, 11, p.pct > 0 ? p.pct / 100 : '', { bold: true, fill: 'FFE0F2FE', numFmt: '0.0%' });
          setCell(wsAcc, ar, 12, '', { fill: 'FFE0F2FE' });
          wsAcc.getRow(ar).height = 20;
          ar++;

          g.children.forEach(c => {
            setCell(wsAcc, ar, 1, c.stt);
            setCell(wsAcc, ar, 2, c.name, { align: 'left' });
            setCell(wsAcc, ar, 3, c.unit);
            setCell(wsAcc, ar, 4, c.khNam || '', { align: 'right', numFmt: '#,##0.##' });
            setCell(wsAcc, ar, 5, c.cumQty || '', { align: 'right', numFmt: '#,##0.##' });
            setCell(wsAcc, ar, 6, c.khThang || '', { align: 'right', numFmt: '#,##0.##' });
            setCell(wsAcc, ar, 7, c.periodQty || '', { bold: c.periodQty > 0, align: 'right', fill: c.periodQty > 0 ? 'FFF0F9FF' : undefined, numFmt: '#,##0.##' });
            setCell(wsAcc, ar, 8, c.dinhMuc || '', { align: 'right', numFmt: '#,##0' });
            setCell(wsAcc, ar, 9, c.thanhTien || '', { bold: c.thanhTien > 0, align: 'right', numFmt: '#,##0' });
            setCell(wsAcc, ar, 10, c.nhienLieu || '', { align: 'right', numFmt: '#,##0.##' });
            setCell(wsAcc, ar, 11, c.pct > 0 ? c.pct / 100 : '', { numFmt: '0.0%' });
            setCell(wsAcc, ar, 12, c.ghiChu || '', { align: 'left', wrap: true });
            wsAcc.getRow(ar).height = 19;
            ar++;
          });
        });

        wsAcc.mergeCells(ar, 1, ar, 3);
        setCell(wsAcc, ar, 1, `Tổng cộng (${viewAccXlsx.visibleTotals.unitLabel})`, { bold: true, fill: 'FFECFDF5' });
        setCell(wsAcc, ar, 4, viewAccXlsx.visibleTotals.khNam, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
        setCell(wsAcc, ar, 5, viewAccXlsx.visibleTotals.cumQty, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
        setCell(wsAcc, ar, 6, viewAccXlsx.visibleTotals.khThang, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
        setCell(wsAcc, ar, 7, viewAccXlsx.visibleTotals.periodQty, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
        setCell(wsAcc, ar, 8, '', { fill: 'FFECFDF5' });
        setCell(wsAcc, ar, 9, viewAccXlsx.visibleTotals.thanhTien, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0' });
        setCell(wsAcc, ar, 10, viewAccXlsx.visibleTotals.nhienLieu, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
        setCell(wsAcc, ar, 11, viewAccXlsx.visibleTotals.pct > 0 ? viewAccXlsx.visibleTotals.pct / 100 : '', { bold: true, fill: 'FFECFDF5', numFmt: '0.0%' });
        setCell(wsAcc, ar, 12, '', { fill: 'FFECFDF5' });
        wsAcc.getRow(ar).height = 22;
        applyTableBorders(wsAcc, aStart, ar, 1, 12);

        // Chữ ký 6 bên (KHÔNG đóng khung)
        const sRow1 = ar + 2;
        wsAcc.mergeCells(sRow1, 1, sRow1, 3); setCell(wsAcc, sRow1, 1, 'ĐỘI TRƯỞNG', { bold: true });
        wsAcc.mergeCells(sRow1, 4, sRow1, 8); setCell(wsAcc, sRow1, 4, 'PHÒNG QLKT', { bold: true });
        wsAcc.mergeCells(sRow1, 9, sRow1, 12); setCell(wsAcc, sRow1, 9, 'PHÒNG TCLĐ', { bold: true });
        wsAcc.mergeCells(sRow1 + 3, 1, sRow1 + 3, 3); setCell(wsAcc, sRow1 + 3, 1, cfg.signers.doiTruong || '', { bold: true });
        wsAcc.mergeCells(sRow1 + 3, 4, sRow1 + 3, 8); setCell(wsAcc, sRow1 + 3, 4, cfg.signers.qlkt || '', { bold: true });
        wsAcc.mergeCells(sRow1 + 3, 9, sRow1 + 3, 12); setCell(wsAcc, sRow1 + 3, 9, cfg.signers.tcld || '', { bold: true });

        const sRow2 = sRow1 + 5;
        wsAcc.mergeCells(sRow2, 1, sRow2, 3); setCell(wsAcc, sRow2, 1, 'PHÒNG QLĐT-XD', { bold: true });
        wsAcc.mergeCells(sRow2, 4, sRow2, 8); setCell(wsAcc, sRow2, 4, 'PHÒNG TC-KT', { bold: true });
        wsAcc.mergeCells(sRow2, 9, sRow2, 12); setCell(wsAcc, sRow2, 9, 'GIÁM ĐỐC CÔNG TY', { bold: true });
        wsAcc.mergeCells(sRow2 + 3, 1, sRow2 + 3, 3); setCell(wsAcc, sRow2 + 3, 1, cfg.signers.qldtxd || '', { bold: true });
        wsAcc.mergeCells(sRow2 + 3, 4, sRow2 + 3, 8); setCell(wsAcc, sRow2 + 3, 4, cfg.signers.tckt || '', { bold: true });
        wsAcc.mergeCells(sRow2 + 3, 9, sRow2 + 3, 12); setCell(wsAcc, sRow2 + 3, 9, cfg.signers.giamDoc || '', { bold: true });

        // ==================== SHEET 2: Chi_Tiet_Vu_He_Thu ====================
        const wsSummer = wb.addWorksheet('Chi_Tiet_Vu_He_Thu');
        const totalSummerCols = 3 + PARCEL_FIELDS.length;
        wsSummer.getColumn(1).width = 11;
        wsSummer.getColumn(2).width = 11;
        wsSummer.getColumn(3).width = 9;
        PARCEL_FIELDS.forEach((f, i) => {
          wsSummer.getColumn(4 + i).width = f.type === 'str' ? 20 : (f.type === 'date' ? 13 : 12);
        });

        // Phần tiêu đề Sheet 2 (KHÔNG đóng khung)
        wsSummer.mergeCells(1, 1, 1, 6);
        setCell(wsSummer, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
        wsSummer.mergeCells(2, 1, 2, 6);
        setCell(wsSummer, 2, 1, 'PHÒNG QUẢN LÝ KỸ THUẬT', { bold: true, align: 'left' });
        wsSummer.mergeCells(1, 9, 1, 15);
        setCell(wsSummer, 1, 9, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
        wsSummer.mergeCells(2, 9, 2, 15);
        setCell(wsSummer, 2, 9, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });
        wsSummer.mergeCells(4, 1, 4, 15);
        setCell(wsSummer, 4, 1, 'CHI TIẾT CANH TÁC & CHĂM SÓC MÌ VỤ HÈ THU 2026', { bold: true, size: 14, align: 'center' });
        wsSummer.getRow(4).height = 24;

        const pStart = 6;
        wsSummer.mergeCells(6, 1, 7, 1); setCell(wsSummer, 6, 1, 'Tên Đội', { bold: true, fill: 'FFF1F5F9' });
        wsSummer.mergeCells(6, 2, 7, 2); setCell(wsSummer, 6, 2, 'Lô', { bold: true, fill: 'FFF1F5F9' });
        wsSummer.mergeCells(6, 3, 7, 3); setCell(wsSummer, 6, 3, 'Thửa số', { bold: true, fill: 'FFF1F5F9' });

        let gCol = 4;
        let idxF = 0;
        while (idxF < PARCEL_FIELDS.length) {
          const title = PARCEL_FIELDS[idxF].groupTitle;
          let span = 1;
          while (idxF + span < PARCEL_FIELDS.length && PARCEL_FIELDS[idxF + span].groupTitle === title) span++;
          if (span > 1) wsSummer.mergeCells(6, gCol, 6, gCol + span - 1);
          setCell(wsSummer, 6, gCol, title, { bold: true, fill: 'FFE0F2FE', wrap: true });
          for (let k = 0; k < span; k++) {
            setCell(wsSummer, 7, gCol + k, PARCEL_FIELDS[idxF + k].short, { bold: true, size: 10, fill: 'FFF8FAFC', wrap: true });
          }
          gCol += span;
          idxF += span;
        }
        wsSummer.getRow(6).height = 22;
        wsSummer.getRow(7).height = 22;

        let pr = 8;
        const grandTotals = {};
        PARCEL_FIELDS.forEach(f => { if (f.type === 'num' || f.type === 'calc_empty') grandTotals[f.key] = 0; });

        let pIdx = 0;
        while (pIdx < parcels.length) {
          const curTeam = parcels[pIdx].team;
          const curBaseLo = String(parcels[pIdx].lo || '').replace(/\s+Suối$/i, '').trim();
          const lotSlice = [];
          while (
            pIdx < parcels.length &&
            parcels[pIdx].team === curTeam &&
            String(parcels[pIdx].lo || '').replace(/\s+Suối$/i, '').trim() === curBaseLo
          ) {
            lotSlice.push(parcels[pIdx]);
            pIdx++;
          }

          const lotTotals = {};
          PARCEL_FIELDS.forEach(f => { if (f.type === 'num' || f.type === 'calc_empty') lotTotals[f.key] = 0; });

          lotSlice.forEach(p => {
            setCell(wsSummer, pr, 1, p.team);
            setCell(wsSummer, pr, 2, p.lo, { bold: true });
            setCell(wsSummer, pr, 3, p.thua);
            PARCEL_FIELDS.forEach((f, cIdx) => {
              const val = this.getFieldValue(p, f);
              if (f.type === 'num' || f.type === 'calc_empty') {
                const n = parseFloat(val) || 0;
                lotTotals[f.key] += n;
                grandTotals[f.key] += n;
                setCell(wsSummer, pr, 4 + cIdx, n !== 0 ? n : '', { align: 'right', numFmt: '0.##' });
              } else if (f.type === 'calc_yield') {
                setCell(wsSummer, pr, 4 + cIdx, val > 0 ? val : '', { align: 'right', bold: val > 0, numFmt: '0.##' });
              } else if (f.type === 'date') {
                setCell(wsSummer, pr, 4 + cIdx, this.fmtDateVN(val));
              } else {
                setCell(wsSummer, pr, 4 + cIdx, val || '', { align: 'left' });
              }
            });
            wsSummer.getRow(pr).height = 19;
            pr++;
          });

          if (this.showLotSubtotals) {
            setCell(wsSummer, pr, 1, curTeam, { bold: true, fill: 'FFF1F5F9' });
            wsSummer.mergeCells(pr, 2, pr, 3);
            setCell(wsSummer, pr, 2, `TỔNG LÔ ${curBaseLo} (${lotSlice.length} thửa)`, { bold: true, align: 'left', fill: 'FFF1F5F9' });
            PARCEL_FIELDS.forEach((f, cIdx) => {
              if (f.type === 'num' || f.type === 'calc_empty') {
                const lv = Math.round(lotTotals[f.key] * 100) / 100;
                setCell(wsSummer, pr, 4 + cIdx, lv !== 0 ? lv : '', { bold: true, align: 'right', fill: 'FFF1F5F9', numFmt: '#,##0.##' });
              } else {
                setCell(wsSummer, pr, 4 + cIdx, '', { fill: 'FFF1F5F9' });
              }
            });
            wsSummer.getRow(pr).height = 20;
            pr++;
          }
        }

        wsSummer.mergeCells(pr, 1, pr, 3);
        setCell(wsSummer, pr, 1, `Tổng cộng (${parcels.length} thửa)`, { bold: true, fill: 'FFECFDF5' });
        PARCEL_FIELDS.forEach((f, cIdx) => {
          if (f.type === 'num' || f.type === 'calc_empty') {
            setCell(wsSummer, pr, 4 + cIdx, Math.round(grandTotals[f.key] * 100) / 100, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
          } else {
            setCell(wsSummer, pr, 4 + cIdx, '', { fill: 'FFECFDF5' });
          }
        });
        wsSummer.getRow(pr).height = 21;
        applyTableBorders(wsSummer, pStart, pr, 1, totalSummerCols);

        // ==================== SHEET 3: Theo_Doi_Thay_Doi ====================
        const wsChg = wb.addWorksheet('Theo_Doi_Thay_Doi');
        [10, 12, 10, 8, 34, 16, 16, 13, 21, 22].forEach((w, i) => { wsChg.getColumn(i + 1).width = w; });
        wsChg.mergeCells(1, 1, 1, 5);
        setCell(wsChg, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
        wsChg.mergeCells(1, 7, 1, 10);
        setCell(wsChg, 1, 7, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
        wsChg.mergeCells(2, 7, 2, 10);
        setCell(wsChg, 2, 7, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });
        wsChg.mergeCells(4, 1, 4, 10);
        setCell(wsChg, 4, 1, 'BẢNG THEO DÕI BIẾN ĐỘNG SỐ LIỆU VỤ HÈ THU 2026', { bold: true, size: 14, align: 'center' });
        wsChg.getRow(4).height = 24;

        const cStart = 6;
        ['Tọa độ ô', 'Tên Đội', 'Lô', 'Thửa', 'Hạng mục công việc', 'Số liệu cũ', 'Số liệu mới', 'Chênh lệch', 'Thời gian thay đổi', 'Người cập nhật'].forEach((h, i) => {
          setCell(wsChg, cStart, i + 1, h, { bold: true, fill: 'FFF1F5F9', wrap: true });
        });
        wsChg.getRow(cStart).height = 22;

        let cr = cStart + 1;
        if (logs.length === 0) {
          wsChg.mergeCells(cr, 1, cr, 10);
          setCell(wsChg, cr, 1, 'Chưa có biến động số liệu', { italic: true });
          wsChg.getRow(cr).height = 20;
          cr++;
        } else {
          logs.forEach(l => {
            setCell(wsChg, cr, 1, l.coord || '');
            setCell(wsChg, cr, 2, l.team || '');
            setCell(wsChg, cr, 3, l.lo || '', { bold: true });
            setCell(wsChg, cr, 4, l.thua || '');
            setCell(wsChg, cr, 5, l.task || '', { align: 'left', wrap: true });
            setCell(wsChg, cr, 6, l.oldVal || '');
            setCell(wsChg, cr, 7, l.newVal || '', { bold: true, fill: 'FFF0F9FF' });
            setCell(wsChg, cr, 8, l.diff || '');
            setCell(wsChg, cr, 9, l.changedAt || '');
            setCell(wsChg, cr, 10, l.user || '', { align: 'left' });
            wsChg.getRow(cr).height = 19;
            cr++;
          });
        }
        wsChg.mergeCells(cr, 1, cr, 6);
        setCell(wsChg, cr, 1, 'Tổng số lượt biến động', { bold: true, fill: 'FFECFDF5' });
        wsChg.mergeCells(cr, 7, cr, 10);
        setCell(wsChg, cr, 7, `${logs.length} lượt cập nhật`, { bold: true, fill: 'FFECFDF5' });
        wsChg.getRow(cr).height = 21;
        applyTableBorders(wsChg, cStart, cr, 1, 10);

        const scopeSlug = teamScope === 'ALL' ? 'ToanCongTy' : teamScope.replace(/\s+/g, '_');
        const outName = `DNKC_QuanLyMi_2026_${scopeSlug}.xlsx`;
        await downloadWb(wb, outName);
        this.notify(`Đã xuất file Excel trọn bộ 3 sheet: ${outName}!`, 'success');
      } catch (err) {
        console.error('Lỗi xuất Excel Quản Lý Mì 2026:', err);
        this.notify('Không thể xuất file Excel: ' + err.message, 'error');
      }
    }

    async exportAcceptanceOrSummerImage(canViewAll, userTeam) {
      if (typeof html2canvas === 'undefined') {
        this.notify('Thư viện xuất ảnh đang tải!', 'warning');
        return;
      }
      const teamScope = this.getEffectiveTeamScope(canViewAll, userTeam);
      const acc = this.computeAcceptanceData(teamScope);
      const viewAccImg = this.getFilteredAcceptanceView(acc);
      const cfg = this.acceptanceCfg;
      const scopeTitle = teamScope === 'ALL' ? 'TOÀN CÔNG TY (3 ĐỘI)' : formatTeamLabel(teamScope).toUpperCase();

      const rowsHtml = viewAccImg.visibleGroups.map(g => {
        const p = g.parentRow;
        const pTr = `
          <tr style="background:#e0f2fe; font-weight:bold; text-align:center;">
            <td style="border:1px solid #000; padding:4px;">${p.stt}</td>
            <td style="border:1px solid #000; padding:4px 6px; text-align:left;">${this.escapeHtml(p.name)}</td>
            <td style="border:1px solid #000; padding:4px;">${p.unit}</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(p.khNam)}</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(p.cumQty)}</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(p.khThang)}</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(p.periodQty)}</td>
            <td style="border:1px solid #000; padding:4px;">-</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtInt(p.thanhTien)}</td>
            <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(p.nhienLieu)}</td>
            <td style="border:1px solid #000; padding:4px;">${p.pct > 0 ? p.pct.toFixed(1) + '%' : '-'}</td>
            <td style="border:1px solid #000; padding:4px;"></td>
          </tr>
        `;
        const cTrs = g.children.map(c => {
          return `
            <tr style="text-align:center;">
              <td style="border:1px solid #000; padding:4px;">${c.stt}</td>
              <td style="border:1px solid #000; padding:4px 6px 4px 14px; text-align:left;">${this.escapeHtml(c.name)}</td>
              <td style="border:1px solid #000; padding:4px;">${c.unit}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(c.khNam)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(c.cumQty)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(c.khThang)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right; font-weight:bold;">${this.fmtNum(c.periodQty)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtInt(c.dinhMuc)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right; font-weight:bold;">${this.fmtInt(c.thanhTien)}</td>
              <td style="border:1px solid #000; padding:4px; text-align:right;">${this.fmtNum(c.nhienLieu)}</td>
              <td style="border:1px solid #000; padding:4px;">${c.pct > 0 ? c.pct.toFixed(1) + '%' : '-'}</td>
              <td style="border:1px solid #000; padding:4px; text-align:left;">${this.escapeHtml(c.ghiChu)}</td>
            </tr>
          `;
        }).join('');
        return pTr + cTrs;
      }).join('');

      const zone = document.createElement('div');
      zone.style.cssText = 'position:fixed; left:-9999px; top:0; width:1080px; background:#fff; padding:24px; font-family:"Times New Roman",serif; color:#000;';
      zone.innerHTML = `
        <table style="width:100%; border:none; margin-bottom:8px; font-size:13px;">
          <tr>
            <td style="font-weight:bold;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE<br>${this.escapeHtml(scopeTitle)}</td>
            <td style="text-align:right; font-weight:bold;">VƯƠNG QUỐC CAMPUCHIA<br><span style="font-weight:normal;">Dân Tộc - Tôn Giáo - Quốc Vương</span></td>
          </tr>
        </table>
        <div style="text-align:center; font-size:17px; font-weight:bold; text-transform:uppercase; margin:8px 0 4px 0;">
          BẢNG TỔNG HỢP CÔNG VIỆC THỰC HIỆN & NGHIỆM THU MÌ NĂM 2026
        </div>
        <div style="text-align:center; font-size:12px; font-style:italic; margin-bottom:10px;">
          Lũy kế: ${this.fmtDateVN(cfg.cumStart)} → ${this.fmtDateVN(cfg.cumEnd)} &nbsp;|&nbsp; Kỳ nghiệm thu: ${this.fmtDateVN(cfg.periodStart)} → ${this.fmtDateVN(cfg.periodEnd)}
        </div>
        <table style="width:100%; border-collapse:collapse; border:1.5px solid #000; font-size:12px;">
          <thead>
            <tr style="background:#fef3c7; font-weight:bold; text-align:center;">
              <th rowspan="2" style="border:1px solid #000; padding:5px;">STT</th>
              <th rowspan="2" style="border:1px solid #000; padding:5px;">Nội dung công việc</th>
              <th rowspan="2" style="border:1px solid #000; padding:5px;">ĐVT</th>
              <th style="border:1px solid #000; padding:5px;">KH NĂM</th>
              <th style="border:1px solid #000; padding:5px;">LŨY KẾ</th>
              <th style="border:1px solid #000; padding:5px;">KH THÁNG</th>
              <th colspan="4" style="border:1px solid #000; padding:5px;">THỰC HIỆN TRONG KỲ</th>
              <th rowspan="2" style="border:1px solid #000; padding:5px;">% KH Năm</th>
              <th rowspan="2" style="border:1px solid #000; padding:5px;">Ghi chú</th>
            </tr>
            <tr style="background:#fffbeb; font-weight:bold; text-align:center; font-size:11px;">
              <th style="border:1px solid #000; padding:4px;">S.Lượng</th>
              <th style="border:1px solid #000; padding:4px;">S.Lượng</th>
              <th style="border:1px solid #000; padding:4px;">S.Lượng</th>
              <th style="border:1px solid #000; padding:4px;">S.Lượng</th>
              <th style="border:1px solid #000; padding:4px;">Định mức</th>
              <th style="border:1px solid #000; padding:4px;">Thành tiền (Riel)</th>
              <th style="border:1px solid #000; padding:4px;">Nhiên liệu</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr style="background:#d1fae5; font-weight:bold; text-align:center;">
              <td colspan="3" style="border:1px solid #000; padding:5px;">TỔNG CỘNG (${viewAccImg.visibleTotals.unitLabel})</td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtNum(viewAccImg.visibleTotals.khNam)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtNum(viewAccImg.visibleTotals.cumQty)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtNum(viewAccImg.visibleTotals.khThang)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtNum(viewAccImg.visibleTotals.periodQty)}</td>
              <td style="border:1px solid #000; padding:5px;"></td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtInt(viewAccImg.visibleTotals.thanhTien)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:right;">${this.fmtNum(viewAccImg.visibleTotals.nhienLieu)}</td>
              <td style="border:1px solid #000; padding:5px;">${viewAccImg.visibleTotals.pct > 0 ? viewAccImg.visibleTotals.pct.toFixed(1) + '%' : '-'}</td>
              <td style="border:1px solid #000; padding:5px;"></td>
            </tr>
          </tfoot>
        </table>
        <table style="width:100%; border:none; margin-top:18px; text-align:center; font-size:12px;">
          <tr>
            <td style="width:33%; font-weight:bold;">ĐỘI TRƯỞNG<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.doiTruong || '')}</td>
            <td style="width:34%; font-weight:bold;">PHÒNG QLKT<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.qlkt || '')}</td>
            <td style="width:33%; font-weight:bold;">PHÒNG TCLĐ<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.tcld || '')}</td>
          </tr>
          <tr>
            <td style="padding-top:16px; font-weight:bold;">PHÒNG QLĐT-XD<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.qldtxd || '')}</td>
            <td style="padding-top:16px; font-weight:bold;">PHÒNG TC-KT<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.tckt || '')}</td>
            <td style="padding-top:16px; font-weight:bold;">GIÁM ĐỐC CÔNG TY<div style="height:40px;"></div>${this.escapeHtml(cfg.signers.giamDoc || '')}</td>
          </tr>
        </table>
      `;
      document.body.appendChild(zone);
      try {
        const canvas = await html2canvas(zone, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
        const dataUrl = canvas.toDataURL('image/png');
        const modal = document.getElementById('modal-image-preview');
        const imgEl = document.getElementById('image-preview-element');
        const spinner = document.getElementById('image-loading-spinner');
        const dl = document.getElementById('btn-download-image-file');
        if (imgEl) {
          imgEl.src = dataUrl;
          imgEl.classList.remove('hidden');
        }
        if (spinner) spinner.classList.add('hidden');
        if (dl) {
          dl.href = dataUrl;
          dl.download = `DNKC_NghiemThuMi_2026.png`;
        }
        if (modal) modal.classList.remove('hidden');
      } finally {
        zone.remove();
      }
    }

    // ==================== IMPORT / EXPORT THU HOẠCH CHUYẾN XE (GIỮ NGUYÊN TƯƠNG THÍCH 100%) ====================
    normalizeTeamName(raw, fallbackTeam) {
      const s = String(raw ?? '').trim().toLowerCase();
      if (s.includes('01') || /\b1\b/.test(s)) return 'Đội 01';
      if (s.includes('02') || /\b2\b/.test(s)) return 'Đội 02';
      if (s.includes('03') || /\b3\b/.test(s)) return 'Đội 03';
      return fallbackTeam || 'Đội 01';
    }

    normalizeDateValue(val) {
      if (!val) return '';
      if (val instanceof Date && !isNaN(val.getTime())) {
        const y = val.getFullYear();
        const m = String(val.getMonth() + 1).padStart(2, '0');
        const d = String(val.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      const s = String(val).trim();
      const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (dmy) {
        return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      return '';
    }

    parseNumberInput(val) {
      if (val === '' || val == null || val === '-') return '';
      if (typeof val === 'number') return isFinite(val) ? val : '';
      const cleaned = String(val).replace(/,/g, '').trim();
      const num = parseFloat(cleaned);
      return isFinite(num) ? num : '';
    }

    parseSheetRows(ws, defaultTeam, isAdmin, userTeam) {
      if (!ws) return [];
      const rowsAoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (!rowsAoa || rowsAoa.length === 0) return [];

      let headerIdx = rowsAoa.findIndex(r =>
        r.some(c => {
          const t = String(c || '').toLowerCase();
          return t.includes('tên đội') || t.includes('tên lô') || t.includes('sản lượng') || t.includes('đơn giá');
        })
      );
      if (headerIdx < 0) headerIdx = 0;

      const headers = rowsAoa[headerIdx].map(h => String(h || '').trim().toLowerCase());
      const findCol = (keywords, fallback) => {
        const idx = headers.findIndex(h => keywords.some(k => h.includes(k)));
        return idx >= 0 ? idx : fallback;
      };

      const colTeam = findCol(['tên đội', 'đội'], 0);
      const colLo = findCol(['tên lô', 'lô'], 1);
      const colThua = findCol(['thửa'], 2);
      const colArea = findCol(['diện tích'], 3);
      const colGiong = findCol(['giống'], 4);
      const colDate = findCol(['ngày'], 5);
      const colXe = findCol(['xe chở', 'xe'], 6);
      const colQty = findCol(['sản lượng'], 7);
      const colPrice = findCol(['đơn giá'], 8);
      const colNhom = findCol(['nhóm'], 10);
      const colNote = findCol(['ghi chú'], 11);

      const imported = [];
      for (let i = headerIdx + 1; i < rowsAoa.length; i++) {
        const r = rowsAoa[i];
        if (!r || r.every(c => String(c ?? '').trim() === '')) continue;
        const hasSummaryKeyword = r.some(c => {
          const cellText = String(c ?? '').trim().toLowerCase();
          if (!cellText) return false;
          return (
            cellText.startsWith('cộng') ||
            cellText.startsWith('tổng') ||
            /(?:^|\s)(cộng|tổng)(?:\s|$|:|\d)/i.test(cellText)
          );
        });
        if (hasSummaryKeyword) continue;

        const lo = String(r[colLo] ?? '').trim();
        const thua = String(r[colThua] ?? '').trim();
        const dienTich = this.parseNumberInput(r[colArea]);
        const giong = String(r[colGiong] ?? '').trim();
        const ngayThuHoach = this.normalizeDateValue(r[colDate]);
        const xeCho = String(r[colXe] ?? '').trim();
        const sanLuong = this.parseNumberInput(r[colQty]);
        const donGia = this.parseNumberInput(r[colPrice]);
        const nhomThuHoach = String(r[colNhom] ?? '').trim();
        const ghiChu = String(r[colNote] ?? '').trim();

        if (!lo && !thua && !ngayThuHoach && !xeCho && sanLuong === '' && donGia === '' && !nhomThuHoach) continue;

        imported.push({
          team: isAdmin ? this.normalizeTeamName(r[colTeam], defaultTeam) : userTeam,
          lo,
          thua,
          dienTich,
          giong,
          ngayThuHoach,
          xeCho,
          sanLuong,
          donGia,
          nhomThuHoach,
          ghiChu
        });
      }
      return imported;
    }

    promptSelectSheets(wb) {
      const names = wb.SheetNames || [];
      if (names.length <= 1) return Promise.resolve(names);

      return new Promise((resolve) => {
        const existing = document.getElementById('cassava-sheet-picker-modal');
        if (existing) existing.remove();

        const hasDetailDefault = names.some(n => /chi\s*ti[eế]t/i.test(n));
        const sheetItemsHtml = names.map((name, idx) => {
          const ws = wb.Sheets[name];
          const aoa = ws ? XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) : [];
          const rowCount = aoa.filter(r => r && r.some(c => String(c ?? '').trim() !== '')).length;
          const isChecked = hasDetailDefault ? /chi\s*ti[eế]t/i.test(name) : idx === 0;
          return `
            <label class="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 hover:bg-amber-50/60 cursor-pointer transition">
              <div class="flex items-center gap-2.5 min-w-0">
                <input type="checkbox" value="${this.escapeHtml(name)}" ${isChecked ? 'checked' : ''}
                  class="cassava-sheet-cb w-4 h-4 accent-amber-600 rounded cursor-pointer">
                <span class="font-semibold text-sm text-slate-800 truncate">${this.escapeHtml(name)}</span>
              </div>
              <span class="text-[11px] font-medium text-slate-500 shrink-0 bg-slate-100 px-2 py-0.5 rounded-full">${rowCount} dòng</span>
            </label>
          `;
        }).join('');

        const modal = document.createElement('div');
        modal.id = 'cassava-sheet-picker-modal';
        modal.className = 'fixed inset-0 z-[9999] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4';
        modal.innerHTML = `
          <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div class="px-5 py-3.5 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <i class="fa-solid fa-layer-group text-amber-600"></i>
                <h3 class="font-bold text-slate-800 text-sm">Chọn Sheet Cần Import (${names.length} sheet)</h3>
              </div>
              <button type="button" data-picker-action="cancel" class="text-slate-400 hover:text-slate-600 text-lg leading-none px-1">&times;</button>
            </div>
            <div class="p-4 space-y-3">
              <p class="text-xs text-slate-500">Chỉ những sheet được tích chọn mới được lấy dữ liệu.</p>
              <div class="flex items-center justify-end gap-2 text-xs">
                <button type="button" data-picker-action="select-all" class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Chọn tất cả</button>
                <button type="button" data-picker-action="clear-all" class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Bỏ chọn</button>
              </div>
              <div class="max-h-64 overflow-y-auto space-y-2 pr-1">${sheetItemsHtml}</div>
            </div>
            <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button type="button" data-picker-action="cancel" class="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold">Hủy</button>
              <button type="button" data-picker-action="confirm" class="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm">
                <i class="fa-solid fa-file-import mr-1"></i> Import Sheet Đã Chọn
              </button>
            </div>
          </div>
        `;

        const cleanup = (result) => { modal.remove(); resolve(result); };
        modal.addEventListener('click', (e) => {
          if (e.target === modal) { cleanup(null); return; }
          const btn = e.target.closest('[data-picker-action]');
          if (!btn) return;
          const action = btn.getAttribute('data-picker-action');
          const cbs = Array.from(modal.querySelectorAll('.cassava-sheet-cb'));
          if (action === 'cancel') cleanup(null);
          else if (action === 'select-all') cbs.forEach(cb => { cb.checked = true; });
          else if (action === 'clear-all') cbs.forEach(cb => { cb.checked = false; });
          else if (action === 'confirm') {
            const selected = cbs.filter(cb => cb.checked).map(cb => cb.value);
            if (selected.length === 0) { this.notify('Vui lòng chọn ít nhất 1 sheet!', 'warning'); return; }
            cleanup(selected);
          }
        });
        document.body.appendChild(modal);
      });
    }

    async importExcel(file, isAdmin, userTeam) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện Excel đang tải, vui lòng thử lại sau giây lát!', 'warning');
        return;
      }
      try {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
        if (!wb.SheetNames || wb.SheetNames.length === 0) {
          this.notify('File Excel không có dữ liệu!', 'error');
          return;
        }
        // Nếu người dùng nạp nhầm file TỔNG-HỢP-MÌ-2026 ở đây -> tự chuyển sang importWorkbookBuffer thông minh!
        if (wb.SheetNames.some(n => /vụ\s*hè\s*thu|vu[_\s]*he[_\s]*thu/i.test(n))) {
          await this.importWorkbookBuffer(buffer, isAdmin, userTeam);
          return;
        }

        const selectedSheets = await this.promptSelectSheets(wb);
        if (!selectedSheets || selectedSheets.length === 0) return;

        const defaultTeam = isAdmin ? (this.filterTeam !== 'ALL' ? this.filterTeam : 'Đội 01') : userTeam;
        const imported = [];
        for (const sheetName of selectedSheets) {
          const sheetRows = this.parseSheetRows(wb.Sheets[sheetName], defaultTeam, isAdmin, userTeam);
          imported.push(...sheetRows);
        }

        if (imported.length === 0) {
          this.notify('Không tìm thấy dòng dữ liệu hợp lệ trong sheet đã chọn!', 'warning');
          return;
        }

        this.rows.push(...imported);
        await this.syncToCloud();
        this.refreshAllMounted();
        this.notify(`Đã import thành công ${imported.length} chuyến xe từ ${selectedSheets.join(', ')}!`, 'success');
      } catch (err) {
        console.error('Lỗi import Excel Thu Hoạch Mì:', err);
        this.notify('Không đọc được file Excel. Vui lòng kiểm tra định dạng!', 'error');
      }
    }

    async exportExcel(isAdmin, userTeam) {
      const visible = this.getVisibleRows(isAdmin, userTeam);
      const groups = this.buildLotGroups(visible);
      const fileName = 'Thu_Hoach_Mi_2026.xlsx';

      if (typeof ExcelJS !== 'undefined') {
        try {
          const wb = new ExcelJS.Workbook();
          const { applyTableBorders, setCell, downloadWb } = this.getExcelHelpers();

          // SHEET 1: Chi tiet
          const ws = wb.addWorksheet('Chi tiet');
          [12, 11, 10, 12, 12, 15, 14, 16, 16, 18, 16, 24].forEach((w, idx) => { ws.getColumn(idx + 1).width = w; });

          ws.mergeCells(1, 1, 1, 5);
          setCell(ws, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          ws.mergeCells(1, 9, 1, 12);
          setCell(ws, 1, 9, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          ws.mergeCells(2, 9, 2, 12);
          setCell(ws, 2, 9, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });
          ws.mergeCells(4, 1, 4, 12);
          setCell(ws, 4, 1, 'BÁO CÁO THU HOẠCH MÌ 2026', { bold: true, size: 14, align: 'center' });
          ws.getRow(4).height = 24;

          const t1Start = 6;
          ['Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích', 'Giống', 'Ngày thu hoạch', 'Xe chở', 'Sản lượng (Tấn)', 'Đơn giá (Riel)', 'Thành tiền (Riel)', 'Nhóm thu hoạch', 'Ghi chú'].forEach((h, idx) => {
            setCell(ws, t1Start, idx + 1, h, { bold: true, fill: idx === 9 ? 'FFE0F2FE' : 'FFF1F5F9', wrap: true });
          });
          ws.getRow(t1Start).height = 24;

          let curRow = t1Start + 1;
          let sumQty = 0;
          let sumAmount = 0;
          const detailSubRows = [];

          if (visible.length === 0) {
            ws.mergeCells(curRow, 1, curRow, 12);
            setCell(ws, curRow, 1, 'Chưa có dữ liệu thu hoạch mì', { italic: true });
            ws.getRow(curRow).height = 20;
            curRow++;
          } else {
            const byTeam1 = new Map();
            visible.forEach(r => {
              const k = String(r.team || '').trim() || 'Khác';
              if (!byTeam1.has(k)) byTeam1.set(k, []);
              byTeam1.get(k).push(r);
            });
            Array.from(byTeam1.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b)).forEach(team => {
              const items = byTeam1.get(team);
              const tStart = curRow;
              let tQty = 0, tAmt = 0;
              items.forEach((r) => {
                const qty = parseFloat(r.sanLuong) || 0;
                const price = parseFloat(r.donGia) || 0;
                const area = r.dienTich !== '' && r.dienTich != null ? (parseFloat(r.dienTich) || '') : '';
                const amount = qty * price;
                sumQty += qty; sumAmount += amount;
                tQty += qty; tAmt += amount;

                setCell(ws, curRow, 1, r.team || '');
                setCell(ws, curRow, 2, r.lo || '');
                setCell(ws, curRow, 3, r.thua || '');
                setCell(ws, curRow, 4, area, { align: 'right', numFmt: '0.##' });
                setCell(ws, curRow, 5, r.giong || '');
                setCell(ws, curRow, 6, this.fmtDateVN(r.ngayThuHoach));
                setCell(ws, curRow, 7, r.xeCho || '');
                setCell(ws, curRow, 8, qty || '', { align: 'right', numFmt: '#,##0.##', bold: qty > 0 });
                setCell(ws, curRow, 9, price || '', { align: 'right', numFmt: '#,##0' });
                setCell(ws, curRow, 10, { formula: `IFERROR(H${curRow}*I${curRow},0)`, result: amount }, {
                  align: 'right', numFmt: '#,##0', bold: true, fill: 'FFF0F9FF'
                });
                setCell(ws, curRow, 11, r.nhomThuHoach || '');
                setCell(ws, curRow, 12, r.ghiChu || '', {
                  align: 'left',
                  wrap: true,
                  ...(this.isUnfinishedNote(r.ghiChu) ? { color: 'FFDC2626', bold: true } : {})
                });
                ws.getRow(curRow).height = 20;
                curRow++;
              });
              const tEnd = curRow - 1;
              ws.mergeCells(curRow, 1, curRow, 7);
              setCell(ws, curRow, 1, `Tổng ${team} (${items.length} chuyến)`, { bold: true, color: 'FFDC2626', fill: 'FFFFF1F2' });
              setCell(ws, curRow, 8, { formula: `SUM(H${tStart}:H${tEnd})`, result: Math.round(tQty * 100) / 100 }, {
                bold: true, color: 'FFDC2626', align: 'right', fill: 'FFFFF1F2', numFmt: '#,##0.##'
              });
              setCell(ws, curRow, 9, '', { fill: 'FFFFF1F2' });
              setCell(ws, curRow, 10, { formula: `SUM(J${tStart}:J${tEnd})`, result: Math.round(tAmt) }, {
                bold: true, color: 'FFDC2626', align: 'right', fill: 'FFFFF1F2', numFmt: '#,##0'
              });
              setCell(ws, curRow, 11, '', { fill: 'FFFFF1F2' });
              setCell(ws, curRow, 12, '', { fill: 'FFFFF1F2' });
              ws.getRow(curRow).height = 21;
              detailSubRows.push(curRow);
              curRow++;
            });
          }

          ws.mergeCells(curRow, 1, curRow, 7);
          setCell(ws, curRow, 1, 'Tổng cộng', { bold: true, fill: 'FFECFDF5' });
          setCell(ws, curRow, 8, detailSubRows.length > 0 ? { formula: detailSubRows.map(r => `H${r}`).join('+'), result: Math.round(sumQty * 100) / 100 } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##'
          });
          setCell(ws, curRow, 9, '', { fill: 'FFECFDF5' });
          setCell(ws, curRow, 10, detailSubRows.length > 0 ? { formula: detailSubRows.map(r => `J${r}`).join('+'), result: Math.round(sumAmount) } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0'
          });
          setCell(ws, curRow, 11, '', { fill: 'FFECFDF5' });
          setCell(ws, curRow, 12, '', { fill: 'FFECFDF5' });
          ws.getRow(curRow).height = 21;
          applyTableBorders(ws, t1Start, curRow, 1, 12);

          // SHEET 2: TongTheoLoThua
          const wsGroup = wb.addWorksheet('TongTheoLoThua');
          [13, 12, 11, 15, 13, 21, 19, 28].forEach((w, idx) => { wsGroup.getColumn(idx + 1).width = w; });

          wsGroup.mergeCells(1, 1, 1, 4);
          setCell(wsGroup, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          wsGroup.mergeCells(1, 5, 1, 8);
          setCell(wsGroup, 1, 5, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          wsGroup.mergeCells(2, 5, 2, 8);
          setCell(wsGroup, 2, 5, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });
          wsGroup.mergeCells(4, 1, 4, 8);
          setCell(wsGroup, 4, 1, 'TỔNG SẢN LƯỢNG THEO LÔ + THỬA + DIỆN TÍCH', { bold: true, size: 14, align: 'center' });
          wsGroup.getRow(4).height = 24;

          const t2Start = 6;
          ['Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích (ha)', 'Số chuyến', 'Tổng sản lượng (Tấn)', 'Năng suất (Tấn/ha)', 'Ghi chú'].forEach((h, idx) => {
            setCell(wsGroup, t2Start, idx + 1, h, { bold: true, fill: idx === 6 ? 'FFE0F2FE' : 'FFF1F5F9', wrap: true });
          });
          wsGroup.getRow(t2Start).height = 24;

          let gRow = t2Start + 1;
          let sumArea2 = 0, sumTrips2 = 0, sumQty2 = 0;
          const groupSubRows = [];

          if (groups.length === 0) {
            wsGroup.mergeCells(gRow, 1, gRow, 8);
            setCell(wsGroup, gRow, 1, 'Chưa có dữ liệu tổng hợp theo lô thửa', { italic: true });
            wsGroup.getRow(gRow).height = 20;
            gRow++;
          } else {
            const byTeam2 = new Map();
            groups.forEach(g => {
              const k = String(g.team || '').trim() || 'Khác';
              if (!byTeam2.has(k)) byTeam2.set(k, []);
              byTeam2.get(k).push(g);
            });
            Array.from(byTeam2.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b)).forEach(team => {
              const items = byTeam2.get(team);
              const gStart = gRow;
              let tArea = 0, tTrips = 0, tQty = 0;
              items.forEach((g) => {
                const areaVal = parseFloat(g.dienTich) || 0;
                const qtyVal = parseFloat(g.sanLuong) || 0;
                const tripsVal = parseInt(g.trips, 10) || 0;
                const yieldVal = areaVal > 0 ? Math.round((qtyVal / areaVal) * 100) / 100 : 0;
                sumArea2 += areaVal; sumTrips2 += tripsVal; sumQty2 += qtyVal;
                tArea += areaVal; tTrips += tripsVal; tQty += qtyVal;

                setCell(wsGroup, gRow, 1, g.team || '');
                setCell(wsGroup, gRow, 2, g.lo || '');
                setCell(wsGroup, gRow, 3, g.thua || '');
                setCell(wsGroup, gRow, 4, areaVal || '', { align: 'right', numFmt: '0.##' });
                setCell(wsGroup, gRow, 5, tripsVal, { align: 'center', numFmt: '0' });
                setCell(wsGroup, gRow, 6, Math.round(qtyVal * 100) / 100, { align: 'right', bold: true, numFmt: '#,##0.##' });
                setCell(wsGroup, gRow, 7, { formula: `IFERROR(F${gRow}/D${gRow},0)`, result: yieldVal }, {
                  align: 'right', bold: true, fill: 'FFF0F9FF', numFmt: '0.##'
                });
                setCell(wsGroup, gRow, 8, g.ghiChu || '', {
                  align: 'left',
                  wrap: true,
                  ...(this.isUnfinishedNote(g.ghiChu) ? { color: 'FFDC2626', bold: true } : {})
                });
                wsGroup.getRow(gRow).height = 20;
                gRow++;
              });
              const gEnd = gRow - 1;
              const tYld = tArea > 0 ? Math.round((tQty / tArea) * 100) / 100 : 0;
              wsGroup.mergeCells(gRow, 1, gRow, 3);
              setCell(wsGroup, gRow, 1, `Tổng ${team} (${items.length} lô/thửa)`, { bold: true, color: 'FFDC2626', fill: 'FFFFF1F2' });
              setCell(wsGroup, gRow, 4, { formula: `SUM(D${gStart}:D${gEnd})`, result: Math.round(tArea * 100) / 100 }, { bold: true, color: 'FFDC2626', align: 'right', fill: 'FFFFF1F2', numFmt: '0.##' });
              setCell(wsGroup, gRow, 5, { formula: `SUM(E${gStart}:E${gEnd})`, result: tTrips }, { bold: true, color: 'FFDC2626', align: 'center', fill: 'FFFFF1F2', numFmt: '0' });
              setCell(wsGroup, gRow, 6, { formula: `SUM(F${gStart}:F${gEnd})`, result: Math.round(tQty * 100) / 100 }, { bold: true, color: 'FFDC2626', align: 'right', fill: 'FFFFF1F2', numFmt: '#,##0.##' });
              setCell(wsGroup, gRow, 7, { formula: `IFERROR(F${gRow}/D${gRow},0)`, result: tYld }, { bold: true, color: 'FFDC2626', align: 'right', fill: 'FFFFF1F2', numFmt: '0.##' });
              setCell(wsGroup, gRow, 8, '', { fill: 'FFFFF1F2' });
              wsGroup.getRow(gRow).height = 21;
              groupSubRows.push(gRow);
              gRow++;
            });
          }

          const avgYieldTotal = sumArea2 > 0 ? Math.round((sumQty2 / sumArea2) * 100) / 100 : 0;
          wsGroup.mergeCells(gRow, 1, gRow, 3);
          setCell(wsGroup, gRow, 1, 'Tổng cộng', { bold: true, fill: 'FFECFDF5' });
          setCell(wsGroup, gRow, 4, groupSubRows.length > 0 ? { formula: groupSubRows.map(r => `D${r}`).join('+'), result: Math.round(sumArea2 * 100) / 100 } : 0, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '0.##' });
          setCell(wsGroup, gRow, 5, groupSubRows.length > 0 ? { formula: groupSubRows.map(r => `E${r}`).join('+'), result: sumTrips2 } : 0, { bold: true, align: 'center', fill: 'FFECFDF5', numFmt: '0' });
          setCell(wsGroup, gRow, 6, groupSubRows.length > 0 ? { formula: groupSubRows.map(r => `F${r}`).join('+'), result: Math.round(sumQty2 * 100) / 100 } : 0, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##' });
          setCell(wsGroup, gRow, 7, groupSubRows.length > 0 ? { formula: `IFERROR(F${gRow}/D${gRow},0)`, result: avgYieldTotal } : 0, { bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '0.##' });
          setCell(wsGroup, gRow, 8, '', { fill: 'FFECFDF5' });
          wsGroup.getRow(gRow).height = 21;
          applyTableBorders(wsGroup, t2Start, gRow, 1, 8);

          await downloadWb(wb, fileName);
          this.notify('Đã xuất file Excel Thu Hoạch Mì 2026!', 'success');
          return;
        } catch (err) {
          console.error('Lỗi xuất Excel Thu Hoạch Mì với ExcelJS:', err);
        }
      }
    }

    async exportImage(isAdmin, userTeam) {
      if (typeof html2canvas === 'undefined') {
        this.notify('Thư viện xuất ảnh đang tải!', 'warning');
        return;
      }
      const visible = this.getVisibleRows(isAdmin, userTeam);
      let totalQty = 0;
      let totalAmount = 0;
      visible.forEach(r => {
        totalQty += parseFloat(r.sanLuong) || 0;
        totalAmount += this.calcAmount(r.sanLuong, r.donGia);
      });
      const lotGroups = this.buildLotGroups(visible);
      const totalGroupArea = lotGroups.reduce((s, g) => s + (g.dienTich || 0), 0);

      const summaryTableHtml = `
        <div style="font-size:13px; font-weight:bold; margin:8px 0 6px 0; text-transform:uppercase;">TỔNG SẢN LƯỢNG THEO LÔ + THỬA + DIỆN TÍCH</div>
        <table style="width:100%; border-collapse:collapse; border:1.5px solid #000; font-size:12px; margin-bottom:14px;">
          <thead>
            <tr style="background:#d1fae5; color:#000; font-weight:bold; text-align:center;">
              <th style="border:1px solid #000; padding:5px;">Tên Đội</th>
              <th style="border:1px solid #000; padding:5px;">Tên Lô</th>
              <th style="border:1px solid #000; padding:5px;">Thửa</th>
              <th style="border:1px solid #000; padding:5px;">Diện tích (ha)</th>
              <th style="border:1px solid #000; padding:5px;">Số chuyến</th>
              <th style="border:1px solid #000; padding:5px;">Tổng sản lượng (Tấn)</th>
              <th style="border:1px solid #000; padding:5px;">Năng suất (Tấn/ha)</th>
              <th style="border:1px solid #000; padding:5px;">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              const byTeam = new Map();
              lotGroups.forEach(g => {
                const k = String(g.team || '').trim() || 'Khác';
                if (!byTeam.has(k)) byTeam.set(k, []);
                byTeam.get(k).push(g);
              });
              return Array.from(byTeam.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b)).map(team => {
                const items = byTeam.get(team);
                let tArea = 0, tTrips = 0, tQty = 0;
                const rowsStr = items.map(g => {
                  const yld = g.dienTich > 0 ? (g.sanLuong / g.dienTich) : 0;
                  tArea += g.dienTich || 0; tTrips += g.trips || 0; tQty += g.sanLuong || 0;
                  return `
                    <tr style="text-align:center;">
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(g.team || '')}</td>
                      <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.escapeHtml(g.lo || '-')}</td>
                      <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.escapeHtml(g.thua || '-')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtNum(g.dienTich)}</td>
                      <td style="border:1px solid #000; padding:4px;">${g.trips}</td>
                      <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.fmtNum(g.sanLuong)}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtNum(yld)}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:left;${this.isUnfinishedNote(g.ghiChu) ? ' color:#dc2626; font-weight:bold;' : ''}">${this.escapeHtml(g.ghiChu || '')}</td>
                    </tr>
                  `;
                }).join('');
                const tYld = tArea > 0 ? (tQty / tArea) : 0;
                return rowsStr + `
                  <tr style="background:#fff1f2; text-align:center; font-weight:bold; color:#dc2626;">
                    <td colspan="3" style="border:1px solid #000; padding:4px;">Tổng ${this.escapeHtml(team)} (${items.length} lô/thửa)</td>
                    <td style="border:1px solid #000; padding:4px;">${this.fmtNum(tArea)}</td>
                    <td style="border:1px solid #000; padding:4px;">${tTrips}</td>
                    <td style="border:1px solid #000; padding:4px;">${this.fmtNum(tQty)}</td>
                    <td style="border:1px solid #000; padding:4px;">${this.fmtNum(tYld)}</td>
                    <td style="border:1px solid #000; padding:4px;"></td>
                  </tr>
                `;
              }).join('');
            })()}
          </tbody>
          <tfoot>
            <tr style="background:#ffff00; text-align:center; font-weight:bold; color:#dc2626;">
              <td colspan="3" style="border:1px solid #000; padding:5px;">Tổng cộng</td>
              <td style="border:1px solid #000; padding:5px;">${this.fmtNum(totalGroupArea)}</td>
              <td style="border:1px solid #000; padding:5px;">${visible.length}</td>
              <td style="border:1px solid #000; padding:5px;">${this.fmtNum(totalQty)}</td>
              <td style="border:1px solid #000; padding:5px;">${this.fmtNum(totalGroupArea > 0 ? totalQty / totalGroupArea : 0)}</td>
              <td style="border:1px solid #000; padding:5px;"></td>
            </tr>
          </tfoot>
        </table>
      `;

      const detailTableHtml = `
        <div style="font-size:13px; font-weight:bold; margin:8px 0 6px 0; text-transform:uppercase;">CHI TIẾT THU HOẠCH MÌ 2026</div>
        <table style="width:100%; border-collapse:collapse; border:1.5px solid #000; font-size:12px;">
          <thead>
            <tr style="background:#b8dce8; color:#000; font-weight:bold; text-align:center;">
              <th style="border:1px solid #000; padding:5px;">Tên Đội</th>
              <th style="border:1px solid #000; padding:5px;">Tên Lô</th>
              <th style="border:1px solid #000; padding:5px;">Thửa</th>
              <th style="border:1px solid #000; padding:5px;">Diện tích</th>
              <th style="border:1px solid #000; padding:5px;">Giống</th>
              <th style="border:1px solid #000; padding:5px;">Ngày thu hoạch</th>
              <th style="border:1px solid #000; padding:5px;">Xe chở</th>
              <th style="border:1px solid #000; padding:5px;">Sản lượng<br>(Tấn)</th>
              <th style="border:1px solid #000; padding:5px;">Đơn giá<br>(Riel)</th>
              <th style="border:1px solid #000; padding:5px;">Thành tiền<br>(Riel)</th>
              <th style="border:1px solid #000; padding:5px;">Nhóm thu hoạch</th>
              <th style="border:1px solid #000; padding:5px;">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              const byTeam = new Map();
              visible.forEach(r => {
                const k = String(r.team || '').trim() || 'Khác';
                if (!byTeam.has(k)) byTeam.set(k, []);
                byTeam.get(k).push(r);
              });
              return Array.from(byTeam.keys()).sort((a, b) => this.getTeamRank(a) - this.getTeamRank(b)).map(team => {
                const items = byTeam.get(team);
                let tQty = 0, tAmt = 0;
                const rowsStr = items.map(r => {
                  const amount = this.calcAmount(r.sanLuong, r.donGia);
                  tQty += parseFloat(r.sanLuong) || 0; tAmt += amount;
                  return `
                    <tr style="text-align:center;">
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.team || '')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.lo || '')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.thua || '')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtNum(r.dienTich)}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.giong || '')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(this.fmtDateVN(r.ngayThuHoach))}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.xeCho || '')}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtNum(r.sanLuong)}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtInt(r.donGia)}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.fmtInt(amount)}</td>
                      <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(r.nhomThuHoach || '')}</td>
                      <td style="border:1px solid #000; padding:4px; text-align:left;${this.isUnfinishedNote(r.ghiChu) ? ' color:#dc2626; font-weight:bold;' : ''}">${this.escapeHtml(r.ghiChu || '')}</td>
                    </tr>
                  `;
                }).join('');
                return rowsStr + `
                  <tr style="background:#fff1f2; text-align:center; font-weight:bold; color:#dc2626;">
                    <td colspan="7" style="border:1px solid #000; padding:4px;">Tổng ${this.escapeHtml(team)} (${items.length} chuyến)</td>
                    <td style="border:1px solid #000; padding:4px;">${this.fmtNum(tQty)}</td>
                    <td style="border:1px solid #000; padding:4px;"></td>
                    <td style="border:1px solid #000; padding:4px;">${this.fmtInt(tAmt)}</td>
                    <td style="border:1px solid #000; padding:4px;"></td>
                    <td style="border:1px solid #000; padding:4px;"></td>
                  </tr>
                `;
              }).join('');
            })()}
          </tbody>
          <tfoot>
            <tr style="background:#ffff00; text-align:center; font-weight:bold; color:#dc2626;">
              <td colspan="7" style="border:1px solid #000; padding:5px;">Tổng cộng</td>
              <td style="border:1px solid #000; padding:5px;">${this.fmtNum(totalQty)}</td>
              <td style="border:1px solid #000; padding:5px;"></td>
              <td style="border:1px solid #000; padding:5px;">${this.fmtInt(totalAmount)}</td>
              <td style="border:1px solid #000; padding:5px;"></td>
              <td style="border:1px solid #000; padding:5px;"></td>
            </tr>
          </tfoot>
        </table>
      `;

      const mode = this.imageMode || 'detail';
      const contentHtml = mode === 'summary'
        ? summaryTableHtml
        : (mode === 'both' ? summaryTableHtml + detailTableHtml : detailTableHtml);
      const zoneWidth = mode === 'summary' ? '880px' : '1040px';
      const fileName = mode === 'summary'
        ? 'Thu_Hoach_Mi_2026_Tong_Lo_Thua.png'
        : (mode === 'detail' ? 'Thu_Hoach_Mi_2026_Chi_Tiet.png' : 'Thu_Hoach_Mi_2026.png');

      const zone = document.createElement('div');
      zone.style.cssText = `position:fixed; left:-9999px; top:0; width:${zoneWidth}; background:#fff; padding:20px; font-family:"Times New Roman",serif; color:#000;`;
      zone.innerHTML = `
        <div style="font-size:13px; font-weight:bold; text-transform:uppercase;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE</div>
        <div style="text-align:center; font-size:17px; font-weight:bold; margin:10px 0 12px 0; text-transform:uppercase;">BÁO CÁO THU HOẠCH MÌ 2026</div>
        ${contentHtml}
      `;
      document.body.appendChild(zone);
      try {
        const canvas = await html2canvas(zone, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
        const dataUrl = canvas.toDataURL('image/png');
        const modal = document.getElementById('modal-image-preview');
        const imgEl = document.getElementById('image-preview-element');
        const spinner = document.getElementById('image-loading-spinner');
        const dl = document.getElementById('btn-download-image-file');
        if (imgEl) {
          imgEl.src = dataUrl;
          imgEl.classList.remove('hidden');
        }
        if (spinner) spinner.classList.add('hidden');
        if (dl) {
          dl.href = dataUrl;
          dl.download = fileName;
        }
        if (modal) modal.classList.remove('hidden');
      } finally {
        zone.remove();
      }
    }
  }

  window.CassavaReportManager = new CassavaReportController();
})();
