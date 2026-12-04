// cassava-report.js - Module Thu Hoạch Mì 2026 (Hạng Mục Khác)
(function () {
  const STORAGE_KEY = 'dnkc_cassava_2026_v1';
  const TEAMS = ['Đội 01', 'Đội 02', 'Đội 03'];

  function formatTeamLabel(team) {
    if (!team) return '';
    return String(team).replace(/^Đội\s+/i, 'Đội sản xuất ');
  }

  class CassavaReportController {
    constructor() {
      this.needsCloudClear = !localStorage.getItem('dnkc_cassava_clear_draft_v2');
      if (this.needsCloudClear) {
        localStorage.removeItem(STORAGE_KEY);
      }
      this.rows = this.loadRows();
      this.filterTeam = 'ALL';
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
            window.syncManager.db.collection('cassava_harvest_2026').doc('main').set({
              rows: this.rows,
              updatedAt: new Date().toISOString()
            }),
            5000
          );
        } catch (e) {
          console.warn('Chưa đồng bộ được Thu Hoạch Mì lên Firebase, đã lưu cục bộ:', e);
        }
      }
    }

    async loadFromCloudIfNeeded() {
      if (this.cloudLoaded && !this.needsCloudClear) return;
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        try {
          if (this.needsCloudClear) {
            this.rows = [];
            this.saveRowsLocal();
            await window.syncManager.withTimeout(
              window.syncManager.db.collection('cassava_harvest_2026').doc('main').set({
                rows: [],
                updatedAt: new Date().toISOString()
              }),
              4000
            );
            this.needsCloudClear = false;
            localStorage.setItem('dnkc_cassava_clear_draft_v2', '1');
            this.cloudLoaded = true;
            this.refreshAllMounted();
            return;
          }
          const doc = await window.syncManager.withTimeout(
            window.syncManager.db.collection('cassava_harvest_2026').doc('main').get(),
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

    calcYield(dienTich, sanLuong) {
      const area = parseFloat(dienTich) || 0;
      const qty = parseFloat(sanLuong) || 0;
      if (area <= 0) return 0; // IFERROR(F/E, 0)
      return qty / area;
    }

    fmtNum(val, decimals = 2) {
      const n = parseFloat(val);
      if (!isFinite(n) || n === 0) return '-';
      return n.toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
      });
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

    mount(containerId, context = {}) {
      const isAdmin = context.mode === 'admin' || context.team === 'ADMIN';
      const userTeam = isAdmin ? 'ADMIN' : (context.team || 'Đội 02');
      this.mountedContainers.set(containerId, { isAdmin, userTeam });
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
      if (isAdmin) {
        if (this.filterTeam === 'ALL') return this.rows.map((r, i) => ({ ...r, _idx: i }));
        return this.rows
          .map((r, i) => ({ ...r, _idx: i }))
          .filter(r => r.team === this.filterTeam);
      }
      return this.rows
        .map((r, i) => ({ ...r, _idx: i }))
        .filter(r => r.team === userTeam);
    }

    render(containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const ctx = this.mountedContainers.get(containerId) || { isAdmin: false, userTeam: 'Đội 02' };
      const { isAdmin, userTeam } = ctx;
      const visible = this.getVisibleRows(isAdmin, userTeam);

      let totalArea = 0;
      let totalQty = 0;
      visible.forEach(r => {
        totalArea += parseFloat(r.dienTich) || 0;
        totalQty += parseFloat(r.sanLuong) || 0;
      });
      const avgYield = this.calcYield(totalArea, totalQty);

      const defaultTeamForNew = isAdmin ? (this.filterTeam !== 'ALL' ? this.filterTeam : 'Đội 01') : userTeam;

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Header -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-base">
                <i class="fa-solid fa-seedling"></i>
              </span>
              <div>
                <h2 class="font-bold text-slate-800 text-sm sm:text-base uppercase">Thu Hoạch Mì 2026</h2>
                <p class="text-[11px] text-slate-500">Năng suất (kg/ha) = Sản lượng / Diện tích (tự động xử lý chia 0)</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${isAdmin ? `
                <select data-cassava-role="filter-team" class="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none">
                  <option value="ALL" ${this.filterTeam === 'ALL' ? 'selected' : ''}>Tất cả các đội</option>
                  ${TEAMS.map(t => `<option value="${t}" ${this.filterTeam === t ? 'selected' : ''}>${formatTeamLabel(t)}</option>`).join('')}
                </select>
              ` : ''}
              <button type="button" data-cassava-action="add-row"
                class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-plus"></i> Thêm dòng
              </button>
              <input type="file" data-cassava-role="import-file" accept=".xlsx,.xls,.csv" class="hidden">
              <button type="button" data-cassava-action="import-excel"
                class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-import"></i> Import Excel
              </button>
              <button type="button" data-cassava-action="download-template" title="Tải file Excel mẫu để nhập nhanh"
                class="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold px-2.5 py-2 rounded-lg flex items-center gap-1 transition">
                <i class="fa-solid fa-file-arrow-down"></i> File mẫu
              </button>
              <button type="button" data-cassava-action="export-excel"
                class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-excel"></i> Export Excel
              </button>
              <button type="button" data-cassava-action="export-image"
                class="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-image"></i> Xuất Ảnh
              </button>
              <button type="button" data-cassava-action="clear-all" title="Xóa toàn bộ dữ liệu Thu Hoạch Mì"
                class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-trash-can"></i> Xóa tất cả
              </button>
            </div>
          </div>

          <!-- Thống kê nhanh -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Diện Tích</div>
              <div class="text-lg font-black text-emerald-700 mt-0.5">${this.fmtNum(totalArea)} <span class="text-xs font-semibold text-slate-500">ha</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Sản Lượng</div>
              <div class="text-lg font-black text-amber-700 mt-0.5">${this.fmtNum(totalQty)} <span class="text-xs font-semibold text-slate-500">kg</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Năng Suất Bình Quân</div>
              <div class="text-lg font-black text-sky-700 mt-0.5">${this.fmtNum(avgYield)} <span class="text-xs font-semibold text-slate-500">kg/ha</span></div>
            </div>
          </div>

          <!-- Bảng nhập liệu Thu Hoạch Mì 2026 -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr style="background-color: #b7e1a1;" class="text-red-600 font-bold text-center border-b border-slate-400">
                    <th class="p-2.5 border-r border-slate-400 min-w-[130px]">Tên Đội</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[80px]">Lô</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[85px]">Thửa số</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[100px]">Diện tích<br>(ha)</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[110px]">Sản lượng<br>(kg)</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[120px]">Ngày thực hiện</th>
                    <th class="p-2.5 border-r border-slate-400 min-w-[110px]">Năng suất<br>(kg/ha)</th>
                    <th class="p-2.5 w-12">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible.length === 0 ? `
                    <tr>
                      <td colspan="8" class="p-8 text-center text-slate-400 italic">
                        Chưa có dữ liệu Thu Hoạch Mì 2026. Bấm <b>"+ Thêm dòng"</b> để bắt đầu nhập liệu.
                      </td>
                    </tr>
                  ` : visible.map(row => {
                    const yld = this.calcYield(row.dienTich, row.sanLuong);
                    return `
                      <tr class="border-b border-slate-200 hover:bg-slate-50 text-center">
                        <td class="p-1.5 border-r border-slate-200">
                          ${isAdmin ? `
                            <select data-cassava-idx="${row._idx}" data-cassava-field="team"
                              class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded font-semibold text-slate-800 outline-none focus:border-emerald-500">
                              ${TEAMS.map(t => `<option value="${t}" ${row.team === t ? 'selected' : ''}>${formatTeamLabel(t)}</option>`).join('')}
                            </select>
                          ` : `<span class="font-bold text-slate-700">${this.escapeHtml(formatTeamLabel(row.team))}</span>`}
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.lo || '')}" placeholder="Lô"
                            data-cassava-idx="${row._idx}" data-cassava-field="lo"
                            class="w-full text-center px-2 py-1.5 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.thuaSo || '')}" placeholder="Thửa"
                            data-cassava-idx="${row._idx}" data-cassava-field="thuaSo"
                            class="w-full text-center px-2 py-1.5 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="number" step="0.01" min="0" value="${row.dienTich ?? ''}" placeholder="0"
                            data-cassava-idx="${row._idx}" data-cassava-field="dienTich"
                            class="w-full text-center px-2 py-1.5 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="number" step="0.01" min="0" value="${row.sanLuong ?? ''}" placeholder="0"
                            data-cassava-idx="${row._idx}" data-cassava-field="sanLuong"
                            class="w-full text-center px-2 py-1.5 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5 border-r border-slate-200">
                          <input type="date" value="${this.escapeHtml(row.ngayThucHien || '')}"
                            data-cassava-idx="${row._idx}" data-cassava-field="ngayThucHien"
                            class="w-full text-center px-1.5 py-1.5 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5 border-r border-slate-200 font-bold text-sky-800 bg-sky-50/40" data-cassava-yield="${row._idx}">
                          ${this.fmtNum(yld)}
                        </td>
                        <td class="p-1.5">
                          <button type="button" data-cassava-del="${row._idx}" class="text-rose-500 hover:text-rose-700 p-1.5" title="Xóa dòng">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
                ${visible.length > 0 ? `
                  <tfoot>
                    <tr class="bg-emerald-50 font-extrabold text-emerald-950 border-t-2 border-emerald-600 text-center">
                      <td colspan="3" class="p-2 border-r border-slate-300">Tổng Cộng</td>
                      <td class="p-2 border-r border-slate-300">${this.fmtNum(totalArea)}</td>
                      <td class="p-2 border-r border-slate-300">${this.fmtNum(totalQty)}</td>
                      <td class="p-2 border-r border-slate-300"></td>
                      <td class="p-2 border-r border-slate-300 text-sky-800">${this.fmtNum(avgYield)}</td>
                      <td class="p-2"></td>
                    </tr>
                  </tfoot>
                ` : ''}
              </table>
            </div>
          </div>
        </div>
      `;

      this.bindEvents(containerId, defaultTeamForNew, isAdmin, userTeam);
    }

    bindEvents(containerId, defaultTeamForNew, isAdmin, userTeam) {
      const container = document.getElementById(containerId);
      if (!container) return;

      const filterSel = container.querySelector('[data-cassava-role="filter-team"]');
      if (filterSel) {
        filterSel.addEventListener('change', (e) => {
          this.filterTeam = e.target.value;
          this.render(containerId);
        });
      }

      const btnAdd = container.querySelector('[data-cassava-action="add-row"]');
      if (btnAdd) {
        btnAdd.addEventListener('click', () => {
          const today = new Date();
          const yyyy = today.getFullYear();
          const mm = String(today.getMonth() + 1).padStart(2, '0');
          const dd = String(today.getDate()).padStart(2, '0');
          this.rows.push({
            team: defaultTeamForNew,
            lo: '',
            thuaSo: '',
            dienTich: '',
            sanLuong: '',
            ngayThucHien: `${yyyy}-${mm}-${dd}`
          });
          this.syncToCloud();
          this.refreshAllMounted();
        });
      }

      container.querySelectorAll('[data-cassava-idx]').forEach(el => {
        el.addEventListener('change', () => {
          const idx = parseInt(el.getAttribute('data-cassava-idx'), 10);
          const field = el.getAttribute('data-cassava-field');
          if (!this.rows[idx]) return;
          this.rows[idx][field] = el.value;
          this.syncToCloud();
          this.refreshAllMounted();
        });
      });

      container.querySelectorAll('[data-cassava-del]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-cassava-del'), 10);
          if (!confirm('Xóa dòng Thu Hoạch Mì này?')) return;
          this.rows.splice(idx, 1);
          this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa dòng Thu Hoạch Mì', 'info');
        });
      });

      const btnExcel = container.querySelector('[data-cassava-action="export-excel"]');
      if (btnExcel) {
        btnExcel.addEventListener('click', () => this.exportExcel(isAdmin, userTeam));
      }

      const btnTemplate = container.querySelector('[data-cassava-action="download-template"]');
      if (btnTemplate) {
        btnTemplate.addEventListener('click', () => this.downloadTemplate(isAdmin, userTeam));
      }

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

      const btnImg = container.querySelector('[data-cassava-action="export-image"]');
      if (btnImg) {
        btnImg.addEventListener('click', () => this.exportImage(isAdmin, userTeam));
      }

      const btnClearAll = container.querySelector('[data-cassava-action="clear-all"]');
      if (btnClearAll) {
        btnClearAll.addEventListener('click', async () => {
          const targetLabel = isAdmin ? 'toàn bộ 3 đội' : formatTeamLabel(userTeam);
          if (!confirm(`Bạn có chắc muốn xóa tất cả dữ liệu Thu Hoạch Mì của ${targetLabel} không?`)) return;
          if (isAdmin && this.filterTeam === 'ALL') {
            this.rows = [];
          } else {
            const targetTeam = isAdmin ? this.filterTeam : userTeam;
            this.rows = this.rows.filter(r => r.team !== targetTeam);
          }
          await this.syncToCloud();
          this.refreshAllMounted();
          this.notify('Đã xóa sạch dữ liệu Thu Hoạch Mì!', 'info');
        });
      }
    }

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

    downloadTemplate(isAdmin, userTeam) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện Excel đang tải, vui lòng thử lại!', 'warning');
        return;
      }
      const sampleTeam = isAdmin ? 'Đội sản xuất 01' : formatTeamLabel(userTeam);
      const aoa = [
        ['Tên Đội', 'Lô', 'Thửa số', 'Diện tích (ha)', 'Sản lượng (kg)', 'Ngày thực hiện', 'Năng suất (kg/ha)'],
        [sampleTeam, 'Lô A1', '12', 2.5, 45000, '2026-12-04', { f: 'IFERROR(E2/D2,0)' }]
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Mau_ThuHoachMi');
      XLSX.writeFile(wb, 'Mau_Import_Thu_Hoach_Mi_2026.xlsx');
      this.notify('Đã tải file Excel mẫu!', 'success');
    }

    async importExcel(file, isAdmin, userTeam) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện Excel đang tải, vui lòng thử lại sau giây lát!', 'warning');
        return;
      }
      try {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
        const firstSheet = wb.SheetNames[0];
        if (!firstSheet) {
          this.notify('File Excel không có dữ liệu!', 'error');
          return;
        }
        const rowsAoa = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { header: 1, defval: '' });
        if (!rowsAoa || rowsAoa.length === 0) {
          this.notify('File Excel trống!', 'warning');
          return;
        }

        // Tự động tìm dòng tiêu đề
        let headerIdx = rowsAoa.findIndex(r =>
          r.some(c => {
            const t = String(c || '').toLowerCase();
            return t.includes('tên đội') || t.includes('diện tích') || t.includes('sản lượng');
          })
        );
        if (headerIdx < 0) headerIdx = 0;

        const headers = rowsAoa[headerIdx].map(h => String(h || '').trim().toLowerCase());
        const findCol = (keywords, fallback) => {
          const idx = headers.findIndex(h => keywords.some(k => h.includes(k)));
          return idx >= 0 ? idx : fallback;
        };

        const colTeam = findCol(['tên đội', 'đội'], 0);
        const colLo = findCol(['lô'], 1);
        const colThua = findCol(['thửa', 'thừa'], 2);
        const colArea = findCol(['diện tích'], 3);
        const colQty = findCol(['sản lượng'], 4);
        const colDate = findCol(['ngày'], 5);

        const defaultTeam = isAdmin ? (this.filterTeam !== 'ALL' ? this.filterTeam : 'Đội 01') : userTeam;
        const imported = [];

        for (let i = headerIdx + 1; i < rowsAoa.length; i++) {
          const r = rowsAoa[i];
          if (!r || r.every(c => String(c ?? '').trim() === '')) continue;
          const firstCell = String(r[colTeam] ?? '').trim().toLowerCase();
          if (firstCell.startsWith('tổng')) continue;

          const lo = String(r[colLo] ?? '').trim();
          const thuaSo = String(r[colThua] ?? '').trim();
          const dienTich = r[colArea] !== '' && r[colArea] != null ? Number(r[colArea]) || '' : '';
          const sanLuong = r[colQty] !== '' && r[colQty] != null ? Number(r[colQty]) || '' : '';
          const ngayThucHien = this.normalizeDateValue(r[colDate]);

          if (!lo && !thuaSo && dienTich === '' && sanLuong === '' && !ngayThucHien) continue;

          imported.push({
            team: isAdmin ? this.normalizeTeamName(r[colTeam], defaultTeam) : userTeam,
            lo,
            thuaSo,
            dienTich,
            sanLuong,
            ngayThucHien
          });
        }

        if (imported.length === 0) {
          this.notify('Không tìm thấy dòng dữ liệu hợp lệ trong file Excel!', 'warning');
          return;
        }

        this.rows.push(...imported);
        await this.syncToCloud();
        this.refreshAllMounted();
        this.notify(`Đã import thành công ${imported.length} dòng từ Excel!`, 'success');
      } catch (err) {
        console.error('Lỗi import Excel Thu Hoạch Mì:', err);
        this.notify('Không đọc được file Excel. Vui lòng kiểm tra định dạng .xlsx/.xls/.csv!', 'error');
      }
    }

    exportExcel(isAdmin, userTeam) {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện Excel đang tải, vui lòng thử lại sau giây lát!', 'warning');
        return;
      }
      const visible = this.getVisibleRows(isAdmin, userTeam);
      const aoa = [
        ['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE'],
        ['BÁO CÁO THU HOẠCH MÌ 2026'],
        ['Tên Đội', 'Lô', 'Thửa số', 'Diện tích (ha)', 'Sản lượng (kg)', 'Ngày thực hiện', 'Năng suất (kg/ha)']
      ];

      let totalArea = 0;
      let totalQty = 0;
      visible.forEach((r, i) => {
        const area = parseFloat(r.dienTich) || 0;
        const qty = parseFloat(r.sanLuong) || 0;
        totalArea += area;
        totalQty += qty;
        const excelRow = i + 4;
        aoa.push([
          formatTeamLabel(r.team),
          r.lo || '',
          r.thuaSo || '',
          area || '',
          qty || '',
          r.ngayThucHien || '',
          { f: `IFERROR(E${excelRow}/D${excelRow},0)` }
        ]);
      });

      const totalRow = visible.length + 4;
      aoa.push([
        'Tổng Cộng',
        '',
        '',
        totalArea,
        totalQty,
        '',
        { f: `IFERROR(E${totalRow}/D${totalRow},0)` }
      ]);

      const ws = XLSX.utils.aoa_to_sheet(aoa);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ThuHoachMi2026');
      XLSX.writeFile(wb, 'Thu_Hoach_Mi_2026.xlsx');
      this.notify('Đã xuất file Excel Thu Hoạch Mì 2026!', 'success');
    }

    async exportImage(isAdmin, userTeam) {
      if (typeof html2canvas === 'undefined') {
        this.notify('Thư viện xuất ảnh đang tải!', 'warning');
        return;
      }
      const visible = this.getVisibleRows(isAdmin, userTeam);
      let totalArea = 0;
      let totalQty = 0;
      visible.forEach(r => {
        totalArea += parseFloat(r.dienTich) || 0;
        totalQty += parseFloat(r.sanLuong) || 0;
      });
      const avgYield = this.calcYield(totalArea, totalQty);

      const zone = document.createElement('div');
      zone.style.cssText = 'position:fixed; left:-9999px; top:0; width:820px; background:#fff; padding:24px; font-family:"Times New Roman",serif; color:#000;';
      zone.innerHTML = `
        <div style="font-size:13px; font-weight:bold; text-transform:uppercase;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE</div>
        <div style="text-align:center; font-size:18px; font-weight:bold; margin:12px 0 16px 0; text-transform:uppercase;">BÁO CÁO THU HOẠCH MÌ 2026</div>
        <table style="width:100%; border-collapse:collapse; border:1.5px solid #000; font-size:13px;">
          <thead>
            <tr style="background:#b7e1a1; color:#dc2626; font-weight:bold; text-align:center;">
              <th style="border:1px solid #000; padding:6px;">Tên Đội</th>
              <th style="border:1px solid #000; padding:6px;">Lô</th>
              <th style="border:1px solid #000; padding:6px;">Thửa số</th>
              <th style="border:1px solid #000; padding:6px;">Diện tích<br>(ha)</th>
              <th style="border:1px solid #000; padding:6px;">Sản lượng<br>(kg)</th>
              <th style="border:1px solid #000; padding:6px;">Ngày thực hiện</th>
              <th style="border:1px solid #000; padding:6px;">Năng suất<br>(kg/ha)</th>
            </tr>
          </thead>
          <tbody>
            ${visible.map(r => {
              const yld = this.calcYield(r.dienTich, r.sanLuong);
              return `
                <tr style="text-align:center;">
                  <td style="border:1px solid #000; padding:6px;">${this.escapeHtml(formatTeamLabel(r.team))}</td>
                  <td style="border:1px solid #000; padding:6px;">${this.escapeHtml(r.lo || '')}</td>
                  <td style="border:1px solid #000; padding:6px;">${this.escapeHtml(r.thuaSo || '')}</td>
                  <td style="border:1px solid #000; padding:6px;">${this.fmtNum(r.dienTich)}</td>
                  <td style="border:1px solid #000; padding:6px;">${this.fmtNum(r.sanLuong)}</td>
                  <td style="border:1px solid #000; padding:6px;">${this.escapeHtml(r.ngayThucHien || '')}</td>
                  <td style="border:1px solid #000; padding:6px; font-weight:bold;">${this.fmtNum(yld)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="text-align:center; font-weight:bold; color:#dc2626;">
              <td colspan="3" style="border:1px solid #000; padding:6px;">Tổng Cộng</td>
              <td style="border:1px solid #000; padding:6px;">${this.fmtNum(totalArea)}</td>
              <td style="border:1px solid #000; padding:6px;">${this.fmtNum(totalQty)}</td>
              <td style="border:1px solid #000; padding:6px;"></td>
              <td style="border:1px solid #000; padding:6px;">${this.fmtNum(avgYield)}</td>
            </tr>
          </tfoot>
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
          dl.download = 'Thu_Hoach_Mi_2026.png';
        }
        if (modal) modal.classList.remove('hidden');
      } finally {
        zone.remove();
      }
    }
  }

  window.CassavaReportManager = new CassavaReportController();
})();
