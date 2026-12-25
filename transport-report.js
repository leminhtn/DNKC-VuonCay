// transport-report.js - Module Cơ Xưởng Vận Tải: Bảng Theo Dõi Và Sửa Chữa Xe Cày
(function () {
  const STORAGE_KEY = 'dnkc_transport_tractor_v1';
  const FIRESTORE_COLLECTION = 'transport_tractor_repairs';
  const FIRESTORE_DOC = 'v1_main';
  const TEAM_OPTIONS = ['Đội 01', 'Đội 02', 'Đội 03'];

  function normalizeTeamName(team) {
    if (!team) return '';
    const s = String(team).trim();
    if (/^(đội|doi)\s*(sản\s*xuất|san\s*xuat)?\s*0?1$/i.test(s)) return 'Đội 01';
    if (/^(đội|doi)\s*(sản\s*xuất|san\s*xuat)?\s*0?2$/i.test(s)) return 'Đội 02';
    if (/^(đội|doi)\s*(sản\s*xuất|san\s*xuat)?\s*0?3$/i.test(s)) return 'Đội 03';
    if (/^admin$/i.test(s)) return 'Đội 01';
    return s;
  }

  class TransportReportController {
    constructor() {
      this.rows = this.loadRows();
      this.filterTeam = 'ALL';
      this.searchQuery = '';
      this.mountedContainers = new Map();
      this.cloudLoaded = false;

      if (window.syncManager && typeof window.syncManager.subscribe === 'function') {
        window.syncManager.subscribe((type) => {
          if (type === 'firebase_initialized') {
            this.loadFromCloudIfNeeded();
          }
        });
      }
    }

    loadRows() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {}
      return [];
    }

    saveRowsLocal() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.rows));
      } catch (e) {}
    }

    async syncToCloud() {
      this.saveRowsLocal();
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        try {
          await window.syncManager.withTimeout(
            window.syncManager.db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC).set({
              rows: this.rows,
              updatedAt: new Date().toISOString()
            }),
            5000
          );
          return true;
        } catch (e) {
          console.warn('Chưa đồng bộ được Cơ Xưởng Vận Tải lên Server, đã lưu cục bộ:', e);
        }
      }
      return false;
    }

    async loadFromCloudIfNeeded() {
      if (this.cloudLoaded) return;
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        try {
          const doc = await window.syncManager.withTimeout(
            window.syncManager.db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC).get(),
            4000
          );
          this.cloudLoaded = true;
          if (doc && doc.exists) {
            const data = doc.data();
            if (Array.isArray(data.rows)) {
              this.rows = data.rows;
              this.saveRowsLocal();
              this.refreshAllMounted();
            }
          }
        } catch (e) {}
      }
    }

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    getTodayISO() {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    fmtDateVN(isoDate) {
      if (!isoDate) return '';
      const s = String(isoDate).trim();
      const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) return `${m[3]}/${m[2]}/${m[1]}`;
      return s;
    }

    parseImportedDate(val) {
      if (val === undefined || val === null || val === '') return '';
      if (typeof val === 'number' && isFinite(val) && val > 20000) {
        // Excel serial date
        const epoch = new Date(Date.UTC(1899, 11, 30));
        const dt = new Date(epoch.getTime() + Math.round(val) * 86400000);
        if (!isNaN(dt.getTime())) {
          return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
        }
      }
      const s = String(val).trim();
      const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
      if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
      const vn = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      if (vn) return `${vn[3]}-${vn[2].padStart(2, '0')}-${vn[1].padStart(2, '0')}`;
      return '';
    }

    notify(msg, type = 'info') {
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast(msg, type);
      }
    }

    mount(containerId, context = {}) {
      const isAdmin = context.mode === 'admin' || context.team === 'ADMIN';
      const readOnly = !!context.readOnly;
      const canManageAll = !!(isAdmin || context.canManageAll);
      const userTeam = canManageAll ? 'ADMIN' : normalizeTeamName(context.team || 'Đội 02');
      this.mountedContainers.set(containerId, { isAdmin, readOnly, canManageAll, userTeam });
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

    getVisibleRows(isAdmin, userTeam) {
      let list = this.rows.map((r, i) => ({ ...r, _idx: i }));
      if (isAdmin) {
        if (this.filterTeam !== 'ALL') {
          list = list.filter(r => normalizeTeamName(r.team) === this.filterTeam);
        }
      } else {
        list = list.filter(r => normalizeTeamName(r.team) === userTeam || normalizeTeamName(r.ownerTeam) === userTeam);
      }

      const q = (this.searchQuery || '').trim().toLowerCase();
      if (q) {
        list = list.filter(r =>
          String(r.team || '').toLowerCase().includes(q) ||
          String(r.vehicleName || '').toLowerCase().includes(q) ||
          String(r.condition || '').toLowerCase().includes(q) ||
          String(r.spareParts || '').toLowerCase().includes(q) ||
          String(r.note || '').toLowerCase().includes(q) ||
          String(r.date || '').toLowerCase().includes(q) ||
          this.fmtDateVN(r.date).toLowerCase().includes(q) ||
          String(r.exitDate || '').toLowerCase().includes(q) ||
          this.fmtDateVN(r.exitDate).toLowerCase().includes(q)
        );
      }
      return list;
    }

    render(containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const ctx = this.mountedContainers.get(containerId) || { isAdmin: false, readOnly: false, canManageAll: false, userTeam: 'Đội 02' };
      const { isAdmin, readOnly, canManageAll, userTeam } = ctx;
      const showAllTeams = isAdmin || canManageAll;
      const visible = this.getVisibleRows(showAllTeams, userTeam);

      const filterTeamSet = new Set(TEAM_OPTIONS);
      this.rows.forEach(r => {
        const t = normalizeTeamName(r.team);
        if (t) filterTeamSet.add(t);
      });
      const filterTeamOptions = Array.from(filterTeamSet);

      const uniqueVehicles = new Set(
        visible.map(r => String(r.vehicleName || '').trim().toUpperCase()).filter(Boolean)
      );
      let muaMoiCount = 0;
      let xuatKhoCount = 0;
      visible.forEach(r => {
        const n = String(r.note || '').toLowerCase();
        if (n.includes('mua mới') || n.includes('mua moi')) muaMoiCount++;
        if (n.includes('xuất kho') || n.includes('xuat kho')) xuatKhoCount++;
      });

      const datalistId = `transport-note-suggestions-${containerId}`;

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Header & Thanh công cụ -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span class="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white flex items-center justify-center text-base shadow-sm">
                <i class="fa-solid fa-truck-fast"></i>
              </span>
              <div>
                <h2 class="font-extrabold text-slate-800 text-sm sm:text-base uppercase">Cơ Xưởng Vận Tải</h2>
                <p class="text-[11px] text-slate-500 font-medium">Bảng theo dõi và sửa chữa xe cày</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${readOnly ? `
                <span class="bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1">
                  <i class="fa-regular fa-eye"></i> Chỉ xem
                </span>
              ` : ''}
              ${showAllTeams ? `
                <select data-tr-role="filter-team" class="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none">
                  <option value="ALL" ${this.filterTeam === 'ALL' ? 'selected' : ''}>Tất cả các đội</option>
                  ${filterTeamOptions.map(t => `<option value="${this.escapeHtml(t)}" ${this.filterTeam === t ? 'selected' : ''}>${this.escapeHtml(t)}</option>`).join('')}
                </select>
              ` : ''}
              <div class="flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500 focus-within:bg-white">
                <div class="relative flex items-center">
                  <i class="fa-solid fa-magnifying-glass text-slate-400 text-[11px] absolute left-2.5 pointer-events-none"></i>
                  <input type="text" data-tr-role="search" value="${this.escapeHtml(this.searchQuery)}" placeholder="Tìm xe, phụ tùng..."
                    class="pl-7 pr-6 py-1.5 bg-transparent text-xs font-medium text-slate-700 w-36 sm:w-44 outline-none">
                  ${this.searchQuery ? `
                    <button type="button" data-tr-action="clear-search" title="Xóa tìm kiếm"
                      class="absolute right-1.5 text-slate-400 hover:text-rose-500 text-xs px-1">
                      <i class="fa-solid fa-xmark"></i>
                    </button>
                  ` : ''}
                </div>
                <button type="button" data-tr-action="search-btn" title="Tìm kiếm"
                  class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 flex items-center gap-1 transition active:scale-95 shrink-0">
                  <i class="fa-solid fa-magnifying-glass text-[10px]"></i>
                  <span>Tìm</span>
                </button>
              </div>
              ${!readOnly ? `
              <button type="button" data-tr-action="add-row"
                class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-plus"></i> Thêm dòng
              </button>
              <button type="button" data-tr-action="save-all"
                class="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-floppy-disk"></i> Lưu dữ liệu
              </button>
              <input type="file" data-tr-role="import-file" accept=".xlsx,.xls,.csv" class="hidden">
              <button type="button" data-tr-action="import-excel"
                class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-import"></i> Import Excel
              </button>
              ` : ''}
              <button type="button" data-tr-action="export-excel"
                class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-excel"></i> Xuất Excel
              </button>
              <button type="button" data-tr-action="export-image"
                class="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-image"></i> Xuất Ảnh
              </button>
              ${!readOnly ? `
              <button type="button" data-tr-action="clear-all" title="Xóa toàn bộ dữ liệu"
                class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-trash-can"></i> Xóa tất cả
              </button>
              ` : ''}
            </div>
          </div>

          <!-- Thống kê nhanh -->
          <div class="grid grid-cols-3 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Lượt Sửa</div>
              <div class="text-lg font-black text-emerald-700 mt-0.5">${visible.length} <span class="text-xs font-semibold text-slate-500">lượt</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Số Xe Theo Dõi</div>
              <div class="text-lg font-black text-sky-700 mt-0.5">${uniqueVehicles.size} <span class="text-xs font-semibold text-slate-500">xe</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Mua Mới / Xuất Kho</div>
              <div class="text-sm sm:text-base font-black text-amber-700 mt-1">
                <span>${muaMoiCount}</span> <span class="text-[11px] font-semibold text-slate-500">mua</span>
                <span class="text-slate-300 mx-1">/</span>
                <span class="text-teal-700">${xuatKhoCount}</span> <span class="text-[11px] font-semibold text-slate-500">kho</span>
              </div>
            </div>
          </div>

          <!-- Bảng theo dõi & sửa chữa xe cày (Chuẩn 6 cột theo mẫu Excel) -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
            <div style="background-color: #b4e5a2;" class="px-4 py-2.5 text-center border-b border-slate-300">
              <h3 class="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wide">
                BẢNG THEO DÕI VÀ SỬA CHỮA XE CÀY
              </h3>
            </div>

            <div class="sticky-table-wrap">
              <table class="w-full text-xs sm:text-sm border-collapse">
                <thead class="sticky top-0 z-20">
                  <tr style="background-color: #caeefb;" class="text-slate-900 font-bold text-center border-b border-slate-300">
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 w-12">STT</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[115px]">TÊN ĐỘI</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[115px]">TÊN XE</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[200px]">TÌNH TRẠNG</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[200px]">PHỤ TÙNG THAY THẾ</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[140px]">GHI CHÚ</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[135px]">NGÀY NHẬP XƯỞNG</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-r border-b border-slate-300 min-w-[135px]">NGÀY XUẤT XƯỞNG</th>
                    <th style="background-color: #caeefb;" class="p-2.5 border-b border-slate-300 w-12 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible.length === 0 ? `
                    <tr>
                      <td colspan="9" class="p-8 text-center text-slate-400">
                        <i class="fa-solid fa-tractor text-3xl text-slate-300 mb-2 block"></i>
                        <div class="text-xs sm:text-sm font-medium">Chưa có dữ liệu theo dõi sửa chữa xe cày.</div>
                        <div class="text-[11px] mt-1">Bấm <b>Thêm dòng</b> hoặc <b>Import Excel</b> để bắt đầu nhập liệu.</div>
                      </td>
                    </tr>
                  ` : visible.map((r, visIdx) => {
                    const currentTeam = r.team !== undefined ? normalizeTeamName(r.team) : userTeam;
                    return `
                      <tr class="border-b border-slate-200 hover:bg-emerald-50/30 transition" data-tr-row="${r._idx}">
                        <td class="p-1.5 border-r border-slate-200 text-center font-bold text-slate-600">${visIdx + 1}</td>
                        <td class="p-1.5 border-r border-slate-200">
                          <div class="relative flex items-center">
                            <input type="text" data-tr-field="team" data-idx="${r._idx}" value="${this.escapeHtml(currentTeam)}"
                              placeholder="Đội 01, 02, 03..." autocomplete="off"
                              class="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-emerald-400 rounded-md pl-2 pr-7 py-1.5 text-xs sm:text-sm font-bold text-slate-800 outline-none transition">
                            <button type="button" data-tr-team-picker="${r._idx}" title="Chọn nhanh Đội 01, 02, 03"
                              class="absolute right-0 inset-y-0 px-2 text-slate-400 hover:text-emerald-600 flex items-center justify-center cursor-pointer">
                              <i class="fa-solid fa-caret-down text-xs pointer-events-none"></i>
                            </button>
                          </div>
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" data-tr-field="vehicleName" data-idx="${r._idx}" value="${this.escapeHtml(r.vehicleName || '')}"
                            placeholder="VD: MK101"
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs sm:text-sm font-bold text-slate-800 uppercase outline-none transition">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" data-tr-field="condition" data-idx="${r._idx}" value="${this.escapeHtml(r.condition || '')}"
                            placeholder="VD: Hư vỏ trước..."
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs sm:text-sm text-slate-800 outline-none transition">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" data-tr-field="spareParts" data-idx="${r._idx}" value="${this.escapeHtml(r.spareParts || '')}"
                            placeholder="VD: Thay vỏ 11-2-20..."
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs sm:text-sm text-slate-800 outline-none transition">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" list="${datalistId}" data-tr-field="note" data-idx="${r._idx}" value="${this.escapeHtml(r.note || '')}"
                            placeholder="Mua mới / Xuất kho"
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs sm:text-sm font-medium text-slate-700 outline-none transition">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="date" data-tr-field="date" data-idx="${r._idx}" value="${this.escapeHtml(r.date || '')}"
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none transition">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="date" data-tr-field="exitDate" data-idx="${r._idx}" value="${this.escapeHtml(r.exitDate || '')}"
                            class="w-full bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-emerald-400 rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none transition">
                        </td>
                        <td class="p-1.5 text-center">
                          <button type="button" data-tr-delete="${r._idx}" title="Xóa dòng này"
                            class="text-rose-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <datalist id="${datalistId}">
            <option value="Mua mới"></option>
            <option value="Xuất kho"></option>
            <option value="Đang sửa chữa"></option>
            <option value="Đã hoàn thành"></option>
          </datalist>
        </div>
      `;

      this.bindContainerEvents(containerId, ctx);

      if (readOnly) {
        container.querySelectorAll('tbody input, tbody select, [data-tr-team-picker], [data-tr-delete]').forEach(el => {
          el.disabled = true;
          el.classList.add('pointer-events-none', 'opacity-80');
        });
      }
    }

    bindContainerEvents(containerId, ctx) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const { isAdmin, canManageAll, userTeam } = ctx;
      const showAll = !!(isAdmin || canManageAll);

      const filterEl = container.querySelector('[data-tr-role="filter-team"]');
      if (filterEl) {
        filterEl.addEventListener('change', (e) => {
          this.filterTeam = e.target.value;
          this.render(containerId);
        });
      }

      const searchEl = container.querySelector('[data-tr-role="search"]');
      const runSearch = (notifyIfEmpty = false) => {
        if (searchEl) this.searchQuery = searchEl.value;
        this.render(containerId);
        if (notifyIfEmpty) {
          const found = this.getVisibleRows(showAll, userTeam).length;
          if (this.searchQuery.trim()) {
            this.notify(
              found > 0 ? `Tìm thấy ${found} kết quả cho "${this.searchQuery.trim()}"` : `Không tìm thấy kết quả cho "${this.searchQuery.trim()}"`,
              found > 0 ? 'info' : 'warning'
            );
          }
        }
      };
      if (searchEl) {
        searchEl.addEventListener('input', (e) => {
          this.searchQuery = e.target.value;
          const pos = e.target.selectionStart;
          this.render(containerId);
          const nextInput = container.querySelector('[data-tr-role="search"]');
          if (nextInput) {
            nextInput.focus();
            try { nextInput.setSelectionRange(pos, pos); } catch (err) {}
          }
        });
        searchEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            runSearch(true);
          }
        });
      }

      const btnSearch = container.querySelector('[data-tr-action="search-btn"]');
      if (btnSearch) {
        btnSearch.addEventListener('click', () => runSearch(true));
      }

      const btnClearSearch = container.querySelector('[data-tr-action="clear-search"]');
      if (btnClearSearch) {
        btnClearSearch.addEventListener('click', () => {
          this.searchQuery = '';
          this.render(containerId);
        });
      }

      const btnAdd = container.querySelector('[data-tr-action="add-row"]');
      if (btnAdd) {
        btnAdd.addEventListener('click', () => {
          const defaultTeam = showAll
            ? (this.filterTeam !== 'ALL' ? this.filterTeam : 'Đội 01')
            : userTeam;
          this.rows.push({
            id: 'TR_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            team: defaultTeam,
            ownerTeam: showAll ? defaultTeam : userTeam,
            vehicleName: '',
            condition: '',
            spareParts: '',
            note: '',
            date: this.getTodayISO(),
            exitDate: '',
            updatedAt: new Date().toISOString()
          });
          this.saveRowsLocal();
          this.render(containerId);
          const lastIdx = this.rows.length - 1;
          const vehInput = container.querySelector(`[data-tr-field="vehicleName"][data-idx="${lastIdx}"]`);
          if (vehInput) vehInput.focus();
        });
      }

      const btnSave = container.querySelector('[data-tr-action="save-all"]');
      if (btnSave) {
        btnSave.addEventListener('click', async () => {
          const synced = await this.syncToCloud();
          if (window.app && typeof window.app.addAuditLog === 'function') {
            const u = window.app.currentUser;
            const logTeam = u && u.role === 'admin' ? 'ADMIN' : (u ? u.team : userTeam);
            const logUser = u ? u.fullName : userTeam;
            window.app.addAuditLog(logTeam, logUser, `Lưu Bảng Sửa Chữa Xe Cày (${this.rows.length} dòng)`);
          }
          this.notify(
            synced
              ? 'Đã lưu và đồng bộ Bảng Sửa Chữa Xe Cày lên Server!'
              : 'Đã lưu Bảng Sửa Chữa Xe Cày trên máy (sẽ tự đồng bộ khi có mạng).',
            'success'
          );
        });
      }

      const importInput = container.querySelector('[data-tr-role="import-file"]');
      const btnImport = container.querySelector('[data-tr-action="import-excel"]');
      if (btnImport && importInput) {
        btnImport.addEventListener('click', () => importInput.click());
        importInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) {
            this.handleImportExcel(file, containerId, ctx);
          }
          importInput.value = '';
        });
      }

      const btnExportExcel = container.querySelector('[data-tr-action="export-excel"]');
      if (btnExportExcel) {
        btnExportExcel.addEventListener('click', () => this.handleExportExcel(ctx));
      }

      const btnExportImage = container.querySelector('[data-tr-action="export-image"]');
      if (btnExportImage) {
        btnExportImage.addEventListener('click', () => this.handleExportImage(ctx));
      }

      const btnClear = container.querySelector('[data-tr-action="clear-all"]');
      if (btnClear) {
        btnClear.addEventListener('click', async () => {
          const scopeText = showAll && this.filterTeam === 'ALL'
            ? 'toàn bộ dữ liệu Bảng Sửa Chữa Xe Cày'
            : `toàn bộ dữ liệu của ${showAll ? this.filterTeam : userTeam}`;
          if (!confirm(`Bạn có chắc muốn xóa ${scopeText} không?`)) return;

          if (showAll && this.filterTeam === 'ALL') {
            this.rows = [];
          } else {
            const targetTeam = showAll ? this.filterTeam : userTeam;
            this.rows = this.rows.filter(r => normalizeTeamName(r.team) !== targetTeam);
          }
          await this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa dữ liệu thành công', 'info');
        });
      }

      container.querySelectorAll('[data-tr-field]').forEach(el => {
        const handler = (e) => {
          const idx = parseInt(el.getAttribute('data-idx'), 10);
          const field = el.getAttribute('data-tr-field');
          if (!isNaN(idx) && this.rows[idx]) {
            this.rows[idx][field] = e.target.value;
            this.rows[idx].updatedAt = new Date().toISOString();
            this.saveRowsLocal();
          }
        };
        el.addEventListener('input', handler);
        el.addEventListener('change', (e) => {
          handler(e);
          if (el.getAttribute('data-tr-field') === 'note' || el.getAttribute('data-tr-field') === 'vehicleName' || el.getAttribute('data-tr-field') === 'team') {
            this.render(containerId);
          }
        });
        if (el.getAttribute('data-tr-field') === 'team') {
          el.addEventListener('focus', () => {
            const idx = parseInt(el.getAttribute('data-idx'), 10);
            this.openTeamDropdown(el, idx, containerId);
          });
        }
      });

      container.querySelectorAll('[data-tr-team-picker]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.getAttribute('data-tr-team-picker'), 10);
          const inputEl = container.querySelector(`[data-tr-field="team"][data-idx="${idx}"]`);
          if (inputEl) {
            this.openTeamDropdown(inputEl, idx, containerId);
          }
        });
      });

      container.querySelectorAll('[data-tr-delete]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const idx = parseInt(btn.getAttribute('data-tr-delete'), 10);
          if (isNaN(idx) || !this.rows[idx]) return;
          if (!confirm('Xóa dòng theo dõi sửa chữa này?')) return;
          this.rows.splice(idx, 1);
          await this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa dòng', 'info');
        });
      });
    }

    closeTeamDropdown() {
      const existing = document.getElementById('tr-floating-team-dropdown');
      if (existing) existing.remove();
      if (this._teamDropdownOutsideHandler) {
        document.removeEventListener('mousedown', this._teamDropdownOutsideHandler);
        this._teamDropdownOutsideHandler = null;
      }
    }

    openTeamDropdown(inputEl, rowIdx, containerId) {
      this.closeTeamDropdown();
      const rect = inputEl.getBoundingClientRect();
      const currentVal = normalizeTeamName(inputEl.value);

      const menu = document.createElement('div');
      menu.id = 'tr-floating-team-dropdown';
      menu.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom + 4}px;min-width:${Math.max(rect.width, 150)}px;z-index:9999;`;
      menu.className = 'bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 overflow-hidden text-xs';

      TEAM_OPTIONS.forEach(opt => {
        const isSelected = currentVal === opt;
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `w-full text-left px-3 py-2 font-bold flex items-center justify-between gap-2 transition ${
          isSelected ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700 hover:bg-slate-50'
        }`;
        item.innerHTML = `<span>${this.escapeHtml(opt)}</span>${isSelected ? '<i class="fa-solid fa-check text-emerald-600 text-[11px]"></i>' : ''}`;
        item.addEventListener('mousedown', (e) => {
          e.preventDefault();
          if (this.rows[rowIdx]) {
            this.rows[rowIdx].team = opt;
            this.rows[rowIdx].updatedAt = new Date().toISOString();
            this.saveRowsLocal();
          }
          this.closeTeamDropdown();
          this.render(containerId);
        });
        menu.appendChild(item);
      });

      const hint = document.createElement('div');
      hint.className = 'px-3 py-1.5 border-t border-slate-100 text-[10px] text-slate-400 italic';
      hint.textContent = 'Hoặc gõ trực tiếp tên đội khác';
      menu.appendChild(hint);

      document.body.appendChild(menu);

      // Đảm bảo menu không bị tràn mép dưới màn hình
      const mRect = menu.getBoundingClientRect();
      if (mRect.bottom > window.innerHeight - 8) {
        menu.style.top = `${Math.max(8, rect.top - mRect.height - 4)}px`;
      }

      this._teamDropdownOutsideHandler = (e) => {
        if (!menu.contains(e.target) && e.target !== inputEl) {
          this.closeTeamDropdown();
        }
      };
      setTimeout(() => {
        document.addEventListener('mousedown', this._teamDropdownOutsideHandler);
      }, 0);
    }

    handleImportExcel(file, containerId, ctx) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện đọc Excel (SheetJS) chưa sẵn sàng', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

          // Tìm hàng tiêu đề (chứa TÊN XE hoặc TÌNH TRẠNG)
          let headerIdx = -1;
          for (let i = 0; i < Math.min(matrix.length, 10); i++) {
            const joined = matrix[i].map(c => String(c || '').toUpperCase()).join(' | ');
            if (joined.includes('TÊN XE') || joined.includes('TEN XE') || joined.includes('TÌNH TRẠNG')) {
              headerIdx = i;
              break;
            }
          }

          const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;
          let imported = 0;
          const { isAdmin, canManageAll, userTeam } = ctx;
          const showAll = !!(isAdmin || canManageAll);

          for (let i = startRow; i < matrix.length; i++) {
            const row = matrix[i];
            if (!Array.isArray(row)) continue;
            const firstColText = String(row[0] ?? '').trim().toLowerCase();
            if (firstColText.startsWith('tổng') || firstColText.startsWith('cộng') || firstColText.startsWith('chưa có')) continue;
            const colTeam = String(row[1] ?? '').trim();
            const colVehicle = String(row[2] ?? '').trim();
            const colCondition = String(row[3] ?? '').trim();
            const colSpareParts = String(row[4] ?? '').trim();
            const colNote = String(row[5] ?? '').trim();
            const colDate = this.parseImportedDate(row[6]);
            const colExitDate = this.parseImportedDate(row[7]);

            if (!colVehicle && !colCondition && !colSpareParts) continue;

            const resolvedTeam = showAll
              ? normalizeTeamName(colTeam || 'Đội 01')
              : (colTeam ? normalizeTeamName(colTeam) : userTeam);

            this.rows.push({
              id: 'TR_' + Date.now() + '_' + i,
              team: resolvedTeam,
              ownerTeam: showAll ? resolvedTeam : userTeam,
              vehicleName: colVehicle,
              condition: colCondition,
              spareParts: colSpareParts,
              note: colNote,
              date: colDate,
              exitDate: colExitDate,
              updatedAt: new Date().toISOString()
            });
            imported++;
          }

          if (imported === 0) {
            this.notify('Không tìm thấy dòng dữ liệu hợp lệ trong file Excel', 'warning');
            return;
          }

          await this.syncToCloud();
          this.refreshAllMounted();
          this.notify(`Đã import thành công ${imported} dòng từ file Excel!`, 'success');
        } catch (err) {
          console.error('Lỗi import Excel Cơ Xưởng Vận Tải:', err);
          this.notify('Không thể đọc file Excel. Vui lòng kiểm tra lại định dạng file.', 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    }

    async handleExportExcel(ctx) {
      const visible = this.getVisibleRows(!!(ctx.isAdmin || ctx.canManageAll), ctx.userTeam);
      const today = new Date().toISOString().slice(0, 10);
      const fileName = `Bang_Theo_Doi_Sua_Chua_Xe_Cay_${today}.xlsx`;

      if (typeof ExcelJS !== 'undefined') {
        try {
          const wb = new ExcelJS.Workbook();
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
              italic: !!opts.italic
            };
            cell.alignment = {
              horizontal: opts.align || 'center',
              vertical: opts.valign || 'middle',
              wrapText: opts.wrap !== undefined ? opts.wrap : false
            };
            if (opts.fill) cell.fill = makeFill(opts.fill);
            return cell;
          };

          const ws = wb.addWorksheet('SuaChuaXeCay');
          const widths = [8, 15, 16, 30, 28, 22, 18, 18];
          widths.forEach((w, idx) => { ws.getColumn(idx + 1).width = w; });

          // Phần tiêu đề (KHÔNG đóng khung)
          ws.mergeCells(1, 1, 1, 4);
          setCell(ws, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          ws.mergeCells(2, 1, 2, 4);
          setCell(ws, 2, 1, 'CƠ XƯỞNG VẬN TẢI', { bold: true, align: 'left' });
          ws.mergeCells(1, 5, 1, 8);
          setCell(ws, 1, 5, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          ws.mergeCells(2, 5, 2, 8);
          setCell(ws, 2, 5, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });

          ws.mergeCells(4, 1, 4, 8);
          setCell(ws, 4, 1, 'BẢNG THEO DÕI VÀ SỬA CHỮA XE CÀY', { bold: true, size: 14, align: 'center' });
          ws.getRow(4).height = 24;

          // Bảng dữ liệu (ĐÓNG KHUNG & TÔ MÀU NỀN)
          const tStart = 6;
          const headers = ['STT', 'TÊN ĐỘI', 'TÊN XE', 'TÌNH TRẠNG', 'PHỤ TÙNG THAY THẾ', 'GHI CHÚ', 'NGÀY NHẬP XƯỞNG', 'NGÀY XUẤT XƯỞNG'];
          headers.forEach((h, idx) => {
            setCell(ws, tStart, idx + 1, h, { bold: true, fill: 'FFF1F5F9', wrap: true });
          });
          ws.getRow(tStart).height = 24;

          let curRow = tStart + 1;
          if (visible.length === 0) {
            ws.mergeCells(curRow, 1, curRow, 8);
            setCell(ws, curRow, 1, 'Chưa có dữ liệu theo dõi sửa chữa xe cày', { italic: true });
            ws.getRow(curRow).height = 20;
            curRow++;
          } else {
            visible.forEach((r, idx) => {
              setCell(ws, curRow, 1, idx + 1, { bold: true });
              setCell(ws, curRow, 2, normalizeTeamName(r.team || ''));
              setCell(ws, curRow, 3, r.vehicleName || '', { bold: true, fill: 'FFF0F9FF' });
              setCell(ws, curRow, 4, r.condition || '', { align: 'left', wrap: true });
              setCell(ws, curRow, 5, r.spareParts || '', { align: 'left', wrap: true });
              setCell(ws, curRow, 6, r.note || '', { align: 'left', wrap: true });
              setCell(ws, curRow, 7, this.fmtDateVN(r.date || ''));
              setCell(ws, curRow, 8, this.fmtDateVN(r.exitDate || ''));
              ws.getRow(curRow).height = 20;
              curRow++;
            });
          }

          ws.mergeCells(curRow, 1, curRow, 6);
          setCell(ws, curRow, 1, 'Tổng cộng', { bold: true, fill: 'FFECFDF5' });
          ws.mergeCells(curRow, 7, curRow, 8);
          setCell(ws, curRow, 7, `${visible.length} lượt xe`, { bold: true, fill: 'FFECFDF5' });
          ws.getRow(curRow).height = 21;

          applyTableBorders(ws, tStart, curRow, 1, 8);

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
          this.notify('Đã xuất file Excel thành công!', 'success');
          return;
        } catch (err) {
          console.error('Lỗi xuất Excel CXVT với ExcelJS, chuyển sang SheetJS:', err);
        }
      }

      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện xuất Excel (SheetJS) chưa sẵn sàng', 'error');
        return;
      }
      const aoa = [
        ['BẢNG THEO DÕI VÀ SỬA CHỮA XE CÀY', '', '', '', '', '', '', ''],
        ['STT', 'TÊN ĐỘI', 'TÊN XE', 'TÌNH TRẠNG', 'PHỤ TÙNG THAY THẾ', 'GHI CHÚ', 'NGÀY NHẬP XƯỞNG', 'NGÀY XUẤT XƯỞNG']
      ];
      visible.forEach((r, idx) => {
        aoa.push([
          idx + 1,
          normalizeTeamName(r.team || ''),
          r.vehicleName || '',
          r.condition || '',
          r.spareParts || '',
          r.note || '',
          this.fmtDateVN(r.date || ''),
          this.fmtDateVN(r.exitDate || '')
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];
      ws['!cols'] = [
        { wch: 6 },
        { wch: 14 },
        { wch: 14 },
        { wch: 30 },
        { wch: 28 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 }
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'SuaChuaXeCay');
      XLSX.writeFile(wb, fileName);
      this.notify('Đã xuất file Excel thành công!', 'success');
    }

    async handleExportImage(ctx) {
      if (typeof html2canvas === 'undefined') {
        this.notify('Thư viện xuất ảnh chưa sẵn sàng', 'error');
        return;
      }
      const visible = this.getVisibleRows(!!(ctx.isAdmin || ctx.canManageAll), ctx.userTeam);
      const todayVN = new Date().toLocaleDateString('vi-VN');

      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'position:fixed;left:-99999px;top:0;width:1240px;background:#ffffff;padding:24px;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;';
      wrapper.innerHTML = `
        <div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-end;">
          <div style="font-size:12px;font-weight:700;color:#047857;text-transform:uppercase;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE — CƠ XƯỞNG VẬN TẢI</div>
          <div style="font-size:11px;color:#64748b;">Ngày xuất: ${todayVN}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #475569;">
          <thead>
            <tr>
              <th colspan="8" style="background:#b4e5a2;color:#0f172a;font-size:16px;font-weight:800;padding:10px;border:1px solid #475569;text-align:center;">
                BẢNG THEO DÕI VÀ SỬA CHỮA XE CÀY
              </th>
            </tr>
            <tr style="background:#caeefb;color:#0f172a;font-weight:700;text-align:center;">
              <th style="padding:8px;border:1px solid #475569;width:48px;">STT</th>
              <th style="padding:8px;border:1px solid #475569;width:96px;">TÊN ĐỘI</th>
              <th style="padding:8px;border:1px solid #475569;width:96px;">TÊN XE</th>
              <th style="padding:8px;border:1px solid #475569;">TÌNH TRẠNG</th>
              <th style="padding:8px;border:1px solid #475569;">PHỤ TÙNG THAY THẾ</th>
              <th style="padding:8px;border:1px solid #475569;width:120px;">GHI CHÚ</th>
              <th style="padding:8px;border:1px solid #475569;width:130px;">NGÀY NHẬP XƯỞNG</th>
              <th style="padding:8px;border:1px solid #475569;width:130px;">NGÀY XUẤT XƯỞNG</th>
            </tr>
          </thead>
          <tbody>
            ${visible.length === 0 ? `
              <tr>
                <td colspan="8" style="padding:18px;text-align:center;color:#64748b;border:1px solid #94a3b8;">Chưa có dữ liệu</td>
              </tr>
            ` : visible.map((r, i) => `
              <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;">${i + 1}</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;">${this.escapeHtml(normalizeTeamName(r.team || ''))}</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;">${this.escapeHtml(r.vehicleName || '')}</td>
                <td style="padding:8px;border:1px solid #94a3b8;">${this.escapeHtml(r.condition || '')}</td>
                <td style="padding:8px;border:1px solid #94a3b8;">${this.escapeHtml(r.spareParts || '')}</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;">${this.escapeHtml(r.note || '')}</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:600;">${this.escapeHtml(this.fmtDateVN(r.date || ''))}</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:600;">${this.escapeHtml(this.fmtDateVN(r.exitDate || ''))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
      document.body.appendChild(wrapper);

      try {
        const modal = document.getElementById('modal-image-preview');
        const imgEl = document.getElementById('image-preview-element');
        const spinner = document.getElementById('image-loading-spinner');
        const dl = document.getElementById('btn-download-image-file');

        if (modal) modal.classList.remove('hidden');
        if (spinner) spinner.classList.remove('hidden');
        if (imgEl) imgEl.classList.add('hidden');

        const canvas = await html2canvas(wrapper, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false
        });
        const dataUrl = canvas.toDataURL('image/png');
        const today = new Date().toISOString().slice(0, 10);
        const fileName = `CoXuongVanTai_SuaChuaXeCay_${today}.png`;

        if (window.app) {
          window.app.currentCanvas = canvas;
        }
        if (imgEl) {
          imgEl.src = dataUrl;
          imgEl.classList.remove('hidden');
        }
        if (spinner) spinner.classList.add('hidden');
        if (dl) {
          dl.href = dataUrl;
          dl.download = fileName;
        }
        if (window.app && typeof window.app.resetImagePreviewZoom === 'function') {
          window.app.resetImagePreviewZoom();
        }
        try {
          history.pushState({ modal: 'image' }, '');
        } catch (err) {}
      } catch (e) {
        console.error('Lỗi xuất ảnh Cơ Xưởng Vận Tải:', e);
        this.notify('Không thể xuất ảnh báo cáo', 'error');
      } finally {
        document.body.removeChild(wrapper);
      }
    }
  }

  window.TransportReportManager = new TransportReportController();
})();
