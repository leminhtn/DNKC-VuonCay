// cassava-report.js - Module Thu Hoạch Mì 2026 (Hạng Mục Khác - Mẫu 12 cột chuẩn)
(function () {
  const STORAGE_KEY = 'dnkc_cassava_2026_v2';
  const TEAMS = ['Đội 01', 'Đội 02', 'Đội 03'];

  function formatTeamLabel(team) {
    if (!team) return '';
    return String(team).replace(/^Đội\s+/i, 'Đội sản xuất ');
  }

  class CassavaReportController {
    constructor() {
      this.rows = this.loadRows();
      this.filterTeam = 'ALL';
      this.imageMode = 'detail'; // 'detail' | 'summary' | 'both'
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
            window.syncManager.db.collection('cassava_harvest_2026').doc('v2_main').set({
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
      if (this.cloudLoaded) return;
      if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized && window.syncManager.db) {
        try {
          const doc = await window.syncManager.withTimeout(
            window.syncManager.db.collection('cassava_harvest_2026').doc('v2_main').get(),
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

    calcAmount(sanLuong, donGia) {
      const qty = parseFloat(sanLuong) || 0;
      const price = parseFloat(donGia) || 0;
      if (qty <= 0 || price <= 0) return 0;
      return Math.round(qty * price);
    }

    fmtNum(val, decimals = 2) {
      const n = parseFloat(val);
      if (!isFinite(n) || n === 0) return '-';
      return n.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
      });
    }

    fmtInt(val) {
      const n = parseFloat(val);
      if (!isFinite(n) || n === 0) return '-';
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
      return Array.from(groupMap.values()).map(g => ({
        team: g.team,
        lo: g.lo,
        thua: g.thua,
        dienTich: g.dienTich,
        trips: g.trips,
        sanLuong: g.sanLuong,
        thanhTien: g.thanhTien,
        ghiChu: Array.from(g.notesSet).join('; ')
      }));
    }

    render(containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const ctx = this.mountedContainers.get(containerId) || { isAdmin: false, readOnly: false, viewAllTeams: false, userTeam: 'Đội 02' };
      const { isAdmin, readOnly, viewAllTeams, userTeam } = ctx;
      const visible = this.getVisibleRows(viewAllTeams || isAdmin, userTeam);

      let totalQty = 0;
      let totalAmount = 0;
      visible.forEach(r => {
        totalQty += parseFloat(r.sanLuong) || 0;
        totalAmount += this.calcAmount(r.sanLuong, r.donGia);
      });
      const lotGroups = this.buildLotGroups(visible);
      const totalGroupArea = lotGroups.reduce((s, g) => s + (g.dienTich || 0), 0);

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
                <p class="text-[11px] text-slate-500">Thành tiền (Riel) = Sản lượng (Tấn) × Đơn giá (Riel)</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${readOnly ? `
                <span class="bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1">
                  <i class="fa-regular fa-eye"></i> Chỉ xem
                </span>
              ` : ''}
              ${(viewAllTeams || isAdmin) ? `
                <select data-cassava-role="filter-team" class="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none">
                  <option value="ALL" ${this.filterTeam === 'ALL' ? 'selected' : ''}>Tất cả các đội</option>
                  ${TEAMS.map(t => `<option value="${t}" ${this.filterTeam === t ? 'selected' : ''}>${formatTeamLabel(t)}</option>`).join('')}
                </select>
              ` : ''}
              ${!readOnly ? `
              <button type="button" data-cassava-action="add-row"
                class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-plus"></i> Thêm dòng
              </button>
              <button type="button" data-cassava-action="save-all"
                class="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                <i class="fa-solid fa-floppy-disk"></i> Lưu dữ liệu
              </button>
              <input type="file" data-cassava-role="import-file" accept=".xlsx,.xls,.csv" class="hidden">
              <button type="button" data-cassava-action="import-excel"
                class="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-import"></i> Import Excel
              </button>
              ` : ''}
              <button type="button" data-cassava-action="export-excel"
                class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-excel"></i> Export Excel
              </button>
              <div class="flex items-center bg-blue-50 border border-blue-200 rounded-lg p-0.5">
                <select data-cassava-role="image-mode" title="Chọn nội dung xuất ảnh"
                  class="bg-transparent text-blue-800 text-xs font-bold px-2 py-1 outline-none cursor-pointer">
                  <option value="detail" ${this.imageMode === 'detail' ? 'selected' : ''}>Ảnh: Chi tiết</option>
                  <option value="summary" ${this.imageMode === 'summary' ? 'selected' : ''}>Ảnh: Tổng Lô + Thửa</option>
                  <option value="both" ${this.imageMode === 'both' ? 'selected' : ''}>Ảnh: Cả 2 bảng</option>
                </select>
                <button type="button" data-cassava-action="export-image"
                  class="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-image"></i> Xuất Ảnh
                </button>
              </div>
              ${!readOnly ? `
              <button type="button" data-cassava-action="clear-all" title="Xóa toàn bộ dữ liệu Thu Hoạch Mì"
                class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
                <i class="fa-solid fa-trash-can"></i> Xóa tất cả
              </button>
              ` : ''}
            </div>
          </div>

          <!-- Thống kê nhanh -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Sản Lượng</div>
              <div class="text-lg font-black text-emerald-700 mt-0.5">${this.fmtNum(totalQty)} <span class="text-xs font-semibold text-slate-500">Tấn</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng Thành Tiền</div>
              <div class="text-lg font-black text-amber-700 mt-0.5">${this.fmtInt(totalAmount)} <span class="text-xs font-semibold text-slate-500">Riel</span></div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Số Chuyến / Dòng</div>
              <div class="text-lg font-black text-sky-700 mt-0.5">${visible.length} <span class="text-xs font-semibold text-slate-500">chuyến</span></div>
            </div>
          </div>

          <!-- Tổng sản lượng theo Lô + Thửa + Diện tích -->
          <div class="bg-white rounded-xl shadow-sm border border-emerald-200 overflow-hidden">
            <div class="bg-emerald-900 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <div class="font-bold text-xs uppercase flex items-center gap-2">
                <i class="fa-solid fa-layer-group text-emerald-300"></i>
                <span>Tổng Sản Lượng Theo Lô + Thửa + Diện Tích</span>
              </div>
              <span class="text-[11px] text-emerald-200">${lotGroups.length} lô/thửa</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-emerald-50 text-emerald-900 font-bold text-center border-b border-slate-200">
                    <th class="p-2 border-r border-slate-200">Tên Đội</th>
                    <th class="p-2 border-r border-slate-200">Tên Lô</th>
                    <th class="p-2 border-r border-slate-200">Thửa</th>
                    <th class="p-2 border-r border-slate-200">Diện tích (ha)</th>
                    <th class="p-2 border-r border-slate-200">Số chuyến</th>
                    <th class="p-2 border-r border-slate-200">Tổng sản lượng (Tấn)</th>
                    <th class="p-2 border-r border-slate-200">Năng suất (Tấn/ha)</th>
                    <th class="p-2">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  ${lotGroups.length === 0 ? `
                    <tr>
                      <td colspan="8" class="p-4 text-center text-slate-400 italic">Chưa có dữ liệu tổng hợp theo Lô + Thửa.</td>
                    </tr>
                  ` : lotGroups.map(g => {
                    const yld = g.dienTich > 0 ? (g.sanLuong / g.dienTich) : 0;
                    return `
                      <tr class="border-b border-slate-100 hover:bg-slate-50 text-center">
                        <td class="p-2 border-r border-slate-200 font-semibold text-slate-700">${this.escapeHtml(g.team || '-')}</td>
                        <td class="p-2 border-r border-slate-200 font-bold text-slate-800">${this.escapeHtml(g.lo || '-')}</td>
                        <td class="p-2 border-r border-slate-200 font-bold text-slate-800">${this.escapeHtml(g.thua || '-')}</td>
                        <td class="p-2 border-r border-slate-200">${this.fmtNum(g.dienTich)}</td>
                        <td class="p-2 border-r border-slate-200 text-slate-600">${g.trips}</td>
                        <td class="p-2 border-r border-slate-200 font-extrabold text-emerald-700">${this.fmtNum(g.sanLuong)}</td>
                        <td class="p-2 border-r border-slate-200 font-semibold text-sky-700">${this.fmtNum(yld)}</td>
                        <td class="p-2 text-left text-slate-600">${this.escapeHtml(g.ghiChu || '')}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
                ${lotGroups.length > 0 ? `
                  <tfoot>
                    <tr class="bg-amber-50 font-extrabold text-slate-900 border-t border-slate-300 text-center">
                      <td colspan="3" class="p-2 border-r border-slate-200">Tổng cộng</td>
                      <td class="p-2 border-r border-slate-200">${this.fmtNum(totalGroupArea)}</td>
                      <td class="p-2 border-r border-slate-200">${visible.length}</td>
                      <td class="p-2 border-r border-slate-200 text-emerald-800">${this.fmtNum(totalQty)}</td>
                      <td class="p-2 border-r border-slate-200 text-sky-800">${this.fmtNum(totalGroupArea > 0 ? totalQty / totalGroupArea : 0)}</td>
                      <td class="p-2"></td>
                    </tr>
                  </tfoot>
                ` : ''}
              </table>
            </div>
          </div>

          <!-- Bảng nhập liệu Thu Hoạch Mì 2026 (12 cột theo mẫu) -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr style="background-color: #b8dce8;" class="text-slate-900 font-bold text-center border-b border-slate-400">
                    <th class="p-2 border-r border-slate-400 min-w-[95px]">Tên Đội</th>
                    <th class="p-2 border-r border-slate-400 min-w-[70px]">Tên Lô</th>
                    <th class="p-2 border-r border-slate-400 min-w-[65px]">Thửa</th>
                    <th class="p-2 border-r border-slate-400 min-w-[80px]">Diện tích</th>
                    <th class="p-2 border-r border-slate-400 min-w-[80px]">Giống</th>
                    <th class="p-2 border-r border-slate-400 min-w-[115px]">Ngày thu hoạch</th>
                    <th class="p-2 border-r border-slate-400 min-w-[75px]">Xe chở</th>
                    <th class="p-2 border-r border-slate-400 min-w-[90px]">Sản lượng<br>(Tấn)</th>
                    <th class="p-2 border-r border-slate-400 min-w-[95px]">Đơn giá<br>(Riel)</th>
                    <th class="p-2 border-r border-slate-400 min-w-[110px]">Thành tiền<br>(Riel)</th>
                    <th class="p-2 border-r border-slate-400 min-w-[110px]">Nhóm thu hoạch</th>
                    <th class="p-2 border-r border-slate-400 min-w-[120px]">Ghi chú</th>
                    <th class="p-2 w-10">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible.length === 0 ? `
                    <tr>
                      <td colspan="13" class="p-8 text-center text-slate-400 italic">
                        Chưa có dữ liệu Thu Hoạch Mì 2026. Bấm <b>"+ Thêm dòng"</b> hoặc <b>"Import Excel"</b> để nhập dữ liệu.
                      </td>
                    </tr>
                  ` : visible.map(row => {
                    const amount = this.calcAmount(row.sanLuong, row.donGia);
                    return `
                      <tr class="border-b border-slate-200 hover:bg-slate-50 text-center">
                        <td class="p-1 border-r border-slate-200">
                          ${isAdmin ? `
                            <select data-cassava-idx="${row._idx}" data-cassava-field="team"
                              class="w-full px-1.5 py-1 bg-slate-50 border border-slate-200 rounded font-semibold text-slate-800 outline-none focus:border-emerald-500">
                              ${TEAMS.map(t => `<option value="${t}" ${row.team === t ? 'selected' : ''}>${t}</option>`).join('')}
                            </select>
                          ` : `<span class="font-bold text-slate-700">${this.escapeHtml(row.team)}</span>`}
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.lo || '')}" placeholder="Lô"
                            data-cassava-idx="${row._idx}" data-cassava-field="lo"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.thua || '')}" placeholder="Thửa"
                            data-cassava-idx="${row._idx}" data-cassava-field="thua"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="number" step="0.01" min="0" value="${row.dienTich ?? ''}" placeholder=""
                            data-cassava-idx="${row._idx}" data-cassava-field="dienTich"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.giong || '')}" placeholder="Giống"
                            data-cassava-idx="${row._idx}" data-cassava-field="giong"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="date" value="${this.escapeHtml(row.ngayThuHoach || '')}"
                            data-cassava-idx="${row._idx}" data-cassava-field="ngayThuHoach"
                            class="w-full text-center px-1 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.xeCho || '')}" placeholder="Xe"
                            data-cassava-idx="${row._idx}" data-cassava-field="xeCho"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="number" step="0.01" min="0" value="${row.sanLuong ?? ''}" placeholder="0"
                            data-cassava-idx="${row._idx}" data-cassava-field="sanLuong"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" inputmode="numeric" value="${this.fmtInputInt(row.donGia)}" placeholder="0"
                            data-cassava-idx="${row._idx}" data-cassava-field="donGia"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded font-semibold bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200 font-bold text-slate-800 bg-sky-50/40">
                          ${this.fmtInt(amount)}
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.nhomThuHoach || '')}" placeholder="Nhóm"
                            data-cassava-idx="${row._idx}" data-cassava-field="nhomThuHoach"
                            class="w-full text-center px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1 border-r border-slate-200">
                          <input type="text" value="${this.escapeHtml(row.ghiChu || '')}" placeholder="Ghi chú"
                            data-cassava-idx="${row._idx}" data-cassava-field="ghiChu"
                            class="w-full text-left px-1.5 py-1 border border-slate-200 rounded bg-white outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1">
                          <button type="button" data-cassava-del="${row._idx}" class="text-rose-500 hover:text-rose-700 p-1" title="Xóa dòng">
                            <i class="fa-solid fa-trash-can"></i>
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
                ${visible.length > 0 ? `
                  <tfoot>
                    <tr style="background-color: #ffff00;" class="font-extrabold text-red-600 border-t-2 border-slate-600 text-center">
                      <td colspan="7" class="p-2 border-r border-slate-400">Tổng cộng</td>
                      <td class="p-2 border-r border-slate-400">${this.fmtNum(totalQty)}</td>
                      <td class="p-2 border-r border-slate-400"></td>
                      <td class="p-2 border-r border-slate-400">${this.fmtInt(totalAmount)}</td>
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

      this.bindEvents(containerId, defaultTeamForNew, viewAllTeams || isAdmin, userTeam);
      if (readOnly) {
        container.querySelectorAll('tbody input, tbody select, tbody button').forEach(el => {
          el.disabled = true;
          el.classList.add('pointer-events-none', 'opacity-80');
        });
      }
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
        el.addEventListener('change', () => {
          const idx = parseInt(el.getAttribute('data-cassava-idx'), 10);
          if (!this.rows[idx]) return;
          this.rows[idx][field] = field === 'donGia' ? this.parseNumberInput(el.value) : el.value;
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

      const btnSaveAll = container.querySelector('[data-cassava-action="save-all"]');
      if (btnSaveAll) {
        btnSaveAll.addEventListener('click', async () => {
          container.querySelectorAll('[data-cassava-idx]').forEach(el => {
            const idx = parseInt(el.getAttribute('data-cassava-idx'), 10);
            const field = el.getAttribute('data-cassava-field');
            if (this.rows[idx] && field) {
              this.rows[idx][field] = field === 'donGia' ? this.parseNumberInput(el.value) : el.value;
            }
          });
          this.saveRowsLocal();
          await this.syncToCloud();
          this.refreshAllMounted();
          if (window.syncManager && window.syncManager.isOnline && window.syncManager.isInitialized) {
            this.notify('Đã lưu và đồng bộ dữ liệu Thu Hoạch Mì 2026 lên Firebase!', 'success');
          } else {
            this.notify('Đã lưu dữ liệu Thu Hoạch Mì 2026 trên thiết bị!', 'success');
          }
        });
      }

      const btnExcel = container.querySelector('[data-cassava-action="export-excel"]');
      if (btnExcel) {
        btnExcel.addEventListener('click', () => this.exportExcel(isAdmin, userTeam));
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

      const imgModeSel = container.querySelector('[data-cassava-role="image-mode"]');
      if (imgModeSel) {
        imgModeSel.addEventListener('change', (e) => {
          this.imageMode = e.target.value;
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
              <p class="text-xs text-slate-500">Chỉ những sheet được tích chọn mới được lấy dữ liệu. Các sheet không chọn sẽ được bỏ qua.</p>
              <div class="flex items-center justify-end gap-2 text-xs">
                <button type="button" data-picker-action="select-all" class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Chọn tất cả</button>
                <button type="button" data-picker-action="clear-all" class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Bỏ chọn</button>
              </div>
              <div class="max-h-64 overflow-y-auto space-y-2 pr-1">
                ${sheetItemsHtml}
              </div>
            </div>
            <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button type="button" data-picker-action="cancel" class="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold">Hủy</button>
              <button type="button" data-picker-action="confirm" class="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm">
                <i class="fa-solid fa-file-import mr-1"></i> Import Sheet Đã Chọn
              </button>
            </div>
          </div>
        `;

        const cleanup = (result) => {
          modal.remove();
          resolve(result);
        };

        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            cleanup(null);
            return;
          }
          const btn = e.target.closest('[data-picker-action]');
          if (!btn) return;
          const action = btn.getAttribute('data-picker-action');
          const cbs = Array.from(modal.querySelectorAll('.cassava-sheet-cb'));
          if (action === 'cancel') {
            cleanup(null);
          } else if (action === 'select-all') {
            cbs.forEach(cb => { cb.checked = true; });
          } else if (action === 'clear-all') {
            cbs.forEach(cb => { cb.checked = false; });
          } else if (action === 'confirm') {
            const selected = cbs.filter(cb => cb.checked).map(cb => cb.value);
            if (selected.length === 0) {
              this.notify('Vui lòng chọn ít nhất 1 sheet để import!', 'warning');
              return;
            }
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

        const selectedSheets = await this.promptSelectSheets(wb);
        if (!selectedSheets || selectedSheets.length === 0) {
          return;
        }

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
        this.notify(`Đã import thành công ${imported.length} dòng từ ${selectedSheets.length} sheet (${selectedSheets.join(', ')})!`, 'success');
      } catch (err) {
        console.error('Lỗi import Excel Thu Hoạch Mì:', err);
        this.notify('Không đọc được file Excel. Vui lòng kiểm tra định dạng .xlsx/.xls/.csv!', 'error');
      }
    }

    async exportExcel(isAdmin, userTeam) {
      const visible = this.getVisibleRows(isAdmin, userTeam);
      const groups = this.buildLotGroups(visible);
      const fileName = 'Thu_Hoach_Mi_2026.xlsx';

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

          // ==================== SHEET 1: Chi tiet ====================
          const ws = wb.addWorksheet('Chi tiet');
          const s1Widths = [12, 11, 10, 12, 12, 15, 14, 16, 16, 18, 16, 24];
          s1Widths.forEach((w, idx) => { ws.getColumn(idx + 1).width = w; });

          // Phần tiêu đề (KHÔNG đóng khung)
          ws.mergeCells(1, 1, 1, 5);
          setCell(ws, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          ws.mergeCells(1, 9, 1, 12);
          setCell(ws, 1, 9, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          ws.mergeCells(2, 9, 2, 12);
          setCell(ws, 2, 9, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });

          ws.mergeCells(4, 1, 4, 12);
          setCell(ws, 4, 1, 'BÁO CÁO THU HOẠCH MÌ 2026', { bold: true, size: 14, align: 'center' });
          ws.getRow(4).height = 24;

          // Bảng chi tiết (ĐÓNG KHUNG & TÔ MÀU NỀN)
          const t1Start = 6;
          const headers1 = [
            'Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích', 'Giống', 'Ngày thu hoạch',
            'Xe chở', 'Sản lượng (Tấn)', 'Đơn giá (Riel)', 'Thành tiền (Riel)', 'Nhóm thu hoạch', 'Ghi chú'
          ];
          headers1.forEach((h, idx) => {
            const fill = idx === 9 ? 'FFE0F2FE' : 'FFF1F5F9';
            setCell(ws, t1Start, idx + 1, h, { bold: true, fill, wrap: true });
          });
          ws.getRow(t1Start).height = 24;

          let curRow = t1Start + 1;
          let sumQty = 0;
          let sumAmount = 0;

          if (visible.length === 0) {
            ws.mergeCells(curRow, 1, curRow, 12);
            setCell(ws, curRow, 1, 'Chưa có dữ liệu thu hoạch mì', { italic: true });
            ws.getRow(curRow).height = 20;
            curRow++;
          } else {
            visible.forEach((r) => {
              const qty = parseFloat(r.sanLuong) || 0;
              const price = parseFloat(r.donGia) || 0;
              const area = r.dienTich !== '' && r.dienTich != null ? (parseFloat(r.dienTich) || '') : '';
              const amount = qty * price;
              sumQty += qty;
              sumAmount += amount;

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
                align: 'right',
                numFmt: '#,##0',
                bold: true,
                fill: 'FFF0F9FF'
              });
              setCell(ws, curRow, 11, r.nhomThuHoach || '');
              setCell(ws, curRow, 12, r.ghiChu || '', { align: 'left', wrap: true });
              ws.getRow(curRow).height = 20;
              curRow++;
            });
          }

          const firstDataRow1 = t1Start + 1;
          const lastDataRow1 = curRow - 1;
          ws.mergeCells(curRow, 1, curRow, 7);
          setCell(ws, curRow, 1, 'Tổng cộng', { bold: true, fill: 'FFECFDF5' });
          setCell(ws, curRow, 8, visible.length > 0 ? { formula: `SUM(H${firstDataRow1}:H${lastDataRow1})`, result: Math.round(sumQty * 100) / 100 } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##'
          });
          setCell(ws, curRow, 9, '', { fill: 'FFECFDF5' });
          setCell(ws, curRow, 10, visible.length > 0 ? { formula: `SUM(J${firstDataRow1}:J${lastDataRow1})`, result: Math.round(sumAmount) } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0'
          });
          setCell(ws, curRow, 11, '', { fill: 'FFECFDF5' });
          setCell(ws, curRow, 12, '', { fill: 'FFECFDF5' });
          ws.getRow(curRow).height = 21;

          applyTableBorders(ws, t1Start, curRow, 1, 12);

          // ==================== SHEET 2: TongTheoLoThua ====================
          const wsGroup = wb.addWorksheet('TongTheoLoThua');
          const s2Widths = [13, 12, 11, 15, 13, 21, 19, 28];
          s2Widths.forEach((w, idx) => { wsGroup.getColumn(idx + 1).width = w; });

          // Phần tiêu đề Sheet 2 (KHÔNG đóng khung)
          wsGroup.mergeCells(1, 1, 1, 4);
          setCell(wsGroup, 1, 1, 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', { bold: true, align: 'left' });
          wsGroup.mergeCells(1, 5, 1, 8);
          setCell(wsGroup, 1, 5, 'VƯƠNG QUỐC CAMPUCHIA', { bold: true, align: 'center' });
          wsGroup.mergeCells(2, 5, 2, 8);
          setCell(wsGroup, 2, 5, 'Dân Tộc - Tôn Giáo - Quốc Vương', { align: 'center' });

          wsGroup.mergeCells(4, 1, 4, 8);
          setCell(wsGroup, 4, 1, 'TỔNG SẢN LƯỢNG THEO LÔ + THỬA + DIỆN TÍCH', { bold: true, size: 14, align: 'center' });
          wsGroup.getRow(4).height = 24;

          // Bảng tổng hợp lô thửa (ĐÓNG KHUNG & TÔ MÀU NỀN)
          const t2Start = 6;
          const headers2 = [
            'Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích (ha)', 'Số chuyến',
            'Tổng sản lượng (Tấn)', 'Năng suất (Tấn/ha)', 'Ghi chú'
          ];
          headers2.forEach((h, idx) => {
            const fill = idx === 6 ? 'FFE0F2FE' : 'FFF1F5F9';
            setCell(wsGroup, t2Start, idx + 1, h, { bold: true, fill, wrap: true });
          });
          wsGroup.getRow(t2Start).height = 24;

          let gRow = t2Start + 1;
          let sumArea2 = 0;
          let sumTrips2 = 0;
          let sumQty2 = 0;

          if (groups.length === 0) {
            wsGroup.mergeCells(gRow, 1, gRow, 8);
            setCell(wsGroup, gRow, 1, 'Chưa có dữ liệu tổng hợp theo lô thửa', { italic: true });
            wsGroup.getRow(gRow).height = 20;
            gRow++;
          } else {
            groups.forEach((g) => {
              const areaVal = parseFloat(g.dienTich) || 0;
              const qtyVal = parseFloat(g.sanLuong) || 0;
              const tripsVal = parseInt(g.trips, 10) || 0;
              const yieldVal = areaVal > 0 ? Math.round((qtyVal / areaVal) * 100) / 100 : 0;
              sumArea2 += areaVal;
              sumTrips2 += tripsVal;
              sumQty2 += qtyVal;

              setCell(wsGroup, gRow, 1, g.team || '');
              setCell(wsGroup, gRow, 2, g.lo || '');
              setCell(wsGroup, gRow, 3, g.thua || '');
              setCell(wsGroup, gRow, 4, areaVal || '', { align: 'right', numFmt: '0.##' });
              setCell(wsGroup, gRow, 5, tripsVal, { align: 'center', numFmt: '0' });
              setCell(wsGroup, gRow, 6, Math.round(qtyVal * 100) / 100, { align: 'right', bold: true, numFmt: '#,##0.##' });
              setCell(wsGroup, gRow, 7, { formula: `IFERROR(F${gRow}/D${gRow},0)`, result: yieldVal }, {
                align: 'right', bold: true, fill: 'FFF0F9FF', numFmt: '0.##'
              });
              setCell(wsGroup, gRow, 8, g.ghiChu || '', { align: 'left', wrap: true });
              wsGroup.getRow(gRow).height = 20;
              gRow++;
            });
          }

          const firstGroupRow = t2Start + 1;
          const lastGroupRow = gRow - 1;
          const avgYieldTotal = sumArea2 > 0 ? Math.round((sumQty2 / sumArea2) * 100) / 100 : 0;
          wsGroup.mergeCells(gRow, 1, gRow, 3);
          setCell(wsGroup, gRow, 1, 'Tổng cộng', { bold: true, fill: 'FFECFDF5' });
          setCell(wsGroup, gRow, 4, groups.length > 0 ? { formula: `SUM(D${firstGroupRow}:D${lastGroupRow})`, result: Math.round(sumArea2 * 100) / 100 } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '0.##'
          });
          setCell(wsGroup, gRow, 5, groups.length > 0 ? { formula: `SUM(E${firstGroupRow}:E${lastGroupRow})`, result: sumTrips2 } : 0, {
            bold: true, align: 'center', fill: 'FFECFDF5', numFmt: '0'
          });
          setCell(wsGroup, gRow, 6, groups.length > 0 ? { formula: `SUM(F${firstGroupRow}:F${lastGroupRow})`, result: Math.round(sumQty2 * 100) / 100 } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '#,##0.##'
          });
          setCell(wsGroup, gRow, 7, groups.length > 0 ? { formula: `IFERROR(F${gRow}/D${gRow},0)`, result: avgYieldTotal } : 0, {
            bold: true, align: 'right', fill: 'FFECFDF5', numFmt: '0.##'
          });
          setCell(wsGroup, gRow, 8, '', { fill: 'FFECFDF5' });
          wsGroup.getRow(gRow).height = 21;

          applyTableBorders(wsGroup, t2Start, gRow, 1, 8);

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
          this.notify('Đã xuất file Excel Thu Hoạch Mì 2026!', 'success');
          return;
        } catch (err) {
          console.error('Lỗi xuất Excel Thu Hoạch Mì với ExcelJS, chuyển sang SheetJS:', err);
        }
      }

      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện Excel đang tải, vui lòng thử lại sau giây lát!', 'warning');
        return;
      }
      const aoa = [
        ['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE'],
        ['BÁO CÁO THU HOẠCH MÌ 2026'],
        ['Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích', 'Giống', 'Ngày thu hoạch', 'Xe chở', 'Sản lượng (Tấn)', 'Đơn giá (Riel)', 'Thành tiền (Riel)', 'Nhóm thu hoạch', 'Ghi chú']
      ];

      visible.forEach((r, i) => {
        const excelRow = i + 4;
        const qty = parseFloat(r.sanLuong) || 0;
        const price = parseFloat(r.donGia) || 0;
        const area = r.dienTich !== '' && r.dienTich != null ? parseFloat(r.dienTich) || '' : '';
        aoa.push([
          r.team || '',
          r.lo || '',
          r.thua || '',
          area,
          r.giong || '',
          this.fmtDateVN(r.ngayThuHoach),
          r.xeCho || '',
          qty || '',
          price || '',
          { f: `IFERROR(H${excelRow}*I${excelRow},0)` },
          r.nhomThuHoach || '',
          r.ghiChu || ''
        ]);
      });

      const lastDataRow = visible.length + 3;
      aoa.push([
        'Tổng cộng',
        '', '', '', '', '', '',
        visible.length > 0 ? { f: `SUM(H4:H${lastDataRow})` } : 0,
        '',
        visible.length > 0 ? { f: `SUM(J4:J${lastDataRow})` } : 0,
        '', ''
      ]);

      const ws = XLSX.utils.aoa_to_sheet(aoa);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Chi tiet');

      // Sheet 2: Tổng sản lượng theo Lô + Thửa + Diện tích
      const aoaGroup = [
        ['TỔNG SẢN LƯỢNG THEO LÔ + THỬA + DIỆN TÍCH'],
        ['Tên Đội', 'Tên Lô', 'Thửa', 'Diện tích (ha)', 'Số chuyến', 'Tổng sản lượng (Tấn)', 'Năng suất (Tấn/ha)', 'Ghi chú']
      ];
      groups.forEach((g, idx) => {
        const rowNum = idx + 3;
        aoaGroup.push([
          g.team,
          g.lo,
          g.thua,
          g.dienTich || '',
          g.trips,
          g.sanLuong,
          { f: `IFERROR(F${rowNum}/D${rowNum},0)` },
          g.ghiChu || ''
        ]);
      });
      const lastGroupRow = groups.length + 2;
      const totalGroupRow = groups.length + 3;
      aoaGroup.push([
        'Tổng cộng', '', '',
        groups.length > 0 ? { f: `SUM(D3:D${lastGroupRow})` } : 0,
        groups.length > 0 ? { f: `SUM(E3:E${lastGroupRow})` } : 0,
        groups.length > 0 ? { f: `SUM(F3:F${lastGroupRow})` } : 0,
        groups.length > 0 ? { f: `IFERROR(F${totalGroupRow}/D${totalGroupRow},0)` } : 0,
        ''
      ]);
      const wsGroup = XLSX.utils.aoa_to_sheet(aoaGroup);
      XLSX.utils.book_append_sheet(wb, wsGroup, 'TongTheoLoThua');

      XLSX.writeFile(wb, fileName);
      this.notify('Đã xuất file Excel Thu Hoạch Mì 2026!', 'success');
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
            ${lotGroups.map(g => {
              const yld = g.dienTich > 0 ? (g.sanLuong / g.dienTich) : 0;
              return `
                <tr style="text-align:center;">
                  <td style="border:1px solid #000; padding:4px;">${this.escapeHtml(g.team || '')}</td>
                  <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.escapeHtml(g.lo || '-')}</td>
                  <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.escapeHtml(g.thua || '-')}</td>
                  <td style="border:1px solid #000; padding:4px;">${this.fmtNum(g.dienTich)}</td>
                  <td style="border:1px solid #000; padding:4px;">${g.trips}</td>
                  <td style="border:1px solid #000; padding:4px; font-weight:bold;">${this.fmtNum(g.sanLuong)}</td>
                  <td style="border:1px solid #000; padding:4px;">${this.fmtNum(yld)}</td>
                  <td style="border:1px solid #000; padding:4px; text-align:left;">${this.escapeHtml(g.ghiChu || '')}</td>
                </tr>
              `;
            }).join('')}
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
            ${visible.map(r => {
              const amount = this.calcAmount(r.sanLuong, r.donGia);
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
                  <td style="border:1px solid #000; padding:4px; text-align:left;">${this.escapeHtml(r.ghiChu || '')}</td>
                </tr>
              `;
            }).join('')}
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
