// firebase-config.js
// Quản lý cấu hình Firebase và tầng đồng bộ Offline-First

// Cấu hình dự án Firebase BC-HangNgay-DNKC
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAH9jRXMc_oipHKBDh6z2aDyRvgKLT39RA",
  authDomain: "bc-hangngay-dnkc.firebaseapp.com",
  projectId: "bc-hangngay-dnkc",
  storageBucket: "bc-hangngay-dnkc.firebasestorage.app",
  messagingSenderId: "694903804661",
  appId: "1:694903804661:web:6af3141cb9b2da41e6abbc",
  measurementId: "G-K3EKX8GKRD"
};

class FirebaseSyncManager {
  constructor() {
    this.app = null;
    this.db = null;
    this.auth = null;
    this.isInitialized = false;
    this.isOnline = navigator.onLine;
    this.listeners = [];
    this.syncQueueKey = 'dnkc_offline_sync_queue';
    this.reportsKey = 'dnkc_local_reports';
    this.userKey = 'dnkc_auth_user';

    this.initNetworkListeners();
    this.loadSavedConfigAndInit();
  }

  // Lắng nghe trạng thái mạng
  initNetworkListeners() {
    window.addEventListener('online', () => {
      console.log('📡 Đã có kết nối mạng internet/4G!');
      this.isOnline = true;
      this.notifyListeners('network_change', { online: true });
      this.syncPendingData();
    });

    window.addEventListener('offline', () => {
      console.log('📴 Mất kết nối internet/4G. Chuyển sang chế độ Offline.');
      this.isOnline = false;
      this.notifyListeners('network_change', { online: false });
    });
  }

  // Đăng ký nhận thông báo trạng thái
  subscribe(callback) {
    this.listeners.push(callback);
    // Gửi ngay trạng thái hiện tại
    callback('network_change', { online: this.isOnline });
    callback('queue_change', { pendingCount: this.getPendingQueue().length });
  }

  notifyListeners(type, data) {
    this.listeners.forEach(cb => {
      try { cb(type, data); } catch (e) { console.error(e); }
    });
  }

  // Tải cấu hình Firebase từ localStorage hoặc mặc định
  getConfig() {
    try {
      const saved = localStorage.getItem('dnkc_firebase_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Lỗi đọc config Firebase từ localStorage', e);
    }
    return DEFAULT_FIREBASE_CONFIG;
  }

  saveConfig(newConfig) {
    localStorage.setItem('dnkc_firebase_config', JSON.stringify(newConfig));
    return this.initFirebase(newConfig);
  }

  async loadSavedConfigAndInit() {
    const config = this.getConfig();
    if (config && config.apiKey && config.projectId) {
      await this.initFirebase(config);
    } else {
      console.log('Chưa cấu hình Firebase Project. Ứng dụng sẽ hoạt động ở chế độ Local Offline.');
    }
  }

  // Khởi tạo Firebase SDK
  async initFirebase(config) {
    if (!config || !config.apiKey || !config.projectId) {
      this.isInitialized = false;
      return false;
    }

    try {
      if (window.firebase) {
        // Nếu đã có app cũ, xóa hoặc tái sử dụng
        if (window.firebase.apps && window.firebase.apps.length > 0) {
          this.app = window.firebase.apps[0];
        } else {
          this.app = window.firebase.initializeApp(config);
        }
        this.db = window.firebase.firestore();
        this.auth = window.firebase.auth();

        // Kích hoạt persistence cho Firestore
        try {
          await this.db.enablePersistence({ synchronizeTabs: true });
          console.log('Firestore offline persistence đã kích hoạt thành công!');
        } catch (err) {
          if (err.code === 'failed-precondition') {
            console.warn('Persistence failed: Multiple tabs open');
          } else if (err.code === 'unimplemented') {
            console.warn('Browser does not support persistence');
          }
        }

        this.isInitialized = true;
        console.log('Firebase đã khởi tạo kết nối thành công!');
        this.notifyListeners('firebase_initialized', { db: this.db });
        // Đồng bộ các báo cáo đang chờ
        if (this.isOnline) {
          this.syncPendingData();
        }
        return true;
      }
    } catch (err) {
      console.error('Lỗi khởi tạo Firebase:', err);
      this.isInitialized = false;
      return false;
    }
    return false;
  }

  // Quản lý hàng đợi đồng bộ Offline (Queue)
  getPendingQueue() {
    try {
      const q = localStorage.getItem(this.syncQueueKey);
      return q ? JSON.parse(q) : [];
    } catch (e) {
      return [];
    }
  }

  savePendingQueue(queue) {
    localStorage.setItem(this.syncQueueKey, JSON.stringify(queue));
    this.notifyListeners('queue_change', { pendingCount: queue.length });
  }

  // Xóa một báo cáo cục bộ
  deleteLocalReport(id) {
    let reports = this.getLocalReports().filter(r => r.id !== id);
    localStorage.setItem(this.reportsKey, JSON.stringify(reports));
    let queue = this.getPendingQueue().filter(r => r.id !== id);
    this.savePendingQueue(queue);
    this.notifyListeners({ type: 'report_deleted', id });
  }

  // Xóa toàn bộ báo cáo lưu trữ cục bộ
  clearAllLocalReports() {
    localStorage.removeItem(this.reportsKey);
    localStorage.removeItem(this.syncQueueKey);
    this.notifyListeners({ type: 'all_reports_cleared' });
  }

  // Lưu báo cáo: Luôn lưu vào LocalStorage/IndexedDB trước, sau đó nếu có mạng thì đẩy lên Firebase
  async saveReport(reportData) {
    // 1. Lưu vào danh sách cục bộ trên thiết bị
    const reports = this.getLocalReports();
    const existingIndex = reports.findIndex(r => r.id === reportData.id || (r.reportDate === reportData.reportDate && r.teamId === reportData.teamId));

    reportData.updatedAt = new Date().toISOString();
    if (existingIndex >= 0) {
      reportData.id = reports[existingIndex].id;
      reports[existingIndex] = reportData;
    } else {
      if (!reportData.id) reportData.id = 'REP_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      reports.unshift(reportData);
    }
    localStorage.setItem(this.reportsKey, JSON.stringify(reports));

    // 2. Thêm vào hàng đợi đồng bộ
    const queue = this.getPendingQueue();
    const qIndex = queue.findIndex(item => item.id === reportData.id);
    if (qIndex >= 0) {
      queue[qIndex] = reportData;
    } else {
      queue.push(reportData);
    }
    this.savePendingQueue(queue);

    // 3. Nếu đang Online và có Firebase, thực hiện đồng bộ ngay
    if (this.isOnline && this.isInitialized && this.db) {
      await this.syncPendingData();
    }

    return reportData;
  }

  // Helper chống treo khi mạng chập chờn / mất internet thực tế
  withTimeout(promise, ms = 4000) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Network timeout')), ms))
    ]);
  }

  // Tự động đẩy hàng đợi lên Firebase Firestore
  async syncPendingData() {
    const queue = this.getPendingQueue();
    if (queue.length === 0) return;

    if (!this.isOnline) {
      console.log('Thiết bị đang offline, bảo lưu hàng đợi đồng bộ.');
      return;
    }

    // Nếu chưa khởi tạo xong Firebase, tự động kết nối ngay lập tức
    if (!this.isInitialized || !this.db) {
      await this.loadSavedConfigAndInit();
    }

    if (!this.isInitialized || !this.db) {
      console.log('Firebase chưa sẵn sàng, dữ liệu an toàn trong bộ nhớ máy.');
      return;
    }

    this.notifyListeners('sync_status', { status: 'syncing', count: queue.length });

    const failedItems = [];
    let syncedCount = 0;

    for (const report of queue) {
      try {
        const nowIso = new Date().toISOString();
        await this.withTimeout(
          this.db.collection('daily_reports').doc(report.id).set({
            ...report,
            syncedAt: window.firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true }),
          5000
        );

        // Cập nhật trạng thái synced trong local kèm thời gian đồng bộ
        this.markReportSynced(report.id, nowIso);
        syncedCount++;
        console.log(`Đã đồng bộ báo cáo ngày ${report.reportDate} lên Firebase Firestore!`);
      } catch (err) {
        console.error(`Lỗi đồng bộ báo cáo ${report.id}:`, err);
        failedItems.push(report);
      }
    }

    this.savePendingQueue(failedItems);
    this.notifyListeners('sync_status', { 
      status: failedItems.length === 0 ? 'completed' : 'partial', 
      syncedCount,
      failedCount: failedItems.length 
    });
  }

  // Lấy danh sách báo cáo cục bộ
  getLocalReports() {
    try {
      const data = localStorage.getItem(this.reportsKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  markReportSynced(reportId, syncedAt) {
    const reports = this.getLocalReports();
    const rep = reports.find(r => r.id === reportId);
    if (rep) {
      rep.synced = true;
      rep.syncedAt = syncedAt || new Date().toISOString();
      localStorage.setItem(this.reportsKey, JSON.stringify(reports));
    }
  }

  // Tải báo cáo từ Firestore về local nếu có mạng (không đòi hỏi Composite Index)
  async fetchReportsFromFirestore(teamId) {
    if (!this.isOnline) {
      return this.getLocalReports();
    }
    if (!this.isInitialized || !this.db) {
      await this.loadSavedConfigAndInit();
    }
    if (!this.isInitialized || !this.db) {
      return this.getLocalReports();
    }

    try {
      // Truy vấn đơn giản tránh lỗi composite index của Firestore (có timeout chống treo offline)
      const snapshot = await this.withTimeout(
        this.db.collection('daily_reports').limit(100).get(),
        4500
      );
      const serverReports = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        data.id = doc.id;
        data.synced = true;
        if (data.syncedAt && typeof data.syncedAt.toDate === 'function') {
          data.syncedAt = data.syncedAt.toDate().toISOString();
        }
        if (!teamId || data.teamId === teamId) {
          serverReports.push(data);
        }
      });

      // Hợp nhất với local
      const localReports = this.getLocalReports();
      const mergedMap = new Map();
      
      // Server data trước
      serverReports.forEach(r => mergedMap.set(r.id, r));
      // Local data đè lên nếu bản ghi local chưa đồng bộ
      localReports.forEach(r => {
        if (!r.synced || !mergedMap.has(r.id)) {
          mergedMap.set(r.id, r);
        }
      });

      const merged = Array.from(mergedMap.values()).sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
      localStorage.setItem(this.reportsKey, JSON.stringify(merged));
      return merged;
    } catch (err) {
      console.warn('Lỗi lấy báo cáo từ Firestore, dùng dữ liệu local:', err);
      return this.getLocalReports();
    }
  }
}

// Export singleton instance
window.syncManager = new FirebaseSyncManager();
