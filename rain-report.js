// rain-report.js - Module Báo Cáo Lượng Mưa (Lưu trữ cục bộ trên máy, KHÔNG đồng bộ Firebase/GitHub)

(function () {
  const RAIN_STORAGE_KEY = 'dnkc_rain_reports_local_v1';
  const RAIN_META_KEY = 'dnkc_rain_meta_local_v1';

  // Dữ liệu tổng hợp lịch sử theo tháng từ file mẫu (2023 - 2025) để đối chiếu & tổng hợp qua các năm
  const HISTORICAL_MONTHLY_SUMMARY = {
    2023: [
      { month: 1, rain: 0, days: 0 },
      { month: 2, rain: 0, days: 0 },
      { month: 3, rain: 0, days: 0 },
      { month: 4, rain: 15.97, days: 1 },
      { month: 5, rain: 238.28, days: 10 },
      { month: 6, rain: 251.07, days: 16 },
      { month: 7, rain: 316.12, days: 18 },
      { month: 8, rain: 170.80, days: 8 },
      { month: 9, rain: 411.25, days: 26 },
      { month: 10, rain: 190.50, days: 14 },
      { month: 11, rain: 68.57, days: 7 },
      { month: 12, rain: 0, days: 0 }
    ],
    2024: [
      { month: 1, rain: 0, days: 0 },
      { month: 2, rain: 0, days: 0 },
      { month: 3, rain: 0, days: 0 },
      { month: 4, rain: 0, days: 0 },
      { month: 5, rain: 190.36, days: 12 },
      { month: 6, rain: 96.16, days: 9 },
      { month: 7, rain: 432.52, days: 25 },
      { month: 8, rain: 145.91, days: 12 },
      { month: 9, rain: 484.26, days: 26 },
      { month: 10, rain: 106.29, days: 11 },
      { month: 11, rain: 35.55, days: 4 },
      { month: 12, rain: 2.43, days: 1 }
    ],
    2025: [
      { month: 1, rain: 0, days: 0 },
      { month: 2, rain: 10, days: 1 },
      { month: 3, rain: 0, days: 0 },
      { month: 4, rain: 53.72, days: 3 },
      { month: 5, rain: 433.17, days: 15 },
      { month: 6, rain: 172.57, days: 7 },
      { month: 7, rain: 186.34, days: 11 },
      { month: 8, rain: 166.78, days: 16 },
      { month: 9, rain: 192.86, days: 22 },
      { month: 10, rain: 136.98, days: 11 },
      { month: 11, rain: 71.18, days: 5 },
      { month: 12, rain: 0, days: 0 }
    ]
  };

  // Dữ liệu chi tiết từng ngày năm 2026 trích từ file mẫu đính kèm
  // Cấu trúc: { [month]: { [day]: { d1: [mm, time], d2: [mm, time], d3: [mm, time] } } }
  const SEED_2026_DAYS = {
    3: {
      4: { d1: [11, '19h-21h'], d2: [57, '18h-22h'], d3: [64, '19h-20h30'] },
      19: { d1: [0, 'mưa nhỏ'], d2: [0, 'mưa nhỏ'], d3: [0, 'mưa nhỏ'] }
    },
    4: {
      18: { d2: [13.61, '10h-15h'], d3: [13.8, '23h-2h'] },
      26: { d2: [25.56, '21h-6h'], d3: [38.8, '2h-4h'] }
    },
    5: {
      2: { d2: [20, '3h-6h'], d3: [24.72, '2h-6h'] },
      5: { d2: [7.22, '20h-1h'], d3: [18.89, '22h-23h'] },
      7: { d3: [5.27, '1h30-2h30'] },
      8: { d2: [16.66, '18h-23h'] },
      11: { d1: [25.83, '7h-12h'], d2: [44.44, '8h-16h'], d3: [50, '2h-4h'] },
      17: { d1: [33.5, '2h-14h'], d2: [7.56, '3h-16h'], d3: [8.3, '18h-19h'] },
      19: { d1: [19.4, '22h-3h'], d2: [25, '23h-5h'], d3: [30.5, '16h-19h'] },
      25: { d2: [20.83, '17h-22h'] },
      28: { d1: [6.3, '13h-54h'], d2: [3.61, '13h-15h'], d3: [4.17, '16h-17h'] },
      29: { d2: [11.11, '23h-5h'] },
      30: { d2: [13.89, '20h-23h'], d3: [16.11, '1h-3h'] }
    },
    6: {
      2: { d1: [50, '19h - 21h'], d2: [10, '15h-20h'], d3: [10, '23h-23h40'] },
      6: { d2: [6.11, '4h-19h'], d3: [30.5, '20h-22h'] },
      7: { d1: [25, '19h - 22h'], d2: [44.72, '5h-3h'], d3: [40, '16h30-17h40'] },
      9: { d3: [5.5, '20h-21h'] },
      29: { d2: [18.61, '2h-6h'], d3: [20.83, '20h-23h'] },
      30: { d1: [33.3, '18h - 23h'], d2: [13.89, '6h-21h'], d3: [2.27, '19h20-19h48'] },
      31: { d2: [8.33, '1h-17h'] }
    },
    7: {
      3: { d1: [8.33, '18h - 20h'], d2: [9.72, '14h-20h'], d3: [28, '11h30-12h40'] },
      7: { d1: [26.38, '19h - 21h'], d2: [20, '19h-22h'], d3: [16.6, '20h20-23h30'] },
      8: { d3: [1.3, '2h-3h'] },
      12: { d1: [18.05, '21h-23h'], d3: [4.2, '22h-22h20'] },
      13: { d1: [44.44, '19h-23h'], d2: [32.22, '17h-22h'] },
      14: { d1: [33.33, '19h-21h'], d2: [21.67, '17h-20h'], d3: [11, '18h-20h'] },
      15: { d1: [1.38, '19h-20h'], d2: [14.16, '17h-21h'] },
      16: { d1: [16.66, '20h-22h'], d2: [5.42, '20h-22h'], d3: [11.11, '19h-22h'] },
      17: { d1: [2.77, '21h-23h'] },
      18: { d1: [1.38, '19h-20h'] },
      19: { d1: [16.66, '20h-22h'] },
      24: { d1: [4.16, '19h-20h'], d3: [5.5, '4h-5h'] },
      27: { d1: [16.66, '19h-20h'], d2: [60.8, '16h-22h'], d3: [93, '20h20-4h30'] },
      28: { d1: [97.22, '19h-00h'], d2: [56.7, '18h-22h'], d3: [52.77, '19h-3h'] },
      29: { d2: [26.11, '2h-20h'] },
      30: { d1: [30.55, '19h - 21h'] }
    },
    8: {
      4: { d1: [23.61, '17h30 - 22h'], d2: [15.28, '14h-21h'] },
      5: { d1: [4.16, '17h 19h'], d3: [66, '17h-22h'] },
      6: { d1: [1.33, '20h - 21h'], d2: [6.94, '16h-20h'] },
      8: { d1: [26.38, '21h-23h'], d2: [10.56, '17h-20h'], d3: [23.3, '19h-21h'] },
      9: { d1: [8.33, '19h - 22h'], d3: [17, '20h-22h'] },
      10: { d2: [12.5, '17h-21h'], d3: [40, '23h-3h'] },
      11: { d2: [11.11, '21h-22h'] },
      12: { d1: [4.44, '20h - 21h'], d2: [5, '19h-20h'] },
      13: { d3: [15, '19h-21h'] },
      14: { d1: [2.7, '19h - 20h'] },
      15: { d1: [30, '17h - 21h'], d2: [8, '18h-20h'], d3: [42, '20h-23h'] },
      16: { d2: [25.56, '17h-22h'] },
      17: { d1: [31.1, '18h - 21h'], d3: [38.9, '16h-23h'] },
      18: { d1: [75, '19h-3h'], d2: [41.67, '17h-23h'], d3: [86.11, '19h-3h'] },
      19: { d1: [30.56, '18h-22h'], d2: [65.28, '18h-22h'], d3: [33.55, '17h- 20h'] },
      20: { d1: [49.4, '17h-22h'], d2: [41.67, '17h-22h'], d3: [19.4, '18h-21h'] },
      21: { d2: [41.67, '16h-21h'] },
      22: { d2: [1.11, '01h-05h'] },
      24: { d3: [8.3, '12h-13h'] },
      25: { d3: [11.1, '15h30-16h30'] },
      26: { d2: [6.94, '20h-23h30'], d3: [4.1, '20h-21h'] },
      27: { d1: [13, '18h-19h'], d2: [11.11, '18h-22h'], d3: [33.05, '16h40-21h'] },
      28: { d1: [9.7, '16h-20h'], d2: [8.1, '20h-23h'], d3: [5.55, '17h-17h40'] },
      29: { d1: [47.22, '19h-23h'], d2: [54.16, '16h-21h'], d3: [11.6, '15h-16h30'] },
      30: { d1: [15.28, '14h-15h30'], d2: [19.44, '23h-02h'] },
      31: { d1: [15.28, '23h-3h'], d2: [30.56, '23h-3h'], d3: [13.3, '2h-4h'] }
    },
    9: {
      1: { d3: [33.55, '3h-5h'] },
      2: { d1: [1.2, '6h-7h'] },
      3: { d1: [24.17, '18h - 23h'], d2: [10.83, '6h-9h'] },
      4: { d1: [36.11, '18h - 23h'], d2: [55, '18h-22h'], d3: [22, '12h-12h40'] },
      5: { d1: [29.72, '4h-9h'], d2: [24.72, '4h-9h'], d3: [27.8, '4h-8h'] },
      6: { d1: [15.5, '4h-22h'], d2: [39.72, '4h-22h'] },
      8: { d2: [38.33, '1h-7h'] },
      9: { d1: [52.78, '2h40-5h'], d3: [51.39, '2h40-5h'] },
      10: { d1: [60.83, '23h-5h'], d2: [25.28, '1h-5h'], d3: [31.94, '23h-3h'] },
      11: { d2: [37.78, '18h-22h'] },
      12: { d1: [6.94, '14h-17h'], d2: [13.33, '14h-17h'], d3: [12.5, '13h-14h'] },
      13: { d1: [19.6, '14h-17h'], d2: [27.78, '8h-15h'], d3: [16.67, '14h-17h'] },
      16: { d1: [13.33, '14h-17h'] },
      18: { d1: [15.83, '11h-2h'], d2: [27.78, '11h-2h'], d3: [34.7, '11h20-3h'] },
      19: { d1: [9.17, '17h-20h'], d2: [6.94, '17h-20h'], d3: [5.6, '18h-19h'] },
      20: { d1: [6.3, '17h-19h'], d2: [25.56, '17h-19h'] },
      22: { d2: [14.17, '15h-21h'], d3: [25, '14h40-17h30'] },
      23: { d1: [23.05, '16h-21h'], d2: [18.33, '16h-21h'], d3: [13.89, '16h20-20h'] },
      24: { d1: [8.88, '15h-16h'], d2: [5.56, '14h-14h'], d3: [6.1, '15h-15h30'] },
      25: { d2: [20, '01h-05h'] },
      26: { d1: [46.9, '18h30-19h30'], d2: [44.44, '17h-22h'], d3: [11.1, '18h-19h'] },
      27: { d1: [13, '18h-19h'], d2: [11.11, '18h-22h'], d3: [33.05, '16h40-21h'] },
      29: { d1: [2.78, '20h-22h'], d2: [4.17, '21h-24h'], d3: [9.7, '22h-22h40'] },
      30: { d1: [38.61, '13h50-15h30'], d3: [22.78, '13h30-14h50'] }
    },
    10: {
      4: { d1: [39.6, '11h-13h'], d2: [7.78, '11h30-13h'], d3: [10.56, '10h55-13h'] },
      5: { d1: [14.72, '11h-13h'] },
      7: { d3: [26.11, '1h-4h'] },
      11: { d2: [4.21, '18h-18h45'], d3: [16.67, '18h-18h45'] },
      12: { d2: [5.56, '8h-9h'] },
      13: { d1: [13.89, '20h-22h'], d2: [5.56, '21h-23h'] },
      18: { d2: [16.11, '19h-21h'], d3: [28.56, '18h30-20h'] },
      25: { d2: [6.4, '18h-20h'], d3: [10.55, '2h-4h30'] },
      27: { d3: [19.4, '18h-19h'] },
      30: { d3: [14, '12h-15h30'] },
      31: { d2: [15, '13h-15h'] }
    },
    11: {
      14: { d3: [14.44, '17h30-22h10'] }
    }
  };

  function createEmptyYearDays() {
    return {};
  }

  function buildSeedData() {
    const data = {
      years: {
        2023: { days: createEmptyYearDays(), summaryFallback: HISTORICAL_MONTHLY_SUMMARY[2023] },
        2024: { days: createEmptyYearDays(), summaryFallback: HISTORICAL_MONTHLY_SUMMARY[2024] },
        2025: { days: createEmptyYearDays(), summaryFallback: HISTORICAL_MONTHLY_SUMMARY[2025] },
        2026: { days: JSON.parse(JSON.stringify(SEED_2026_DAYS)) }
      }
    };
    return data;
  }

  class RainReportController {
    constructor() {
      this.data = this.loadData();
      this.meta = this.loadMeta();
      const now = new Date();
      const defaultYear = this.data.years[now.getFullYear()] ? now.getFullYear() : 2026;
      this.selectedYear = defaultYear;
      this.selectedMonth = now.getMonth() + 1;
      this.selectedDay = now.getDate();
      this.activeSubTab = 'monthly'; // 'monthly' | 'annual' | 'multiyear'
      this.mountedContainers = new Map();
    }

    loadData() {
      try {
        const raw = localStorage.getItem(RAIN_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.years) return parsed;
        }
      } catch (e) {
        console.warn('Lỗi đọc dữ liệu lượng mưa:', e);
      }
      const seed = buildSeedData();
      this.saveData(seed);
      return seed;
    }

    saveData(dataObj = this.data) {
      try {
        localStorage.setItem(RAIN_STORAGE_KEY, JSON.stringify(dataObj));
      } catch (e) {
        console.error('Lỗi lưu dữ liệu lượng mưa:', e);
      }
    }

    loadMeta() {
      try {
        const raw = localStorage.getItem(RAIN_META_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return {
        lapBieu: 'Phạm Thị Thu Sương',
        truongPhong: 'Nguyễn Lập Trường'
      };
    }

    saveMeta() {
      try {
        localStorage.setItem(RAIN_META_KEY, JSON.stringify(this.meta));
      } catch (e) {}
    }

    getSortedYears() {
      return Object.keys(this.data.years)
        .map(y => parseInt(y, 10))
        .filter(y => !isNaN(y))
        .sort((a, b) => a - b);
    }

    ensureYear(year) {
      if (!this.data.years[year]) {
        this.data.years[year] = { days: {} };
        this.saveData();
      }
    }

    getDayEntry(year, month, day) {
      const yObj = this.data.years[year];
      if (!yObj || !yObj.days || !yObj.days[month] || !yObj.days[month][day]) {
        return { d1: [0, ''], d2: [0, ''], d3: [0, ''] };
      }
      const raw = yObj.days[month][day];
      return {
        d1: Array.isArray(raw.d1) ? [Number(raw.d1[0]) || 0, raw.d1[1] || ''] : [0, ''],
        d2: Array.isArray(raw.d2) ? [Number(raw.d2[0]) || 0, raw.d2[1] || ''] : [0, ''],
        d3: Array.isArray(raw.d3) ? [Number(raw.d3[0]) || 0, raw.d3[1] || ''] : [0, '']
      };
    }

    setDayTeamEntry(year, month, day, teamKey, amount, timeRange) {
      this.ensureYear(year);
      const yObj = this.data.years[year];
      if (!yObj.days) yObj.days = {};
      if (!yObj.days[month]) yObj.days[month] = {};
      if (!yObj.days[month][day]) yObj.days[month][day] = {};

      const num = parseFloat(amount);
      const cleanAmt = (!isNaN(num) && num > 0) ? Math.round(num * 100) / 100 : 0;
      const cleanTime = (timeRange || '').trim();

      if (cleanAmt === 0 && cleanTime === '') {
        delete yObj.days[month][day][teamKey];
        if (Object.keys(yObj.days[month][day]).length === 0) {
          delete yObj.days[month][day];
        }
      } else {
        yObj.days[month][day][teamKey] = [cleanAmt, cleanTime];
      }

      // Khi người dùng đã tự nhập liệu cho năm có summaryFallback, xóa fallback của tháng đó nếu có dữ liệu ngày
      this.saveData();
    }

    // Trung bình cộng lượng mưa các đội có mưa trong ngày
    calcDayAvg(entry) {
      const vals = [entry.d1[0], entry.d2[0], entry.d3[0]].filter(v => v > 0);
      if (vals.length === 0) return 0;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    }

    hasEntryData(entry) {
      return (
        entry.d1[0] > 0 || entry.d1[1] !== '' ||
        entry.d2[0] > 0 || entry.d2[1] !== '' ||
        entry.d3[0] > 0 || entry.d3[1] !== ''
      );
    }

    getYearActiveDays(year) {
      const activeDays = [];
      for (let d = 1; d <= 31; d++) {
        let hasAny = false;
        for (let m = 1; m <= 12; m++) {
          if (this.hasEntryData(this.getDayEntry(year, m, d))) {
            hasAny = true;
            break;
          }
        }
        if (hasAny) activeDays.push(d);
      }
      return activeDays;
    }

    hasDayData(year, month) {
      const yObj = this.data.years[year];
      return !!(yObj && yObj.days && yObj.days[month] && Object.keys(yObj.days[month]).length > 0);
    }

    calcMonthStats(year, month) {
      const yObj = this.data.years[year];
      let sumD1 = 0;
      let sumD2 = 0;
      let sumD3 = 0;
      let rainDays = 0;

      const useDayDetails = this.hasDayData(year, month) || !(yObj && yObj.summaryFallback);
      if (useDayDetails) {
        for (let d = 1; d <= 31; d++) {
          const e = this.getDayEntry(year, month, d);
          sumD1 += e.d1[0];
          sumD2 += e.d2[0];
          sumD3 += e.d3[0];
          if (e.d1[0] > 0 || e.d2[0] > 0 || e.d3[0] > 0) {
            rainDays++;
          }
        }
        const avgCompany = (sumD1 + sumD2 + sumD3) / 3;
        return { sumD1, sumD2, sumD3, avgCompany, rainDays };
      } else {
        const fb = yObj.summaryFallback.find(m => m.month === month);
        const rain = fb ? fb.rain : 0;
        const days = fb ? fb.days : 0;
        return { sumD1: rain, sumD2: rain, sumD3: rain, avgCompany: rain, rainDays: days };
      }
    }

    calcYearStats(year) {
      const months = [];
      let totalD1 = 0;
      let totalD2 = 0;
      let totalD3 = 0;
      let totalRain = 0;
      let totalDays = 0;

      for (let m = 1; m <= 12; m++) {
        const st = this.calcMonthStats(year, m);
        months.push({ month: m, ...st });
        totalD1 += st.sumD1;
        totalD2 += st.sumD2;
        totalD3 += st.sumD3;
        totalRain += st.avgCompany;
        totalDays += st.rainDays;
      }

      const quarters = [
        { label: 'Quý I', months: [1, 2, 3] },
        { label: 'Quý II', months: [4, 5, 6] },
        { label: 'Quý III', months: [7, 8, 9] },
        { label: 'Quý IV', months: [10, 11, 12] }
      ].map(q => {
        let rain = 0;
        let days = 0;
        q.months.forEach(m => {
          const ms = months[m - 1];
          rain += ms.avgCompany;
          days += ms.rainDays;
        });
        return { label: q.label, rain, days };
      });

      return { year, months, quarters, totalD1, totalD2, totalD3, totalRain, totalDays };
    }

    fmtNum(num, digits = 2) {
      const n = Number(num) || 0;
      if (Math.abs(n) < 1e-9) return '0';
      return Number(n.toFixed(digits)).toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: digits
      });
    }

    fmtRawNum(num, digits = 2) {
      const n = Number(num) || 0;
      if (Math.abs(n) < 1e-9) return 0;
      return Math.round(n * Math.pow(10, digits)) / Math.pow(10, digits);
    }

    // Xác định quyền đội của người đang đăng nhập
    getTeamKeyFromUser(userTeam) {
      if (userTeam === 'Đội 01') return 'd1';
      if (userTeam === 'Đội 02') return 'd2';
      if (userTeam === 'Đội 03') return 'd3';
      if (userTeam === 'ADMIN') return 'ALL';
      return 'NONE';
    }

    mount(containerId, options = {}) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const mode = options.mode || 'client'; // 'client' | 'admin'
      const teamName = options.team || 'ADMIN';
      const readOnly = !!options.readOnly;
      this.mountedContainers.set(containerId, { mode, teamName, readOnly });
      this.renderWorkspace(containerId);
    }

    refreshAllMounted() {
      this.mountedContainers.forEach((_, cid) => {
        if (document.getElementById(cid)) {
          this.renderWorkspace(cid);
        }
      });
    }

    renderWorkspace(containerId) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const ctx = this.mountedContainers.get(containerId) || { mode: 'client', teamName: 'ADMIN', readOnly: false };
      const readOnly = !!ctx.readOnly;
      const isAdmin = !readOnly && (ctx.mode === 'admin' || ctx.teamName === 'ADMIN');
      const userTeamKey = readOnly ? 'NONE' : (isAdmin ? 'ALL' : this.getTeamKeyFromUser(ctx.teamName));
      const years = this.getSortedYears();
      const yearStats = this.calcYearStats(this.selectedYear);
      const monthStats = yearStats.months[this.selectedMonth - 1];

      const dayEntry = this.getDayEntry(this.selectedYear, this.selectedMonth, this.selectedDay);
      const dayAvg = this.calcDayAvg(dayEntry);

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Header & Thanh công cụ -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center text-base">
                  <i class="fa-solid fa-cloud-rain"></i>
                </span>
                <div>
                  <h2 class="font-bold text-slate-800 text-sm sm:text-base uppercase">Báo Cáo Lượng Mưa</h2>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span class="text-xs font-bold text-slate-600">Năm:</span>
                <select data-rain-role="select-year" class="bg-transparent text-xs font-extrabold text-sky-800 outline-none cursor-pointer">
                  ${years.map(y => `<option value="${y}" ${y === this.selectedYear ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
                <button type="button" data-rain-action="add-year" title="Thêm năm mới" class="text-sky-600 hover:text-sky-800 text-xs px-1 font-bold">
                  <i class="fa-solid fa-plus-circle"></i>
                </button>
              </div>

              <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span class="text-xs font-bold text-slate-600">Tháng:</span>
                <select data-rain-role="select-month" class="bg-transparent text-xs font-extrabold text-sky-800 outline-none cursor-pointer">
                  ${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<option value="${m}" ${m === this.selectedMonth ? 'selected' : ''}>Tháng ${m}</option>`).join('')}
                </select>
              </div>

              ${ctx.mode === 'admin' ? `
                <button type="button" data-rain-action="open-history"
                  class="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-clock-rotate-left text-amber-600"></i>
                  <span>Lịch sử</span>
                </button>

                <button type="button" data-rain-action="export-excel"
                  class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-file-excel"></i>
                  <span>Xuất Excel</span>
                </button>

                <button type="button" data-rain-action="export-image"
                  class="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95">
                  <i class="fa-solid fa-image"></i>
                  <span>Xuất Ảnh</span>
                </button>
              ` : ''}

              <button type="button" data-rain-action="reset-seed" title="Khôi phục dữ liệu mẫu 2023-2026"
                class="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold px-2.5 py-2 rounded-lg flex items-center gap-1 transition">
                <i class="fa-solid fa-rotate-left"></i>
                <span class="hidden sm:inline">Dữ liệu mẫu</span>
              </button>
            </div>
          </div>

          <!-- Thẻ thống kê nhanh -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Lượng mưa Tháng ${this.selectedMonth}/${this.selectedYear}</div>
              <div class="text-lg font-black text-sky-700 mt-0.5">${this.fmtNum(monthStats.avgCompany)} <span class="text-xs font-semibold text-slate-500">mm</span></div>
              <div class="text-[11px] text-slate-500 mt-0.5">Đ1: ${this.fmtNum(monthStats.sumD1)} | Đ2: ${this.fmtNum(monthStats.sumD2)} | Đ3: ${this.fmtNum(monthStats.sumD3)}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Số ngày mưa Tháng ${this.selectedMonth}</div>
              <div class="text-lg font-black text-indigo-700 mt-0.5">${monthStats.rainDays} <span class="text-xs font-semibold text-slate-500">ngày</span></div>
              <div class="text-[11px] text-slate-500 mt-0.5">Tính ngày có ít nhất 1 đội mưa</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng BQ Công ty Năm ${this.selectedYear}</div>
              <div class="text-lg font-black text-emerald-700 mt-0.5">${this.fmtNum(yearStats.totalRain)} <span class="text-xs font-semibold text-slate-500">mm</span></div>
              <div class="text-[11px] text-slate-500 mt-0.5">Đ1: ${this.fmtNum(yearStats.totalD1)} | Đ2: ${this.fmtNum(yearStats.totalD2)} | Đ3: ${this.fmtNum(yearStats.totalD3)}</div>
            </div>
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
              <div class="text-[11px] font-semibold text-slate-400 uppercase">Tổng số ngày mưa Năm ${this.selectedYear}</div>
              <div class="text-lg font-black text-amber-600 mt-0.5">${yearStats.totalDays} <span class="text-xs font-semibold text-slate-500">ngày</span></div>
              <div class="text-[11px] text-slate-500 mt-0.5">Cập nhật tự động theo 12 tháng</div>
            </div>
          </div>

          <!-- Phiếu nhập nhanh theo ngày -->
          ${readOnly ? `
            <div class="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-3 flex items-center gap-2 text-xs font-bold">
              <i class="fa-solid fa-eye text-amber-600 text-sm"></i>
              <span>Chế độ Chỉ Xem — Tài khoản của bạn chỉ được xem và xuất Báo Cáo Lượng Mưa.</span>
            </div>
          ` : `
          <div class="bg-white rounded-xl shadow-sm border border-sky-200 overflow-hidden">
            <div class="bg-sky-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div class="font-bold text-xs sm:text-sm flex items-center gap-2">
                <i class="fa-solid fa-pen-to-square text-sky-300"></i>
                <span>NHẬP NHANH LƯỢNG MƯA THEO NGÀY (${isAdmin ? 'Tất cả 3 Đội' : ctx.teamName})</span>
              </div>
              <div class="flex items-center gap-2 text-xs">
                <span class="text-sky-200">Ngày:</span>
                <select data-rain-role="select-day" class="bg-sky-800 border border-sky-600 text-white rounded px-2 py-1 font-bold outline-none cursor-pointer">
                  ${Array.from({ length: 31 }, (_, i) => i + 1).map(d => `<option value="${d}" ${d === this.selectedDay ? 'selected' : ''}>Ngày ${d}</option>`).join('')}
                </select>
                <span class="text-sky-200">BQ CTY: <b class="text-amber-300">${this.fmtNum(dayAvg)} mm</b></span>
              </div>
            </div>

            <div class="p-4">
              ${(() => {
                const allTeams = ['d1', 'd2', 'd3'];
                const visibleTeams = isAdmin ? allTeams : allTeams.filter(tk => tk === userTeamKey);
                return `
                  <div class="grid grid-cols-1 ${visibleTeams.length > 1 ? 'md:grid-cols-3' : ''} gap-3">
                    ${visibleTeams.map(tk => {
                      const idx = allTeams.indexOf(tk);
                      const label = `ĐỘI ${idx + 1}`;
                      const editable = isAdmin || userTeamKey === tk;
                      const val = dayEntry[tk][0] > 0 ? dayEntry[tk][0] : '';
                      const time = dayEntry[tk][1] || '';
                      return `
                        <div class="rounded-xl border ${editable ? 'border-sky-300 bg-sky-50/50' : 'border-slate-200 bg-slate-50 opacity-80'} p-3">
                          <div class="flex items-center justify-between mb-2">
                            <span class="font-extrabold text-xs ${editable ? 'text-sky-900' : 'text-slate-600'}">${label}</span>
                            ${!editable ? '<span class="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">Chỉ xem</span>' : '<span class="text-[10px] bg-sky-600 text-white px-1.5 py-0.5 rounded font-semibold">Đang nhập</span>'}
                          </div>
                          <div class="grid grid-cols-2 gap-2">
                            <div>
                              <label class="block text-[11px] font-semibold text-slate-500 mb-1">Lượng mưa (mm)</label>
                              <input type="number" step="0.01" min="0" placeholder="0"
                                data-rain-quick-amt="${tk}" value="${val}" ${editable ? '' : 'disabled'}
                                class="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-sky-500 outline-none">
                            </div>
                            <div>
                              <label class="block text-[11px] font-semibold text-slate-500 mb-1">Thời gian mưa</label>
                              <input type="text" placeholder="VD: 19h-21h"
                                data-rain-quick-time="${tk}" value="${this.escapeHtml(time)}" ${editable ? '' : 'disabled'}
                                class="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-sky-500 outline-none">
                            </div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                `;
              })()}

              <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] text-slate-500">
                  <i class="fa-solid fa-circle-info text-sky-600 mr-1"></i>
                  Nhập lượng mưa (mm) và thời gian mưa (vd: <code>18h-21h</code> hoặc <code>mưa nhỏ</code>), sau đó bấm <b>Lưu Ngày ${this.selectedDay}/${this.selectedMonth}/${this.selectedYear}</b>.
                </span>
                <button type="button" data-rain-action="save-quick-day"
                  class="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm flex items-center gap-1.5 transition active:scale-95">
                  <i class="fa-solid fa-floppy-disk"></i>
                  <span>Lưu Ngày ${this.selectedDay}/${this.selectedMonth}/${this.selectedYear}</span>
                </button>
              </div>
            </div>
          </div>
          `}

          <!-- Điều hướng 3 dạng bảng theo file mẫu -->
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="bg-slate-800 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                <button type="button" data-rain-subtab="monthly"
                  class="px-3 py-1.5 rounded-lg transition ${this.activeSubTab === 'monthly' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-700'}">
                  <i class="fa-solid fa-calendar-days mr-1"></i> Chi Tiết Tháng ${this.selectedMonth}/${this.selectedYear}
                </button>
                <button type="button" data-rain-subtab="annual"
                  class="px-3 py-1.5 rounded-lg transition ${this.activeSubTab === 'annual' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-700'}">
                  <i class="fa-solid fa-table mr-1"></i> Tổng Hợp 12 Tháng Năm ${this.selectedYear}
                </button>
                <button type="button" data-rain-subtab="multiyear"
                  class="px-3 py-1.5 rounded-lg transition ${this.activeSubTab === 'multiyear' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-700'}">
                  <i class="fa-solid fa-chart-column mr-1"></i> Tổng Hợp Qua Các Năm
                </button>
              </div>
            </div>

            <div class="p-3 sm:p-4" id="${containerId}-table-wrap">
              ${this.renderActiveSubTab(isAdmin, userTeamKey)}
            </div>
          </div>
        </div>
      `;

      this.bindContainerEvents(containerId, isAdmin, userTeamKey);
    }

    renderActiveSubTab(isAdmin, userTeamKey) {
      if (this.activeSubTab === 'annual') {
        return this.renderAnnualMatrixTable();
      }
      if (this.activeSubTab === 'multiyear') {
        return this.renderMultiYearTable();
      }
      return this.renderMonthlyDetailTable(isAdmin, userTeamKey);
    }

    renderMonthlyDetailTable(isAdmin, userTeamKey) {
      const mStats = this.calcMonthStats(this.selectedYear, this.selectedMonth);
      let rowsHtml = '';
      for (let d = 1; d <= 31; d++) {
        const e = this.getDayEntry(this.selectedYear, this.selectedMonth, d);
        if (!this.hasEntryData(e)) continue;
        const avg = this.calcDayAvg(e);
        const hasRain = e.d1[0] > 0 || e.d2[0] > 0 || e.d3[0] > 0;
        const rowBg = hasRain ? 'bg-sky-50/40' : 'bg-white';

        const renderTeamCells = (tk) => {
          const editable = isAdmin || userTeamKey === tk;
          const amt = e[tk][0] > 0 ? e[tk][0] : '';
          const tm = e[tk][1] || '';
          if (editable) {
            return `
              <td class="p-1 border-r border-slate-200 w-20">
                <input type="number" step="0.01" min="0" value="${amt}" placeholder="-"
                  data-rain-cell-day="${d}" data-rain-cell-team="${tk}" data-rain-cell-field="amt"
                  class="w-full text-center text-xs font-semibold py-1 px-1 rounded border border-transparent hover:border-slate-300 focus:border-sky-500 focus:bg-white bg-transparent outline-none">
              </td>
              <td class="p-1 border-r border-slate-200 min-w-[95px]">
                <input type="text" value="${this.escapeHtml(tm)}" placeholder=""
                  data-rain-cell-day="${d}" data-rain-cell-team="${tk}" data-rain-cell-field="time"
                  class="w-full text-center text-[11px] py-1 px-1 rounded border border-transparent hover:border-slate-300 focus:border-sky-500 focus:bg-white bg-transparent outline-none">
              </td>
            `;
          }
          return `
            <td class="p-1.5 border-r border-slate-200 text-center text-xs text-slate-600">${amt !== '' ? this.fmtNum(amt) : ''}</td>
            <td class="p-1.5 border-r border-slate-200 text-center text-[11px] text-slate-500">${this.escapeHtml(tm)}</td>
          `;
        };

        rowsHtml += `
          <tr class="border-b border-slate-200 ${rowBg} hover:bg-slate-50">
            <td class="p-1.5 border-r border-slate-200 text-center font-bold text-slate-700">${d}</td>
            ${renderTeamCells('d1')}
            ${renderTeamCells('d2')}
            ${renderTeamCells('d3')}
            <td class="p-1.5 text-center font-bold text-xs ${avg > 0 ? 'text-sky-700' : 'text-slate-400'}">${avg > 0 ? this.fmtNum(avg) : '0'}</td>
          </tr>
        `;
      }

      if (!rowsHtml) {
        rowsHtml = `
          <tr>
            <td colspan="8" class="p-6 text-center text-slate-400 italic">
              Chưa có ngày nào có dữ liệu mưa trong Tháng ${this.selectedMonth}/${this.selectedYear}. Dùng ô "Nhập nhanh theo ngày" ở trên để thêm mới.
            </td>
          </tr>
        `;
      }

      return `
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>Bảng nhập liệu chi tiết <b>Tháng ${this.selectedMonth}/${this.selectedYear}</b> (Đơn vị tính: <b>mm</b>). Sửa trực tiếp trên ô, tự động lưu khi rời ô.</span>
        </div>
        <div class="table-responsive border border-slate-300 rounded-lg">
          <table class="w-full text-xs border-collapse">
            <thead>
              <tr class="bg-slate-100 text-slate-800 font-bold text-center border-b border-slate-300">
                <th rowspan="2" class="p-2 border-r border-slate-300 w-12">Ngày</th>
                <th colspan="2" class="p-1.5 border-r border-slate-300 bg-emerald-50">ĐỘI 1</th>
                <th colspan="2" class="p-1.5 border-r border-slate-300 bg-blue-50">ĐỘI 2</th>
                <th colspan="2" class="p-1.5 border-r border-slate-300 bg-amber-50">ĐỘI 3</th>
                <th rowspan="2" class="p-2 w-24 bg-sky-50 text-sky-900">Cộng BQ CTY</th>
              </tr>
              <tr class="bg-slate-50 text-slate-600 font-semibold text-center border-b border-slate-300 text-[11px]">
                <th class="p-1 border-r border-slate-300">Lượng mưa</th>
                <th class="p-1 border-r border-slate-300">Thời gian mưa</th>
                <th class="p-1 border-r border-slate-300">Lượng mưa</th>
                <th class="p-1 border-r border-slate-300">Thời gian mưa</th>
                <th class="p-1 border-r border-slate-300">Lượng mưa</th>
                <th class="p-1 border-r border-slate-300">Thời gian mưa</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
            <tfoot>
              <tr class="bg-emerald-50 font-extrabold text-emerald-950 border-t-2 border-emerald-600 text-center">
                <td class="p-2 border-r border-slate-300">Cộng</td>
                <td class="p-2 border-r border-slate-300">${this.fmtNum(mStats.sumD1)}</td>
                <td class="p-2 border-r border-slate-300"></td>
                <td class="p-2 border-r border-slate-300">${this.fmtNum(mStats.sumD2)}</td>
                <td class="p-2 border-r border-slate-300"></td>
                <td class="p-2 border-r border-slate-300">${this.fmtNum(mStats.sumD3)}</td>
                <td class="p-2 border-r border-slate-300"></td>
                <td class="p-2 text-sky-800">${this.fmtNum(mStats.avgCompany)}</td>
              </tr>
              <tr class="bg-amber-50 font-bold text-amber-900 border-t border-slate-300 text-center">
                <td colspan="7" class="p-2 border-r border-slate-300 text-left pl-3">Số ngày mưa trong tháng ${this.selectedMonth}</td>
                <td class="p-2 text-amber-800 font-extrabold">${mStats.rainDays}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div class="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label class="block font-bold text-slate-600 mb-1">Người lập biểu (in trên báo cáo):</label>
            <input type="text" data-rain-meta="lapBieu" value="${this.escapeHtml(this.meta.lapBieu)}" placeholder="Nhập họ tên người lập biểu"
              class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 focus:ring-2 focus:ring-sky-500 outline-none">
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-1">TP.QLKT (in trên báo cáo):</label>
            <input type="text" data-rain-meta="truongPhong" value="${this.escapeHtml(this.meta.truongPhong)}" placeholder="Nhập họ tên TP.QLKT"
              class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-800 focus:ring-2 focus:ring-sky-500 outline-none">
          </div>
        </div>
      `;
    }

    renderAnnualMatrixTable() {
      const y = this.selectedYear;
      const yStats = this.calcYearStats(y);

      let bodyRows = '';
      for (let d = 1; d <= 31; d++) {
        let dayTotalD1 = 0;
        let dayTotalD2 = 0;
        let dayTotalD3 = 0;
        let monthCells = '';
        for (let m = 1; m <= 12; m++) {
          const e = this.getDayEntry(y, m, d);
          const avg = this.calcDayAvg(e);
          dayTotalD1 += e.d1[0];
          dayTotalD2 += e.d2[0];
          dayTotalD3 += e.d3[0];
          monthCells += `
            <td class="p-1 border border-slate-300 text-center">${e.d1[0] > 0 ? this.fmtNum(e.d1[0]) : ''}</td>
            <td class="p-1 border border-slate-300 text-center text-[10px] text-slate-500 whitespace-nowrap">${this.escapeHtml(e.d1[1])}</td>
            <td class="p-1 border border-slate-300 text-center">${e.d2[0] > 0 ? this.fmtNum(e.d2[0]) : ''}</td>
            <td class="p-1 border border-slate-300 text-center text-[10px] text-slate-500 whitespace-nowrap">${this.escapeHtml(e.d2[1])}</td>
            <td class="p-1 border border-slate-300 text-center">${e.d3[0] > 0 ? this.fmtNum(e.d3[0]) : ''}</td>
            <td class="p-1 border border-slate-300 text-center text-[10px] text-slate-500 whitespace-nowrap">${this.escapeHtml(e.d3[1])}</td>
            <td class="p-1 border border-slate-300 text-center font-semibold bg-sky-50/40">${avg > 0 ? this.fmtNum(avg) : '0'}</td>
          `;
        }
        const dayAvgYear = (dayTotalD1 + dayTotalD2 + dayTotalD3) / 3;
        bodyRows += `
          <tr class="hover:bg-slate-50">
            <td class="p-1 border border-slate-300 text-center font-bold sticky left-0 bg-white">${d}</td>
            ${monthCells}
            <td class="p-1 border border-slate-300 text-center font-semibold">${this.fmtNum(dayTotalD1)}</td>
            <td class="p-1 border border-slate-300 text-center font-semibold">${this.fmtNum(dayTotalD2)}</td>
            <td class="p-1 border border-slate-300 text-center font-semibold">${this.fmtNum(dayTotalD3)}</td>
            <td class="p-1 border border-slate-300 text-center font-bold bg-emerald-50 text-emerald-900">${this.fmtNum(dayAvgYear)}</td>
          </tr>
        `;
      }

      const monthSumCells = yStats.months.map(ms => `
        <td class="p-1 border border-slate-300 text-center">${this.fmtNum(ms.sumD1)}</td>
        <td class="p-1 border border-slate-300"></td>
        <td class="p-1 border border-slate-300 text-center">${this.fmtNum(ms.sumD2)}</td>
        <td class="p-1 border border-slate-300"></td>
        <td class="p-1 border border-slate-300 text-center">${this.fmtNum(ms.sumD3)}</td>
        <td class="p-1 border border-slate-300"></td>
        <td class="p-1 border border-slate-300 text-center text-sky-900">${this.fmtNum(ms.avgCompany)}</td>
      `).join('');

      const monthDayCountCells = yStats.months.map(ms => `
        <td colspan="6" class="p-1 border border-slate-300"></td>
        <td class="p-1 border border-slate-300 text-center font-bold text-amber-900">${ms.rainDays}</td>
      `).join('');

      return `
        <div id="rain-print-annual-area" class="bg-white">
          <div class="flex flex-wrap justify-between text-xs font-bold mb-2">
            <div>
              <div>CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE</div>
              <div>PHÒNG QUẢN LÝ KỸ THUẬT</div>
            </div>
            <div class="text-right">
              <div>VƯƠNG QUỐC CAMPUCHIA</div>
              <div class="font-normal">Dân Tộc - Tôn Giáo - Quốc Vương</div>
            </div>
          </div>
          <div class="text-center font-bold text-sm uppercase mb-1">TỔNG HỢP LƯỢNG MƯA QUA CÁC THÁNG NĂM ${y}</div>
          <div class="text-xs italic mb-2">Đơn vị tính: mm</div>

          <div class="table-responsive border border-slate-300 rounded">
            <table class="text-[11px] border-collapse min-w-max">
              <thead>
                <tr class="bg-slate-100 font-bold text-center">
                  <th rowspan="3" class="p-1.5 border border-slate-300 sticky left-0 bg-slate-100 z-10">Ngày</th>
                  ${Array.from({ length: 12 }, (_, i) => `<th colspan="7" class="p-1 border border-slate-300">Tháng ${i + 1}</th>`).join('')}
                  <th colspan="4" class="p-1 border border-slate-300 bg-emerald-100">Tổng lượng mưa cả năm</th>
                </tr>
                <tr class="bg-slate-50 font-bold text-center">
                  ${Array.from({ length: 12 }, () => `
                    <th colspan="2" class="p-1 border border-slate-300">ĐỘI 1</th>
                    <th colspan="2" class="p-1 border border-slate-300">ĐỘI 2</th>
                    <th colspan="2" class="p-1 border border-slate-300">ĐỘI 3</th>
                    <th rowspan="2" class="p-1 border border-slate-300 bg-sky-50">Cộng BQ CTY</th>
                  `).join('')}
                  <th rowspan="2" class="p-1 border border-slate-300 bg-emerald-50">ĐỘI 1</th>
                  <th rowspan="2" class="p-1 border border-slate-300 bg-emerald-50">ĐỘI 2</th>
                  <th rowspan="2" class="p-1 border border-slate-300 bg-emerald-50">ĐỘI 3</th>
                  <th rowspan="2" class="p-1 border border-slate-300 bg-emerald-100">Cộng BQ CTY</th>
                </tr>
                <tr class="bg-slate-50 text-[10px] font-semibold text-center">
                  ${Array.from({ length: 12 }, () => `
                    <th class="p-1 border border-slate-300">Lượng mưa</th>
                    <th class="p-1 border border-slate-300">Thời gian mưa</th>
                    <th class="p-1 border border-slate-300">Lượng mưa</th>
                    <th class="p-1 border border-slate-300">Thời gian mưa</th>
                    <th class="p-1 border border-slate-300">Lượng mưa</th>
                    <th class="p-1 border border-slate-300">Thời gian mưa</th>
                  `).join('')}
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
              <tfoot>
                <tr class="bg-emerald-50 font-bold">
                  <td class="p-1 border border-slate-300 text-center sticky left-0 bg-emerald-50">Cộng</td>
                  ${monthSumCells}
                  <td class="p-1 border border-slate-300 text-center">${this.fmtNum(yStats.totalD1)}</td>
                  <td class="p-1 border border-slate-300 text-center">${this.fmtNum(yStats.totalD2)}</td>
                  <td class="p-1 border border-slate-300 text-center">${this.fmtNum(yStats.totalD3)}</td>
                  <td class="p-1 border border-slate-300 text-center text-emerald-900">${this.fmtNum(yStats.totalRain)}</td>
                </tr>
                <tr class="bg-amber-50 font-bold">
                  <td class="p-1 border border-slate-300 text-center sticky left-0 bg-amber-50">Số ngày mưa</td>
                  ${monthDayCountCells}
                  <td colspan="3" class="p-1 border border-slate-300"></td>
                  <td class="p-1 border border-slate-300 text-center text-amber-900">${yStats.totalDays}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div class="grid grid-cols-2 gap-4 text-center text-xs mt-6 pb-2">
            <div>
              <div class="font-bold uppercase">LẬP BIỂU</div>
              <div class="h-10"></div>
              <input type="text" data-rain-meta="lapBieu" value="${this.escapeHtml(this.meta.lapBieu)}" placeholder="Nhập tên người lập biểu"
                class="font-bold text-center bg-transparent border-b border-dashed border-slate-300 hover:border-sky-400 focus:border-sky-600 focus:bg-sky-50/40 px-2 py-1 rounded outline-none w-52 max-w-full">
            </div>
            <div>
              <div class="italic">Kratie, ngày ...... tháng ...... năm ${y}</div>
              <div class="font-bold uppercase mt-0.5">TP.QLKT</div>
              <div class="h-8"></div>
              <input type="text" data-rain-meta="truongPhong" value="${this.escapeHtml(this.meta.truongPhong)}" placeholder="Nhập tên TP.QLKT"
                class="font-bold text-center bg-transparent border-b border-dashed border-slate-300 hover:border-sky-400 focus:border-sky-600 focus:bg-sky-50/40 px-2 py-1 rounded outline-none w-52 max-w-full">
            </div>
          </div>
        </div>
      `;
    }

    renderMultiYearTable() {
      const years = this.getSortedYears();
      const statsByYear = {};
      years.forEach(y => {
        statsByYear[y] = this.calcYearStats(y);
      });

      const monthlyRows = Array.from({ length: 12 }, (_, idx) => {
        const m = idx + 1;
        return `
          <tr class="border-b border-slate-200 hover:bg-slate-50">
            <td rowspan="2" class="p-1.5 border border-slate-300 text-center font-bold bg-slate-50">Tháng ${m}</td>
            <td class="p-1.5 border border-slate-300">Lượng mưa</td>
            <td class="p-1.5 border border-slate-300 text-center">mm</td>
            ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right font-medium">${this.fmtNum(statsByYear[y].months[idx].avgCompany)}</td>`).join('')}
          </tr>
          <tr class="border-b border-slate-300 bg-slate-50/40 hover:bg-slate-50">
            <td class="p-1.5 border border-slate-300 text-slate-600">Số ngày mưa</td>
            <td class="p-1.5 border border-slate-300 text-center text-slate-600">ngày</td>
            ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right text-slate-700">${statsByYear[y].months[idx].rainDays}</td>`).join('')}
          </tr>
        `;
      }).join('');

      const quarterlyRows = [0, 1, 2, 3].map(qIdx => {
        const qLabel = statsByYear[years[0]].quarters[qIdx].label;
        return `
          <tr class="border-b border-slate-200 hover:bg-slate-50">
            <td rowspan="2" class="p-1.5 border border-slate-300 text-center font-bold bg-slate-50">${qLabel}</td>
            <td class="p-1.5 border border-slate-300">Lượng mưa</td>
            <td class="p-1.5 border border-slate-300 text-center">mm</td>
            ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right font-medium">${this.fmtNum(statsByYear[y].quarters[qIdx].rain)}</td>`).join('')}
          </tr>
          <tr class="border-b border-slate-300 bg-slate-50/40 hover:bg-slate-50">
            <td class="p-1.5 border border-slate-300 text-slate-600">Số ngày mưa</td>
            <td class="p-1.5 border border-slate-300 text-center text-slate-600">ngày</td>
            ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right text-slate-700">${statsByYear[y].quarters[qIdx].days}</td>`).join('')}
          </tr>
        `;
      }).join('');

      const totalRows = `
        <tr class="bg-emerald-50 font-extrabold text-emerald-950">
          <td rowspan="2" class="p-2 border border-slate-300 text-center">Cộng năm</td>
          <td class="p-1.5 border border-slate-300">Lượng mưa</td>
          <td class="p-1.5 border border-slate-300 text-center">mm</td>
          ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right">${this.fmtNum(statsByYear[y].totalRain)}</td>`).join('')}
        </tr>
        <tr class="bg-amber-50 font-bold text-amber-950">
          <td class="p-1.5 border border-slate-300">Số ngày mưa</td>
          <td class="p-1.5 border border-slate-300 text-center">ngày</td>
          ${years.map(y => `<td class="p-1.5 border border-slate-300 text-right">${statsByYear[y].totalDays}</td>`).join('')}
        </tr>
      `;

      return `
        <div id="rain-print-multiyear-area" class="bg-white p-2 sm:p-4 max-w-4xl mx-auto">
          <div class="flex flex-wrap justify-between text-xs font-bold mb-3">
            <div>
              <div>CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE</div>
              <div>PHÒNG QUẢN LÝ KỸ THUẬT</div>
            </div>
            <div class="text-right">
              <div>VƯƠNG QUỐC CAMPUCHIA</div>
              <div class="font-normal">Dân tộc - Tôn giáo - Quốc vương</div>
            </div>
          </div>

          <div class="text-center font-bold text-sm sm:text-base uppercase mb-4">
            BẢNG TỔNG HỢP SỐ NGÀY VÀ LƯỢNG MƯA QUA CÁC NĂM
          </div>

          <div class="font-bold text-xs mb-1.5">* Tổng hợp hàng tháng</div>
          <div class="table-responsive mb-5">
            <table class="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr class="bg-slate-100 font-bold text-center">
                  <th class="p-2 border border-slate-300 w-24">Thời điểm</th>
                  <th class="p-2 border border-slate-300 w-28">Nội dung</th>
                  <th class="p-2 border border-slate-300 w-16">ĐVT</th>
                  ${years.map(y => `<th class="p-2 border border-slate-300">${y}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${monthlyRows}
                ${totalRows}
              </tbody>
            </table>
          </div>

          <div class="font-bold text-xs mb-1.5">* Tổng hợp hàng quý</div>
          <div class="table-responsive mb-5">
            <table class="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr class="bg-slate-100 font-bold text-center">
                  <th class="p-2 border border-slate-300 w-24">Thời điểm</th>
                  <th class="p-2 border border-slate-300 w-28">Nội dung</th>
                  <th class="p-2 border border-slate-300 w-16">ĐVT</th>
                  ${years.map(y => `<th class="p-2 border border-slate-300">${y}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${quarterlyRows}
                ${totalRows}
              </tbody>
            </table>
          </div>

          <div class="flex justify-end text-center text-xs mt-4 pr-6">
            <div>
              <div class="font-bold uppercase">TP.QUẢN LÝ KỸ THUẬT</div>
              <div class="h-12"></div>
              <input type="text" data-rain-meta="truongPhong" value="${this.escapeHtml(this.meta.truongPhong)}" placeholder="Nhập tên TP.QLKT"
                class="font-bold text-center bg-transparent border-b border-dashed border-slate-300 hover:border-sky-400 focus:border-sky-600 focus:bg-sky-50/40 px-2 py-1 rounded outline-none w-52 max-w-full">
            </div>
          </div>
        </div>
      `;
    }

    bindContainerEvents(containerId, isAdmin, userTeamKey) {
      const container = document.getElementById(containerId);
      if (!container) return;

      const selYear = container.querySelector('[data-rain-role="select-year"]');
      if (selYear) {
        selYear.addEventListener('change', (e) => {
          this.selectedYear = parseInt(e.target.value, 10);
          this.refreshAllMounted();
        });
      }

      const selMonth = container.querySelector('[data-rain-role="select-month"]');
      if (selMonth) {
        selMonth.addEventListener('change', (e) => {
          this.selectedMonth = parseInt(e.target.value, 10);
          this.refreshAllMounted();
        });
      }

      const selDay = container.querySelector('[data-rain-role="select-day"]');
      if (selDay) {
        selDay.addEventListener('change', (e) => {
          this.selectedDay = parseInt(e.target.value, 10);
          this.refreshAllMounted();
        });
      }

      // Chuyển subtab
      container.querySelectorAll('[data-rain-subtab]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeSubTab = btn.getAttribute('data-rain-subtab');
          this.refreshAllMounted();
        });
      });

      // Thêm năm mới
      const btnAddYear = container.querySelector('[data-rain-action="add-year"]');
      if (btnAddYear) {
        btnAddYear.addEventListener('click', () => {
          const years = this.getSortedYears();
          const suggest = (years[years.length - 1] || 2026) + 1;
          const input = prompt('Nhập năm mới cần theo dõi lượng mưa (ví dụ: 2027):', String(suggest));
          if (!input) return;
          const yr = parseInt(input.trim(), 10);
          if (isNaN(yr) || yr < 2000 || yr > 2100) {
            this.notify('Năm không hợp lệ!', 'error');
            return;
          }
          this.ensureYear(yr);
          this.selectedYear = yr;
          this.refreshAllMounted();
          this.notify(`Đã thêm năm ${yr}`, 'success');
        });
      }

      // Lưu phiếu nhập nhanh theo ngày
      const btnSaveQuick = container.querySelector('[data-rain-action="save-quick-day"]');
      if (btnSaveQuick) {
        btnSaveQuick.addEventListener('click', () => {
          ['d1', 'd2', 'd3'].forEach(tk => {
            if (!isAdmin && userTeamKey !== tk) return;
            const amtEl = container.querySelector(`[data-rain-quick-amt="${tk}"]`);
            const timeEl = container.querySelector(`[data-rain-quick-time="${tk}"]`);
            if (amtEl && timeEl) {
              this.setDayTeamEntry(this.selectedYear, this.selectedMonth, this.selectedDay, tk, amtEl.value, timeEl.value);
            }
          });
          this.refreshAllMounted();
          this.notify(`Đã lưu lượng mưa ngày ${this.selectedDay}/${this.selectedMonth}/${this.selectedYear}`, 'success');
        });
      }

      // Sửa inline trên bảng chi tiết tháng
      container.querySelectorAll('[data-rain-cell-day]').forEach(inp => {
        inp.addEventListener('change', () => {
          const day = parseInt(inp.getAttribute('data-rain-cell-day'), 10);
          const tk = inp.getAttribute('data-rain-cell-team');
          const amtEl = container.querySelector(`[data-rain-cell-day="${day}"][data-rain-cell-team="${tk}"][data-rain-cell-field="amt"]`);
          const timeEl = container.querySelector(`[data-rain-cell-day="${day}"][data-rain-cell-team="${tk}"][data-rain-cell-field="time"]`);
          if (amtEl && timeEl) {
            this.setDayTeamEntry(this.selectedYear, this.selectedMonth, day, tk, amtEl.value, timeEl.value);
            this.refreshAllMounted();
          }
        });
      });

      // Khôi phục dữ liệu mẫu
      const btnReset = container.querySelector('[data-rain-action="reset-seed"]');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          if (!confirm('Khôi phục dữ liệu mẫu 2023–2026 từ file gốc? Dữ liệu bạn tự nhập thêm sẽ bị thay thế.')) return;
          this.data = buildSeedData();
          this.saveData();
          this.selectedYear = 2026;
          this.refreshAllMounted();
          this.notify('Đã khôi phục dữ liệu mẫu 2023–2026.', 'success');
        });
      }

      // Xuất Excel
      const btnExcel = container.querySelector('[data-rain-action="export-excel"]');
      if (btnExcel) {
        btnExcel.addEventListener('click', () => this.exportExcel());
      }

      // Xuất Ảnh
      const btnImage = container.querySelector('[data-rain-action="export-image"]');
      if (btnImage) {
        btnImage.addEventListener('click', () => this.exportImage(containerId));
      }

      // Cập nhật tên Lập biểu / TP.QLKT tùy ý
      container.querySelectorAll('[data-rain-meta]').forEach(inp => {
        inp.addEventListener('change', () => {
          const field = inp.getAttribute('data-rain-meta');
          this.meta[field] = inp.value.trim();
          this.saveMeta();
          this.notify('Đã cập nhật tên ký báo cáo!', 'success');
        });
      });

      // Mở Lịch sử lượng mưa
      const btnHistory = container.querySelector('[data-rain-action="open-history"]');
      if (btnHistory) {
        btnHistory.addEventListener('click', () => this.openHistoryModal(isAdmin, userTeamKey));
      }
    }

    openHistoryModal(isAdmin, userTeamKey) {
      let modal = document.getElementById('rain-history-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'rain-history-modal';
        modal.className = 'fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm';
        document.body.appendChild(modal);
      }

      const years = this.getSortedYears();
      const renderModalBody = (filterYear, filterMonth) => {
        const rows = [];
        for (let m = 1; m <= 12; m++) {
          if (filterMonth !== 'ALL' && m !== parseInt(filterMonth, 10)) continue;
          for (let d = 1; d <= 31; d++) {
            const e = this.getDayEntry(filterYear, m, d);
            if (!this.hasEntryData(e)) continue;
            const avg = this.calcDayAvg(e);
            rows.push({ year: filterYear, month: m, day: d, entry: e, avg });
          }
        }
        rows.sort((a, b) => (b.month - a.month) || (b.day - a.day));

        const listHtml = rows.length === 0
          ? `<div class="text-center py-8 text-slate-400 text-xs">Chưa có dữ liệu lượng mưa nào trong khoảng thời gian đã chọn.</div>`
          : `
            <div class="table-responsive border border-slate-200 rounded-lg">
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-100 text-slate-700 font-bold text-center border-b border-slate-200">
                    <th class="p-2 border-r border-slate-200">Ngày</th>
                    <th class="p-2 border-r border-slate-200">ĐỘI 1</th>
                    <th class="p-2 border-r border-slate-200">ĐỘI 2</th>
                    <th class="p-2 border-r border-slate-200">ĐỘI 3</th>
                    <th class="p-2 border-r border-slate-200">BQ CTY</th>
                    <th class="p-2 w-28">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(r => {
                    const fmtCell = (arr) => {
                      if (arr[0] <= 0 && !arr[1]) return '<span class="text-slate-300">-</span>';
                      const amt = arr[0] > 0 ? `<b>${this.fmtNum(arr[0])}</b> mm` : '0 mm';
                      const tm = arr[1] ? `<div class="text-[10px] text-slate-500">${this.escapeHtml(arr[1])}</div>` : '';
                      return `${amt}${tm}`;
                    };
                    return `
                      <tr class="border-b border-slate-100 hover:bg-sky-50/40 text-center">
                        <td class="p-2 border-r border-slate-200 font-bold text-slate-800 whitespace-nowrap">${String(r.day).padStart(2, '0')}/${String(r.month).padStart(2, '0')}/${r.year}</td>
                        <td class="p-2 border-r border-slate-200">${fmtCell(r.entry.d1)}</td>
                        <td class="p-2 border-r border-slate-200">${fmtCell(r.entry.d2)}</td>
                        <td class="p-2 border-r border-slate-200">${fmtCell(r.entry.d3)}</td>
                        <td class="p-2 border-r border-slate-200 font-bold text-sky-700">${this.fmtNum(r.avg)} mm</td>
                        <td class="p-1.5 flex items-center justify-center gap-1">
                          <button type="button" data-rain-hist-edit="${r.year}-${r.month}-${r.day}"
                            class="bg-sky-600 hover:bg-sky-700 text-white px-2 py-1 rounded text-[11px] font-bold">Sửa</button>
                          <button type="button" data-rain-hist-del="${r.year}-${r.month}-${r.day}"
                            class="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-2 py-1 rounded text-[11px] font-bold">Xóa</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `;

        modal.innerHTML = `
          <div class="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div class="bg-slate-900 text-white p-3.5 sm:p-4 flex items-center justify-between">
              <h3 class="font-bold text-sm sm:text-base flex items-center gap-2">
                <i class="fa-solid fa-clock-rotate-left text-amber-400"></i>
                <span>Lịch Sử Nhập Liệu Lượng Mưa</span>
              </h3>
              <button type="button" id="btn-close-rain-history" class="text-slate-400 hover:text-white text-lg p-1">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div class="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap items-center gap-2">
                <label class="font-bold text-slate-600">Năm:</label>
                <select id="rain-hist-year" class="border border-slate-300 rounded-lg px-2.5 py-1 font-bold bg-white">
                  ${years.map(y => `<option value="${y}" ${y === filterYear ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
                <label class="font-bold text-slate-600 ml-1">Tháng:</label>
                <select id="rain-hist-month" class="border border-slate-300 rounded-lg px-2.5 py-1 font-bold bg-white">
                  <option value="ALL" ${filterMonth === 'ALL' ? 'selected' : ''}>Tất cả 12 tháng</option>
                  ${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<option value="${m}" ${String(m) === String(filterMonth) ? 'selected' : ''}>Tháng ${m}</option>`).join('')}
                </select>
              </div>
              <span class="text-slate-500">Tổng cộng: <b>${rows.length}</b> ngày có dữ liệu</span>
            </div>

            <div class="p-4 flex-1 overflow-y-auto">${listHtml}</div>

            <div class="p-3 bg-slate-100 border-t border-slate-200 flex justify-end">
              <button type="button" id="btn-close-rain-history-2"
                class="bg-slate-300 hover:bg-slate-400 text-slate-800 font-semibold text-xs px-4 py-2 rounded-lg">Đóng</button>
            </div>
          </div>
        `;

        modal.classList.remove('hidden');

        const closeFn = () => modal.classList.add('hidden');
        modal.querySelector('#btn-close-rain-history')?.addEventListener('click', closeFn);
        modal.querySelector('#btn-close-rain-history-2')?.addEventListener('click', closeFn);

        modal.querySelector('#rain-hist-year')?.addEventListener('change', (e) => {
          renderModalBody(parseInt(e.target.value, 10), filterMonth);
        });
        modal.querySelector('#rain-hist-month')?.addEventListener('change', (e) => {
          renderModalBody(filterYear, e.target.value);
        });

        modal.querySelectorAll('[data-rain-hist-edit]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [y, m, d] = btn.getAttribute('data-rain-hist-edit').split('-').map(Number);
            this.selectedYear = y;
            this.selectedMonth = m;
            this.selectedDay = d;
            this.activeSubTab = 'monthly';
            closeFn();
            this.refreshAllMounted();
            this.notify(`Đã mở ngày ${d}/${m}/${y} để chỉnh sửa`, 'info');
          });
        });

        modal.querySelectorAll('[data-rain-hist-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [y, m, d] = btn.getAttribute('data-rain-hist-del').split('-').map(Number);
            if (!confirm(`Xóa dữ liệu lượng mưa ngày ${d}/${m}/${y}?`)) return;
            ['d1', 'd2', 'd3'].forEach(tk => {
              if (isAdmin || userTeamKey === tk) {
                this.setDayTeamEntry(y, m, d, tk, 0, '');
              }
            });
            this.refreshAllMounted();
            renderModalBody(filterYear, filterMonth);
            this.notify(`Đã xóa dữ liệu ngày ${d}/${m}/${y}`, 'success');
          });
        });
      };

      renderModalBody(this.selectedYear, String(this.selectedMonth));
    }

    exportExcel() {
      if (typeof XLSX === 'undefined') {
        this.notify('Thư viện SheetJS chưa sẵn sàng!', 'error');
        return;
      }

      const wb = XLSX.utils.book_new();
      const years = this.getSortedYears();
      const statsByYear = {};
      years.forEach(y => { statsByYear[y] = this.calcYearStats(y); });

      // Sheet 1: Tổng hợp qua các năm
      const s1 = [
        ['', 'CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', '', '', '', 'VƯƠNG QUỐC CAMPUCHIA'],
        ['', 'PHÒNG QUẢN LÝ KỸ THUẬT', '', '', '', 'Dân tộc - Tôn giáo - Quốc vương'],
        [],
        ['', 'BẢNG TỔNG HỢP SỐ NGÀY VÀ LƯỢNG MƯA QUA CÁC NĂM'],
        [],
        ['', '* Tổng hợp hàng tháng'],
        ['', 'Thời điểm', 'Nội dung', 'ĐVT', ...years]
      ];
      for (let m = 1; m <= 12; m++) {
        s1.push(['', `Tháng ${m}`, 'Lượng mưa', 'mm', ...years.map(y => this.fmtRawNum(statsByYear[y].months[m - 1].avgCompany))]);
        s1.push(['', '', 'Số ngày mưa', 'ngày', ...years.map(y => statsByYear[y].months[m - 1].rainDays)]);
      }
      s1.push(['', 'Cộng năm', 'Lượng mưa', 'mm', ...years.map(y => this.fmtRawNum(statsByYear[y].totalRain))]);
      s1.push(['', '', 'Số ngày mưa', 'ngày', ...years.map(y => statsByYear[y].totalDays)]);
      s1.push([]);
      s1.push(['', '* Tổng hợp hàng quý']);
      s1.push(['', 'Thời điểm', 'Nội dung', 'ĐVT', ...years]);
      for (let q = 0; q < 4; q++) {
        const qName = statsByYear[years[0]].quarters[q].label;
        s1.push(['', qName, 'Lượng mưa', 'mm', ...years.map(y => this.fmtRawNum(statsByYear[y].quarters[q].rain))]);
        s1.push(['', '', 'Số ngày mưa', 'ngày', ...years.map(y => statsByYear[y].quarters[q].days)]);
      }
      s1.push(['', 'Cộng năm', 'Lượng mưa', 'mm', ...years.map(y => this.fmtRawNum(statsByYear[y].totalRain))]);
      s1.push(['', '', 'Số ngày mưa', 'ngày', ...years.map(y => statsByYear[y].totalDays)]);
      s1.push([]);
      s1.push(['', '', '', '', '', 'TP.QUẢN LÝ KỸ THUẬT']);
      s1.push([]);
      s1.push([]);
      s1.push(['', '', '', '', '', this.meta.truongPhong]);

      const ws1 = XLSX.utils.aoa_to_sheet(s1);
      XLSX.utils.book_append_sheet(wb, ws1, 'TongHopCacNam');

      // Sheet 2: Chi tiết tháng đang chọn (chỉ xuất các ngày có dữ liệu)
      const y = this.selectedYear;
      const mSel = this.selectedMonth;
      const yStats = statsByYear[y];
      const mStatsSel = yStats.months[mSel - 1];
      const sMonth = [
        ['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', '', '', '', '', '', 'VƯƠNG QUỐC CAMPUCHIA'],
        ['PHÒNG QUẢN LÝ KỸ THUẬT', '', '', '', '', '', 'Dân Tộc - Tôn Giáo - Quốc Vương'],
        [`BÁO CÁO LƯỢNG MƯA THÁNG ${mSel} NĂM ${y}`],
        ['Đơn vị tính: mm'],
        ['Ngày', 'ĐỘI 1', '', 'ĐỘI 2', '', 'ĐỘI 3', '', 'Cộng BQ CTY'],
        ['', 'Lượng mưa', 'Thời gian mưa', 'Lượng mưa', 'Thời gian mưa', 'Lượng mưa', 'Thời gian mưa', '']
      ];
      for (let d = 1; d <= 31; d++) {
        const e = this.getDayEntry(y, mSel, d);
        if (!this.hasEntryData(e)) continue;
        const avg = this.calcDayAvg(e);
        sMonth.push([
          d,
          e.d1[0] > 0 ? this.fmtRawNum(e.d1[0]) : '', e.d1[1] || '',
          e.d2[0] > 0 ? this.fmtRawNum(e.d2[0]) : '', e.d2[1] || '',
          e.d3[0] > 0 ? this.fmtRawNum(e.d3[0]) : '', e.d3[1] || '',
          this.fmtRawNum(avg)
        ]);
      }
      sMonth.push([
        'Cộng',
        this.fmtRawNum(mStatsSel.sumD1), '',
        this.fmtRawNum(mStatsSel.sumD2), '',
        this.fmtRawNum(mStatsSel.sumD3), '',
        this.fmtRawNum(mStatsSel.avgCompany)
      ]);
      sMonth.push(['Số ngày mưa', '', '', '', '', '', '', mStatsSel.rainDays]);
      const wsMonth = XLSX.utils.aoa_to_sheet(sMonth);
      XLSX.utils.book_append_sheet(wb, wsMonth, `Thang_${mSel}_${y}`);

      // Sheet 3: Chi tiết năm đang chọn (chỉ xuất các ngày có dữ liệu)
      const rowMonths = ['Ngày'];
      const rowTeams = [''];
      const rowSub = [''];
      for (let m = 1; m <= 12; m++) {
        rowMonths.push(`Tháng ${m}`, '', '', '', '', '', '');
        rowTeams.push('ĐỘI 1', '', 'ĐỘI 2', '', 'ĐỘI 3', '', 'Cộng BQ CTY');
        rowSub.push('Lượng mưa', 'Thời gian mưa', 'Lượng mưa', 'Thời gian mưa', 'Lượng mưa', 'Thời gian mưa', '');
      }
      rowMonths.push('Tổng lượng mưa cả năm', '', '', '');
      rowTeams.push('ĐỘI 1', 'ĐỘI 2', 'ĐỘI 3', 'Cộng BQ CTY');
      rowSub.push('', '', '', '');

      const s2 = [
        ['CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE', '', '', '', '', 'VƯƠNG QUỐC CAMPUCHIA'],
        ['PHÒNG QUẢN LÝ KỸ THUẬT', '', '', '', '', 'Dân Tộc - Tôn Giáo - Quốc Vương'],
        [`TỔNG HỢP LƯỢNG MƯA QUA CÁC THÁNG NĂM ${y}`],
        ['Đơn vị tính: mm'],
        rowMonths,
        rowTeams,
        rowSub
      ];

      const activeDays = this.getYearActiveDays(y);
      activeDays.forEach(d => {
        const r = [d];
        let yd1 = 0, yd2 = 0, yd3 = 0;
        for (let m = 1; m <= 12; m++) {
          const e = this.getDayEntry(y, m, d);
          const avg = this.calcDayAvg(e);
          yd1 += e.d1[0];
          yd2 += e.d2[0];
          yd3 += e.d3[0];
          r.push(
            e.d1[0] > 0 ? this.fmtRawNum(e.d1[0]) : '', e.d1[1] || '',
            e.d2[0] > 0 ? this.fmtRawNum(e.d2[0]) : '', e.d2[1] || '',
            e.d3[0] > 0 ? this.fmtRawNum(e.d3[0]) : '', e.d3[1] || '',
            this.fmtRawNum(avg)
          );
        }
        r.push(this.fmtRawNum(yd1), this.fmtRawNum(yd2), this.fmtRawNum(yd3), this.fmtRawNum((yd1 + yd2 + yd3) / 3));
        s2.push(r);
      });

      const sumRow = ['Cộng'];
      const daysRow = ['Số ngày mưa'];
      for (let m = 1; m <= 12; m++) {
        const ms = yStats.months[m - 1];
        sumRow.push(this.fmtRawNum(ms.sumD1), '', this.fmtRawNum(ms.sumD2), '', this.fmtRawNum(ms.sumD3), '', this.fmtRawNum(ms.avgCompany));
        daysRow.push('', '', '', '', '', '', ms.rainDays);
      }
      sumRow.push(this.fmtRawNum(yStats.totalD1), this.fmtRawNum(yStats.totalD2), this.fmtRawNum(yStats.totalD3), this.fmtRawNum(yStats.totalRain));
      daysRow.push('', '', '', yStats.totalDays);
      s2.push(sumRow, daysRow);
      s2.push([]);
      s2.push(['', '', 'LẬP BIỂU', '', '', '', `Kratie, ngày     tháng     năm ${y}`]);
      s2.push(['', '', '', '', '', '', 'TP.QLKT']);
      s2.push([]);
      s2.push(['', '', this.meta.lapBieu, '', '', '', this.meta.truongPhong]);

      const ws2 = XLSX.utils.aoa_to_sheet(s2);
      XLSX.utils.book_append_sheet(wb, ws2, `Nam_${y}`);

      const fileName = `DNKC_BaoCaoLuongMua_${y}.xlsx`;
      XLSX.writeFile(wb, fileName);
      this.notify(`Đã xuất file Excel: ${fileName}`, 'success');
    }

    buildMonthlyPrintHtml() {
      const y = this.selectedYear;
      const m = this.selectedMonth;
      const mStats = this.calcMonthStats(y, m);
      let rows = '';
      let countRows = 0;

      for (let d = 1; d <= 31; d++) {
        const e = this.getDayEntry(y, m, d);
        if (!this.hasEntryData(e)) continue;
        countRows++;
        const avg = this.calcDayAvg(e);
        rows += `
          <tr>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1; font-weight:bold;">${d}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${e.d1[0] > 0 ? this.fmtNum(e.d1[0]) : ''}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${this.escapeHtml(e.d1[1])}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${e.d2[0] > 0 ? this.fmtNum(e.d2[0]) : ''}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${this.escapeHtml(e.d2[1])}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${e.d3[0] > 0 ? this.fmtNum(e.d3[0]) : ''}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${this.escapeHtml(e.d3[1])}</td>
            <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1; font-weight:bold;">${avg > 0 ? this.fmtNum(avg) : '0'}</td>
          </tr>
        `;
      }

      if (countRows === 0) {
        rows = `<tr><td colspan="8" style="border:1px solid #000; padding:4px 6px 12px 6px; text-align:center; vertical-align:middle; font-style:italic;">Không có ngày nào có dữ liệu mưa trong Tháng ${m}/${y}</td></tr>`;
      }

      return `
        <div style="width: 880px; background:#fff; padding:24px; font-family:'Times New Roman', Times, serif; color:#000; box-sizing:border-box; line-height:1.35;">
          <table style="width:100%; border:none; margin-bottom:10px; font-size:13px;">
            <tr>
              <td style="font-weight:bold;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE<br>PHÒNG QUẢN LÝ KỸ THUẬT</td>
              <td style="text-align:right; font-weight:bold;">VƯƠNG QUỐC CAMPUCHIA<br><span style="font-weight:normal;">Dân Tộc - Tôn Giáo - Quốc Vương</span></td>
            </tr>
          </table>
          <div style="text-align:center; font-size:16px; font-weight:bold; text-transform:uppercase; margin:8px 0 4px 0;">
            BÁO CÁO LƯỢNG MƯA THÁNG ${m} NĂM ${y}
          </div>
          <div style="font-size:12px; font-style:italic; margin-bottom:10px;">Đơn vị tính: mm</div>
          <table style="width:100%; border-collapse:collapse; font-size:12px;">
            <thead>
              <tr style="font-weight:bold; text-align:center;">
                <th rowspan="2" style="border:1px solid #000; padding:1px 6px 9px 6px; width:52px; background:#f1f5f9; vertical-align:middle; line-height:1.1;">Ngày</th>
                <th colspan="2" style="border:1px solid #000; padding:1px 6px 9px 6px; background:#f1f5f9; vertical-align:middle; line-height:1.1;">ĐỘI 1</th>
                <th colspan="2" style="border:1px solid #000; padding:1px 6px 9px 6px; background:#f1f5f9; vertical-align:middle; line-height:1.1;">ĐỘI 2</th>
                <th colspan="2" style="border:1px solid #000; padding:1px 6px 9px 6px; background:#f1f5f9; vertical-align:middle; line-height:1.1;">ĐỘI 3</th>
                <th rowspan="2" style="border:1px solid #000; padding:1px 6px 9px 6px; width:100px; background:#f1f5f9; vertical-align:middle; line-height:1.1;">Cộng BQ CTY</th>
              </tr>
              <tr style="font-weight:bold; text-align:center; font-size:11px;">
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Lượng mưa</th>
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Thời gian mưa</th>
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Lượng mưa</th>
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Thời gian mưa</th>
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Lượng mưa</th>
                <th style="border:1px solid #000; padding:1px 6px 8px 6px; background:#f8fafc; vertical-align:middle; line-height:1.1;">Thời gian mưa</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
              <tr style="background:#ecfdf5; font-weight:bold; text-align:center;">
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;">Cộng</td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;">${this.fmtNum(mStats.sumD1)}</td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;"></td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;">${this.fmtNum(mStats.sumD2)}</td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;"></td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;">${this.fmtNum(mStats.sumD3)}</td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;"></td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; vertical-align:middle; line-height:1.1;">${this.fmtNum(mStats.avgCompany)}</td>
              </tr>
              <tr style="background:#fffbeb; font-weight:bold;">
                <td colspan="7" style="border:1px solid #000; padding:1px 10px 9px 10px; text-align:center; vertical-align:middle; line-height:1.1;">Số ngày mưa trong tháng ${m}</td>
                <td style="border:1px solid #000; padding:1px 6px 9px 6px; text-align:center; vertical-align:middle; line-height:1.1;">${mStats.rainDays}</td>
              </tr>
            </tfoot>
          </table>
          <table style="width:100%; border:none; margin-top:20px; text-align:center; font-size:12px;">
            <tr>
              <td style="width:50%; font-weight:bold;">LẬP BIỂU<div style="height:44px;"></div>${this.escapeHtml(this.meta.lapBieu)}</td>
              <td style="width:50%;"><i>Kratie, ngày ...... tháng ...... năm ${y}</i><br><b>TP.QLKT</b><div style="height:36px;"></div><b>${this.escapeHtml(this.meta.truongPhong)}</b></td>
            </tr>
          </table>
        </div>
      `;
    }

    buildAnnualPrintHtml() {
      const y = this.selectedYear;
      const yStats = this.calcYearStats(y);
      const activeDays = this.getYearActiveDays(y);

      let bodyRows = '';
      activeDays.forEach(d => {
        let dayTotalD1 = 0, dayTotalD2 = 0, dayTotalD3 = 0;
        let monthCells = '';
        for (let m = 1; m <= 12; m++) {
          const e = this.getDayEntry(y, m, d);
          const avg = this.calcDayAvg(e);
          dayTotalD1 += e.d1[0];
          dayTotalD2 += e.d2[0];
          dayTotalD3 += e.d3[0];
          monthCells += `
            <td style="border:1px solid #000; padding:3px; text-align:center;">${e.d1[0] > 0 ? this.fmtNum(e.d1[0]) : ''}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; white-space:nowrap;">${this.escapeHtml(e.d1[1])}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center;">${e.d2[0] > 0 ? this.fmtNum(e.d2[0]) : ''}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; white-space:nowrap;">${this.escapeHtml(e.d2[1])}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center;">${e.d3[0] > 0 ? this.fmtNum(e.d3[0]) : ''}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; white-space:nowrap;">${this.escapeHtml(e.d3[1])}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold; background:#f0f9ff;">${avg > 0 ? this.fmtNum(avg) : '0'}</td>
          `;
        }
        const dayAvgYear = (dayTotalD1 + dayTotalD2 + dayTotalD3) / 3;
        bodyRows += `
          <tr>
            <td style="border:1px solid #000; padding:3px 6px; text-align:center; font-weight:bold; background:#fff;">${d}</td>
            ${monthCells}
            <td style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold;">${this.fmtNum(dayTotalD1)}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold;">${this.fmtNum(dayTotalD2)}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold;">${this.fmtNum(dayTotalD3)}</td>
            <td style="border:1px solid #000; padding:3px; text-align:center; font-weight:bold; background:#ecfdf5;">${this.fmtNum(dayAvgYear)}</td>
          </tr>
        `;
      });

      const monthSumCells = yStats.months.map(ms => `
        <td style="border:1px solid #000; padding:3px; text-align:center;">${this.fmtNum(ms.sumD1)}</td>
        <td style="border:1px solid #000; padding:3px;"></td>
        <td style="border:1px solid #000; padding:3px; text-align:center;">${this.fmtNum(ms.sumD2)}</td>
        <td style="border:1px solid #000; padding:3px;"></td>
        <td style="border:1px solid #000; padding:3px; text-align:center;">${this.fmtNum(ms.sumD3)}</td>
        <td style="border:1px solid #000; padding:3px;"></td>
        <td style="border:1px solid #000; padding:3px; text-align:center;">${this.fmtNum(ms.avgCompany)}</td>
      `).join('');

      const monthDayCountCells = yStats.months.map(ms => `
        <td colspan="6" style="border:1px solid #000; padding:3px;"></td>
        <td style="border:1px solid #000; padding:3px; text-align:center;">${ms.rainDays}</td>
      `).join('');

      return `
        <div style="display:inline-block; background:#fff; padding:20px; font-family:'Times New Roman', Times, serif; color:#000;">
          <table style="width:100%; border:none; margin-bottom:8px; font-size:13px;">
            <tr>
              <td style="font-weight:bold;">CÔNG TY TNHH PTCS ĐỒNG NAI KRATIE<br>PHÒNG QUẢN LÝ KỸ THUẬT</td>
              <td style="text-align:right; font-weight:bold;">VƯƠNG QUỐC CAMPUCHIA<br><span style="font-weight:normal;">Dân Tộc - Tôn Giáo - Quốc Vương</span></td>
            </tr>
          </table>
          <div style="text-align:center; font-size:15px; font-weight:bold; text-transform:uppercase; margin-bottom:4px;">TỔNG HỢP LƯỢNG MƯA QUA CÁC THÁNG NĂM ${y}</div>
          <div style="font-size:12px; font-style:italic; margin-bottom:6px;">Đơn vị tính: mm</div>
          <table style="border-collapse:collapse; font-size:11px;">
            <thead>
              <tr style="font-weight:bold; text-align:center;">
                <th rowspan="3" style="border:1px solid #000; padding:4px 6px; background:#f1f5f9; vertical-align:middle;">Ngày</th>
                ${Array.from({ length: 12 }, (_, i) => `<th colspan="7" style="border:1px solid #000; padding:4px; background:#f1f5f9;">Tháng ${i + 1}</th>`).join('')}
                <th colspan="4" style="border:1px solid #000; padding:4px; background:#d1fae5;">Tổng lượng mưa cả năm</th>
              </tr>
              <tr style="font-weight:bold; text-align:center;">
                ${Array.from({ length: 12 }, () => `
                  <th colspan="2" style="border:1px solid #000; padding:3px; background:#f8fafc;">ĐỘI 1</th>
                  <th colspan="2" style="border:1px solid #000; padding:3px; background:#f8fafc;">ĐỘI 2</th>
                  <th colspan="2" style="border:1px solid #000; padding:3px; background:#f8fafc;">ĐỘI 3</th>
                  <th rowspan="2" style="border:1px solid #000; padding:3px; background:#e0f2fe; vertical-align:middle;">Cộng BQ CTY</th>
                `).join('')}
                <th rowspan="2" style="border:1px solid #000; padding:3px; background:#ecfdf5; vertical-align:middle;">ĐỘI 1</th>
                <th rowspan="2" style="border:1px solid #000; padding:3px; background:#ecfdf5; vertical-align:middle;">ĐỘI 2</th>
                <th rowspan="2" style="border:1px solid #000; padding:3px; background:#ecfdf5; vertical-align:middle;">ĐỘI 3</th>
                <th rowspan="2" style="border:1px solid #000; padding:3px; background:#d1fae5; vertical-align:middle;">Cộng BQ CTY</th>
              </tr>
              <tr style="font-size:10px; font-weight:bold; text-align:center;">
                ${Array.from({ length: 12 }, () => `
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Lượng mưa</th>
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Thời gian mưa</th>
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Lượng mưa</th>
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Thời gian mưa</th>
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Lượng mưa</th>
                  <th style="border:1px solid #000; padding:3px; background:#f8fafc;">Thời gian mưa</th>
                `).join('')}
              </tr>
            </thead>
            <tbody>${bodyRows}</tbody>
            <tfoot>
              <tr style="background:#ecfdf5; font-weight:bold;">
                <td style="border:1px solid #000; padding:4px; text-align:center;">Cộng</td>
                ${monthSumCells}
                <td style="border:1px solid #000; padding:4px; text-align:center;">${this.fmtNum(yStats.totalD1)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${this.fmtNum(yStats.totalD2)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${this.fmtNum(yStats.totalD3)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${this.fmtNum(yStats.totalRain)}</td>
              </tr>
              <tr style="background:#fffbeb; font-weight:bold;">
                <td style="border:1px solid #000; padding:4px; text-align:center;">Số ngày mưa</td>
                ${monthDayCountCells}
                <td colspan="3" style="border:1px solid #000; padding:4px;"></td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${yStats.totalDays}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    }

    async exportImage(containerId) {
      if (typeof html2canvas === 'undefined') {
        this.notify('Thư viện xuất ảnh chưa sẵn sàng!', 'error');
        return;
      }

      const offscreen = document.createElement('div');
      offscreen.style.cssText = 'position:fixed; left:-99999px; top:0; background:#ffffff; z-index:-1;';

      if (this.activeSubTab === 'monthly') {
        offscreen.innerHTML = this.buildMonthlyPrintHtml();
      } else if (this.activeSubTab === 'annual') {
        offscreen.innerHTML = this.buildAnnualPrintHtml();
      } else {
        const multiEl = document.getElementById('rain-print-multiyear-area');
        if (!multiEl) return;
        const clone = multiEl.cloneNode(true);
        clone.querySelectorAll('input[data-rain-meta]').forEach(inp => {
          const div = document.createElement('div');
          div.style.fontWeight = 'bold';
          div.textContent = inp.value || '';
          inp.replaceWith(div);
        });
        offscreen.innerHTML = `<div style="width:900px; background:#fff; padding:20px;">${clone.innerHTML}</div>`;
      }

      document.body.appendChild(offscreen);
      const captureTarget = offscreen.firstElementChild || offscreen;

      try {
        const modal = document.getElementById('modal-image-preview');
        const spinner = document.getElementById('image-loading-spinner');
        const previewImg = document.getElementById('image-preview-element');
        const downloadLink = document.getElementById('btn-download-image-file');

        if (modal && spinner && previewImg && downloadLink) {
          modal.classList.remove('hidden');
          spinner.classList.remove('hidden');
          previewImg.classList.add('hidden');
        } else {
          this.notify('Đang tạo ảnh báo cáo lượng mưa...', 'info');
        }

        const canvas = await html2canvas(captureTarget, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          windowWidth: captureTarget.scrollWidth + 40
        });
        const url = canvas.toDataURL('image/png');
        const fileName = `DNKC_LuongMua_${this.selectedYear}_T${this.selectedMonth}.png`;

        if (modal && spinner && previewImg && downloadLink) {
          previewImg.src = url;
          previewImg.classList.remove('hidden');
          spinner.classList.add('hidden');
          downloadLink.href = url;
          downloadLink.download = fileName;
        } else {
          const link = document.createElement('a');
          link.href = url;
          link.download = fileName;
          link.click();
          this.notify('Đã tải ảnh báo cáo lượng mưa về máy!', 'success');
        }
      } catch (err) {
        console.error('Lỗi xuất ảnh lượng mưa:', err);
        this.notify('Không thể xuất ảnh bảng này (bảng quá rộng hoặc lỗi trình duyệt).', 'error');
      } finally {
        offscreen.remove();
      }
    }

    notify(msg, type = 'info') {
      if (window.app && typeof window.app.showToast === 'function') {
        window.app.showToast(msg, type);
      } else {
        alert(msg);
      }
    }

    escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  window.RainReportManager = new RainReportController();
})();
