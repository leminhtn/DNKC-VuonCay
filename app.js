// app.js - Logic điều khiển giao diện, tính toán và xử lý dữ liệu cho Web App ĐNKC

// Dữ liệu mẫu khởi tạo trắng (không điền sẵn số liệu mẫu)
const DEFAULT_TAPPING_ROWS = [
  { to: 1, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 2, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 3, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 4, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 5, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 6, phien: 'A', nhipDo: 'D3', keHoach: '', hienCo: '', caoNgay: '', choang: '', ghiChu: '' }
];

// Dữ liệu mặc định riêng cho Đội 01
const DEFAULT_TAPPING_ROWS_DOI_01 = [
  { to: 1, phien: 'A', nhipDo: 'D4', keHoach: 38, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 2, phien: 'A', nhipDo: 'D4', keHoach: 37, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 3, phien: 'A', nhipDo: 'D4', keHoach: 38, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 4, phien: 'A', nhipDo: 'D4', keHoach: 37, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 5, phien: 'A', nhipDo: 'D4', keHoach: 37, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 6, phien: 'A', nhipDo: 'D4', keHoach: 37, hienCo: '', caoNgay: '', choang: '', ghiChu: '' }
];

// Dữ liệu mặc định riêng cho Đội 02
const DEFAULT_TAPPING_ROWS_DOI_02 = [
  { to: 1, phien: 'A', nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 2, phien: 'A', nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 3, phien: 'A', nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 4, phien: 'A', nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 5, phien: 'A', nhipDo: 'D4', keHoach: 41, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 6, phien: 'A', nhipDo: 'D4', keHoach: 32, hienCo: '', caoNgay: '', choang: '', ghiChu: '' }
];

// Dữ liệu mặc định riêng cho Đội 03
const DEFAULT_TAPPING_ROWS_DOI_03 = [
  { to: 1, phien: 'A', nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 2, phien: 'A', nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 3, phien: 'A', nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 4, phien: 'A', nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 5, phien: 'A', nhipDo: 'D4', keHoach: 44, hienCo: '', caoNgay: '', choang: '', ghiChu: '' },
  { to: 6, phien: 'A', nhipDo: 'D4', keHoach: 45, hienCo: '', caoNgay: '', choang: '', ghiChu: '' }
];

const DEFAULT_OTHER_TASKS = [];

// Cấu hình tài khoản các đội và mật khẩu mặc định (123456)
const DEFAULT_TEAM_ACCOUNTS = [
  { team: 'Đội 01', leader: 'Đội trưởng Đội 01', pin: '123456' },
  { team: 'Đội 02', leader: 'Đội trưởng Đội 02', pin: '123456' },
  { team: 'Đội 03', leader: 'Đội trưởng Đội 03', pin: '123456' }
];

// Danh sách công tác gợi ý nhanh mặc định
const DEFAULT_QUICK_TASKS = [
  'Phát chồi cỏ',
  'Thiết kế',
  'Chở đất làm đường',
  'Phun cỏ bọc biên',
  'Bón phân cao su',
  'Kiểm tra kỹ thuật cạo'
];

class AppController {
  constructor() {
    // Dọn dẹp 1 lần toàn bộ dữ liệu mẫu/thử nghiệm và cache cũ trên thiết bị
    if (!localStorage.getItem('dnkc_reset_sample_v28')) {
      localStorage.removeItem('dnkc_local_reports');
      localStorage.removeItem('dnkc_offline_sync_queue');
      localStorage.removeItem('dnkc_audit_logs');
      localStorage.removeItem('dnkc_saved_user');
      localStorage.removeItem('dnkc_quick_tasks');
      localStorage.removeItem('dnkc_team_accounts');
      if ('caches' in window) {
        caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).catch(() => {});
      }
      localStorage.setItem('dnkc_reset_sample_v28', '1');
    }

    // Dọn dẹp 1 lần toàn bộ dữ liệu test (bản nháp & báo cáo thử nghiệm) của 3 đội
    if (!localStorage.getItem('dnkc_reset_drafts_v32')) {
      localStorage.removeItem('dnkc_daily_drafts');
      localStorage.removeItem('dnkc_local_reports');
      localStorage.removeItem('dnkc_offline_sync_queue');
      localStorage.removeItem('dnkc_audit_logs');
      localStorage.setItem('dnkc_reset_drafts_v32', '1');
    }

    // Xóa bản nháp tạm cũ để đồng bộ mẫu mặc định đầu ngày mới (cạo mủ & công tác khác) trống cho cả 3 đội
    if (!localStorage.getItem('dnkc_reset_tapping_drafts_v67')) {
      localStorage.removeItem('dnkc_daily_drafts');
      localStorage.setItem('dnkc_reset_tapping_drafts_v67', '1');
    }

    this.currentUser = null;
    this.currentDate = this.getTodayDateString();
    this.lastActiveDate = this.currentDate;
    this.isViewingHistory = false;
    this.tappingRows = JSON.parse(JSON.stringify(DEFAULT_TAPPING_ROWS));
    this.otherTasks = JSON.parse(JSON.stringify(DEFAULT_OTHER_TASKS));
    this.currentReportId = null;
    this.lastBackPress = 0;

    // Kiểm tra chuyển ngày mới: chỉ tự động làm mới dữ liệu về ban đầu khi qua ngày khác
    this.checkDailyReset(false);

    // Quản trị Admin State
    this.teamAccounts = this.loadTeamAccounts();
    this.adminPassword = localStorage.getItem('dnkc_admin_password') || 'admin123';
    this.auditLogs = this.loadAuditLogs();
    this.quickTasks = this.loadQuickTasks();
    this.currentAdminTab = 'dashboard';

    this.initElements();
    this.syncAccountDropdowns();
    this.renderQuickTasks();
    this.bindEvents();
    this.initDailyResetListeners();
    this.initBackNavigation();
    this.checkSavedSession();
    this.setupSyncManagerListeners();
    this.initCloudConfigListeners();
  }

  getDefaultTappingRows(teamId) {
    let template = DEFAULT_TAPPING_ROWS;
    if (teamId === 'Đội 01') template = DEFAULT_TAPPING_ROWS_DOI_01;
    else if (teamId === 'Đội 02') template = DEFAULT_TAPPING_ROWS_DOI_02;
    else if (teamId === 'Đội 03') template = DEFAULT_TAPPING_ROWS_DOI_03;
    return JSON.parse(JSON.stringify(template));
  }

  getDefaultOtherTasks() {
    return JSON.parse(JSON.stringify(DEFAULT_OTHER_TASKS));
  }

  formatTeamDisplayName(teamId) {
    if (!teamId) return '';
    const trimmed = String(teamId).trim();
    if (/^Đội\s+\d+$/i.test(trimmed)) {
      return trimmed.replace(/^Đội\s+/i, 'Đội sản xuất ');
    }
    return trimmed;
  }

  // ==================== PHÂN QUYỀN TÀI KHOẢN ====================
  isAdminUser() {
    return !!(this.currentUser && (this.currentUser.role === 'admin' || String(this.currentUser.team || '').trim().toUpperCase() === 'ADMIN'));
  }

  isProductionTeamName(teamName) {
    return /^Đội\s+\d+$/i.test(String(teamName || '').trim());
  }

  getDefaultPermissionsForTeam() {
    // Mặc định an toàn khi tài khoản chưa được Admin cấu hình quyền: Chỉ xem
    return { production: 'view', rain: 'view', other: 'view', transport: 'view' };
  }

  getAccountPermissions(teamName) {
    const defaults = this.getDefaultPermissionsForTeam();
    const acc = (this.teamAccounts || []).find(a => String(a.team || '').trim().toLowerCase() === String(teamName || '').trim().toLowerCase());
    if (acc && acc.permissions && typeof acc.permissions === 'object') {
      return {
        production: acc.permissions.production || defaults.production,
        rain: acc.permissions.rain || defaults.rain,
        other: acc.permissions.other || defaults.other,
        transport: acc.permissions.transport || defaults.transport
      };
    }
    return defaults;
  }

  canViewModule(moduleKey) {
    if (this.isAdminUser()) return true;
    if (!this.currentUser) return false;
    const perms = this.getAccountPermissions(this.currentUser.team);
    return perms[moduleKey] !== 'none';
  }

  canEditModule(moduleKey) {
    if (this.isAdminUser()) return true;
    if (!this.currentUser) return false;
    const perms = this.getAccountPermissions(this.currentUser.team);
    return perms[moduleKey] === 'edit';
  }

  getActiveProductionTeamId() {
    if (!this.canEditModule('production') && !this.isProductionTeamName(this.currentUser ? this.currentUser.team : '')) {
      const sel = document.getElementById('cxvt-view-team-select');
      return (sel && sel.value) ? sel.value : 'Đội 01';
    }
    return this.currentUser ? this.currentUser.team : 'Đội 02';
  }

  applyProductionReadOnlyState() {
    const canEdit = this.canEditModule('production');
    const banner = document.getElementById('client-production-readonly-banner');
    if (banner) banner.classList.toggle('hidden', canEdit);

    const toggleHide = (id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', !canEdit);
    };
    toggleHide('btn-save-report');
    toggleHide('btn-add-team-row');
    toggleHide('btn-add-other-task');
    toggleHide('quick-tasks-bar');
    toggleHide('btn-mobile-save');

    const lockContainer = (containerId) => {
      const root = document.getElementById(containerId);
      if (!root) return;
      root.querySelectorAll('input, select, textarea, button').forEach(el => {
        el.disabled = !canEdit;
        if (!canEdit) {
          el.classList.add('opacity-75', 'pointer-events-none');
        } else {
          el.classList.remove('opacity-75', 'pointer-events-none');
        }
      });
    };
    lockContainer('tapping-rows-container');
    lockContainer('other-tasks-container');
  }

  getTodayDateString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  formatDateVN(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  // Định dạng thời gian chi tiết: HH:mm:ss ngày DD/MM/YYYY
  formatDateTimeVN(isoString) {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '';
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${hours}:${minutes}:${seconds} ngày ${day}/${month}/${year}`;
    } catch (e) {
      return '';
    }
  }

  initElements() {
    // Screens
    this.screenLogin = document.getElementById('screen-login');
    this.screenHome = document.getElementById('screen-home');
    this.screenApp = document.getElementById('screen-app');

    // Home Hub elements
    this.btnHomeLogout = document.getElementById('btn-home-logout');
    this.btnHomeRefresh = document.getElementById('btn-home-refresh');
    this.homeRefreshIcon = document.getElementById('home-refresh-icon');
    this.homeGreetingIconBox = document.getElementById('home-greeting-icon-box');
    this.homeGreetingIcon = document.getElementById('home-greeting-icon');
    this.homeGreetingTitle = document.getElementById('home-greeting-title');
    this.homeGreetingSubtitle = document.getElementById('home-greeting-subtitle');
    this.homeUserBadge = document.getElementById('home-user-badge');
    this.homeTodayDate = document.getElementById('home-today-date');
    this.homeSyncDot = document.getElementById('home-sync-dot');
    this.homeSyncStatus = document.getElementById('home-sync-status');
    this.btnClientGoHome = document.getElementById('btn-client-go-home');
    this.btnAdminGoHome = document.getElementById('btn-admin-go-home');

    // Banner cảnh báo xem lại lịch sử
    this.bannerViewingHistory = document.getElementById('banner-viewing-history');
    this.historyViewingDate = document.getElementById('history-viewing-date');
    this.btnReturnToday = document.getElementById('btn-return-today');

    // Login Form
    this.formLogin = document.getElementById('form-login');
    this.loginTeam = document.getElementById('login-team');
    this.loginFullName = document.getElementById('login-fullname');
    this.loginPassword = document.getElementById('login-password');
    this.loginRemember = document.getElementById('login-remember');

    // App Header & Meta
    this.btnBackToLogin = document.getElementById('btn-back-to-login');
    this.btnReturnAdmin = document.getElementById('btn-return-admin');
    this.currentTeamBadge = document.getElementById('current-team-badge');
    this.currentUserName = document.getElementById('current-user-name');
    this.reportDateInput = document.getElementById('report-date');
    this.btnToday = document.getElementById('btn-today');
    this.saveStatusIndicator = document.getElementById('save-status-indicator');

    // Action Buttons
    this.btnSaveReport = document.getElementById('btn-save-report');
    this.btnExportExcel = document.getElementById('btn-export-excel');
    this.btnExportImage = document.getElementById('btn-export-image');
    this.btnMobileSave = document.getElementById('btn-mobile-save');
    this.btnMobileExcel = document.getElementById('btn-mobile-excel');
    this.btnMobileImage = document.getElementById('btn-mobile-image');
    this.btnMobileBack = document.getElementById('btn-mobile-back');
    this.btnMobileHistory = document.getElementById('btn-mobile-history');
    this.btnHistory = document.getElementById('btn-history');
    this.btnLogout = document.getElementById('btn-logout');
    this.btnManualSync = document.getElementById('btn-manual-sync');
    this.btnOpenSettings = document.getElementById('btn-open-settings');

    // Modals & Image Preview
    this.modalHistory = document.getElementById('modal-history');
    this.modalSettings = document.getElementById('modal-settings');
    this.modalImagePreview = document.getElementById('modal-image-preview');
    this.imagePreviewImg = document.getElementById('image-preview-img');
    this.btnCopyImage = document.getElementById('btn-copy-image');
    this.btnDownloadPng = document.getElementById('btn-download-png');
    this.btnDownloadJpg = document.getElementById('btn-download-jpg');
    this.currentCanvas = null;

    // Capture Zone elements
    this.excelCaptureZone = document.getElementById('excel-capture-zone');
    this.capTeamName = document.getElementById('cap-team-name');
    this.capReportDate = document.getElementById('cap-report-date');
    this.capTappingTbody = document.getElementById('cap-tapping-tbody');
    this.capTotalLabel = document.getElementById('cap-total-label');
    this.capTotalKh = document.getElementById('cap-total-kh');
    this.capTotalHc = document.getElementById('cap-total-hc');
    this.capTotalCn = document.getElementById('cap-total-cn');
    this.capTotalVang = document.getElementById('cap-total-vang');
    this.capTotalThieu = document.getElementById('cap-total-thieu');
    this.capTotalChoang = document.getElementById('cap-total-choang');
    this.capOtherTbody = document.getElementById('cap-other-tbody');

    // Tables Containers
    this.tappingContainer = document.getElementById('tapping-rows-container');
    this.btnAddTeamRow = document.getElementById('btn-add-team-row');
    this.otherTasksContainer = document.getElementById('other-tasks-container');
    this.btnAddOtherTask = document.getElementById('btn-add-other-task');

    // Totals Elements
    this.totalKeHoach = document.getElementById('total-ke-hoach');
    this.totalHienCo = document.getElementById('total-hien-co');
    this.totalCaoNgay = document.getElementById('total-cao-ngay');
    this.totalVang = document.getElementById('total-vang');
    this.totalThieu = document.getElementById('total-thieu');
    this.totalChoang = document.getElementById('total-choang');
    this.mobileTotalCao = document.getElementById('mobile-total-cao');

    // Network UI
    this.networkBar = document.getElementById('network-bar');
    this.networkDot = document.getElementById('network-dot');
    this.networkText = document.getElementById('network-text');
    this.pendingBadge = document.getElementById('pending-sync-badge');
    this.pendingCount = document.getElementById('pending-count');

    // Modals
    this.modalHistory = document.getElementById('modal-history');
    this.modalSettings = document.getElementById('modal-settings');
    this.historyListContainer = document.getElementById('history-list-container');
    this.btnSaveConfig = document.getElementById('btn-save-config');
    this.btnClearConfig = document.getElementById('btn-clear-config');

    // Config Inputs
    this.cfgApiKey = document.getElementById('cfg-apiKey');
    this.cfgAuthDomain = document.getElementById('cfg-authDomain');
    this.cfgProjectId = document.getElementById('cfg-projectId');
    this.cfgStorageBucket = document.getElementById('cfg-storageBucket');
    this.cfgAppId = document.getElementById('cfg-appId');

    // Admin Screen & Controls
    this.screenAdmin = document.getElementById('screen-admin');
    this.btnAdminBack = document.getElementById('btn-admin-back');
    this.btnAdminSwitchClient = document.getElementById('btn-admin-switch-client');
    this.btnAdminLogout = document.getElementById('btn-admin-logout');
    this.btnToggleAdminLogin = document.getElementById('btn-toggle-admin-login');
    this.adminTabBtns = document.querySelectorAll('.admin-tab-btn');
    this.adminTabPanes = document.querySelectorAll('.admin-tab-pane');
    this.adminDashDateInput = document.getElementById('admin-dash-date');
    this.btnAdminDashToday = document.getElementById('btn-admin-dash-today');
    this.btnAdminDashRefresh = document.getElementById('btn-admin-dash-refresh');
    this.adminTeamsCards = document.getElementById('admin-teams-cards');
    this.adminAccountsTbody = document.getElementById('admin-accounts-tbody');
    this.btnSaveAllAccounts = document.getElementById('btn-save-all-accounts');
    this.formChangeAdminPwd = document.getElementById('form-change-admin-pwd');
    this.adminFilterLogTeam = document.getElementById('admin-filter-log-team');
    this.adminLogsTbody = document.getElementById('admin-logs-tbody');
    this.btnClearAdminLogs = document.getElementById('btn-clear-admin-logs');
    this.formAddQuickTask = document.getElementById('form-add-quick-task');
    this.inputNewQuickTask = document.getElementById('input-new-quick-task');
    this.adminQuickTasksList = document.getElementById('admin-quick-tasks-list');
    this.btnResetDefaultQuicktasks = document.getElementById('btn-reset-default-quicktasks');
    this.formAdminExportExcel = document.getElementById('form-admin-export-excel');
    this.modalAdminViewReport = document.getElementById('modal-admin-view-report');
    this.adminModalReportTitle = document.getElementById('admin-modal-report-title');
    this.adminModalReportContent = document.getElementById('admin-modal-report-content');
    this.btnCloseAdminReportModal = document.getElementById('btn-close-admin-report-modal');
    this.btnCloseAdminReportModal2 = document.getElementById('btn-close-admin-report-modal-2');
  }

  bindEvents() {
    this.initImagePreviewZoom();
    // Ẩn/Hiện mật khẩu (duy nhất 1 listener)
    const btnTogglePwd = document.getElementById('btn-toggle-password');
    const iconTogglePwd = document.getElementById('icon-toggle-password');
    if (btnTogglePwd && iconTogglePwd && this.loginPassword) {
      btnTogglePwd.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isPassword = this.loginPassword.getAttribute('type') === 'password';
        if (isPassword) {
          this.loginPassword.setAttribute('type', 'text');
          iconTogglePwd.className = 'fa-solid fa-eye text-emerald-600 text-base pointer-events-none';
          btnTogglePwd.title = 'Ẩn mật khẩu';
        } else {
          this.loginPassword.setAttribute('type', 'password');
          iconTogglePwd.className = 'fa-solid fa-eye-slash text-slate-400 text-base pointer-events-none';
          btnTogglePwd.title = 'Hiện mật khẩu';
        }
      });
    }

    // Chuyển nhanh sang chế độ đăng nhập Admin từ nút dưới form
    if (this.btnToggleAdminLogin) {
      this.btnToggleAdminLogin.addEventListener('click', () => {
        if (this.loginTeam) this.loginTeam.value = 'ADMIN';
        if (this.loginFullName) this.loginFullName.value = 'Admin';
        if (this.loginPassword) {
          this.loginPassword.value = '';
          this.loginPassword.focus();
        }
        this.showToast('Đã chọn đăng nhập Admin. Vui lòng nhập mật khẩu.', 'info');
      });
    }

    // Đồng bộ tự động Họ tên người lập theo Đội sản xuất khi thay đổi lựa chọn
    if (this.loginTeam && this.loginFullName) {
      this.loginTeam.addEventListener('change', () => {
        const teamVal = this.loginTeam.value;
        if (teamVal === 'ADMIN') {
          this.loginFullName.value = 'Admin';
        } else {
          const acc = this.teamAccounts.find(a => a.team === teamVal);
          this.loginFullName.value = acc ? acc.leader : `Đội trưởng ${teamVal}`;
        }
      });
    }

    // Gắn sự kiện cây thư mục công việc (Icon Đội & Breadcrumb)
    const clientMenuBtn = document.getElementById('btn-client-menu-toggle');
    const clientBreadcrumbBtn = document.getElementById('btn-client-breadcrumb-menu');
    const clientTreeMenu = document.getElementById('client-tree-menu');
    const clientMenuWrapper = document.getElementById('client-menu-wrapper');

    const toggleClientTree = (e) => {
      e.stopPropagation();
      if (clientTreeMenu) clientTreeMenu.classList.toggle('hidden');
    };
    if (clientMenuBtn) clientMenuBtn.addEventListener('click', toggleClientTree);
    if (clientBreadcrumbBtn) clientBreadcrumbBtn.addEventListener('click', toggleClientTree);

    document.querySelectorAll('.client-tree-btn, .client-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const task = btn.getAttribute('data-client-task');
        this.switchClientTask(task);
        if (clientTreeMenu) clientTreeMenu.classList.add('hidden');
      });
    });

    document.addEventListener('click', (e) => {
      if (clientTreeMenu && !clientTreeMenu.classList.contains('hidden')) {
        if (clientMenuWrapper && !clientMenuWrapper.contains(e.target) && (!clientBreadcrumbBtn || !clientBreadcrumbBtn.contains(e.target))) {
          clientTreeMenu.classList.add('hidden');
        }
      }
    });

    // Gắn sự kiện các chức năng Trang chủ (Home Hub)
    document.querySelectorAll('.home-module-card').forEach(card => {
      card.addEventListener('click', () => {
        const mod = card.getAttribute('data-home-module');
        this.openHomeModule(mod);
      });
    });

    if (this.btnHomeLogout) {
      this.btnHomeLogout.addEventListener('click', () => {
        this.handleLogout();
      });
    }

    if (this.btnHomeRefresh) {
      this.btnHomeRefresh.addEventListener('click', async () => {
        if (this.homeRefreshIcon) this.homeRefreshIcon.classList.add('fa-spin');
        try {
          if (window.syncManager && window.syncManager.isOnline) {
            await window.syncManager.fetchReportsFromFirestore(null);
          }
          this.updateHomeScreenInfo();
          this.showToast('Đã cập nhật trạng thái và dữ liệu mới nhất', 'success');
        } catch (e) {
          this.updateHomeScreenInfo();
          this.showToast('Đang chạy dữ liệu lưu trữ trên máy', 'info');
        } finally {
          setTimeout(() => {
            if (this.homeRefreshIcon) this.homeRefreshIcon.classList.remove('fa-spin');
          }, 450);
        }
      });
    }

    if (this.btnClientGoHome) {
      this.btnClientGoHome.addEventListener('click', () => {
        this.showHomeScreen();
      });
    }

    if (this.btnAdminGoHome) {
      this.btnAdminGoHome.addEventListener('click', () => {
        this.showHomeScreen();
      });
    }

    document.querySelectorAll('[data-go-home="1"]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.showHomeScreen();
      });
    });

    const cxvtTeamSel = document.getElementById('cxvt-view-team-select');
    if (cxvtTeamSel) {
      cxvtTeamSel.addEventListener('change', () => {
        this.loadReportForCurrentDate();
      });
    }

    // Gắn sự kiện các chức năng Admin
    this.bindAdminEvents();

    // Đăng nhập
    this.formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    // Đăng xuất
    this.btnLogout.addEventListener('click', () => {
      this.handleLogout();
    });

    // Thay đổi ngày báo cáo
    this.reportDateInput.value = this.currentDate;
    this.reportDateInput.addEventListener('change', (e) => {
      this.currentDate = e.target.value;
      this.loadReportForCurrentDate();
    });

    this.btnToday.addEventListener('click', () => {
      this.returnToToday();
    });

    if (this.btnReturnToday) {
      this.btnReturnToday.addEventListener('click', () => {
        this.returnToToday();
      });
    }

    // Thêm hàng Tổ
    this.btnAddTeamRow.addEventListener('click', () => {
      const nextTo = this.tappingRows.length + 1;
      const teamId = this.getActiveProductionTeamId();
      const defaultNhipDo = ['Đội 01', 'Đội 02', 'Đội 03'].includes(teamId) ? 'D4' : 'D3';
      this.tappingRows.push({
        to: nextTo,
        phien: 'A',
        nhipDo: defaultNhipDo,
        keHoach: '',
        hienCo: '',
        caoNgay: '',
        choang: '',
        ghiChu: ''
      });
      this.renderTappingRows();
      this.saveCurrentDraft();
    });

    // Thêm hàng Công tác khác
    this.btnAddOtherTask.addEventListener('click', () => {
      this.otherTasks.push({
        noiDung: '',
        diaDiem: '',
        lucLuong: ''
      });
      this.renderOtherTasks();
      this.saveCurrentDraft();
    });

    // Các nút chọn nhanh công việc
    document.querySelectorAll('.quick-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const taskName = btn.getAttribute('data-task');
        this.otherTasks.push({
          noiDung: taskName,
          diaDiem: '',
          lucLuong: ''
        });
        this.renderOtherTasks();
        this.saveCurrentDraft();
        this.showToast(`Đã thêm công việc: ${taskName}`, 'info');
      });
    });

    // Lưu Báo Cáo
    this.btnSaveReport.addEventListener('click', () => this.saveCurrentReport());
    this.btnMobileSave.addEventListener('click', () => this.saveCurrentReport());

    // Xuất Excel (phân tách theo từng công việc)
    this.btnExportExcel.addEventListener('click', () => {
      if (this.activeClientTask === 'rain' && window.RainReportManager) {
        window.RainReportManager.exportExcel();
      } else {
        this.exportToExcel();
      }
    });
    this.btnMobileExcel.addEventListener('click', () => this.exportToExcel());

    // Xuất Ảnh (phân tách theo từng công việc)
    if (this.btnExportImage) {
      this.btnExportImage.addEventListener('click', () => {
        if (this.activeClientTask === 'rain' && window.RainReportManager) {
          window.RainReportManager.exportImage('client-rain-root');
        } else {
          this.openImagePreview();
        }
      });
    }
    if (this.btnMobileImage) this.btnMobileImage.addEventListener('click', () => this.openImagePreview());
    if (this.btnDownloadPng) this.btnDownloadPng.addEventListener('click', () => this.downloadImage('png'));
    if (this.btnDownloadJpg) this.btnDownloadJpg.addEventListener('click', () => this.downloadImage('jpeg'));
    if (this.btnCopyImage) this.btnCopyImage.addEventListener('click', () => this.copyImageToClipboard());
    const btnCopyClipboard = document.getElementById('btn-copy-image-clipboard');
    if (btnCopyClipboard) btnCopyClipboard.addEventListener('click', () => this.copyImageToClipboard());
    const btnShareImage = document.getElementById('btn-share-image');
    if (btnShareImage) btnShareImage.addEventListener('click', () => this.shareImage());

    // Xem Lịch Sử (phân tách theo từng công việc)
    const handleOpenHistory = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (this.activeClientTask === 'rain' && window.RainReportManager) {
        const teamName = this.currentUser ? this.currentUser.team : 'Đội 02';
        const isAdmin = this.currentUser && this.currentUser.role === 'admin';
        const userTeamKey = isAdmin ? 'ALL' : window.RainReportManager.getTeamKeyFromUser(teamName);
        window.RainReportManager.openHistoryModal(isAdmin, userTeamKey);
      } else {
        this.openHistoryModal();
      }
    };
    if (this.btnHistory) this.btnHistory.addEventListener('click', handleOpenHistory);
    if (this.btnMobileHistory) this.btnMobileHistory.addEventListener('click', handleOpenHistory);

    // Đồng bộ thủ công (đẩy dữ liệu chờ lên & kéo dữ liệu mới nhất từ Firebase về ngay tức thì)
    if (this.btnManualSync) {
      this.btnManualSync.addEventListener('click', async () => {
        this.showToast('Đang tiến hành đồng bộ dữ liệu...', 'info');
        if (window.syncManager) {
          await window.syncManager.syncPendingData();
          const teamId = this.currentUser ? this.currentUser.team : null;
          if (teamId && teamId !== 'ADMIN' && window.syncManager.isOnline) {
            await window.syncManager.fetchReportsFromFirestore(teamId);
            if (!this.isViewingHistory) {
              await this.loadReportForCurrentDate();
            }
          }
          this.showToast('Đồng bộ hoàn tất!', 'success');
        }
      });
    }

    // Cài đặt Firebase
    if (this.btnOpenSettings) this.btnOpenSettings.addEventListener('click', () => this.openSettingsModal());
    if (this.btnSaveConfig) this.btnSaveConfig.addEventListener('click', () => this.saveFirebaseConfig());
    if (this.btnClearConfig) this.btnClearConfig.addEventListener('click', () => this.clearFirebaseConfig());

    // Đóng Modal (các nút .modal-close) và đồng bộ lại history stack
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.modalHistory) this.modalHistory.classList.add('hidden');
        if (this.modalSettings) this.modalSettings.classList.add('hidden');
        if (this.modalImagePreview) this.modalImagePreview.classList.add('hidden');
        try {
          if (history.state && history.state.modal) {
            this._ignoreNextPopstate = true;
            history.back();
          }
        } catch (err) {}
      });
    });
  }

  // Quản lý phiên đăng nhập: Mặc định luôn luôn dừng ở màn hình đăng nhập khi mở hoặc làm mới app
  checkSavedSession() {
    try {
      const savedUser = localStorage.getItem('dnkc_saved_user');
      if (savedUser) {
        const u = JSON.parse(savedUser);
        // Điền sẵn thông tin Đội và Họ tên của lần đăng nhập trước để không phải nhập lại
        if (u.team && this.loginTeam) this.loginTeam.value = u.team;
        if (u.fullName && this.loginFullName) this.loginFullName.value = u.fullName;
      }
    } catch (e) {
      console.warn('Lỗi đọc session đăng nhập', e);
    }
    // Dọn sạch báo cáo mẫu thử nghiệm cũ nếu còn lưu trong máy
    try {
      const saved = localStorage.getItem('dnkc_local_reports');
      if (saved) {
        const list = JSON.parse(saved);
        const filtered = list.filter(r => !r.id || (!r.id.startsWith('REP_179566') && !r.id.startsWith('REP_179567')));
        localStorage.setItem('dnkc_local_reports', JSON.stringify(filtered));
      }
    } catch (e) {}

    // LUÔN LUÔN hiển thị màn hình đăng nhập khi mới mở hoặc làm mới trang
    this.currentUser = null;
    this.showLoginScreen();
  }

  initImagePreviewZoom() {
    const body = document.getElementById('image-preview-body');
    const img = document.getElementById('image-preview-element');
    const btnIn = document.getElementById('btn-img-zoom-in');
    const btnOut = document.getElementById('btn-img-zoom-out');
    const btnReset = document.getElementById('btn-img-zoom-reset');
    if (!body || !img) return;

    const state = { scale: 1, tx: 0, ty: 0, dragging: false, startX: 0, startY: 0, startTx: 0, startTy: 0, pinchDist: 0, pinchScale: 1, lastTap: 0 };

    const applyTransform = (animate = true) => {
      img.style.transition = animate ? 'transform 0.12s ease-out' : 'none';
      img.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.scale})`;
      img.style.cursor = state.scale > 1 ? (state.dragging ? 'grabbing' : 'grab') : 'zoom-in';
      if (btnReset) btnReset.textContent = `${Math.round(state.scale * 100)}%`;
    };

    const setScale = (nextScale, animate = true) => {
      state.scale = Math.min(4, Math.max(0.5, nextScale));
      if (state.scale <= 1) {
        state.tx = 0;
        state.ty = 0;
      }
      applyTransform(animate);
    };

    this.resetImagePreviewZoom = () => {
      state.scale = 1;
      state.tx = 0;
      state.ty = 0;
      state.dragging = false;
      applyTransform(false);
    };

    img.addEventListener('load', () => this.resetImagePreviewZoom());
    if (btnIn) btnIn.addEventListener('click', () => setScale(state.scale + 0.3));
    if (btnOut) btnOut.addEventListener('click', () => setScale(state.scale - 0.3));
    if (btnReset) btnReset.addEventListener('click', () => this.resetImagePreviewZoom());

    // Wheel zoom trên máy tính
    body.addEventListener('wheel', (e) => {
      if (img.classList.contains('hidden')) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      setScale(state.scale + delta, false);
    }, { passive: false });

    // Double-click trên máy tính
    img.addEventListener('dblclick', () => {
      setScale(state.scale > 1.1 ? 1 : 2.2);
    });

    // Kéo chuột trên máy tính
    body.addEventListener('mousedown', (e) => {
      if (img.classList.contains('hidden') || state.scale <= 1) return;
      state.dragging = true;
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.startTx = state.tx;
      state.startTy = state.ty;
      applyTransform(false);
    });
    window.addEventListener('mousemove', (e) => {
      if (!state.dragging) return;
      state.tx = state.startTx + (e.clientX - state.startX);
      state.ty = state.startTy + (e.clientY - state.startY);
      applyTransform(false);
    });
    window.addEventListener('mouseup', () => {
      if (!state.dragging) return;
      state.dragging = false;
      applyTransform(false);
    });

    // Cảm ứng trên điện thoại: Pinch 2 ngón (zoom in/out) + Kéo 1 ngón + Double-tap
    const getTouchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    body.addEventListener('touchstart', (e) => {
      if (img.classList.contains('hidden')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        state.dragging = false;
        state.pinchDist = getTouchDist(e.touches[0], e.touches[1]);
        state.pinchScale = state.scale;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - state.lastTap < 280) {
          e.preventDefault();
          setScale(state.scale > 1.1 ? 1 : 2.2);
          state.lastTap = 0;
          return;
        }
        state.lastTap = now;
        if (state.scale > 1) {
          state.dragging = true;
          state.startX = e.touches[0].clientX;
          state.startY = e.touches[0].clientY;
          state.startTx = state.tx;
          state.startTy = state.ty;
        }
      }
    }, { passive: false });

    body.addEventListener('touchmove', (e) => {
      if (img.classList.contains('hidden')) return;
      if (e.touches.length === 2 && state.pinchDist > 0) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        setScale(state.pinchScale * (dist / state.pinchDist), false);
      } else if (e.touches.length === 1 && state.dragging) {
        e.preventDefault();
        state.tx = state.startTx + (e.touches[0].clientX - state.startX);
        state.ty = state.startTy + (e.touches[0].clientY - state.startY);
        applyTransform(false);
      }
    }, { passive: false });

    body.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) state.pinchDist = 0;
      if (e.touches.length === 0) state.dragging = false;
    });
  }

  handleLogin() {
    const team = this.loginTeam.value;
    const fullName = this.loginFullName.value.trim();
    const password = this.loginPassword ? this.loginPassword.value.trim() : '';

    if (!fullName) {
      this.showToast('Vui lòng nhập họ tên người lập báo cáo', 'error');
      return;
    }

    // Đăng nhập Admin
    if (team === 'ADMIN') {
      const validAdminPwd = this.adminPassword || 'admin123';
      if (password !== validAdminPwd) {
        this.showToast('Mật khẩu Admin không chính xác!', 'error');
        return;
      }

      this.currentUser = {
        team: 'ADMIN',
        fullName: fullName || 'Admin',
        role: 'admin',
        loginAt: new Date().toISOString()
      };

      if (this.loginRemember.checked) {
        localStorage.setItem('dnkc_saved_user', JSON.stringify(this.currentUser));
      }

      this.addAuditLog('ADMIN', this.currentUser.fullName, 'Đăng nhập vào Trang Quản Trị Admin');
      this.showToast('Chào mừng Quản trị viên vào hệ thống!', 'success');
      this.showHomeScreen();
      return;
    }

    // Đăng nhập Đội sản xuất: Bắt buộc nhập đúng mật khẩu của đội (không bỏ trống, không dùng mật khẩu điền sẵn)
    const teamAcc = this.teamAccounts.find(a => a.team === team);
    const validTeamPin = teamAcc && teamAcc.pin ? teamAcc.pin : '123456';
    if (!password || (password !== validTeamPin && password !== this.adminPassword)) {
      this.showToast(`Mật khẩu của ${team} không chính xác! Vui lòng liên hệ Admin nếu quên mật khẩu.`, 'error');
      return;
    }

    this.currentUser = {
      team,
      fullName,
      loginAt: new Date().toISOString()
    };

    if (this.loginRemember.checked) {
      localStorage.setItem('dnkc_saved_user', JSON.stringify(this.currentUser));
    }

    this.addAuditLog(team, fullName, 'Đăng nhập vào hệ thống');
    this.showToast(`Chào mừng ${fullName} - ${team}`, 'success');
    this.showHomeScreen();
  }

  handleLogout() {
    if (confirm('Bạn có chắc chắn muốn đăng xuất không?')) {
      if (this.currentUser) {
        const logTeam = this.currentUser.role === 'admin' ? 'ADMIN' : (this.currentUser.team || 'Hệ thống');
        this.addAuditLog(logTeam, this.currentUser.fullName || logTeam, 'Đăng xuất khỏi hệ thống');
      }
      if (this._reportsUnsubscribe) {
        try { this._reportsUnsubscribe(); } catch (e) {}
        this._reportsUnsubscribe = null;
      }
      localStorage.removeItem('dnkc_saved_user');
      this.currentUser = null;
      this.showLoginScreen();
      this.showToast('Đã đăng xuất thành công', 'info');
    }
  }

  // Xử lý nút Trở Về thông minh cho toàn bộ ứng dụng trên máy tính và điện thoại
  handleGoBack() {
    // 1. Nếu đang mở modal chi tiết báo cáo của Admin: Đóng modal
    if (this.modalAdminViewReport && !this.modalAdminViewReport.classList.contains('hidden')) {
      this.closeAdminViewReportModal();
      return;
    }

    // 2. Nếu đang mở bất kỳ modal nào (Lịch sử, Cài đặt, Xem trước ảnh): Đóng modal
    if (this.modalHistory && !this.modalHistory.classList.contains('hidden')) {
      this.modalHistory.classList.add('hidden');
      return;
    }
    if (this.modalSettings && !this.modalSettings.classList.contains('hidden')) {
      this.modalSettings.classList.add('hidden');
      return;
    }
    if (this.modalImagePreview && !this.modalImagePreview.classList.contains('hidden')) {
      this.modalImagePreview.classList.add('hidden');
      return;
    }

    // 3. Nếu đang ở chế độ xem lại lịch sử cũ: Bấm Back trở về báo cáo ngày hôm nay
    if (this.isViewingHistory) {
      this.returnToToday();
      return;
    }

    // 4. Nếu đang ở màn hình Nhập Liệu và tài khoản là Admin (đang xem thử biểu mẫu): Quay lại Trang Admin
    if (this.currentUser && this.currentUser.role === 'admin' && this.screenApp && !this.screenApp.classList.contains('hidden')) {
      this.showAdminScreen();
      this.showToast('Đã quay về Trang Quản Trị Admin', 'info');
      return;
    }

    // 5. Nếu đang ở màn hình Quản Trị Admin: Quay lại Trang chủ
    if (this.screenAdmin && !this.screenAdmin.classList.contains('hidden')) {
      this.showHomeScreen();
      return;
    }

    // 6. Nếu đang ở màn hình Nhập báo cáo (screenApp) của Đội: Quay lại Trang chủ
    if (this.screenApp && !this.screenApp.classList.contains('hidden')) {
      this.showHomeScreen();
      return;
    }

    // 7. Nếu đang ở màn hình Trang chủ (screenHome): Quay lại Màn hình Đăng Nhập
    if (this.screenHome && !this.screenHome.classList.contains('hidden')) {
      this.showLoginScreen();
      this.showToast('Đã quay về màn hình đăng nhập', 'info');
      return;
    }
  }

  // Khởi tạo điều hướng phím Back phần cứng Android và nút Back trên màn hình
  initBackNavigation() {
    try {
      history.replaceState({ screen: 'login' }, '');
    } catch (e) {}

    // Lắng nghe sự kiện phím Back (popstate) của điện thoại & trình duyệt
    window.addEventListener('popstate', (e) => {
      if (this._ignoreNextPopstate) {
        this._ignoreNextPopstate = false;
        return;
      }

      // 1. Nếu đang ở các màn hình con/modal: xử lý quay lại qua handleGoBack
      const hasActiveModal = (this.modalAdminViewReport && !this.modalAdminViewReport.classList.contains('hidden')) ||
                            (this.modalHistory && !this.modalHistory.classList.contains('hidden')) ||
                            (this.modalSettings && !this.modalSettings.classList.contains('hidden')) ||
                            (this.modalImagePreview && !this.modalImagePreview.classList.contains('hidden'));
      const isInSubScreen = this.isViewingHistory ||
                           (this.screenHome && !this.screenHome.classList.contains('hidden')) ||
                           (this.screenAdmin && !this.screenAdmin.classList.contains('hidden')) ||
                           (this.screenApp && !this.screenApp.classList.contains('hidden'));

      if (hasActiveModal || isInSubScreen) {
        this.handleGoBack();
        return;
      }

      // 2. Nếu đang ở màn hình Đăng nhập (screenLogin): Bấm 2 lần trong 2 giây là thoát app
      if (!this.screenLogin.classList.contains('hidden')) {
        const now = Date.now();
        if (now - this.lastBackPress < 2000) {
          // Thoát ứng dụng
          this.showToast('Đang thoát ứng dụng...', 'info');
          try {
            window.close();
          } catch (err) {}
          setTimeout(() => {
            history.back();
          }, 300);
        } else {
          // Lần bấm thứ 1: Cảnh báo và giữ ở màn hình login
          this.lastBackPress = now;
          this.showToast('Bấm Back lần nữa để thoát ứng dụng', 'warning');
          history.pushState({ screen: 'login' }, '');
        }
      }
    });
  }

  // Thoát chế độ xem lại lịch sử và trở về báo cáo ngày hôm nay
  returnToToday() {
    this.isViewingHistory = false;
    if (this.bannerViewingHistory) this.bannerViewingHistory.classList.add('hidden');
    this.currentDate = this.getTodayDateString();
    this.reportDateInput.value = this.currentDate;
    this.currentReportId = null;
    this.loadReportForCurrentDate();
    this.showToast(`Đã trở về báo cáo ngày hôm nay (${this.formatDateVN(this.currentDate)})`, 'info');
  }

  showLoginScreen() {
    this.screenLogin.classList.remove('hidden');
    if (this.screenHome) this.screenHome.classList.add('hidden');
    this.screenApp.classList.add('hidden');
    if (this.screenAdmin) this.screenAdmin.classList.add('hidden');
    this.isViewingHistory = false;
    if (this.bannerViewingHistory) this.bannerViewingHistory.classList.add('hidden');
    this.currentDate = this.getTodayDateString();
    this.currentReportId = null;
    try {
      history.pushState({ screen: 'login' }, '');
    } catch (e) {}
  }

  showHomeScreen() {
    this.screenLogin.classList.add('hidden');
    if (this.screenHome) this.screenHome.classList.remove('hidden');
    this.screenApp.classList.add('hidden');
    if (this.screenAdmin) this.screenAdmin.classList.add('hidden');

    this.isViewingHistory = false;
    if (this.bannerViewingHistory) this.bannerViewingHistory.classList.add('hidden');

    // Nếu là Admin vừa xem thử biểu mẫu Đội, khôi phục lại ngữ cảnh Admin khi về Trang chủ
    if (this.currentUser && this.currentUser.role === 'admin' && this.currentUser.team !== 'ADMIN') {
      this.currentUser.team = 'ADMIN';
      this.currentUser.fullName = this.currentUser.originalFullName || 'Admin';
    }

    this.updateHomeScreenInfo();
    this.startRealtimeReportsListener();

    try {
      history.pushState({ screen: 'home' }, '');
    } catch (e) {}
  }

  updateHomeScreenInfo() {
    const now = new Date();
    const hour = now.getHours();
    const userName = (this.currentUser && this.currentUser.fullName) ? this.currentUser.fullName : 'bạn';

    let greetingTitle = 'Chào buổi tối';
    let greetingSub = `Chúc ${userName} buổi tối thư giãn và ấm áp!`;
    let iconClass = 'fa-solid fa-moon text-2xl';
    let boxGradient = 'bg-gradient-to-br from-emerald-500 to-blue-600';

    if (hour >= 5 && hour < 11) {
      greetingTitle = 'Chào buổi sáng';
      greetingSub = `Chúc ${userName} buổi sáng làm việc hiệu quả!`;
      iconClass = 'fa-solid fa-sun text-2xl';
      boxGradient = 'bg-gradient-to-br from-amber-400 to-emerald-500';
    } else if (hour >= 11 && hour < 14) {
      greetingTitle = 'Chào buổi trưa';
      greetingSub = `Chúc ${userName} buổi trưa thuận lợi và nhiều sức khỏe!`;
      iconClass = 'fa-solid fa-sun text-2xl';
      boxGradient = 'bg-gradient-to-br from-yellow-400 to-emerald-600';
    } else if (hour >= 14 && hour < 18) {
      greetingTitle = 'Chào buổi chiều';
      greetingSub = `Chúc ${userName} buổi chiều hoàn thành tốt công việc!`;
      iconClass = 'fa-solid fa-cloud-sun text-2xl';
      boxGradient = 'bg-gradient-to-br from-emerald-500 to-teal-600';
    }

    if (this.homeGreetingTitle) this.homeGreetingTitle.textContent = greetingTitle;
    if (this.homeGreetingSubtitle) this.homeGreetingSubtitle.textContent = greetingSub;
    if (this.homeGreetingIcon) this.homeGreetingIcon.className = iconClass;
    if (this.homeGreetingIconBox) {
      this.homeGreetingIconBox.className = `w-16 h-16 rounded-2xl ${boxGradient} text-white flex items-center justify-center shadow-lg shadow-emerald-600/20 shrink-0`;
    }

    if (this.homeUserBadge && this.currentUser) {
      const badgeLabel = this.currentUser.role === 'admin'
        ? 'Quản Trị Viên'
        : this.formatTeamDisplayName(this.currentUser.team);
      this.homeUserBadge.textContent = badgeLabel;
    }

    // Cập nhật Thẻ thông tin thứ 2: Ngày làm việc & Trạng thái đồng bộ
    const weekdays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    if (this.homeTodayDate) {
      this.homeTodayDate.textContent = `${weekdays[now.getDay()]}, ${dd}/${mm}/${yyyy}`;
    }

    const isOnline = window.syncManager ? window.syncManager.isOnline : navigator.onLine;
    if (this.homeSyncDot && this.homeSyncStatus) {
      if (isOnline) {
        this.homeSyncDot.className = 'w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0';
        this.homeSyncStatus.textContent = 'Trực tuyến • Đã kết nối Sever';
      } else {
        this.homeSyncDot.className = 'w-2 h-2 rounded-full bg-amber-500 inline-block shrink-0';
        this.homeSyncStatus.textContent = 'Chế độ Offline • Lưu an toàn trên máy';
      }
    }

    // Cập nhật quyền hiển thị / "Chỉ xem" lên các thẻ Trang chủ theo phân quyền của Admin
    document.querySelectorAll('.home-module-card').forEach(card => {
      const mod = card.getAttribute('data-home-module');
      const existingBadge = card.querySelector('.home-readonly-badge');
      if (existingBadge) existingBadge.remove();
      if (!this.currentUser) {
        card.classList.remove('hidden');
        return;
      }
      if (!this.canViewModule(mod)) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      if (!this.canEditModule(mod)) {
        card.classList.add('relative');
        const badge = document.createElement('span');
        badge.className = 'home-readonly-badge absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200';
        badge.innerHTML = '<i class="fa-regular fa-eye mr-0.5"></i> Chỉ xem';
        card.appendChild(badge);
      }
    });
  }

  openHomeModule(moduleKey) {
    if (!this.currentUser) {
      this.showLoginScreen();
      return;
    }
    const moduleLabels = {
      production: 'Báo Cáo Sản Xuất',
      rain: 'Báo Cáo Lượng Mưa',
      other: 'Thu Hoạch Mì 2026',
      transport: 'Cơ Xưởng Vận Tải'
    };
    const logTeam = this.currentUser.role === 'admin' ? 'ADMIN' : (this.currentUser.team || 'Hệ thống');
    this.addAuditLog(logTeam, this.currentUser.fullName || logTeam, `Mở mục: ${moduleLabels[moduleKey] || moduleKey}`);

    if (this.currentUser.role === 'admin') {
      const adminTabMap = {
        production: 'dashboard',
        rain: 'rain',
        other: 'other',
        transport: 'transport'
      };
      this.showAdminScreen(adminTabMap[moduleKey] || 'dashboard');
    } else {
      this.showAppScreen(moduleKey || 'production');
    }
  }

  showAppScreen(initialTask = 'production') {
    this.screenLogin.classList.add('hidden');
    if (this.screenHome) this.screenHome.classList.add('hidden');
    this.screenApp.classList.remove('hidden');
    if (this.screenAdmin) this.screenAdmin.classList.add('hidden');

    this.isViewingHistory = false;
    if (this.bannerViewingHistory) this.bannerViewingHistory.classList.add('hidden');
    this.currentDate = this.getTodayDateString();
    this.reportDateInput.value = this.currentDate;

    if (this.currentUser) {
      this.currentTeamBadge.textContent = this.formatTeamDisplayName(this.currentUser.team).toUpperCase();
      this.currentUserName.textContent = this.currentUser.fullName;
    }

    // Nếu là Admin đang xem thử biểu mẫu thì hiện nút "Về Admin"
    if (this.btnReturnAdmin) {
      if (this.currentUser && this.currentUser.role === 'admin') {
        this.btnReturnAdmin.classList.remove('hidden');
      } else {
        this.btnReturnAdmin.classList.add('hidden');
      }
    }

    try {
      history.pushState({ screen: 'app' }, '');
    } catch (e) {}

    this.renderQuickTasks();
    this.loadReportForCurrentDate();
    this.startRealtimeReportsListener();
    this.switchClientTask(initialTask || 'production');
  }

  switchClientTask(taskName) {
    this.activeClientTask = taskName;
    const prodSection = document.getElementById('client-task-production');
    const rainSection = document.getElementById('client-task-rain');
    const otherSection = document.getElementById('client-task-other');
    const transportSection = document.getElementById('client-task-transport');
    const mobileBar = document.getElementById('mobile-production-bar');
    const headerActions = document.getElementById('client-header-actions');
    const activeLabel = document.getElementById('client-active-task-label');

    const labelMap = {
      production: 'Báo Cáo Sản Xuất',
      rain: 'Báo Cáo Lượng Mưa',
      other: 'Thu Hoạch Mì 2026',
      transport: 'Cơ Xưởng Vận Tải'
    };
    if (activeLabel) activeLabel.textContent = labelMap[taskName] || 'Báo Cáo Sản Xuất';

    document.querySelectorAll('.client-tree-btn').forEach(btn => {
      const isTarget = btn.getAttribute('data-client-task') === taskName;
      if (isTarget) {
        btn.className = 'client-tree-btn w-full text-left px-2.5 py-2 rounded-lg font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2 transition';
      } else {
        btn.className = 'client-tree-btn w-full text-left px-2.5 py-2 rounded-lg font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-800 border border-transparent flex items-center gap-2 transition';
      }
    });

    if (prodSection) prodSection.classList.add('hidden');
    if (rainSection) rainSection.classList.add('hidden');
    if (otherSection) otherSection.classList.add('hidden');
    if (transportSection) transportSection.classList.add('hidden');

    const isAdmin = this.isAdminUser();
    const teamName = this.currentUser ? this.currentUser.team : 'Đội 02';
    const isProdTeam = this.isProductionTeamName(teamName);

    if (taskName === 'rain') {
      if (rainSection) rainSection.classList.remove('hidden');
      if (mobileBar) mobileBar.classList.add('hidden');
      if (headerActions) headerActions.classList.add('hidden');
      if (window.RainReportManager) {
        const readOnly = !this.canEditModule('rain');
        window.RainReportManager.mount('client-rain-root', {
          mode: isAdmin ? 'admin' : 'client',
          team: (!isProdTeam || isAdmin) ? 'ALL' : teamName,
          readOnly
        });
      }
    } else if (taskName === 'other') {
      if (otherSection) otherSection.classList.remove('hidden');
      if (mobileBar) mobileBar.classList.add('hidden');
      if (headerActions) headerActions.classList.add('hidden');
      if (window.CassavaReportManager) {
        const readOnly = !this.canEditModule('other');
        window.CassavaReportManager.mount('client-cassava-root', {
          mode: isAdmin ? 'admin' : 'client',
          team: teamName,
          readOnly,
          viewAllTeams: isAdmin || !isProdTeam
        });
      }
    } else if (taskName === 'transport') {
      if (transportSection) transportSection.classList.remove('hidden');
      if (mobileBar) mobileBar.classList.add('hidden');
      if (headerActions) headerActions.classList.add('hidden');
      if (window.TransportReportManager) {
        const canEditTransport = this.canEditModule('transport');
        window.TransportReportManager.mount('client-transport-root', {
          mode: isAdmin ? 'admin' : 'client',
          team: teamName,
          readOnly: !canEditTransport,
          canManageAll: isAdmin || (canEditTransport && !isProdTeam) || !isProdTeam
        });
      }
    } else {
      if (prodSection) prodSection.classList.remove('hidden');
      if (mobileBar) mobileBar.classList.remove('hidden');
      if (headerActions) headerActions.classList.remove('hidden');
      this.applyProductionReadOnlyState();
    }
  }

  // Khởi tạo biểu mẫu theo ngày: giữ nguyên dữ liệu hiện có trong ngày khi làm mới app, đồng bộ từ Firebase nếu thiết bị khác đã cập nhật mới hơn, và tự động reset về ban đầu khi qua ngày khác
  async loadReportForCurrentDate() {
    this.checkDailyReset(false);
    const teamId = this.getActiveProductionTeamId();
    this.currentReportId = null;

    const draft = this.loadCurrentDraft(teamId);
    const draftTime = draft && draft.updatedAt ? new Date(draft.updatedAt).getTime() : 0;

    if (draft && Array.isArray(draft.tappingRows) && Array.isArray(draft.otherTasks)) {
      this.tappingRows = JSON.parse(JSON.stringify(draft.tappingRows));
      this.otherTasks = JSON.parse(JSON.stringify(draft.otherTasks));
      if (this.saveStatusIndicator) {
        this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-floppy-disk text-emerald-600"></i> Đã giữ nguyên dữ liệu ngày ${this.formatDateVN(this.currentDate)}`;
      }
      this.renderTappingRows();
      this.renderOtherTasks();
      this.applyProductionReadOnlyState();
    } else {
      this.tappingRows = this.getDefaultTappingRows(teamId);
      this.otherTasks = this.getDefaultOtherTasks(teamId);
      if (this.saveStatusIndicator) {
        this.saveStatusIndicator.innerHTML = `<i class="fa-regular fa-clock text-amber-500"></i> Bản nháp mới ngày ${this.formatDateVN(this.currentDate)}`;
      }
      this.renderTappingRows();
      this.renderOtherTasks();
      this.applyProductionReadOnlyState();
    }

    // Kiểm tra dữ liệu mới nhất từ local/Firebase (từ điện thoại hoặc thiết bị khác)
    if (window.syncManager && teamId !== 'ADMIN') {
      let reports = window.syncManager.getLocalReports();
      let matchedReport = reports.find(r => r.teamId === teamId && r.reportDate === this.currentDate);
      if (window.syncManager.isOnline) {
        try {
          reports = await window.syncManager.fetchReportsFromFirestore(teamId);
          const serverMatch = reports.find(r => r.teamId === teamId && r.reportDate === this.currentDate);
          if (serverMatch) matchedReport = serverMatch;
        } catch (e) {
          console.warn('Không thể tải báo cáo từ Firebase:', e);
        }
      }

      if (matchedReport) {
        const serverTime = new Date(matchedReport.syncedAt || matchedReport.updatedAt || 0).getTime();
        if (!draft || serverTime > draftTime) {
          if (draft) this.clearCurrentTeamDraft();
          this.currentReportId = matchedReport.id || null;
          this.tappingRows = JSON.parse(JSON.stringify(matchedReport.tappingRows || this.getDefaultTappingRows(teamId)));
          this.otherTasks = JSON.parse(JSON.stringify(matchedReport.otherTasks || this.getDefaultOtherTasks(teamId)));
          if (this.saveStatusIndicator) {
            const timeStr = this.formatDateTimeVN(matchedReport.syncedAt || matchedReport.updatedAt);
            this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-cloud-check text-emerald-600"></i> Đã đồng bộ từ Firebase${timeStr ? ` (${timeStr})` : ''}`;
          }
          this.renderTappingRows();
          this.renderOtherTasks();
        }
      }
    }
  }

  getDraftsStorageKey() {
    return 'dnkc_daily_drafts';
  }

  saveCurrentDraft() {
    if (this.isViewingHistory) return;
    const today = this.getTodayDateString();
    if (this.currentDate !== today) return;
    const teamId = this.currentUser ? this.currentUser.team : null;
    if (!teamId || teamId === 'ADMIN') return;

    try {
      const raw = localStorage.getItem(this.getDraftsStorageKey());
      const drafts = raw ? JSON.parse(raw) : {};
      drafts[teamId] = {
        date: today,
        tappingRows: this.tappingRows,
        otherTasks: this.otherTasks,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(this.getDraftsStorageKey(), JSON.stringify(drafts));
      localStorage.setItem('dnkc_last_active_date', today);
      this.lastActiveDate = today;
    } catch (e) {
      console.warn('Không thể lưu bản nháp cục bộ:', e);
    }
  }

  loadCurrentDraft(teamId) {
    const today = this.getTodayDateString();
    if (!teamId || teamId === 'ADMIN' || this.currentDate !== today) return null;

    try {
      const raw = localStorage.getItem(this.getDraftsStorageKey());
      if (!raw) return null;
      const drafts = JSON.parse(raw);
      const draft = drafts[teamId];
      if (!draft || draft.date !== today) {
        if (draft) {
          delete drafts[teamId];
          localStorage.setItem(this.getDraftsStorageKey(), JSON.stringify(drafts));
        }
        return null;
      }
      return draft;
    } catch (e) {
      return null;
    }
  }

  clearCurrentTeamDraft() {
    const teamId = this.currentUser ? this.currentUser.team : null;
    if (!teamId) return;
    try {
      const raw = localStorage.getItem(this.getDraftsStorageKey());
      if (!raw) return;
      const drafts = JSON.parse(raw);
      if (drafts[teamId]) {
        delete drafts[teamId];
        localStorage.setItem(this.getDraftsStorageKey(), JSON.stringify(drafts));
      }
    } catch (e) {}
  }

  // Kiểm tra sang ngày mới: chỉ tự động làm mới dữ liệu về ban đầu khi qua ngày khác
  checkDailyReset(notifyIfChanged = false) {
    const today = this.getTodayDateString();
    const storedDate = localStorage.getItem('dnkc_last_active_date');
    const prevDate = storedDate || this.lastActiveDate;

    if (prevDate && prevDate !== today) {
      localStorage.removeItem(this.getDraftsStorageKey());
      localStorage.setItem('dnkc_last_active_date', today);
      this.lastActiveDate = today;

      if (!this.isViewingHistory) {
        this.currentDate = today;
        if (this.reportDateInput) this.reportDateInput.value = today;
        if (this.screenApp && !this.screenApp.classList.contains('hidden')) {
          this.loadReportForCurrentDate();
          if (notifyIfChanged) {
            this.showToast(`Đã sang ngày mới (${this.formatDateVN(today)}), dữ liệu đã tự động làm mới về ban đầu.`, 'info');
          }
        }
      }
      return true;
    }

    if (!storedDate) {
      localStorage.setItem('dnkc_last_active_date', today);
    }
    this.lastActiveDate = today;
    return false;
  }

  initDailyResetListeners() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.checkDailyReset(true);
      }
    });
    window.addEventListener('focus', () => {
      this.checkDailyReset(true);
    });
    setInterval(() => {
      this.checkDailyReset(true);
    }, 60000);
  }

  // Render bảng Tổ cạo mủ
  renderTappingRows() {
    this.tappingContainer.innerHTML = '';

    this.tappingRows.forEach((row, index) => {
      const keHoach = row.keHoach !== undefined && row.keHoach !== null && row.keHoach !== '' ? row.keHoach : '';
      const hienCo = row.hienCo !== undefined && row.hienCo !== null && row.hienCo !== '' ? row.hienCo : '';
      const caoNgay = row.caoNgay !== undefined && row.caoNgay !== null && row.caoNgay !== '' ? row.caoNgay : '';
      const choang = row.choang !== undefined && row.choang !== null && row.choang !== '' ? row.choang : '';

      const numKeHoach = parseInt(keHoach, 10) || 0;
      const numHienCo = parseInt(hienCo, 10) || 0;
      const numCaoNgay = parseInt(caoNgay, 10) || 0;
      const numChoang = parseInt(choang, 10) || 0;

      // Công thức Excel:
      // Vắng = Cạo/ngày - Hiện có (cột F - cột E)
      const vang = numCaoNgay - numHienCo;
      // Thiếu = Hiện có - Kế hoạch (cột E - cột D)
      const thieu = numHienCo - numKeHoach;

      const tr = document.createElement('tr');
      tr.className = 'border-b border-slate-200 hover:bg-slate-50 transition text-center';

      tr.innerHTML = `
        <td class="p-2 border-r border-slate-200 font-bold text-slate-800">
          <input type="text" value="${row.to}" data-field="to" data-idx="${index}" 
            class="w-12 text-center font-bold bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 outline-none">
        </td>
        <td class="p-2 border-r border-slate-200">
          <select data-field="phien" data-idx="${index}" class="bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold focus:ring-1 focus:ring-emerald-500 outline-none">
            ${['A', 'B', 'C', 'D'].map(p => `<option value="${p}" ${p === (row.phien || 'A') ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </td>
        <td class="p-2 border-r border-slate-200">
          <select data-field="nhipDo" data-idx="${index}" class="bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-xs font-semibold focus:ring-1 focus:ring-emerald-500 outline-none">
            ${['D3', 'D4', 'D5', 'D6'].map(nd => `<option value="${nd}" ${nd === (row.nhipDo || 'D3') ? 'selected' : ''}>${nd}</option>`).join('')}
          </select>
        </td>
        <td class="p-1 border-r border-slate-200">
          <input type="number" min="0" value="${keHoach}" placeholder="0" data-field="keHoach" data-idx="${index}" 
            class="w-16 text-center font-semibold bg-white border border-slate-200 rounded p-1 text-xs focus:ring-1 focus:ring-emerald-500 outline-none">
        </td>
        <td class="p-1 border-r border-slate-200">
          <input type="number" min="0" value="${hienCo}" placeholder="0" data-field="hienCo" data-idx="${index}" 
            class="w-16 text-center font-semibold bg-white border border-slate-200 rounded p-1 text-xs focus:ring-1 focus:ring-emerald-500 outline-none">
        </td>
        <td class="p-1 border-r border-slate-200">
          <input type="number" min="0" value="${caoNgay}" placeholder="0" data-field="caoNgay" data-idx="${index}" 
            class="w-16 text-center font-semibold bg-white border border-slate-200 rounded p-1 text-xs focus:ring-1 focus:ring-emerald-500 outline-none">
        </td>
        <td class="p-2 border-r border-slate-200 font-bold ${vang < 0 ? 'text-rose-600 bg-rose-50/50' : 'text-slate-600'}">
          ${vang}
        </td>
        <td class="p-2 border-r border-slate-200 font-bold ${thieu < 0 ? 'text-amber-600 bg-amber-50/50' : 'text-slate-600'}">
          ${thieu}
        </td>
        <td class="p-1 border-r border-slate-200">
          <input type="number" min="0" value="${choang}" placeholder="0" data-field="choang" data-idx="${index}" 
            class="w-16 text-center font-semibold bg-white border border-slate-200 rounded p-1 text-xs focus:ring-1 focus:ring-emerald-500 outline-none">
        </td>
        <td class="p-1 border-r border-slate-200 text-left">
          <input type="text" value="${row.ghiChu || ''}" data-field="ghiChu" data-idx="${index}" placeholder="pc 45, 46,..." 
            class="w-full text-xs bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 px-1 py-1 outline-none">
        </td>
        <td class="p-2 text-center">
          <button type="button" data-idx="${index}" class="btn-del-row text-slate-300 hover:text-red-500 transition px-1">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      `;

      this.tappingContainer.appendChild(tr);
    });

    this.bindTappingInputsEvents();
    this.calculateTotals();
  }

  bindTappingInputsEvents() {
    this.tappingContainer.querySelectorAll('input, select').forEach(input => {
      input.addEventListener('input', (e) => {
        const field = e.target.getAttribute('data-field');
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        let val = e.target.value;
        if (['keHoach', 'hienCo', 'caoNgay', 'choang'].includes(field)) {
          val = val === '' ? '' : (parseInt(val, 10) || 0);
        }
        this.tappingRows[idx][field] = val;
        
        // Cập nhật lại kết quả Vắng, Thiếu trên dòng đó mà không làm mất focus
        if (['keHoach', 'hienCo', 'caoNgay'].includes(field)) {
          const rowEl = e.target.closest('tr');
          const rowData = this.tappingRows[idx];
          const kh = parseInt(rowData.keHoach, 10) || 0;
          const hc = parseInt(rowData.hienCo, 10) || 0;
          const cn = parseInt(rowData.caoNgay, 10) || 0;
          
          const vangCell = rowEl.cells[6];
          const thieuCell = rowEl.cells[7];
          
          const vangVal = cn - hc;
          const thieuVal = hc - kh;
          
          vangCell.textContent = vangVal;
          vangCell.className = `p-2 border-r border-slate-200 font-bold ${vangVal < 0 ? 'text-rose-600 bg-rose-50/50' : 'text-slate-600'}`;
          
          thieuCell.textContent = thieuVal;
          thieuCell.className = `p-2 border-r border-slate-200 font-bold ${thieuVal < 0 ? 'text-amber-600 bg-amber-50/50' : 'text-slate-600'}`;
        }

        this.calculateTotals();
        this.saveCurrentDraft();
      });
    });

    this.tappingContainer.querySelectorAll('.btn-del-row').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (this.tappingRows.length <= 1) {
          this.showToast('Cần giữ lại ít nhất 1 tổ', 'warning');
          return;
        }
        this.tappingRows.splice(idx, 1);
        this.renderTappingRows();
        this.saveCurrentDraft();
      });
    });
  }

  // Tính dòng Cộng Đội
  calculateTotals() {
    let sumKeHoach = 0;
    let sumHienCo = 0;
    let sumCaoNgay = 0;
    let sumVang = 0;
    let sumThieu = 0;
    let sumChoang = 0;

    this.tappingRows.forEach(row => {
      const kh = parseInt(row.keHoach, 10) || 0;
      const hc = parseInt(row.hienCo, 10) || 0;
      const cn = parseInt(row.caoNgay, 10) || 0;
      const ch = parseInt(row.choang, 10) || 0;

      sumKeHoach += kh;
      sumHienCo += hc;
      sumCaoNgay += cn;
      sumVang += (cn - hc);
      sumThieu += (hc - kh);
      sumChoang += ch;
    });

    this.totalKeHoach.textContent = sumKeHoach;
    this.totalHienCo.textContent = sumHienCo;
    this.totalCaoNgay.textContent = sumCaoNgay;
    this.totalVang.textContent = sumVang;
    this.totalThieu.textContent = sumThieu;
    this.totalChoang.textContent = sumChoang;

    if (this.mobileTotalCao) {
      this.mobileTotalCao.textContent = `${sumCaoNgay}/${sumHienCo} người`;
    }
  }

  // Render bảng Công tác khác
  renderOtherTasks() {
    this.otherTasksContainer.innerHTML = '';

    if (this.otherTasks.length === 0) {
      this.otherTasksContainer.innerHTML = `
        <tr>
          <td colspan="5" class="p-4 text-center text-slate-400 italic">
            Chưa có ghi nhận công tác khác. Bấm "+ Thêm Công Việc" hoặc chọn từ Gợi ý nhanh ở trên.
          </td>
        </tr>
      `;
      return;
    }

    this.otherTasks.forEach((task, index) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b border-slate-200 hover:bg-slate-50 transition text-center';

      tr.innerHTML = `
        <td class="p-2 border-r border-slate-200 font-semibold text-slate-600">${index + 1}</td>
        <td class="p-1 border-r border-slate-200 text-left pl-3">
          <input type="text" value="${task.noiDung || ''}" data-field="noiDung" data-idx="${index}" list="quick-tasks-datalist" placeholder="Ví dụ: Phát chồi cỏ, Thiết kế..." 
            class="w-full text-xs sm:text-sm font-medium bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 p-1 outline-none">
        </td>
        <td class="p-1 border-r border-slate-200">
          <input type="text" value="${task.diaDiem || ''}" data-field="diaDiem" data-idx="${index}" placeholder="Lô 400, 401..." 
            class="w-full text-xs text-center bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 p-1 outline-none">
        </td>
        <td class="p-1 border-r border-slate-200 text-left pl-3">
          <input type="text" value="${task.lucLuong || ''}" data-field="lucLuong" data-idx="${index}" placeholder="Máy cày, MK201, Nhân công..." 
            class="w-full text-xs sm:text-sm bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 p-1 outline-none">
        </td>
        <td class="p-2 text-center">
          <button type="button" data-idx="${index}" class="btn-del-task text-slate-300 hover:text-red-500 transition px-1">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      `;

      this.otherTasksContainer.appendChild(tr);
    });

    this.bindOtherTasksEvents();
  }

  bindOtherTasksEvents() {
    this.otherTasksContainer.querySelectorAll('input').forEach(input => {
      input.addEventListener('input', (e) => {
        const field = e.target.getAttribute('data-field');
        const idx = parseInt(e.target.getAttribute('data-idx'), 10);
        this.otherTasks[idx][field] = e.target.value;
        this.saveCurrentDraft();
      });
    });

    this.otherTasksContainer.querySelectorAll('.btn-del-task').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        this.otherTasks.splice(idx, 1);
        this.renderOtherTasks();
        this.saveCurrentDraft();
      });
    });
  }

  // Tự động xóa sạch dữ liệu trên biểu mẫu để làm mới cho ca tiếp theo
  resetFormData() {
    const teamId = this.currentUser ? this.currentUser.team : 'Đội 02';
    this.currentReportId = null;
    this.tappingRows = this.getDefaultTappingRows(teamId);
    this.otherTasks = this.getDefaultOtherTasks(teamId);
    this.clearCurrentTeamDraft();
    this.renderTappingRows();
    this.renderOtherTasks();
  }

  // Lưu Báo Cáo: Tự động đồng bộ lên Firebase ngay tức thì và tự động xóa sạch dữ liệu làm mới form
  async saveCurrentReport() {
    if (!this.canEditModule('production')) {
      this.showToast('Tài khoản của bạn chỉ có quyền xem Báo Cáo Sản Xuất!', 'warning');
      return;
    }
    const teamId = this.currentUser ? this.currentUser.team : 'Đội 02';
    const reporter = this.currentUser ? this.currentUser.fullName : 'Đội trưởng';

    const reportData = {
      id: this.currentReportId || undefined,
      teamId,
      reporter,
      reportDate: this.currentDate,
      reportDateVN: this.formatDateVN(this.currentDate),
      company: 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE',
      tappingRows: JSON.parse(JSON.stringify(this.tappingRows)),
      otherTasks: JSON.parse(JSON.stringify(this.otherTasks)),
      totals: {
        keHoach: parseInt(this.totalKeHoach.textContent, 10) || 0,
        hienCo: parseInt(this.totalHienCo.textContent, 10) || 0,
        caoNgay: parseInt(this.totalCaoNgay.textContent, 10) || 0,
        vang: parseInt(this.totalVang.textContent, 10) || 0,
        thieu: parseInt(this.totalThieu.textContent, 10) || 0,
        choang: parseInt(this.totalChoang.textContent, 10) || 0
      }
    };

    try {
      this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-emerald-500"></i> Đang tự động đồng bộ lên Firebase...`;

      // 1. Lưu vào bộ nhớ máy và kích hoạt đồng bộ
      await window.syncManager.saveReport(reportData);

      // 2. Tự động đồng bộ trực tiếp lên Firebase Firestore ngay lập tức (không cần bấm nút Đồng bộ)
      if (window.syncManager && window.syncManager.isOnline) {
        await window.syncManager.syncPendingData();
        const syncTimeStr = this.formatDateTimeVN(new Date().toISOString());
        this.showToast(`✅ Đã lưu và tự động đồng bộ lên Firebase! Đã làm mới dữ liệu để nhập ca tiếp theo.`, 'success');
        this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-600"></i> Đồng bộ vào lúc ${syncTimeStr}`;
      } else {
        this.showToast(`Đã lưu an toàn trên máy (Offline). Sẽ tự đồng bộ khi có mạng! Đã làm mới dữ liệu.`, 'info');
        this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-floppy-disk text-amber-600"></i> Đã lưu cục bộ (Chờ mạng) - Đã làm mới`;
      }

      // 3. Tự động xóa sạch dữ liệu trên màn hình để làm mới hoàn toàn
      this.resetFormData();

    } catch (err) {
      console.error(err);
      this.showToast(`Lỗi khi lưu báo cáo: ${err.message}`, 'error');
      this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-circle-exclamation text-rose-500"></i> Lỗi lưu`;
    }
  }

  // Helper tạo style & đóng khung chuẩn dùng chung cho các chức năng Xuất Excel (ExcelJS)
  getExcelStyleHelpers() {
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
    const downloadWorkbook = async (wb, fileName) => {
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
    return { applyTableBorders, setCell, downloadWorkbook };
  }

  // Xuất file Excel đúng định dạng gốc (có đóng khung & tô màu nền như báo cáo lượng mưa)
  async exportToExcel() {
    try {
      const dateVN = this.formatDateVN(this.currentDate);
      const teamName = this.currentUser ? this.currentUser.team : 'Đội 02';
      const teamDisplayName = this.formatTeamDisplayName(teamName);
      const sheetName = `Ngày ${dateVN.replace(/\//g, '-')}`;
      const fileName = `Báo cáo SX hàng ngày - ${teamName} - ${dateVN.replace(/\//g, '-')}.xlsx`;

      if (typeof ExcelJS !== 'undefined') {
        const wb = new ExcelJS.Workbook();
        const { applyTableBorders, setCell, downloadWorkbook } = this.getExcelStyleHelpers();
        const ws = wb.addWorksheet(sheetName);
        const widths = [8, 10, 12, 11, 11, 11, 9, 9, 18, 44];
        widths.forEach((w, idx) => { ws.getColumn(idx + 1).width = w; });

        const [y, m, d] = (this.currentDate || '').split('-');
        const kratieDateStr = (d && m && y)
          ? `Kratie, ngày ${d} tháng ${m} năm ${y}`
          : `Kratie, ngày ${dateVN}`;

        // Phần tiêu đề (KHÔNG đóng khung)
        ws.mergeCells(1, 1, 1, 6);
        setCell(ws, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
        ws.mergeCells(1, 7, 1, 10);
        setCell(ws, 1, 7, kratieDateStr, { italic: true, align: 'right' });
        ws.mergeCells(2, 1, 2, 6);
        setCell(ws, 2, 1, teamDisplayName.toUpperCase(), { bold: true, align: 'left' });

        ws.mergeCells(4, 1, 4, 10);
        setCell(ws, 4, 1, `BÁO CÁO TÌNH HÌNH SẢN XUẤT HÀNG NGÀY - NGÀY: ${dateVN}`, { bold: true, size: 14, align: 'center' });
        ws.getRow(4).height = 24;

        ws.mergeCells(5, 1, 5, 6);
        setCell(ws, 5, 1, teamDisplayName.toUpperCase(), { bold: true, size: 12, align: 'left' });
        ws.getRow(5).height = 20;

        // Bảng 1: Tổ cạo mủ (ĐÓNG KHUNG & TÔ MÀU NỀN)
        const b1Start = 6;
        ws.mergeCells(6, 1, 7, 1);
        setCell(ws, 6, 1, 'Tổ', { bold: true, fill: 'FFF1F5F9' });
        ws.mergeCells(6, 2, 7, 2);
        setCell(ws, 6, 2, 'Phiên cạo', { bold: true, fill: 'FFF1F5F9', wrap: true });
        ws.mergeCells(6, 3, 7, 3);
        setCell(ws, 6, 3, 'Nhịp độ cạo', { bold: true, fill: 'FFF1F5F9', wrap: true });
        ws.mergeCells(6, 4, 6, 8);
        setCell(ws, 6, 4, 'Lao động (người)', { bold: true, fill: 'FFF1F5F9' });
        ws.mergeCells(6, 9, 7, 9);
        setCell(ws, 6, 9, 'Số phần cây nhận cạo choàng', { bold: true, fill: 'FFF1F5F9', wrap: true });
        ws.mergeCells(6, 10, 7, 10);
        setCell(ws, 6, 10, 'Ghi chú', { bold: true, fill: 'FFF1F5F9' });

        setCell(ws, 7, 4, 'Kế hoạch', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(ws, 7, 5, 'Hiện có', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(ws, 7, 6, 'Cạo/ngày', { bold: true, size: 10, fill: 'FFE0F2FE' });
        setCell(ws, 7, 7, 'Vắng', { bold: true, size: 10, fill: 'FFF8FAFC' });
        setCell(ws, 7, 8, 'Thiếu', { bold: true, size: 10, fill: 'FFF8FAFC' });
        ws.getRow(6).height = 20;
        ws.getRow(7).height = 20;

        let curRow = 8;
        this.tappingRows.forEach((r) => {
          const kh = parseInt(r.keHoach, 10) || 0;
          const hc = parseInt(r.hienCo, 10) || 0;
          const cn = parseInt(r.caoNgay, 10) || 0;
          const choang = parseInt(r.choang, 10) || 0;
          const vang = cn - hc;
          const thieu = hc - kh;

          setCell(ws, curRow, 1, r.to, { bold: true });
          setCell(ws, curRow, 2, r.phien || 'A');
          setCell(ws, curRow, 3, r.nhipDo || 'D4');
          setCell(ws, curRow, 4, kh, { numFmt: '0' });
          setCell(ws, curRow, 5, hc, { numFmt: '0' });
          setCell(ws, curRow, 6, cn, { bold: true, fill: 'FFF0F9FF', numFmt: '0' });
          setCell(ws, curRow, 7, vang, { bold: vang < 0, numFmt: '0' });
          setCell(ws, curRow, 8, thieu, { bold: thieu < 0, numFmt: '0' });
          setCell(ws, curRow, 9, choang > 0 ? choang : '', choang > 0 ? { numFmt: '0' } : {});
          setCell(ws, curRow, 10, r.ghiChu || '', { align: 'left', wrap: true });
          ws.getRow(curRow).height = 19;
          curRow++;
        });

        ws.mergeCells(curRow, 1, curRow, 3);
        setCell(ws, curRow, 1, 'Tổng Cộng', { bold: true, fill: 'FFECFDF5' });
        setCell(ws, curRow, 4, parseInt(this.totalKeHoach.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 5, parseInt(this.totalHienCo.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 6, parseInt(this.totalCaoNgay.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 7, parseInt(this.totalVang.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 8, parseInt(this.totalThieu.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 9, parseInt(this.totalChoang.textContent, 10) || 0, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(ws, curRow, 10, '', { fill: 'FFECFDF5' });
        ws.getRow(curRow).height = 21;
        const b1End = curRow;
        applyTableBorders(ws, b1Start, b1End, 1, 10);

        // Tiêu đề mục Công tác khác (KHÔNG đóng khung)
        const sec2Row = b1End + 2;
        ws.mergeCells(sec2Row, 1, sec2Row, 10);
        setCell(ws, sec2Row, 1, '* Công tác khác', { bold: true, size: 12, align: 'left' });
        ws.getRow(sec2Row).height = 20;

        // Bảng 2: Công tác khác (ĐÓNG KHUNG & TÔ MÀU NỀN, chia 3 phần cân đối B..E, F..I, J)
        const b2Start = sec2Row + 1;
        setCell(ws, b2Start, 1, 'STT', { bold: true, fill: 'FFF1F5F9' });
        ws.mergeCells(b2Start, 2, b2Start, 5);
        setCell(ws, b2Start, 2, 'Nội dung công việc', { bold: true, fill: 'FFF1F5F9' });
        ws.mergeCells(b2Start, 6, b2Start, 9);
        setCell(ws, b2Start, 6, 'Địa điểm', { bold: true, fill: 'FFF1F5F9' });
        setCell(ws, b2Start, 10, 'Lực lượng thực hiện', { bold: true, fill: 'FFF1F5F9' });
        ws.getRow(b2Start).height = 22;

        let tRow = b2Start + 1;
        if (this.otherTasks.length === 0) {
          ws.mergeCells(tRow, 1, tRow, 10);
          setCell(ws, tRow, 1, 'Không có phát sinh công tác khác', { italic: true });
          ws.getRow(tRow).height = 20;
        } else {
          this.otherTasks.forEach((t, idx) => {
            const rIdx = b2Start + 1 + idx;
            setCell(ws, rIdx, 1, idx + 1, { bold: true });
            ws.mergeCells(rIdx, 2, rIdx, 5);
            setCell(ws, rIdx, 2, t.noiDung || '', { align: 'left', wrap: true });
            ws.mergeCells(rIdx, 6, rIdx, 9);
            setCell(ws, rIdx, 6, t.diaDiem || '', { align: 'left', wrap: true });
            setCell(ws, rIdx, 10, t.lucLuong || '', { align: 'left', wrap: true });
            ws.getRow(rIdx).height = 19;
            tRow = rIdx;
          });
        }
        applyTableBorders(ws, b2Start, tRow, 1, 10);

        await downloadWorkbook(wb, fileName);
        this.showToast(`Đã xuất file: ${fileName}`, 'success');
        return;
      }

      if (typeof XLSX === 'undefined') {
        this.showToast('Thư viện Excel đang tải, vui lòng thử lại sau giây lát', 'warning');
        return;
      }

      // Dự phòng SheetJS
      const wsData = [];

      // Dòng 1-4 Header
      wsData.push(['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE']);
      wsData.push([`${teamDisplayName.toUpperCase()}`]);
      wsData.push([]);
      wsData.push([`BÁO CÁO SẢN XUẤT NGÀY: ${dateVN}`]);
      wsData.push([]);

      // Dòng 6-7: Tiêu đề bảng cạo mủ
      wsData.push(['Tổ', 'Phiên\ncạo', 'Nhịp độ cạo', 'Lao động (người)', null, null, null, null, 'Số phần cây nhận cạo choàng', 'Ghi chú']);
      wsData.push([null, null, null, 'Kế hoạch', 'Hiện có', 'Cạo/ngày', 'Vắng', 'Thiếu', null, null]);

      // Các dòng dữ liệu Tổ
      this.tappingRows.forEach((r) => {
        const kh = parseInt(r.keHoach, 10) || 0;
        const hc = parseInt(r.hienCo, 10) || 0;
        const cn = parseInt(r.caoNgay, 10) || 0;
        const choang = parseInt(r.choang, 10) || 0;
        const vang = cn - hc;
        const thieu = hc - kh;

        wsData.push([
          r.to,
          r.phien,
          r.nhipDo,
          kh,
          hc,
          cn,
          vang,
          thieu,
          choang || null,
          r.ghiChu || null
        ]);
      });

      // Dòng Tổng Cộng
      wsData.push([
        'Tổng Cộng',
        null,
        null,
        parseInt(this.totalKeHoach.textContent, 10) || 0,
        parseInt(this.totalHienCo.textContent, 10) || 0,
        parseInt(this.totalCaoNgay.textContent, 10) || 0,
        parseInt(this.totalVang.textContent, 10) || 0,
        parseInt(this.totalThieu.textContent, 10) || 0,
        parseInt(this.totalChoang.textContent, 10) || 0,
        null
      ]);

      // Dòng phân cách
      wsData.push([]);
      wsData.push([' * Công tác khác']);
      wsData.push([]);

      // Tiêu đề bảng công tác khác
      wsData.push(['STT', 'Nội dung công việc', null, null, null, null, null, null, 'Địa điểm', 'Lực lượng thực hiện']);

      // Dữ liệu công tác khác
      this.otherTasks.forEach((t, idx) => {
        wsData.push([
          idx + 1,
          t.noiDung || '',
          null, null, null, null, null, null,
          t.diaDiem || '',
          t.lucLuong || ''
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(wsData);
      ws['!merges'] = [
        { s: { r: 5, c: 0 }, e: { r: 6, c: 0 } },
        { s: { r: 5, c: 1 }, e: { r: 6, c: 1 } },
        { s: { r: 5, c: 2 }, e: { r: 6, c: 2 } },
        { s: { r: 5, c: 3 }, e: { r: 5, c: 7 } },
        { s: { r: 5, c: 8 }, e: { r: 6, c: 8 } },
        { s: { r: 5, c: 9 }, e: { r: 6, c: 9 } }
      ];
      ws['!cols'] = [
        { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
        { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 25 }, { wch: 30 }
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, fileName);
      this.showToast(`Đã xuất file: ${fileName}`, 'success');
    } catch (err) {
      console.error(err);
      this.showToast(`Lỗi xuất Excel: ${err.message}`, 'error');
    }
  }

  // Xuất Báo Cáo dạng Ảnh (.PNG / .JPG / Zalo)
  async openImagePreview() {
    try {
      if (typeof html2canvas === 'undefined') {
        this.showToast('Thư viện chụp ảnh đang tải, vui lòng thử lại sau giây lát...', 'warning');
        return;
      }

      this.showToast('Đang tạo ảnh báo cáo chuẩn mẫu...', 'info');

      const dateVN = this.formatDateVN(this.currentDate);
      const teamName = this.currentUser ? this.currentUser.team : 'Đội 02';
      const teamDisplayName = this.formatTeamDisplayName(teamName);

      // 1. Điền thông tin vào DOM Template Offscreen
      const capTeamTitle = document.getElementById('cap-team-title');
      if (capTeamTitle) capTeamTitle.textContent = teamDisplayName.toUpperCase();
      if (this.capTeamName) this.capTeamName.textContent = teamDisplayName.toUpperCase();
      if (this.capReportDate) this.capReportDate.textContent = `BÁO CÁO SẢN XUẤT NGÀY: ${dateVN}`;
      const capDateStr = document.getElementById('cap-date-str');
      if (capDateStr) capDateStr.textContent = dateVN;
      const [y, m, d] = (this.currentDate || '').split('-');
      const capDay = document.getElementById('cap-day');
      const capMonth = document.getElementById('cap-month');
      const capYear = document.getElementById('cap-year');
      if (capDay && d) capDay.textContent = d;
      if (capMonth && m) capMonth.textContent = m;
      if (capYear && y) capYear.textContent = y;

      // Bảng 1: Cạo mủ
      const wrapLongTokens = (text) => {
        return String(text ?? '').split(/(\s+)/).map(tok => {
          if (!tok || /^\s+$/.test(tok)) return tok;
          if (tok.length > 10 && /[.,;/]/.test(tok)) {
            const parts = tok.match(/[^.,;/]+[.,;/]?/g);
            if (parts && parts.length > 1) {
              return parts.map(p => `<span style="display: inline-block;">${p}</span>`).join('');
            }
          }
          return tok;
        }).join('');
      };
      const cellBox = (val, align = 'center', px = '6px') => {
        const displayVal = align === 'left' ? wrapLongTokens(val) : val;
        return `<div style="padding: 0px ${px} 9px ${px}; line-height: 1.05; text-align: ${align}; box-sizing: border-box; max-width: 100%; overflow-wrap: break-word; word-break: break-word;">${displayVal}</div>`;
      };

      this.capTappingTbody.innerHTML = '';
      this.tappingRows.forEach(r => {
        const kh = parseInt(r.keHoach, 10) || 0;
        const hc = parseInt(r.hienCo, 10) || 0;
        const cn = parseInt(r.caoNgay, 10) || 0;
        const choang = parseInt(r.choang, 10) || 0;
        const vang = cn - hc;
        const thieu = hc - kh;

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(r.to)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(r.phien)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(r.nhipDo)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(kh)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(hc)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(cn)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(vang)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(thieu)}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(choang || '')}</td>
          <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(r.ghiChu || '', 'left', '8px')}</td>
        `;
        this.capTappingTbody.appendChild(tr);
      });

      // Dòng Tổng Cộng (Chữ và số màu đỏ như mẫu)
      if (this.capTotalLabel) this.capTotalLabel.textContent = 'Tổng Cộng';
      if (this.capTotalKh) this.capTotalKh.textContent = this.totalKeHoach.textContent;
      if (this.capTotalHc) this.capTotalHc.textContent = this.totalHienCo.textContent;
      if (this.capTotalCn) this.capTotalCn.textContent = this.totalCaoNgay.textContent;
      if (this.capTotalVang) this.capTotalVang.textContent = this.totalVang.textContent;
      if (this.capTotalThieu) this.capTotalThieu.textContent = this.totalThieu.textContent;
      if (this.capTotalChoang) this.capTotalChoang.textContent = this.totalChoang.textContent;

      // Bảng 2: Công tác khác
      this.capOtherTbody.innerHTML = '';
      if (this.otherTasks.length === 0) {
        this.capOtherTbody.innerHTML = `
          <tr>
            <td colspan="4" style="border: 1px solid #000; padding: 0; color: #888; font-style: italic; vertical-align: middle;">${cellBox('Không có phát sinh công tác khác')}</td>
          </tr>
        `;
      } else {
        this.otherTasks.forEach((t, idx) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(idx + 1)}</td>
            <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(t.noiDung || '', 'left', '8px')}</td>
            <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(t.diaDiem || '', 'left', '8px')}</td>
            <td style="border: 1px solid #000; padding: 0; vertical-align: middle;">${cellBox(t.lucLuong || '', 'left', '8px')}</td>
          `;
          this.capOtherTbody.appendChild(tr);
        });
      }

      // 2. Chụp khung hình bằng html2canvas với độ phân giải cao 2x
      const captureElem = document.getElementById('print-container') || document.getElementById('excel-capture-zone');
      if (!captureElem) {
        this.showToast('Không tìm thấy vùng tạo ảnh báo cáo', 'error');
        return;
      }
      const canvas = await html2canvas(captureElem, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false
      });

      this.currentCanvas = canvas;
      const dataUrl = canvas.toDataURL('image/png');
      const imgEl = document.getElementById('image-preview-element') || this.imagePreviewImg;
      const spinnerEl = document.getElementById('image-loading-spinner');
      const downloadLink = document.getElementById('btn-download-image-file');
      if (imgEl) {
        imgEl.src = dataUrl;
        imgEl.classList.remove('hidden');
      }
      if (spinnerEl) spinnerEl.classList.add('hidden');
      if (downloadLink) {
        downloadLink.href = dataUrl;
        downloadLink.download = `BaoCao_${teamDisplayName}_${dateVN.replace(/\//g, '-')}.png`;
      }
      if (this.modalImagePreview) this.modalImagePreview.classList.remove('hidden');
      if (typeof this.resetImagePreviewZoom === 'function') this.resetImagePreviewZoom();
      try {
        history.pushState({ modal: 'image' }, '');
      } catch (e) {}
      this.showToast('Đã tạo ảnh thành công!', 'success');
    } catch (err) {
      console.error(err);
      this.showToast(`Lỗi tạo ảnh: ${err.message}`, 'error');
    }
  }

  // Tải file ảnh về máy
  downloadImage(format = 'png') {
    if (!this.currentCanvas) {
      this.showToast('Chưa có ảnh để tải!', 'warning');
      return;
    }

    const dateVN = this.formatDateVN(this.currentDate);
    const teamName = this.currentUser ? this.currentUser.team : 'Đội 02';
    const teamDisplayName = this.formatTeamDisplayName(teamName);
    const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const fileName = `Báo cáo SX hàng ngày - ${teamDisplayName} - ${dateVN.replace(/\//g, '-')}.${ext}`;

    const link = document.createElement('a');
    link.download = fileName;
    link.href = this.currentCanvas.toDataURL(mimeType, 0.95);
    link.click();
    this.showToast(`Đã tải ảnh: ${fileName}`, 'success');
  }

  async getPreviewImageBlobAndName() {
    const imgEl = document.getElementById('image-preview-element');
    const downloadLink = document.getElementById('btn-download-image-file');
    const fileName = (downloadLink && downloadLink.getAttribute('download')) || 'DNKC_BaoCao.png';

    if (imgEl && imgEl.src && imgEl.src.startsWith('data:image/')) {
      const res = await fetch(imgEl.src);
      const blob = await res.blob();
      return { blob, fileName };
    }
    if (this.currentCanvas) {
      const blob = await new Promise((resolve) => this.currentCanvas.toBlob(resolve, 'image/png'));
      if (blob) return { blob, fileName };
    }
    return null;
  }

  // Chia sẻ trực tiếp ảnh qua Zalo, Messenger, Telegram... (Web Share API)
  async shareImage() {
    try {
      const data = await this.getPreviewImageBlobAndName();
      if (!data || !data.blob) {
        this.showToast('Chưa có ảnh để chia sẻ!', 'warning');
        return;
      }

      const file = new File([data.blob], data.fileName, { type: data.blob.type || 'image/png' });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          files: [file],
          title: 'Báo cáo sản xuất ĐNKC',
          text: data.fileName.replace(/\.png$/i, '')
        });
        return;
      }

      await this.copyImageToClipboard();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      console.warn('Lỗi chia sẻ ảnh:', err);
      this.showToast('Trình duyệt chưa hỗ trợ chia sẻ file trực tiếp, đang sao chép ảnh...', 'info');
      await this.copyImageToClipboard();
    }
  }

  // Sao chép ảnh vào Clipboard để dán trực tiếp vào Zalo (Ctrl + V)
  async copyImageToClipboard() {
    try {
      const data = await this.getPreviewImageBlobAndName();
      if (!data || !data.blob) {
        this.showToast('Không thể tạo file ảnh để sao chép', 'error');
        return;
      }

      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ [data.blob.type || 'image/png']: data.blob })
        ]);
        this.showToast('✅ Đã sao chép ảnh vào Clipboard! Bạn chỉ cần vào Zalo và bấm Ctrl + V (Dán) là gửi được ngay.', 'success');
      } else {
        this.showToast('Trình duyệt chưa hỗ trợ copy ảnh tự động, vui lòng bấm "Tải Về Máy"', 'warning');
      }
    } catch (err) {
      console.warn('Lỗi copy clipboard:', err);
      this.showToast('Không thể copy trực tiếp vào Clipboard, vui lòng dùng nút "Tải Về Máy"', 'warning');
    }
  }

  // Quản lý Modal Lịch Sử
  async openHistoryModal() {
    if (!this.modalHistory) return;
    this.modalHistory.classList.remove('hidden');
    this.renderHistoryList();

    try {
      history.pushState({ modal: 'history' }, '');
    } catch (e) {}

    // Tự động tải thêm danh sách báo cáo từ Firebase nếu có mạng (chỉ tải cho đúng đội đang đăng nhập)
    if (window.syncManager && window.syncManager.isOnline) {
      try {
        const teamId = this.currentUser ? this.currentUser.team : null;
        if (teamId) {
          await window.syncManager.fetchReportsFromFirestore(teamId);
          this.renderHistoryList();
        }
      } catch (e) {
        console.warn('Lỗi tải lịch sử từ Firestore:', e);
      }
    }
  }

  renderHistoryList() {
    const currentTeam = this.currentUser ? this.currentUser.team : null;
    let allReports = window.syncManager ? window.syncManager.getLocalReports() : [];
    
    // BẢO MẬT & PHÂN QUYỀN ĐỘI: Chỉ xem được lịch sử dữ liệu của đội đang đăng nhập
    const reports = currentTeam ? allReports.filter(r => r.teamId === currentTeam) : allReports;
    this.historyListContainer.innerHTML = '';

    if (reports.length === 0) {
      this.historyListContainer.innerHTML = `
        <div class="text-center py-8 text-slate-400">
          <i class="fa-regular fa-folder-open text-4xl mb-2"></i>
          <p class="text-sm font-medium">Chưa có bản ghi báo cáo nào của ${currentTeam || 'Đội này'}.</p>
        </div>
      `;
      return;
    }

    reports.forEach(r => {
      const card = document.createElement('div');
      card.className = 'p-3.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition flex items-center justify-between gap-3';
      
      const isSynced = r.synced;
      const syncTimeStr = this.formatDateTimeVN(r.syncedAt || r.updatedAt);
      const syncLabel = syncTimeStr ? `Đồng bộ vào lúc ${syncTimeStr}` : 'Đồng bộ lên Firebase';
      const statusBadge = isSynced 
        ? `<span class="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1"><i class="fa-solid fa-cloud-check text-emerald-600"></i>${syncLabel}</span>`
        : `<span class="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1"><i class="fa-solid fa-cloud-arrow-up text-amber-600"></i>Chờ mạng sync</span>`;

      card.innerHTML = `
        <div class="flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-sm text-slate-800">Ngày ${r.reportDateVN || r.reportDate}</span>
            <span class="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-semibold">${r.teamId || ''}</span>
            ${statusBadge}
          </div>
          <div class="text-xs text-slate-500 mt-1">
            <span>Cạo/ngày: <b>${r.totals ? r.totals.caoNgay : 0}</b></span> • 
            <span>Vắng: <b class="text-rose-600">${r.totals ? r.totals.vang : 0}</b></span> • 
            <span>Người lập: ${r.reporter || 'Chưa rõ'}</span>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <div class="flex flex-col gap-1.5">
            <button data-id="${r.id}" class="btn-load-report bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded font-semibold transition text-center whitespace-nowrap">
              Xem / Sửa
            </button>
            ${this.canEditModule('production') ? `
            <button data-id="${r.id}" class="btn-reuse-report bg-sky-600 hover:bg-sky-700 text-white text-xs px-3 py-1.5 rounded font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap" title="Sao chép dữ liệu ngày này sang ngày đang lập báo cáo">
              <i class="fa-regular fa-copy text-[11px]"></i> Sử dụng lại
            </button>
            ` : ''}
          </div>
          ${this.canEditModule('production') ? `
          <button data-id="${r.id}" class="btn-del-report bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs px-2 py-2 rounded font-semibold transition self-stretch flex items-center justify-center" title="Xóa báo cáo này">
            <i class="fa-solid fa-trash-can"></i>
          </button>
          ` : ''}
        </div>
      `;

      const btnReuse = card.querySelector('.btn-reuse-report');
      if (btnReuse) {
        btnReuse.addEventListener('click', () => {
          this.reuseReportForTargetDate(r);
        });
      }

      card.querySelector('.btn-load-report').addEventListener('click', () => {
        this.loadSpecificReport(r);
        this.modalHistory.classList.add('hidden');
      });

      const btnDel = card.querySelector('.btn-del-report');
      if (btnDel) {
        btnDel.addEventListener('click', () => {
          if (confirm(`Bạn có chắc muốn xóa báo cáo ngày ${r.reportDateVN || r.reportDate} của ${r.teamId}?`)) {
            if (window.syncManager) {
              window.syncManager.deleteLocalReport(r.id);
            }
            this.renderHistoryList();
            this.showToast('Đã xóa báo cáo thành công', 'info');
          }
        });
      }

      this.historyListContainer.appendChild(card);
    });

    // Nút Xóa toàn bộ lịch sử của đội hiện tại
    const btnClearAll = document.getElementById('btn-clear-all-history');
    if (btnClearAll && !btnClearAll.hasAttribute('data-bound')) {
      btnClearAll.setAttribute('data-bound', 'true');
      btnClearAll.addEventListener('click', () => {
        if (confirm(`Bạn có chắc chắn muốn xóa TOÀN BỘ lịch sử báo cáo của ${currentTeam || 'Đội này'} không?`)) {
          if (window.syncManager) {
            if (currentTeam) {
              const remaining = allReports.filter(r => r.teamId !== currentTeam);
              localStorage.setItem(window.syncManager.reportsKey, JSON.stringify(remaining));
            } else {
              window.syncManager.clearAllLocalReports();
            }
          }
          this.renderHistoryList();
          this.resetFormData();
          this.showToast(`Đã xóa toàn bộ lịch sử của ${currentTeam || 'Đội'}`, 'success');
        }
      });
    }
  }

  reuseReportForTargetDate(report) {
    if (!this.canEditModule('production')) {
      this.showToast('Tài khoản của bạn chỉ có quyền xem Báo Cáo Sản Xuất!', 'warning');
      return;
    }
    const targetDate = this.isViewingHistory ? this.getTodayDateString() : (this.currentDate || this.getTodayDateString());
    const sourceDateVN = report.reportDateVN || this.formatDateVN(report.reportDate);
    const targetDateVN = this.formatDateVN(targetDate);

    if (!confirm(`Sao chép dữ liệu ngày ${sourceDateVN} sang báo cáo ngày ${targetDateVN} để sử dụng lại?\n(Dữ liệu gốc ngày ${sourceDateVN} vẫn được giữ nguyên)`)) {
      return;
    }

    this.isViewingHistory = false;
    if (this.bannerViewingHistory) this.bannerViewingHistory.classList.add('hidden');
    this.currentDate = targetDate;
    if (this.reportDateInput) this.reportDateInput.value = targetDate;

    // Kiểm tra xem ngày đích đã có báo cáo chưa để khi bấm Lưu sẽ cập nhật đúng ngày đích (không ghi đè ngày cũ)
    const teamId = this.currentUser ? this.currentUser.team : 'Đội 02';
    const existingTarget = window.syncManager
      ? window.syncManager.getLocalReports().find(r => r.teamId === teamId && r.reportDate === targetDate)
      : null;
    this.currentReportId = existingTarget ? existingTarget.id : null;

    this.tappingRows = JSON.parse(JSON.stringify(report.tappingRows || this.getDefaultTappingRows(teamId)));
    this.otherTasks = JSON.parse(JSON.stringify(report.otherTasks || this.getDefaultOtherTasks(teamId)));

    this.renderTappingRows();
    this.renderOtherTasks();
    this.saveCurrentDraft();

    if (this.saveStatusIndicator) {
      this.saveStatusIndicator.innerHTML = `<i class="fa-regular fa-copy text-sky-600"></i> Đã lấy từ ngày ${sourceDateVN} → ngày ${targetDateVN} (Chưa lưu)`;
    }
    if (this.modalHistory) this.modalHistory.classList.add('hidden');
    this.addAuditLog(teamId, this.currentUser ? this.currentUser.fullName : teamId, `Sử dụng lại dữ liệu ngày ${sourceDateVN} cho ngày ${targetDateVN}`);
    this.showToast(`Đã lấy dữ liệu ngày ${sourceDateVN} sang ngày ${targetDateVN}. Hãy kiểm tra rồi bấm LƯU BÁO CÁO!`, 'success');
  }

  loadSpecificReport(report) {
    this.isViewingHistory = true;
    this.currentReportId = report.id;
    this.currentDate = report.reportDate;
    this.reportDateInput.value = this.currentDate;
    this.tappingRows = JSON.parse(JSON.stringify(report.tappingRows || DEFAULT_TAPPING_ROWS));
    this.otherTasks = JSON.parse(JSON.stringify(report.otherTasks || DEFAULT_OTHER_TASKS));

    if (this.bannerViewingHistory && this.historyViewingDate) {
      this.historyViewingDate.textContent = this.formatDateVN(report.reportDate);
      this.bannerViewingHistory.classList.remove('hidden');
    }

    this.renderTappingRows();
    this.renderOtherTasks();
    this.showToast(`Đang xem lại báo cáo ngày ${this.formatDateVN(report.reportDate)}. Bấm "Trở về" để quay lại hôm nay.`, 'info');
    try {
      history.pushState({ screen: 'viewing_history' }, '');
    } catch (e) {}
  }

  // Quản lý Modal Cài đặt Firebase
  openSettingsModal() {
    this.modalSettings.classList.remove('hidden');
    const cfg = window.syncManager ? window.syncManager.getConfig() : {};
    this.cfgApiKey.value = cfg.apiKey || '';
    this.cfgAuthDomain.value = cfg.authDomain || '';
    this.cfgProjectId.value = cfg.projectId || '';
    this.cfgStorageBucket.value = cfg.storageBucket || '';
    this.cfgAppId.value = cfg.appId || '';
  }

  saveFirebaseConfig() {
    const newConfig = {
      apiKey: this.cfgApiKey.value.trim(),
      authDomain: this.cfgAuthDomain.value.trim(),
      projectId: this.cfgProjectId.value.trim(),
      storageBucket: this.cfgStorageBucket.value.trim(),
      appId: this.cfgAppId.value.trim()
    };

    if (!newConfig.apiKey || !newConfig.projectId) {
      this.showToast('Vui lòng nhập tối thiểu API Key và Project ID!', 'warning');
      return;
    }

    if (window.syncManager) {
      window.syncManager.saveConfig(newConfig);
      this.showToast('Đã lưu cấu hình Firebase! Hệ thống đang kết nối...', 'success');
    }
    this.modalSettings.classList.add('hidden');
  }

  clearFirebaseConfig() {
    if (confirm('Xóa cấu hình Firebase và trở về chế độ lưu trữ cục bộ?')) {
      localStorage.removeItem('dnkc_firebase_config');
      location.reload();
    }
  }

  // Lắng nghe trạng thái từ SyncManager
  setupSyncManagerListeners() {
    if (!window.syncManager) return;

    window.syncManager.subscribe((type, data) => {
      if (type === 'network_change') {
        const offlineIndicator = document.getElementById('offline-indicator');
        if (offlineIndicator) {
          if (data.online) offlineIndicator.classList.add('hidden');
          else offlineIndicator.classList.remove('hidden');
        }
        if (this.networkBar) {
          if (data.online) {
            this.networkBar.className = 'bg-emerald-600 text-white text-xs sm:text-sm py-1.5 px-3 flex items-center justify-between shadow-md transition-colors duration-300';
            if (this.networkDot) this.networkDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse';
            if (this.networkText) this.networkText.textContent = 'Đang trực tuyến (Online)';
          } else {
            this.networkBar.className = 'bg-slate-700 text-amber-300 text-xs sm:text-sm py-1.5 px-3 flex items-center justify-between shadow-md transition-colors duration-300';
            if (this.networkDot) this.networkDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
            if (this.networkText) this.networkText.textContent = 'Mất mạng (Offline) - Đang lưu trữ trên thiết bị';
          }
        }
        this.updateHomeScreenInfo();
      }

      if (type === 'queue_change') {
        const count = data.pendingCount || 0;
        if (this.pendingCount) this.pendingCount.textContent = count;
        if (this.pendingBadge) {
          if (count > 0) {
            this.pendingBadge.classList.remove('hidden');
          } else {
            this.pendingBadge.classList.add('hidden');
          }
        }
      }

      if (type === 'firebase_initialized') {
        this.initCloudConfigListeners();
        this.startRealtimeReportsListener();
      }
    });

    // Thử kết nối ngay nếu db đã sẵn sàng
    this.initCloudConfigListeners();
  }

  // Lắng nghe Realtime báo cáo trên Firestore để tự động đồng bộ tức thì giữa điện thoại và web
  startRealtimeReportsListener() {
    if (!window.syncManager || !window.syncManager.db || !this.currentUser) return;
    if (this._reportsUnsubscribe) {
      try { this._reportsUnsubscribe(); } catch (e) {}
      this._reportsUnsubscribe = null;
    }

    const isAdminScreen = this.screenAdmin && !this.screenAdmin.classList.contains('hidden');
    const teamId = this.currentUser.team;

    try {
      const query = (teamId === 'ADMIN' || isAdminScreen)
        ? window.syncManager.db.collection('daily_reports').limit(100)
        : window.syncManager.db.collection('daily_reports').where('teamId', '==', teamId);

      this._reportsUnsubscribe = query.onSnapshot(snapshot => {
        const serverReports = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          data.id = doc.id;
          data.synced = true;
          if (data.syncedAt && typeof data.syncedAt.toDate === 'function') {
            data.syncedAt = data.syncedAt.toDate().toISOString();
          }
          serverReports.push(data);
        });

        // Hợp nhất với localStorage
        const localReports = window.syncManager.getLocalReports();
        const mergedMap = new Map();
        if (teamId !== 'ADMIN' && !isAdminScreen) {
          localReports.filter(r => r.teamId !== teamId).forEach(r => mergedMap.set(r.id, r));
        }
        serverReports.forEach(r => mergedMap.set(r.id, r));
        localReports.forEach(r => {
          if (!r.synced && !mergedMap.has(r.id)) mergedMap.set(r.id, r);
        });
        const merged = Array.from(mergedMap.values()).sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
        localStorage.setItem(window.syncManager.reportsKey, JSON.stringify(merged));

        // Nếu đang mở màn hình Admin -> tự động cập nhật Dashboard
        if (this.screenAdmin && !this.screenAdmin.classList.contains('hidden')) {
          const dashDate = this.adminDashDateInput ? (this.adminDashDateInput.value || this.currentDate) : this.currentDate;
          this.renderAdminDashboard(dashDate);
          return;
        }

        // Nếu đang mở màn hình Đội -> cập nhật biểu mẫu nếu có dữ liệu mới hơn từ thiết bị khác
        if (this.screenApp && !this.screenApp.classList.contains('hidden') && !this.isViewingHistory && !snapshot.metadata.hasPendingWrites) {
          const serverMatch = serverReports.find(r => r.teamId === teamId && r.reportDate === this.currentDate);
          if (serverMatch) {
            const draft = this.loadCurrentDraft(teamId);
            const draftTime = draft && draft.updatedAt ? new Date(draft.updatedAt).getTime() : 0;
            const serverTime = new Date(serverMatch.syncedAt || serverMatch.updatedAt || 0).getTime();
            if (!draft || serverTime > draftTime) {
              if (draft) this.clearCurrentTeamDraft();
              this.currentReportId = serverMatch.id || null;
              this.tappingRows = JSON.parse(JSON.stringify(serverMatch.tappingRows || this.getDefaultTappingRows(teamId)));
              this.otherTasks = JSON.parse(JSON.stringify(serverMatch.otherTasks || DEFAULT_OTHER_TASKS));
              if (this.saveStatusIndicator) {
                const timeStr = this.formatDateTimeVN(serverMatch.syncedAt || serverMatch.updatedAt);
                this.saveStatusIndicator.innerHTML = `<i class="fa-solid fa-cloud-check text-emerald-600"></i> Đã đồng bộ tức thì từ Firebase${timeStr ? ` (${timeStr})` : ''}`;
              }
              this.renderTappingRows();
              this.renderOtherTasks();
            }
          }
        }
      }, err => {
        console.warn('Realtime daily_reports listener error:', err);
      });
    } catch (e) {
      console.warn('Không thể bật lắng nghe Realtime báo cáo:', e);
    }
  }

  // Lắng nghe và đồng bộ Realtime cấu hình từ Firebase Cloud (Gợi ý nhanh & Tài khoản các đội)
  initCloudConfigListeners() {
    if (!window.syncManager) return;
    if (this._cloudConfigListenerBound) return;

    const setupSnapshots = () => {
      if (!window.syncManager || !window.syncManager.db) return false;
      this._cloudConfigListenerBound = true;

      // 1. Lắng nghe Realtime Gợi ý nhanh từ Firestore
      try {
        window.syncManager.db.collection('app_config').doc('quick_tasks')
          .onSnapshot(doc => {
            if (doc.exists) {
              const data = doc.data();
              if (data && Array.isArray(data.tasks)) {
                console.log('⚡ Đồng bộ realtime Gợi ý nhanh từ Firebase Cloud:', data.tasks);
                this.quickTasks = data.tasks;
                localStorage.setItem('dnkc_quick_tasks', JSON.stringify(data.tasks));
                this.renderQuickTasks();
                if (this.currentAdminTab === 'quicktasks') {
                  this.renderAdminQuickTasksManager();
                }
              }
            }
          }, err => {
            console.warn('Lỗi kết nối realtime quick_tasks:', err);
          });
      } catch (e) {
        console.warn('Lỗi thiết lập listener quick_tasks:', e);
      }

      // 2. Lắng nghe Realtime Tài khoản các đội từ Firestore
      try {
        window.syncManager.db.collection('app_config').doc('team_accounts')
          .onSnapshot(doc => {
            if (doc.exists) {
              const data = doc.data();
              if (data && Array.isArray(data.accounts) && data.accounts.length > 0) {
                console.log('⚡ Đồng bộ realtime Tài khoản các đội từ Firebase Cloud:', data.accounts);
                this.teamAccounts = data.accounts;
                localStorage.setItem('dnkc_team_accounts', JSON.stringify(data.accounts));
                this.syncAccountDropdowns();
                if (this.currentAdminTab === 'accounts') {
                  this.renderAdminAccounts();
                }
              }
            }
          }, err => {
            console.warn('Lỗi kết nối realtime team_accounts:', err);
          });
      } catch (e) {
        console.warn('Lỗi thiết lập listener team_accounts:', e);
      }

      // 3. Lắng nghe Realtime Lịch Sử & Audit Log của TẤT CẢ các tài khoản từ Server
      try {
        const handleAuditSnapshot = (snapshot) => {
          const serverLogs = [];
          snapshot.forEach(doc => {
            const d = doc.data();
            if (!d) return;
            serverLogs.push({
              id: d.id || doc.id,
              _docId: doc.id,
              timestamp: d.timestamp || new Date().toISOString(),
              team: d.team || 'Hệ thống',
              user: d.user || 'Chưa rõ',
              action: d.action || ''
            });
          });
          this.mergeAuditLogs(serverLogs);
        };

        window.syncManager.db.collection('audit_logs')
          .orderBy('timestamp', 'desc')
          .limit(500)
          .onSnapshot(handleAuditSnapshot, () => {
            // Fallback nếu chưa có index orderBy
            window.syncManager.db.collection('audit_logs').limit(500).onSnapshot(handleAuditSnapshot, () => {});
          });
      } catch (e) {
        console.warn('Lỗi thiết lập listener audit_logs:', e);
      }

      return true;
    };

    if (!setupSnapshots()) {
      let tries = 0;
      const interval = setInterval(() => {
        tries++;
        if (setupSnapshots() || tries > 20) {
          clearInterval(interval);
        }
      }, 500);
    }
  }

  // Thông báo Toast nhỏ góc màn hình
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    let bg = 'bg-slate-800 text-white';
    let icon = 'fa-circle-info text-blue-400';
    if (type === 'success') {
      bg = 'bg-emerald-700 text-white shadow-emerald-700/40';
      icon = 'fa-circle-check text-emerald-300';
    } else if (type === 'warning') {
      bg = 'bg-amber-600 text-white shadow-amber-600/40';
      icon = 'fa-triangle-exclamation text-amber-200';
    } else if (type === 'error') {
      bg = 'bg-rose-700 text-white shadow-rose-700/40';
      icon = 'fa-circle-xmark text-rose-300';
    }

    toast.className = `${bg} shadow-lg rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center space-x-2.5 pointer-events-auto transform translate-y-2 opacity-0 transition-all duration-300 max-w-sm`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-base"></i><span>${message}</span>`;

    container.appendChild(toast);

    // Hiển thị mượt mà
    setTimeout(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    }, 10);

    // Tự biến mất sau 3.5s
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // ==================== QUẢN TRỊ ADMIN MODULE ====================

  loadTeamAccounts() {
    try {
      const saved = localStorage.getItem('dnkc_team_accounts');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_TEAM_ACCOUNTS));
  }

  saveTeamAccounts() {
    localStorage.setItem('dnkc_team_accounts', JSON.stringify(this.teamAccounts));
    this.syncAccountDropdowns();
    if (window.syncManager && window.syncManager.isOnline && window.syncManager.db) {
      window.syncManager.db.collection('app_config').doc('team_accounts').set({
        accounts: this.teamAccounts,
        updatedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});
    }
  }

  syncAccountDropdowns() {
    const accounts = Array.isArray(this.teamAccounts) ? this.teamAccounts : [];

    // 1. Dropdown đăng nhập (#login-team)
    if (this.loginTeam) {
      const prevVal = this.loginTeam.value;
      this.loginTeam.innerHTML = '';
      accounts.forEach(acc => {
        const opt = document.createElement('option');
        opt.value = acc.team;
        opt.textContent = this.formatTeamDisplayName(acc.team);
        this.loginTeam.appendChild(opt);
      });
      const adminOpt = document.createElement('option');
      adminOpt.value = 'ADMIN';
      adminOpt.className = 'font-bold text-emerald-700';
      adminOpt.textContent = 'Admin';
      this.loginTeam.appendChild(adminOpt);

      if (prevVal && Array.from(this.loginTeam.options).some(o => o.value === prevVal)) {
        this.loginTeam.value = prevVal;
      } else if (accounts.length > 0) {
        this.loginTeam.value = accounts[0].team;
      }
    }

    // 2. Dropdown Admin xem biểu mẫu đội (#admin-switch-team-select)
    const switchSelect = document.getElementById('admin-switch-team-select');
    if (switchSelect) {
      const prevVal = switchSelect.value;
      switchSelect.innerHTML = '';
      accounts.forEach(acc => {
        const opt = document.createElement('option');
        opt.value = acc.team;
        opt.className = 'bg-slate-800 text-white';
        opt.textContent = this.formatTeamDisplayName(acc.team);
        switchSelect.appendChild(opt);
      });
      if (prevVal && Array.from(switchSelect.options).some(o => o.value === prevVal)) {
        switchSelect.value = prevVal;
      }
    }

    // 3. Dropdown Xuất Excel nâng cao (#admin-excel-team)
    const excelSelect = document.getElementById('admin-excel-team');
    if (excelSelect) {
      const prevVal = excelSelect.value;
      excelSelect.innerHTML = '<option value="ALL">Tất cả các đội</option>';
      accounts.forEach(acc => {
        const opt = document.createElement('option');
        opt.value = acc.team;
        opt.textContent = this.formatTeamDisplayName(acc.team);
        excelSelect.appendChild(opt);
      });
      if (prevVal && Array.from(excelSelect.options).some(o => o.value === prevVal)) {
        excelSelect.value = prevVal;
      }
    }

    // 4. Dropdown lọc Audit Log (#admin-filter-log-team)
    this.syncAuditLogFilterOptions();
  }

  syncAuditLogFilterOptions() {
    if (!this.adminFilterLogTeam) return;
    const prevVal = this.adminFilterLogTeam.value || 'ALL';
    const teamSet = new Set();
    (this.teamAccounts || []).forEach(a => {
      if (a && a.team) teamSet.add(a.team);
    });
    (this.auditLogs || []).forEach(l => {
      if (l && l.team && l.team !== 'ADMIN') teamSet.add(l.team);
    });

    this.adminFilterLogTeam.innerHTML = '<option value="ALL">Tất cả tài khoản</option>';
    Array.from(teamSet).forEach(t => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = this.formatTeamDisplayName(t);
      this.adminFilterLogTeam.appendChild(opt);
    });
    const adminOpt = document.createElement('option');
    adminOpt.value = 'ADMIN';
    adminOpt.textContent = 'Admin';
    this.adminFilterLogTeam.appendChild(adminOpt);

    if (Array.from(this.adminFilterLogTeam.options).some(o => o.value === prevVal)) {
      this.adminFilterLogTeam.value = prevVal;
    } else {
      this.adminFilterLogTeam.value = 'ALL';
    }
  }

  mergeAuditLogs(serverLogs) {
    const map = new Map();
    (this.auditLogs || []).forEach(item => {
      if (item && item.id) map.set(item.id, item);
    });
    (serverLogs || []).forEach(item => {
      if (item && item.id) map.set(item.id, item);
    });
    this.auditLogs = Array.from(map.values())
      .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
      .slice(0, 500);
    try {
      localStorage.setItem('dnkc_audit_logs', JSON.stringify(this.auditLogs));
    } catch (e) {}
    this.syncAuditLogFilterOptions();
    if (this.currentAdminTab === 'logs') {
      this.renderAdminLogs();
    }
  }

  async fetchAuditLogsFromCloud(showNotice = false) {
    if (!window.syncManager || !window.syncManager.db) {
      if (showNotice) this.showToast('Đang hiển thị lịch sử lưu trên máy', 'info');
      return;
    }
    try {
      let snapshot;
      try {
        snapshot = await window.syncManager.db.collection('audit_logs').orderBy('timestamp', 'desc').limit(500).get();
      } catch (err) {
        snapshot = await window.syncManager.db.collection('audit_logs').limit(500).get();
      }
      const serverLogs = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        if (!d) return;
        serverLogs.push({
          id: d.id || doc.id,
          _docId: doc.id,
          timestamp: d.timestamp || new Date().toISOString(),
          team: d.team || 'Hệ thống',
          user: d.user || 'Chưa rõ',
          action: d.action || ''
        });
      });
      this.mergeAuditLogs(serverLogs);
      if (showNotice) {
        this.showToast(`Đã đồng bộ ${this.auditLogs.length} bản ghi lịch sử từ Server!`, 'success');
      }
    } catch (e) {
      if (showNotice) this.showToast('Không thể tải log từ Server, đang dùng dữ liệu máy', 'warning');
    }
  }

  loadQuickTasks() {
    try {
      const saved = localStorage.getItem('dnkc_quick_tasks');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_QUICK_TASKS));
  }

  saveQuickTasks() {
    localStorage.setItem('dnkc_quick_tasks', JSON.stringify(this.quickTasks));
    this.renderQuickTasks();
    if (window.syncManager && window.syncManager.db) {
      window.syncManager.db.collection('app_config').doc('quick_tasks').set({
        tasks: this.quickTasks,
        updatedAt: new Date().toISOString()
      }, { merge: true }).then(() => {
        console.log('Đã lưu cấu hình Gợi ý nhanh lên Firebase Cloud');
      }).catch((err) => {
        console.error('Lỗi lưu quick_tasks lên Firebase:', err);
      });
    }
  }

  loadAuditLogs() {
    try {
      const saved = localStorage.getItem('dnkc_audit_logs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  }

  addAuditLog(team, user, action) {
    try {
      const item = {
        id: 'LOG_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        timestamp: new Date().toISOString(),
        team: team || 'Hệ thống',
        user: user || 'Chưa rõ',
        action
      };
      this.auditLogs.unshift(item);
      if (this.auditLogs.length > 500) this.auditLogs = this.auditLogs.slice(0, 500);
      localStorage.setItem('dnkc_audit_logs', JSON.stringify(this.auditLogs));
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.db) {
        window.syncManager.db.collection('audit_logs').add(item).catch(() => {});
      }
    } catch (e) {}
  }

  renderQuickTasks() {
    const bar = document.getElementById('quick-tasks-bar');
    if (!bar) return;
    bar.innerHTML = '<span class="text-slate-600 font-bold text-[11px] mr-1 flex items-center gap-1.5 shrink-0"><i class="fa-solid fa-wand-magic-sparkles text-amber-500"></i> Gợi ý nhanh:</span>';

    // Datalist hỗ trợ gợi ý autocomplete tự động khi gõ
    let datalist = document.getElementById('quick-tasks-datalist');
    if (!datalist) {
      datalist = document.createElement('datalist');
      datalist.id = 'quick-tasks-datalist';
      document.body.appendChild(datalist);
    }
    datalist.innerHTML = this.quickTasks.map(t => `<option value="${t}">`).join('');

    this.quickTasks.forEach(taskName => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-task-btn bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-md text-xs font-semibold active:scale-95 transition flex items-center gap-1 shadow-sm';
      btn.innerHTML = `<i class="fa-solid fa-plus text-[10px] text-emerald-600"></i> <span>${taskName}</span>`;
      btn.addEventListener('click', () => {
        const emptyRow = this.otherTasks.find(t => !t.noiDung && !t.diaDiem && !t.lucLuong);
        if (emptyRow) {
          emptyRow.noiDung = taskName;
        } else {
          this.otherTasks.push({
            noiDung: taskName,
            diaDiem: '',
            lucLuong: ''
          });
        }
        this.renderOtherTasks();
        this.saveCurrentDraft();
        this.showToast(`Đã thêm gợi ý: ${taskName}`, 'info');
      });
      bar.appendChild(btn);
    });
  }

  showAdminScreen(initialTab = 'dashboard') {
    this.screenLogin.classList.add('hidden');
    if (this.screenHome) this.screenHome.classList.add('hidden');
    this.screenApp.classList.add('hidden');
    if (this.screenAdmin) this.screenAdmin.classList.remove('hidden');

    try {
      history.pushState({ screen: 'admin' }, '');
    } catch (e) {}

    if (this.adminDashDateInput) {
      this.adminDashDateInput.value = this.currentDate;
    }
    this.switchAdminTab(initialTab || 'dashboard');
    if ((initialTab || 'dashboard') === 'dashboard') {
      this.renderAdminDashboard(this.currentDate);
    }
    this.startRealtimeReportsListener();
  }

  bindAdminEvents() {
    // Cây thư mục Admin ngay tại Icon Admin
    const adminMenuBtn = document.getElementById('btn-admin-menu-toggle');
    const adminTreeMenu = document.getElementById('admin-tree-menu');
    const adminMenuWrapper = document.getElementById('admin-menu-wrapper');

    if (adminMenuBtn && adminTreeMenu) {
      adminMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        adminTreeMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!adminTreeMenu.classList.contains('hidden') && adminMenuWrapper && !adminMenuWrapper.contains(e.target)) {
          adminTreeMenu.classList.add('hidden');
        }
      });
    }

    document.querySelectorAll('.admin-tree-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-admin-tree-tab');
        this.switchAdminTab(tab);
        if (adminTreeMenu) adminTreeMenu.classList.add('hidden');
      });
    });

    // Chuyển tab Admin
    if (this.adminTabBtns) {
      this.adminTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-tab');
          this.switchAdminTab(tab);
        });
      });
    }

    // Đăng xuất Admin
    if (this.btnAdminLogout) {
      this.btnAdminLogout.addEventListener('click', () => {
        this.addAuditLog('ADMIN', 'Admin', 'Đăng xuất khỏi Trang Quản Trị');
        this.showLoginScreen();
        this.showToast('Đã đăng xuất khỏi trang Admin', 'info');
      });
    }

    // Chuyển sang xem biểu mẫu đội theo đúng đội đã chọn
    if (this.btnAdminSwitchClient) {
      this.btnAdminSwitchClient.addEventListener('click', () => {
        const selectEl = document.getElementById('admin-switch-team-select');
        const selectedTeam = selectEl ? selectEl.value : 'Đội 02';
        const acc = this.teamAccounts.find(a => a.team === selectedTeam);
        const leaderName = acc ? `${acc.leader} (Admin xem)` : `Quản trị viên (${selectedTeam})`;
        const origName = (this.currentUser && this.currentUser.originalFullName) || (this.currentUser && this.currentUser.fullName) || 'Admin';
        this.currentUser = { team: selectedTeam, fullName: leaderName, role: 'admin', originalFullName: origName };
        this.showAppScreen('production');
        this.showToast(`Đang xem biểu mẫu ${selectedTeam}`, 'info');
      });
    }

    // Tab 1: Dashboard Events
    if (this.adminDashDateInput) {
      this.adminDashDateInput.addEventListener('change', (e) => {
        this.renderAdminDashboard(e.target.value);
      });
    }
    if (this.btnAdminDashToday) {
      this.btnAdminDashToday.addEventListener('click', () => {
        const today = this.getTodayDateString();
        this.adminDashDateInput.value = today;
        this.renderAdminDashboard(today);
      });
    }
    if (this.btnAdminDashRefresh) {
      this.btnAdminDashRefresh.addEventListener('click', async () => {
        if (window.syncManager && window.syncManager.isOnline) {
          try {
            await window.syncManager.fetchReportsFromFirestore(null);
          } catch (e) {}
        }
        this.renderAdminDashboard(this.adminDashDateInput.value || this.currentDate);
        this.showToast('Đã làm mới dữ liệu toàn bộ các đội', 'success');
      });
    }

    // Tab 2: Accounts Events
    const formAddAccount = document.getElementById('form-add-team-account');
    if (formAddAccount) {
      formAddAccount.addEventListener('submit', (e) => {
        e.preventDefault();
        const teamInput = document.getElementById('input-new-acc-team');
        const leaderInput = document.getElementById('input-new-acc-leader');
        const pinInput = document.getElementById('input-new-acc-pin');

        const teamName = teamInput ? teamInput.value.trim() : '';
        const leaderName = leaderInput ? leaderInput.value.trim() : '';
        const pinVal = pinInput ? pinInput.value.trim() : '123456';

        if (!teamName || !leaderName) {
          this.showToast('Vui lòng nhập đầy đủ tên tài khoản và tên người dùng', 'warning');
          return;
        }
        if (teamName.toUpperCase() === 'ADMIN') {
          this.showToast('Không thể tạo tài khoản trùng tên ADMIN', 'error');
          return;
        }
        const exists = this.teamAccounts.some(a => String(a.team || '').trim().toLowerCase() === teamName.toLowerCase());
        if (exists) {
          this.showToast(`Tài khoản "${teamName}" đã tồn tại!`, 'warning');
          return;
        }

        const permProd = document.getElementById('input-new-acc-perm-production');
        const permRain = document.getElementById('input-new-acc-perm-rain');
        const permOther = document.getElementById('input-new-acc-perm-other');
        const permTrans = document.getElementById('input-new-acc-perm-transport');

        const newPermissions = {
          production: permProd ? permProd.value : 'view',
          rain: permRain ? permRain.value : 'view',
          other: permOther ? permOther.value : 'view',
          transport: permTrans ? permTrans.value : 'view'
        };

        this.teamAccounts.push({
          team: teamName,
          leader: leaderName,
          pin: pinVal || '123456',
          permissions: newPermissions
        });
        this.saveTeamAccounts();
        this.renderAdminAccounts();
        this.addAuditLog('ADMIN', 'Admin', `Tạo tài khoản mới: ${teamName} (${leaderName})`);
        this.showToast(`Đã tạo tài khoản "${teamName}" thành công!`, 'success');
        if (teamInput) teamInput.value = '';
        if (leaderInput) leaderInput.value = '';
        if (pinInput) pinInput.value = '123456';
        if (permProd) permProd.value = 'view';
        if (permRain) permRain.value = 'view';
        if (permOther) permOther.value = 'view';
        if (permTrans) permTrans.value = 'view';
      });
    }

    if (this.btnSaveAllAccounts) {
      this.btnSaveAllAccounts.addEventListener('click', () => {
        this.saveAllAccountsFromInputs();
      });
    }

    // Bật/tắt con mắt mật khẩu trong form đổi mật khẩu Admin
    const setupAdminPwdToggle = (btnId, inputId, iconId) => {
      const btn = document.getElementById(btnId);
      const input = document.getElementById(inputId);
      const icon = document.getElementById(iconId);
      if (btn && input && icon) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const isPwd = input.getAttribute('type') === 'password';
          input.setAttribute('type', isPwd ? 'text' : 'password');
          icon.className = isPwd
            ? 'fa-solid fa-eye text-emerald-600 text-sm'
            : 'fa-solid fa-eye-slash text-slate-400 text-sm';
          btn.title = isPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
        });
      }
    };
    setupAdminPwdToggle('btn-toggle-admin-cur-pwd', 'input-admin-cur-pwd', 'icon-toggle-admin-cur-pwd');
    setupAdminPwdToggle('btn-toggle-admin-new-pwd', 'input-admin-new-pwd', 'icon-toggle-admin-new-pwd');

    if (this.formChangeAdminPwd) {
      this.formChangeAdminPwd.addEventListener('submit', (e) => {
        e.preventDefault();
        const curPwd = document.getElementById('input-admin-cur-pwd').value.trim();
        const newPwd = document.getElementById('input-admin-new-pwd').value.trim();
        if (curPwd !== (this.adminPassword || 'admin123')) {
          this.showToast('Mật khẩu Admin hiện tại không đúng', 'error');
          return;
        }
        if (!newPwd) {
          this.showToast('Vui lòng nhập mật khẩu mới', 'warning');
          return;
        }
        this.adminPassword = newPwd;
        localStorage.setItem('dnkc_admin_password', newPwd);
        this.addAuditLog('ADMIN', 'Admin', 'Đổi mật khẩu Quản Trị Viên Admin');
        this.formChangeAdminPwd.reset();
        this.showToast('Đã cập nhật mật khẩu Admin thành công!', 'success');
      });
    }

    // Tab 3: Logs Events
    if (this.adminFilterLogTeam) {
      this.adminFilterLogTeam.addEventListener('change', () => {
        this.renderAdminLogs();
      });
    }
    const adminSearchLog = document.getElementById('admin-search-log');
    if (adminSearchLog) {
      adminSearchLog.addEventListener('input', () => {
        this.renderAdminLogs();
      });
      adminSearchLog.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.renderAdminLogs();
        }
      });
    }
    const btnSearchLogs = document.getElementById('btn-search-admin-logs');
    if (btnSearchLogs) {
      btnSearchLogs.addEventListener('click', () => {
        this.renderAdminLogs();
      });
    }
    const btnRefreshLogs = document.getElementById('btn-refresh-admin-logs');
    if (btnRefreshLogs) {
      btnRefreshLogs.addEventListener('click', () => {
        this.fetchAuditLogsFromCloud(true);
      });
    }
    if (this.btnClearAdminLogs) {
      this.btnClearAdminLogs.addEventListener('click', async () => {
        if (confirm('Bạn có chắc muốn xóa toàn bộ lịch sử Audit Log trên cả máy và Server không?')) {
          const docIds = this.auditLogs.map(l => l._docId).filter(Boolean);
          this.auditLogs = [];
          localStorage.removeItem('dnkc_audit_logs');
          this.renderAdminLogs();
          if (window.syncManager && window.syncManager.isOnline && window.syncManager.db) {
            try {
              const snap = await window.syncManager.db.collection('audit_logs').limit(500).get();
              const deletes = [];
              snap.forEach(doc => deletes.push(doc.ref.delete()));
              await Promise.allSettled(deletes);
            } catch (e) {
              // Fallback xóa theo docIds đã biết
              await Promise.allSettled(docIds.map(id => window.syncManager.db.collection('audit_logs').doc(id).delete()));
            }
          }
          this.showToast('Đã xóa toàn bộ lịch sử log', 'info');
        }
      });
    }

    // Tab 4: Quick Tasks Events
    if (this.formAddQuickTask) {
      this.formAddQuickTask.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = this.inputNewQuickTask.value.trim();
        if (val) {
          if (!this.quickTasks.includes(val)) {
            this.quickTasks.push(val);
            this.saveQuickTasks();
            this.renderAdminQuickTasksManager();
            this.addAuditLog('ADMIN', 'Admin', `Thêm gợi ý nhanh mới: ${val}`);
            this.showToast(`Đã thêm gợi ý: ${val}`, 'success');
          } else {
            this.showToast('Gợi ý này đã tồn tại', 'warning');
          }
          this.inputNewQuickTask.value = '';
        }
      });
    }
    if (this.btnResetDefaultQuicktasks) {
      this.btnResetDefaultQuicktasks.addEventListener('click', () => {
        if (confirm('Khôi phục danh sách gợi ý nhanh về mặc định ban đầu?')) {
          this.quickTasks = JSON.parse(JSON.stringify(DEFAULT_QUICK_TASKS));
          this.saveQuickTasks();
          this.renderAdminQuickTasksManager();
          this.showToast('Đã khôi phục gợi ý nhanh mặc định', 'info');
        }
      });
    }

    // Tab 5: Excel Export
    if (this.formAdminExportExcel) {
      this.formAdminExportExcel.addEventListener('submit', (e) => {
        e.preventDefault();
        const team = document.getElementById('admin-excel-team').value;
        const fromDate = document.getElementById('admin-excel-from-date').value;
        const toDate = document.getElementById('admin-excel-to-date').value;
        this.exportAdminExcelReport(team, fromDate, toDate);
      });
    }

    // Modal Admin Detail Report Close
    if (this.btnCloseAdminReportModal) {
      this.btnCloseAdminReportModal.addEventListener('click', () => this.closeAdminViewReportModal());
    }
    if (this.btnCloseAdminReportModal2) {
      this.btnCloseAdminReportModal2.addEventListener('click', () => this.closeAdminViewReportModal());
    }
  }

  switchAdminTab(tabName) {
    this.currentAdminTab = tabName;
    const prodTabsBar = document.getElementById('admin-production-tabs-bar');
    if (prodTabsBar) {
      const isStandaloneModule = tabName === 'rain' || tabName === 'other' || tabName === 'transport';
      if (isStandaloneModule) {
        prodTabsBar.classList.add('hidden');
      } else {
        prodTabsBar.classList.remove('hidden');
      }
    }
    if (this.adminTabBtns) {
      this.adminTabBtns.forEach(btn => {
        if (btn.getAttribute('data-tab') === tabName) {
          btn.className = 'admin-tab-btn active px-3.5 py-2 rounded-lg bg-emerald-600 text-white flex items-center gap-1.5 whitespace-nowrap transition shadow';
        } else {
          btn.className = 'admin-tab-btn px-3.5 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap transition';
        }
      });
    }

    document.querySelectorAll('.admin-tree-btn').forEach(btn => {
      if (btn.getAttribute('data-admin-tree-tab') === tabName) {
        btn.className = 'admin-tree-btn w-full text-left px-2.5 py-1.5 rounded-lg font-bold bg-emerald-600 text-white flex items-center gap-2 transition';
      } else {
        btn.className = 'admin-tree-btn w-full text-left px-2.5 py-1.5 rounded-lg font-semibold text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2 transition';
      }
    });

    if (this.adminTabPanes) {
      this.adminTabPanes.forEach(pane => {
        if (pane.id === `pane-admin-${tabName}`) {
          pane.classList.remove('hidden');
        } else {
          pane.classList.add('hidden');
        }
      });
    }

    if (tabName === 'dashboard') {
      this.renderAdminDashboard(this.adminDashDateInput ? this.adminDashDateInput.value || this.currentDate : this.currentDate);
    } else if (tabName === 'accounts') {
      this.renderAdminAccounts();
    } else if (tabName === 'logs') {
      this.renderAdminLogs();
      this.fetchAuditLogsFromCloud(false);
    } else if (tabName === 'quicktasks') {
      this.renderAdminQuickTasksManager();
    } else if (tabName === 'excel') {
      this.initAdminExcelDates();
    } else if (tabName === 'rain') {
      if (window.RainReportManager) {
        window.RainReportManager.mount('admin-rain-root', { mode: 'admin', team: 'ADMIN' });
      }
    } else if (tabName === 'other') {
      if (window.CassavaReportManager) {
        window.CassavaReportManager.mount('admin-cassava-root', { mode: 'admin', team: 'ADMIN' });
      }
    } else if (tabName === 'transport') {
      if (window.TransportReportManager) {
        window.TransportReportManager.mount('admin-transport-root', { mode: 'admin', team: 'ADMIN' });
      }
    }
  }

  // Render Dashboard Admin theo ngày
  async renderAdminDashboard(dateStr) {
    if (!dateStr) dateStr = this.getTodayDateString();
    const allReports = window.syncManager ? window.syncManager.getLocalReports() : [];
    const dateReports = allReports.filter(r => r.reportDate === dateStr);

    const teams = ['Đội 01', 'Đội 02', 'Đội 03'];
    let submittedCount = 0;
    let sumCao = 0;
    let sumVang = 0;
    let sumThieu = 0;
    let sumChoang = 0;

    teams.forEach(t => {
      const rep = dateReports.find(r => r.teamId === t);
      if (rep && rep.totals) {
        submittedCount++;
        sumCao += (rep.totals.caoNgay || 0);
        sumVang += (rep.totals.vang || 0);
        sumThieu += (rep.totals.thieu || 0);
        sumChoang += (rep.totals.choang || 0);
      }
    });

    const statProgress = document.getElementById('admin-stat-progress');
    const statCao = document.getElementById('admin-stat-cao');
    const statVang = document.getElementById('admin-stat-vang');
    const statThieu = document.getElementById('admin-stat-thieu');
    const statChoang = document.getElementById('admin-stat-choang');

    if (statProgress) statProgress.textContent = `${submittedCount}/3 Đội`;
    if (statCao) statCao.textContent = `${sumCao} người`;
    if (statVang) statVang.textContent = `${sumVang}`;
    if (statThieu) statThieu.textContent = `${sumThieu}`;
    if (statChoang) statChoang.textContent = `${sumChoang} người`;

    if (!this.adminTeamsCards) return;
    this.adminTeamsCards.innerHTML = '';

    teams.forEach(teamName => {
      const rep = dateReports.find(r => r.teamId === teamName);
      const isSubmitted = !!rep;
      const card = document.createElement('div');
      card.className = `p-4 rounded-2xl border transition shadow-sm ${isSubmitted ? 'bg-white border-slate-200' : 'bg-slate-50/80 border-dashed border-slate-300'}`;

      const statusBadge = isSubmitted
        ? `<span class="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"><i class="fa-solid fa-circle-check text-emerald-600"></i> Đã nộp báo cáo</span>`
        : `<span class="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"><i class="fa-solid fa-clock text-amber-600"></i> Chưa nộp</span>`;

      const submitTime = isSubmitted && (rep.syncedAt || rep.updatedAt)
        ? `Lúc: ${this.formatDateTimeVN(rep.syncedAt || rep.updatedAt)}`
        : '';

      const reporterName = isSubmitted ? (rep.reporter || 'Đội trưởng') : 'Chưa ghi nhận';
      const tot = (rep && rep.totals) ? rep.totals : { keHoach: 0, hienCo: 0, caoNgay: 0, vang: 0, thieu: 0, choang: 0 };
      const otherTasksCount = (rep && rep.otherTasks) ? rep.otherTasks.length : 0;

      card.innerHTML = `
        <div class="flex items-center justify-between mb-2">
          <h3 class="font-bold text-base text-slate-800">${this.formatTeamDisplayName(teamName).toUpperCase()}</h3>
          ${statusBadge}
        </div>
        <div class="text-xs text-slate-500 mb-3">
          <div>Người lập: <b class="text-slate-700">${reporterName}</b></div>
          ${submitTime ? `<div class="text-[11px] text-slate-400 mt-0.5">${submitTime}</div>` : ''}
        </div>

        <div class="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center text-xs mb-3">
          <div>
            <div class="text-[10px] text-slate-400 uppercase">Cạo/Ngày</div>
            <div class="font-extrabold text-sm text-emerald-700">${tot.caoNgay}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400 uppercase">Vắng</div>
            <div class="font-extrabold text-sm text-rose-600">${tot.vang}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400 uppercase">Thiếu</div>
            <div class="font-extrabold text-sm text-amber-600">${tot.thieu}</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-1 gap-2">
          <span>Choàng: <b class="text-slate-700">${tot.choang}</b> • Việc khác: <b class="text-slate-700">${otherTasksCount}</b></span>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button class="btn-admin-team-history bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs px-2.5 py-1.5 rounded-lg transition inline-flex items-center gap-1" title="Xem lịch sử các ngày đã nộp"><i class="fa-solid fa-clock-rotate-left"></i> Lịch sử</button>
            ${isSubmitted ? `
              <button class="btn-admin-view-rep bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-2.5 py-1.5 rounded-lg transition shadow">Xem chi tiết</button>
              <button class="btn-admin-del-rep bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs px-2.5 py-1.5 rounded-lg transition inline-flex items-center gap-1" title="Xóa báo cáo này"><i class="fa-solid fa-trash-can"></i> Xóa</button>
            ` : ''}
          </div>
        </div>
      `;

      const btnTeamHistory = card.querySelector('.btn-admin-team-history');
      if (btnTeamHistory) {
        btnTeamHistory.addEventListener('click', () => {
          this.openAdminTeamHistoryModal(teamName);
        });
      }

      if (isSubmitted) {
        card.querySelector('.btn-admin-view-rep').addEventListener('click', () => {
          this.openAdminViewReportModal(rep);
        });
        card.querySelector('.btn-admin-del-rep').addEventListener('click', async () => {
          const teamLabel = this.formatTeamDisplayName(teamName);
          const dateLabel = rep.reportDateVN || dateStr;
          if (!confirm(`Bạn có chắc muốn xóa báo cáo ngày ${dateLabel} của ${teamLabel} không?`)) return;

          if (window.syncManager) {
            window.syncManager.deleteLocalReport(rep.id);
            if (window.syncManager.isOnline && window.syncManager.db) {
              try {
                await window.syncManager.db.collection('daily_reports').doc(rep.id).delete();
              } catch (e) {
                console.warn('Lỗi xóa báo cáo trên Firestore:', e);
              }
            }
          }
          this.addAuditLog(
            'ADMIN',
            (this.currentUser && this.currentUser.fullName) ? this.currentUser.fullName : 'Admin',
            `Xóa báo cáo ${teamLabel} ngày ${dateLabel}`
          );
          this.renderAdminDashboard(dateStr);
          this.showToast(`Đã xóa báo cáo ${teamLabel} ngày ${dateLabel}`, 'success');
        });
      }

      this.adminTeamsCards.appendChild(card);
    });
  }

  // Render Danh sách tài khoản các đội
  renderAdminAccounts() {
    if (!this.adminAccountsTbody) return;
    this.adminAccountsTbody.innerHTML = '';

    this.teamAccounts.forEach((acc, idx) => {
      const perms = this.getAccountPermissions(acc.team);
      const renderPermSelect = (modKey, label) => {
        const val = perms[modKey] || 'view';
        const colorCls = val === 'edit'
          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
          : (val === 'none' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-slate-50 border-slate-200 text-slate-700');
        return `
          <label class="flex items-center justify-between gap-1.5 text-[11px]">
            <span class="font-semibold text-slate-600 truncate">${label}:</span>
            <select data-idx="${idx}" data-perm-mod="${modKey}"
              class="acc-perm-select ${colorCls} border rounded-md px-1.5 py-0.5 text-[11px] font-bold outline-none cursor-pointer">
              <option value="edit" ${val === 'edit' ? 'selected' : ''}>Thao tác</option>
              <option value="view" ${val === 'view' ? 'selected' : ''}>Chỉ xem</option>
              <option value="none" ${val === 'none' ? 'selected' : ''}>Ẩn</option>
            </select>
          </label>
        `;
      };

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 transition';
      tr.innerHTML = `
        <td class="py-3 pr-2 font-bold text-slate-800 align-top">${this.formatTeamDisplayName(acc.team)}</td>
        <td class="py-3 pr-2 align-top">
          <input type="text" value="${acc.leader || ''}" data-idx="${idx}" class="acc-leader-input w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:ring-1 focus:ring-emerald-500">
        </td>
        <td class="py-3 pr-2 align-top">
          <div class="relative flex items-center">
            <input type="password" value="${acc.pin || '123456'}" data-idx="${idx}" class="acc-pin-input w-full p-2 pr-8 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold outline-none focus:ring-1 focus:ring-emerald-500">
            <button type="button" class="btn-toggle-row-pwd absolute right-2 text-slate-400 hover:text-emerald-600 text-xs">
              <i class="fa-solid fa-eye-slash"></i>
            </button>
          </div>
        </td>
        <td class="py-2.5 pr-2 align-top">
          <div class="grid grid-cols-2 gap-x-3 gap-y-1.5">
            ${renderPermSelect('production', 'Sản xuất')}
            ${renderPermSelect('rain', 'Lượng mưa')}
            ${renderPermSelect('other', 'Thu hoạch mì')}
            ${renderPermSelect('transport', 'Cơ xưởng VT')}
          </div>
        </td>
        <td class="py-3 text-center align-top">
          <div class="inline-flex items-center gap-1.5">
            <button type="button" data-idx="${idx}" class="btn-save-single-acc bg-slate-100 hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-200 transition">
              Lưu
            </button>
            <button type="button" data-idx="${idx}" title="Xóa tài khoản này" class="btn-delete-single-acc bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 font-bold text-xs px-2.5 py-1.5 rounded-lg border border-rose-200 transition">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </td>
      `;

      // Đổi màu select quyền khi thay đổi
      tr.querySelectorAll('.acc-perm-select').forEach(sel => {
        sel.addEventListener('change', () => {
          const v = sel.value;
          sel.className = `acc-perm-select border rounded-md px-1.5 py-0.5 text-[11px] font-bold outline-none cursor-pointer ${
            v === 'edit' ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : (v === 'none' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-slate-50 border-slate-200 text-slate-700')
          }`;
        });
      });

      // Nút ẩn hiện mật khẩu dòng
      const pwdInput = tr.querySelector('.acc-pin-input');
      const toggleBtn = tr.querySelector('.btn-toggle-row-pwd');
      toggleBtn.addEventListener('click', () => {
        const isPwd = pwdInput.getAttribute('type') === 'password';
        pwdInput.setAttribute('type', isPwd ? 'text' : 'password');
        toggleBtn.innerHTML = isPwd ? '<i class="fa-solid fa-eye text-emerald-600"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
      });

      // Nút lưu đơn lẻ
      tr.querySelector('.btn-save-single-acc').addEventListener('click', () => {
        const leaderVal = tr.querySelector('.acc-leader-input').value.trim();
        const pinVal = tr.querySelector('.acc-pin-input').value.trim();
        const newPerms = {};
        tr.querySelectorAll('.acc-perm-select').forEach(sel => {
          newPerms[sel.getAttribute('data-perm-mod')] = sel.value;
        });
        this.teamAccounts[idx].leader = leaderVal;
        this.teamAccounts[idx].pin = pinVal || '123456';
        this.teamAccounts[idx].permissions = newPerms;
        this.saveTeamAccounts();
        this.addAuditLog('ADMIN', 'Admin', `Cập nhật tài khoản & phân quyền ${acc.team}`);
        this.showToast(`Đã lưu thông tin & phân quyền tài khoản ${acc.team}`, 'success');
      });

      // Nút xóa tài khoản
      tr.querySelector('.btn-delete-single-acc').addEventListener('click', () => {
        if (this.teamAccounts.length <= 1) {
          this.showToast('Cần giữ lại ít nhất 1 tài khoản trong hệ thống!', 'warning');
          return;
        }
        if (!confirm(`Bạn có chắc muốn xóa tài khoản "${acc.team}" (${acc.leader || ''}) không?`)) return;
        const removed = this.teamAccounts.splice(idx, 1)[0];
        this.saveTeamAccounts();
        this.renderAdminAccounts();
        this.addAuditLog('ADMIN', 'Admin', `Xóa tài khoản: ${removed.team} (${removed.leader || ''})`);
        this.showToast(`Đã xóa tài khoản "${removed.team}"`, 'info');
      });

      this.adminAccountsTbody.appendChild(tr);
    });
  }

  saveAllAccountsFromInputs() {
    if (!this.adminAccountsTbody) return;
    const leaderInputs = this.adminAccountsTbody.querySelectorAll('.acc-leader-input');
    const pinInputs = this.adminAccountsTbody.querySelectorAll('.acc-pin-input');

    this.teamAccounts.forEach((acc, idx) => {
      if (leaderInputs[idx]) acc.leader = leaderInputs[idx].value.trim();
      if (pinInputs[idx]) acc.pin = pinInputs[idx].value.trim() || '123456';
      const perms = {};
      this.adminAccountsTbody.querySelectorAll(`.acc-perm-select[data-idx="${idx}"]`).forEach(sel => {
        perms[sel.getAttribute('data-perm-mod')] = sel.value;
      });
      if (Object.keys(perms).length > 0) {
        acc.permissions = perms;
      }
    });

    this.saveTeamAccounts();
    this.addAuditLog('ADMIN', 'Admin', 'Lưu thay đổi tất cả tài khoản các đội');
    this.showToast('Đã lưu thành công tất cả tài khoản các đội!', 'success');
  }

  // Render Danh sách Audit Logs (tất cả tài khoản)
  renderAdminLogs() {
    if (!this.adminLogsTbody) return;
    this.syncAuditLogFilterOptions();
    this.adminLogsTbody.innerHTML = '';

    const filter = this.adminFilterLogTeam ? this.adminFilterLogTeam.value : 'ALL';
    const searchEl = document.getElementById('admin-search-log');
    const q = searchEl ? searchEl.value.trim().toLowerCase() : '';

    let logs = filter === 'ALL' ? [...this.auditLogs] : this.auditLogs.filter(l => l.team === filter);
    if (q) {
      logs = logs.filter(l =>
        String(l.team || '').toLowerCase().includes(q) ||
        String(l.user || '').toLowerCase().includes(q) ||
        String(l.action || '').toLowerCase().includes(q)
      );
    }

    const summaryEl = document.getElementById('admin-logs-summary');
    if (summaryEl) {
      const loginCount = logs.filter(l => String(l.action || '').toLowerCase().includes('đăng nhập')).length;
      summaryEl.textContent = `${logs.length} hoạt động • ${loginCount} lượt đăng nhập`;
    }

    if (logs.length === 0) {
      this.adminLogsTbody.innerHTML = `
        <tr>
          <td colspan="4" class="py-8 text-center text-slate-400 italic">
            Chưa có ghi nhận hoạt động nào.
          </td>
        </tr>
      `;
      return;
    }

    logs.forEach(l => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 transition';
      const actionLower = String(l.action || '').toLowerCase();
      let actionClass = 'text-slate-800';
      if (actionLower.includes('đăng nhập')) actionClass = 'text-emerald-700 font-bold';
      else if (actionLower.includes('đăng xuất')) actionClass = 'text-amber-700 font-semibold';
      else if (actionLower.includes('xóa')) actionClass = 'text-rose-700 font-semibold';

      const teamBadgeClass = l.team === 'ADMIN'
        ? 'bg-emerald-100 text-emerald-800'
        : 'bg-slate-200 text-slate-800';

      tr.innerHTML = `
        <td class="py-2.5 font-medium text-slate-500 whitespace-nowrap">${this.formatDateTimeVN(l.timestamp)}</td>
        <td class="py-2.5">
          <span class="${teamBadgeClass} text-[11px] font-bold px-2 py-0.5 rounded">${this.formatTeamDisplayName(l.team)}</span>
        </td>
        <td class="py-2.5 font-semibold text-slate-700">${l.user}</td>
        <td class="py-2.5 font-medium ${actionClass}">${l.action}</td>
      `;
      this.adminLogsTbody.appendChild(tr);
    });
  }

  // Render Danh sách Gợi ý nhanh trong Admin
  renderAdminQuickTasksManager() {
    if (!this.adminQuickTasksList) return;
    this.adminQuickTasksList.innerHTML = '';

    if (this.quickTasks.length === 0) {
      this.adminQuickTasksList.innerHTML = '<span class="text-xs text-slate-400 italic">Chưa có công việc gợi ý nào.</span>';
      return;
    }

    this.quickTasks.forEach((task, idx) => {
      const tag = document.createElement('div');
      tag.className = 'bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold flex items-center gap-2 transition';
      tag.innerHTML = `
        <span>${task}</span>
        <button type="button" data-idx="${idx}" class="btn-del-quick-tag text-slate-400 hover:text-rose-600 transition">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;

      tag.querySelector('.btn-del-quick-tag').addEventListener('click', () => {
        this.quickTasks.splice(idx, 1);
        this.saveQuickTasks();
        this.renderAdminQuickTasksManager();
        this.addAuditLog('ADMIN', 'Admin', `Xóa gợi ý nhanh: ${task}`);
        this.showToast(`Đã xóa gợi ý "${task}"`, 'info');
      });

      this.adminQuickTasksList.appendChild(tag);
    });
  }

  initAdminExcelDates() {
    const today = this.getTodayDateString();
    const fromInput = document.getElementById('admin-excel-from-date');
    const toInput = document.getElementById('admin-excel-to-date');
    if (fromInput && !fromInput.value) fromInput.value = today;
    if (toInput && !toInput.value) toInput.value = today;
  }

  // Xuất file Excel nâng cao theo từng đội hoặc tất cả các đội (có đóng khung & tô màu nền như báo cáo lượng mưa)
  async exportAdminExcelReport(teamFilter, fromDate, toDate) {
    const allReports = window.syncManager ? window.syncManager.getLocalReports() : [];
    const matched = allReports.filter(r => {
      const matchTeam = teamFilter === 'ALL' || r.teamId === teamFilter;
      const matchFrom = !fromDate || r.reportDate >= fromDate;
      const matchTo = !toDate || r.reportDate <= toDate;
      return matchTeam && matchFrom && matchTo;
    }).sort((a, b) => (a.reportDate || '').localeCompare(b.reportDate || ''));

    if (matched.length === 0) {
      this.showToast(`Không tìm thấy báo cáo nào trong khoảng từ ${fromDate} đến ${toDate}`, 'warning');
      return;
    }

    const fileName = `DNKC_TongHop_${teamFilter.replace(/\s+/g, '_')}_${fromDate}_${toDate}.xlsx`;
    const scopeText = `Phạm vi: ${teamFilter === 'ALL' ? 'Toàn Công Ty' : teamFilter} | Từ: ${this.formatDateVN(fromDate)} Đến: ${this.formatDateVN(toDate)}`;

    if (typeof ExcelJS !== 'undefined') {
      try {
        const wb = new ExcelJS.Workbook();
        const { applyTableBorders, setCell, downloadWorkbook } = this.getExcelStyleHelpers();
        const renderSheetTopHeader = (ws, totalCols, title) => {
          const leftEnd = Math.min(4, Math.floor(totalCols / 2));
          const rightStart = Math.max(leftEnd + 1, totalCols - 3);
          ws.mergeCells(1, 1, 1, leftEnd);
          setCell(ws, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          ws.mergeCells(1, rightStart, 1, totalCols);
          setCell(ws, 1, rightStart, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          ws.mergeCells(2, rightStart, 2, totalCols);
          setCell(ws, 2, rightStart, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });
          ws.mergeCells(3, 1, 3, totalCols);
          setCell(ws, 3, 1, title, { bold: true, size: 14, align: 'center' });
          ws.getRow(3).height = 24;
          ws.mergeCells(4, 1, 4, totalCols);
          setCell(ws, 4, 1, scopeText, { italic: true, align: 'center' });
          ws.getRow(4).height = 19;
        };

        // ==================== SHEET 1: Tong_Hop ====================
        const wsSummary = wb.addWorksheet('Tong_Hop');
        [13, 13, 22, 11, 11, 12, 10, 10, 20, 13, 24].forEach((w, i) => { wsSummary.getColumn(i + 1).width = w; });
        renderSheetTopHeader(wsSummary, 11, 'BÁO CÁO TỔNG HỢP SẢN XUẤT CẠO MỦ');

        const s1Start = 6;
        const s1Headers = ['Ngày', 'Đội', 'Người Lập', 'Kế Hoạch', 'Hiện Có', 'Cạo/Ngày', 'Vắng', 'Thiếu', 'Số phần cây nhận cạo choàng', 'Số Việc Khác', 'Thời Gian Đồng Bộ'];
        s1Headers.forEach((h, i) => {
          setCell(wsSummary, s1Start, i + 1, h, { bold: true, fill: i === 5 ? 'FFE0F2FE' : 'FFF1F5F9', wrap: true });
        });
        wsSummary.getRow(s1Start).height = 24;

        let r1 = s1Start + 1;
        let sumKh1 = 0, sumHc1 = 0, sumCn1 = 0, sumV1 = 0, sumT1 = 0, sumCh1 = 0, sumOt1 = 0;
        matched.forEach((r) => {
          const tot = r.totals || { keHoach: 0, hienCo: 0, caoNgay: 0, vang: 0, thieu: 0, choang: 0 };
          const otLen = (r.otherTasks || []).length;
          sumKh1 += tot.keHoach || 0;
          sumHc1 += tot.hienCo || 0;
          sumCn1 += tot.caoNgay || 0;
          sumV1 += tot.vang || 0;
          sumT1 += tot.thieu || 0;
          sumCh1 += tot.choang || 0;
          sumOt1 += otLen;

          setCell(wsSummary, r1, 1, r.reportDateVN || r.reportDate);
          setCell(wsSummary, r1, 2, r.teamId || '', { bold: true });
          setCell(wsSummary, r1, 3, r.reporter || '', { align: 'left' });
          setCell(wsSummary, r1, 4, tot.keHoach || 0, { numFmt: '0' });
          setCell(wsSummary, r1, 5, tot.hienCo || 0, { numFmt: '0' });
          setCell(wsSummary, r1, 6, tot.caoNgay || 0, { bold: true, fill: 'FFF0F9FF', numFmt: '0' });
          setCell(wsSummary, r1, 7, tot.vang || 0, { numFmt: '0' });
          setCell(wsSummary, r1, 8, tot.thieu || 0, { numFmt: '0' });
          setCell(wsSummary, r1, 9, tot.choang || 0, { numFmt: '0' });
          setCell(wsSummary, r1, 10, otLen, { numFmt: '0' });
          setCell(wsSummary, r1, 11, this.formatDateTimeVN(r.syncedAt || r.updatedAt));
          wsSummary.getRow(r1).height = 19;
          r1++;
        });

        wsSummary.mergeCells(r1, 1, r1, 3);
        setCell(wsSummary, r1, 1, 'Tổng Cộng', { bold: true, fill: 'FFECFDF5' });
        setCell(wsSummary, r1, 4, sumKh1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 5, sumHc1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 6, sumCn1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 7, sumV1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 8, sumT1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 9, sumCh1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 10, sumOt1, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsSummary, r1, 11, '', { fill: 'FFECFDF5' });
        wsSummary.getRow(r1).height = 21;
        applyTableBorders(wsSummary, s1Start, r1, 1, 11);

        // ==================== SHEET 2: Chi_Tiet_Cao_Mu ====================
        const wsTapping = wb.addWorksheet('Chi_Tiet_Cao_Mu');
        [13, 12, 8, 9, 12, 11, 11, 12, 10, 10, 20, 32].forEach((w, i) => { wsTapping.getColumn(i + 1).width = w; });
        renderSheetTopHeader(wsTapping, 12, 'CHI TIẾT LAO ĐỘNG CẠO MỦ TỪNG TỔ');

        const s2Start = 6;
        const s2Headers = ['Ngày', 'Đội', 'Tổ', 'Phiên', 'Nhịp Độ Cạo', 'Kế Hoạch', 'Hiện Có', 'Cạo/Ngày', 'Vắng', 'Thiếu', 'Số phần cây nhận cạo choàng', 'Ghi Chú'];
        s2Headers.forEach((h, i) => {
          setCell(wsTapping, s2Start, i + 1, h, { bold: true, fill: i === 7 ? 'FFE0F2FE' : 'FFF1F5F9', wrap: true });
        });
        wsTapping.getRow(s2Start).height = 24;

        let r2 = s2Start + 1;
        let sumKh2 = 0, sumHc2 = 0, sumCn2 = 0, sumV2 = 0, sumT2 = 0, sumCh2 = 0;
        matched.forEach((r) => {
          (r.tappingRows || []).forEach((row) => {
            const kh = parseInt(row.keHoach, 10) || 0;
            const hc = parseInt(row.hienCo, 10) || 0;
            const cn = parseInt(row.caoNgay, 10) || 0;
            const ch = parseInt(row.choang, 10) || 0;
            const v = cn - hc;
            const t = hc - kh;
            sumKh2 += kh; sumHc2 += hc; sumCn2 += cn; sumV2 += v; sumT2 += t; sumCh2 += ch;

            setCell(wsTapping, r2, 1, r.reportDateVN || r.reportDate);
            setCell(wsTapping, r2, 2, r.teamId || '', { bold: true });
            setCell(wsTapping, r2, 3, row.to, { bold: true });
            setCell(wsTapping, r2, 4, row.phien || 'A');
            setCell(wsTapping, r2, 5, row.nhipDo || 'D4');
            setCell(wsTapping, r2, 6, kh, { numFmt: '0' });
            setCell(wsTapping, r2, 7, hc, { numFmt: '0' });
            setCell(wsTapping, r2, 8, cn, { bold: true, fill: 'FFF0F9FF', numFmt: '0' });
            setCell(wsTapping, r2, 9, v, { numFmt: '0' });
            setCell(wsTapping, r2, 10, t, { numFmt: '0' });
            setCell(wsTapping, r2, 11, ch, { numFmt: '0' });
            setCell(wsTapping, r2, 12, row.ghiChu || '', { align: 'left', wrap: true });
            wsTapping.getRow(r2).height = 19;
            r2++;
          });
        });

        if (r2 === s2Start + 1) {
          wsTapping.mergeCells(r2, 1, r2, 12);
          setCell(wsTapping, r2, 1, 'Chưa có chi tiết tổ cạo mủ', { italic: true });
          wsTapping.getRow(r2).height = 20;
          r2++;
        }

        wsTapping.mergeCells(r2, 1, r2, 5);
        setCell(wsTapping, r2, 1, 'Tổng Cộng', { bold: true, fill: 'FFECFDF5' });
        setCell(wsTapping, r2, 6, sumKh2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 7, sumHc2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 8, sumCn2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 9, sumV2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 10, sumT2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 11, sumCh2, { bold: true, fill: 'FFECFDF5', numFmt: '0' });
        setCell(wsTapping, r2, 12, '', { fill: 'FFECFDF5' });
        wsTapping.getRow(r2).height = 21;
        applyTableBorders(wsTapping, s2Start, r2, 1, 12);

        // ==================== SHEET 3: Cong_Tac_Khac ====================
        const wsOther = wb.addWorksheet('Cong_Tac_Khac');
        [14, 14, 8, 34, 28, 34].forEach((w, i) => { wsOther.getColumn(i + 1).width = w; });
        renderSheetTopHeader(wsOther, 6, 'CHI TIẾT CÔNG TÁC KHÁC');

        const s3Start = 6;
        const s3Headers = ['Ngày', 'Đội', 'STT', 'Nội Dung Công Việc', 'Địa Điểm (Lô/Khoảnh)', 'Lực Lượng Thực Hiện'];
        s3Headers.forEach((h, i) => {
          setCell(wsOther, s3Start, i + 1, h, { bold: true, fill: 'FFF1F5F9', wrap: true });
        });
        wsOther.getRow(s3Start).height = 24;

        let r3 = s3Start + 1;
        let totalOtherCount = 0;
        matched.forEach((r) => {
          (r.otherTasks || []).forEach((task, idx) => {
            totalOtherCount++;
            setCell(wsOther, r3, 1, r.reportDateVN || r.reportDate);
            setCell(wsOther, r3, 2, r.teamId || '', { bold: true });
            setCell(wsOther, r3, 3, idx + 1, { bold: true });
            setCell(wsOther, r3, 4, task.noiDung || '', { align: 'left', wrap: true });
            setCell(wsOther, r3, 5, task.diaDiem || '', { align: 'left', wrap: true });
            setCell(wsOther, r3, 6, task.lucLuong || '', { align: 'left', wrap: true });
            wsOther.getRow(r3).height = 19;
            r3++;
          });
        });

        if (totalOtherCount === 0) {
          wsOther.mergeCells(r3, 1, r3, 6);
          setCell(wsOther, r3, 1, 'Không có phát sinh công tác khác trong khoảng thời gian này', { italic: true });
          wsOther.getRow(r3).height = 20;
          r3++;
        }

        wsOther.mergeCells(r3, 1, r3, 4);
        setCell(wsOther, r3, 1, 'Tổng Cộng', { bold: true, fill: 'FFECFDF5' });
        wsOther.mergeCells(r3, 5, r3, 6);
        setCell(wsOther, r3, 5, `${totalOtherCount} hạng mục công việc`, { bold: true, fill: 'FFECFDF5' });
        wsOther.getRow(r3).height = 21;
        applyTableBorders(wsOther, s3Start, r3, 1, 6);

        await downloadWorkbook(wb, fileName);
        this.addAuditLog('ADMIN', 'Admin', `Xuất Excel tổng hợp: ${fileName}`);
        this.showToast(`Đã xuất thành công file Excel (${matched.length} bản ghi)!`, 'success');
        return;
      } catch (err) {
        console.error('Lỗi xuất Excel tổng hợp với ExcelJS, chuyển sang SheetJS:', err);
      }
    }

    if (typeof XLSX === 'undefined') {
      this.showToast('Thư viện Excel đang tải, vui lòng thử lại sau', 'warning');
      return;
    }

    const wb = XLSX.utils.book_new();

    // Sheet 1: Bảng tổng hợp
    const sumData = [];
    sumData.push(['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE']);
    sumData.push(['BÁO CÁO TỔNG HỢP SẢN XUẤT CẠO MỦ']);
    sumData.push([scopeText]);
    sumData.push([]);
    sumData.push(['Ngày', 'Đội', 'Người Lập', 'Kế Hoạch', 'Hiện Có', 'Cạo/Ngày', 'Vắng', 'Thiếu', 'Số phần cây nhận cạo choàng', 'Số Việc Khác', 'Thời Gian Đồng Bộ']);

    matched.forEach(r => {
      const tot = r.totals || { keHoach: 0, hienCo: 0, caoNgay: 0, vang: 0, thieu: 0, choang: 0 };
      sumData.push([
        r.reportDateVN || r.reportDate,
        r.teamId,
        r.reporter || '',
        tot.keHoach,
        tot.hienCo,
        tot.caoNgay,
        tot.vang,
        tot.thieu,
        tot.choang,
        (r.otherTasks || []).length,
        this.formatDateTimeVN(r.syncedAt || r.updatedAt)
      ]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet(sumData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Hop');

    // Sheet 2: Chi tiết tổ cạo mủ
    const tapData = [];
    tapData.push(['CHI TIẾT LAO ĐỘNG CẠO MỦ TỪNG TỔ']);
    tapData.push([]);
    tapData.push(['Ngày', 'Đội', 'Tổ', 'Phiên', 'Nhịp Độ Cạo', 'Kế Hoạch', 'Hiện Có', 'Cạo/Ngày', 'Vắng', 'Thiếu', 'Số phần cây nhận cạo choàng', 'Ghi Chú']);

    matched.forEach(r => {
      (r.tappingRows || []).forEach(row => {
        const kh = parseInt(row.keHoach, 10) || 0;
        const hc = parseInt(row.hienCo, 10) || 0;
        const cn = parseInt(row.caoNgay, 10) || 0;
        tapData.push([
          r.reportDateVN || r.reportDate,
          r.teamId,
          row.to,
          row.phien || 'A',
          row.nhipDo || 'D3',
          kh,
          hc,
          cn,
          cn - hc,
          hc - kh,
          parseInt(row.choang, 10) || 0,
          row.ghiChu || ''
        ]);
      });
    });

    const wsTapping = XLSX.utils.aoa_to_sheet(tapData);
    XLSX.utils.book_append_sheet(wb, wsTapping, 'Chi_Tiet_Cao_Mu');

    // Sheet 3: Chi tiết công tác khác
    const otherData = [];
    otherData.push(['CHI TIẾT CÔNG TÁC KHÁC']);
    otherData.push([]);
    otherData.push(['Ngày', 'Đội', 'STT', 'Nội Dung Công Việc', 'Địa Điểm (Lô/Khoảnh)', 'Lực Lượng Thực Hiện']);

    matched.forEach(r => {
      (r.otherTasks || []).forEach((task, idx) => {
        otherData.push([
          r.reportDateVN || r.reportDate,
          r.teamId,
          idx + 1,
          task.noiDung || '',
          task.diaDiem || '',
          task.lucLuong || ''
        ]);
      });
    });

    const wsOther = XLSX.utils.aoa_to_sheet(otherData);
    XLSX.utils.book_append_sheet(wb, wsOther, 'Cong_Tac_Khac');

    XLSX.writeFile(wb, fileName);
    this.addAuditLog('ADMIN', 'Admin', `Xuất Excel tổng hợp: ${fileName}`);
    this.showToast(`Đã xuất thành công file Excel (${matched.length} bản ghi)!`, 'success');
  }

  // Mở modal xem lịch sử các ngày đã nộp của riêng 1 đội trong Admin
  async openAdminTeamHistoryModal(teamName, pushHistory = true) {
    if (!this.modalAdminViewReport || !this.adminModalReportContent) return;
    this.modalAdminViewReport.classList.remove('hidden');
    if (pushHistory) {
      try {
        history.pushState({ modal: 'admin_report' }, '');
      } catch (e) {}
    }

    const teamDisplay = this.formatTeamDisplayName(teamName);
    if (this.adminModalReportTitle) {
      this.adminModalReportTitle.innerHTML = `<i class="fa-solid fa-clock-rotate-left text-amber-400"></i> Lịch Sử Báo Cáo - ${teamDisplay}`;
    }

    this.adminModalReportContent.innerHTML = `
      <div class="py-10 text-center text-slate-500 text-sm">
        <i class="fa-solid fa-spinner fa-spin text-2xl text-emerald-600 mb-2"></i>
        <div>Đang tải danh sách báo cáo của ${teamDisplay}...</div>
      </div>
    `;

    let allReports = window.syncManager ? window.syncManager.getLocalReports() : [];
    if (window.syncManager && window.syncManager.isOnline) {
      try {
        allReports = await window.syncManager.fetchReportsFromFirestore(teamName);
      } catch (e) {}
    }

    const teamReports = allReports
      .filter(r => r.teamId === teamName)
      .sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));

    const renderList = (filterDate = '') => {
      const filtered = filterDate
        ? teamReports.filter(r => r.reportDate === filterDate)
        : teamReports;

      const listHtml = filtered.length === 0
        ? `<div class="py-10 text-center text-slate-400 text-sm italic">Không có báo cáo nào${filterDate ? ` cho ngày ${this.formatDateVN(filterDate)}` : ''}.</div>`
        : filtered.map((rep, idx) => {
            const tot = rep.totals || { caoNgay: 0, vang: 0, thieu: 0, choang: 0 };
            const otherCount = (rep.otherTasks || []).length;
            const timeStr = this.formatDateTimeVN(rep.syncedAt || rep.updatedAt);
            return `
              <div class="p-3 bg-white border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2 hover:border-emerald-300 transition">
                <div>
                  <div class="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <span class="text-emerald-700"><i class="fa-regular fa-calendar"></i> ${rep.reportDateVN || this.formatDateVN(rep.reportDate)}</span>
                    <span class="text-[11px] font-medium text-slate-500">• ${rep.reporter || 'Đội trưởng'}</span>
                  </div>
                  <div class="text-xs text-slate-500 mt-1">
                    Cạo/ngày: <b class="text-emerald-700">${tot.caoNgay}</b> •
                    Vắng: <b class="text-rose-600">${tot.vang}</b> •
                    Thiếu: <b class="text-amber-600">${tot.thieu}</b> •
                    Choàng: <b class="text-slate-700">${tot.choang}</b> •
                    Việc khác: <b class="text-slate-700">${otherCount}</b>
                  </div>
                  ${timeStr ? `<div class="text-[11px] text-slate-400 mt-0.5">Cập nhật: ${timeStr}</div>` : ''}
                </div>
                <button type="button" data-hist-idx="${idx}" class="btn-open-hist-day bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow-sm transition shrink-0">
                  Xem chi tiết
                </button>
              </div>
            `;
          }).join('');

      const listContainer = document.getElementById('admin-team-hist-list');
      if (listContainer) {
        listContainer.innerHTML = listHtml;
        listContainer.querySelectorAll('.btn-open-hist-day').forEach(btn => {
          btn.addEventListener('click', () => {
            const rep = filtered[parseInt(btn.getAttribute('data-hist-idx'), 10)];
            if (!rep) return;
            this.openAdminViewReportModal(rep, false);
            const backBar = document.createElement('div');
            backBar.className = 'mb-3';
            backBar.innerHTML = `
              <button type="button" class="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition">
                <i class="fa-solid fa-arrow-left"></i> Quay lại danh sách ngày (${teamDisplay})
              </button>
            `;
            backBar.querySelector('button').addEventListener('click', () => {
              this.openAdminTeamHistoryModal(teamName, false);
            });
            this.adminModalReportContent.prepend(backBar);
          });
        });
      }
    };

    this.adminModalReportContent.innerHTML = `
      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold text-slate-600">Lọc theo ngày:</label>
            <input type="date" id="admin-team-hist-date" class="border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-emerald-500">
            <button type="button" id="btn-admin-team-hist-all" class="text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700 px-2.5 py-1 rounded-lg transition">Tất cả (${teamReports.length})</button>
          </div>
        </div>
        <div id="admin-team-hist-list" class="space-y-2.5"></div>
      </div>
    `;

    const dateInp = document.getElementById('admin-team-hist-date');
    const btnAll = document.getElementById('btn-admin-team-hist-all');
    if (dateInp) {
      dateInp.addEventListener('change', (e) => renderList(e.target.value));
    }
    if (btnAll) {
      btnAll.addEventListener('click', () => {
        if (dateInp) dateInp.value = '';
        renderList('');
      });
    }
    renderList('');
  }

  // Mở modal xem chi tiết báo cáo từ Admin
  openAdminViewReportModal(report, pushHistory = true) {
    if (!this.modalAdminViewReport) return;
    this.modalAdminViewReport.classList.remove('hidden');
    if (pushHistory) {
      try {
        history.pushState({ modal: 'admin_report' }, '');
      } catch (e) {}
    }

    const teamDisplay = this.formatTeamDisplayName(report.teamId);
    if (this.adminModalReportTitle) {
      this.adminModalReportTitle.innerHTML = `<i class="fa-solid fa-file-lines text-emerald-400"></i> Báo Cáo Ngày ${report.reportDateVN || report.reportDate} - ${teamDisplay}`;
    }

    if (!this.adminModalReportContent) return;
    const tot = report.totals || { keHoach: 0, hienCo: 0, caoNgay: 0, vang: 0, thieu: 0, choang: 0 };
    const tapping = report.tappingRows || [];
    const other = report.otherTasks || [];

    let tappingRowsHtml = tapping.map(row => {
      const kh = parseInt(row.keHoach, 10) || 0;
      const hc = parseInt(row.hienCo, 10) || 0;
      const cn = parseInt(row.caoNgay, 10) || 0;
      const ch = parseInt(row.choang, 10) || 0;
      const v = cn - hc;
      const t = hc - kh;
      return `
        <tr class="border-b border-slate-200 text-center">
          <td class="p-2 font-bold">${row.to}</td>
          <td class="p-2">${row.phien || 'A'}</td>
          <td class="p-2">${row.nhipDo || 'D3'}</td>
          <td class="p-2">${kh}</td>
          <td class="p-2">${hc}</td>
          <td class="p-2 font-bold text-emerald-700">${cn}</td>
          <td class="p-2 font-bold ${v < 0 ? 'text-rose-600' : ''}">${v}</td>
          <td class="p-2 font-bold ${t < 0 ? 'text-amber-600' : ''}">${t}</td>
          <td class="p-2">${ch}</td>
          <td class="p-2 text-center">${row.ghiChu || ''}</td>
        </tr>
      `;
    }).join('');

    let otherRowsHtml = other.length > 0 ? other.map((t, i) => `
      <tr class="border-b border-slate-200 hover:bg-slate-50 text-center">
        <td class="p-2 text-center">${i + 1}</td>
        <td class="p-2 font-medium text-center">${t.noiDung || ''}</td>
        <td class="p-2 text-center">${t.diaDiem || ''}</td>
        <td class="p-2 text-center">${t.lucLuong || ''}</td>
        <td class="p-2 text-center">
          <button type="button" data-idx="${i}" class="btn-admin-del-task text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition" title="Xóa công việc này">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `).join('') : `<tr><td colspan="5" class="p-3 text-center text-slate-400 italic">Không có công tác khác</td></tr>`;

    this.adminModalReportContent.innerHTML = `
      <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center text-xs">
        <div>Đội: <b class="text-slate-800">${teamDisplay}</b> • Người lập: <b class="text-slate-800">${report.reporter || 'Đội trưởng'}</b></div>
        <div>Đồng bộ: <b>${this.formatDateTimeVN(report.syncedAt || report.updatedAt)}</b></div>
      </div>

      <div>
        <h4 class="font-bold text-xs uppercase text-slate-600 mb-2">1. Bảng Lao Động Cạo Mủ</h4>
        <div class="table-responsive">
          <table class="w-full text-xs text-left border-collapse border border-slate-200">
            <thead class="bg-slate-100 font-bold text-center">
              <tr>
                <th class="p-2 border">Tổ</th>
                <th class="p-2 border">Phiên</th>
                <th class="p-2 border">Nhịp độ cạo</th>
                <th class="p-2 border">Kế hoạch</th>
                <th class="p-2 border">Hiện có</th>
                <th class="p-2 border">Cạo/ngày</th>
                <th class="p-2 border text-rose-600">Vắng</th>
                <th class="p-2 border text-amber-600">Thiếu</th>
                <th class="p-2 border">Số phần cây nhận cạo choàng</th>
                <th class="p-2 border text-center">Ghi chú</th>
              </tr>
            </thead>
            <tbody>${tappingRowsHtml}</tbody>
            <tfoot class="bg-emerald-50 font-bold text-center border-t-2 border-emerald-600">
              <tr>
                <td colspan="3" class="p-2 border text-center">Tổng Cộng</td>
                <td class="p-2 border">${tot.keHoach}</td>
                <td class="p-2 border">${tot.hienCo}</td>
                <td class="p-2 border text-emerald-700">${tot.caoNgay}</td>
                <td class="p-2 border text-rose-600">${tot.vang}</td>
                <td class="p-2 border text-amber-600">${tot.thieu}</td>
                <td class="p-2 border">${tot.choang}</td>
                <td class="p-2 border"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div>
        <h4 class="font-bold text-xs uppercase text-slate-600 mb-2">2. Bảng Công Tác Khác</h4>
        <div class="table-responsive">
          <table class="w-full text-xs text-left border-collapse border border-slate-200">
            <thead class="bg-slate-100 font-bold text-center">
              <tr>
                <th class="p-2 border w-12">STT</th>
                <th class="p-2 border w-1/3">Nội dung công việc</th>
                <th class="p-2 border w-1/3">Địa điểm</th>
                <th class="p-2 border w-1/3">Lực lượng thực hiện</th>
                <th class="p-2 border w-14 text-center">Xóa</th>
              </tr>
            </thead>
            <tbody>${otherRowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    this.adminModalReportContent.querySelectorAll('.btn-admin-del-task').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (!Array.isArray(report.otherTasks) || !report.otherTasks[idx]) return;
        const task = report.otherTasks[idx];
        const label = task.noiDung || `dòng ${idx + 1}`;
        if (!confirm(`Bạn có chắc muốn xóa công việc "${label}" khỏi báo cáo này không?`)) return;

        report.otherTasks.splice(idx, 1);
        if (window.syncManager) {
          await window.syncManager.saveReport(report);
        }
        this.addAuditLog(
          'ADMIN',
          (this.currentUser && this.currentUser.fullName) ? this.currentUser.fullName : 'Admin',
          `Xóa công việc "${label}" trong báo cáo ${teamDisplay} ngày ${report.reportDateVN || report.reportDate}`
        );
        this.openAdminViewReportModal(report, false);
        const dashDate = this.adminDashDateInput ? (this.adminDashDateInput.value || this.currentDate) : this.currentDate;
        this.renderAdminDashboard(dashDate);
        this.showToast(`Đã xóa công việc "${label}"`, 'success');
      });
    });
  }

  closeAdminViewReportModal() {
    if (this.modalAdminViewReport) {
      this.modalAdminViewReport.classList.add('hidden');
      try {
        if (history.state && history.state.modal === 'admin_report') {
          this._ignoreNextPopstate = true;
          history.back();
        }
      } catch (e) {}
    }
  }
}

// Khởi tạo ứng dụng khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
  window.app = new AppController();
});
