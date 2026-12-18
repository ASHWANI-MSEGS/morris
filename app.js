(function () {
  'use strict';

  var STORAGE_KEY = 'jc_reports_v1';
  var ACTIVE_ID_KEY = 'jc_active_report_id_v1';
  var PAPER_KEY = 'jc_paper_size_v1';
  var THEME_KEY = 'jc_theme_v1';
  var NON_WORKING = { sunday: true, holiday: true, leave: true, off: true, '-': true };

  var QUICK_LOCALITIES = [
    'Kulikawn', 'Bawngkawn', 'Khatla', 'Zemabawk', 'Bethlehem',
    'Vaivakawn', 'Chanmari', 'Ramhlun', 'Dawrpui', 'Sunday'
  ];

  var THEME_META_COLORS = {
    rose: '#db2777',
    lavender: '#7c3aed',
    mint: '#059669',
    peach: '#ea580c'
  };

  function parseNum(val) {
    if (val === null || val === undefined || val === '') return 0;
    var n = Number(String(val).replace(/,/g, '').trim());
    return isFinite(n) ? n : 0;
  }

  function formatMoney(n) {
    if (!isFinite(n) || n === 0) return '';
    return n.toFixed(2);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function computeRowTotal(row) {
    return (
      parseNum(row.fooding) +
      parseNum(row.allowance) +
      parseNum(row.hotel) +
      parseNum(row.statXerox) +
      parseNum(row.otherMobile)
    );
  }

  function computeLeaveTotal(leave) {
    return parseNum(leave.cl) + parseNum(leave.pl) + parseNum(leave.ml);
  }

  function getDayInfo(isoStart, index) {
    if (!isoStart) return { dateStr: '', dayName: '', isSunday: false };
    var parts = isoStart.split('-');
    if (parts.length !== 3) return { dateStr: '', dayName: '', isSunday: false };
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!y || !m || !d) return { dateStr: '', dayName: '', isSunday: false };
    var dt = new Date(Date.UTC(y, m - 1, d + index));
    if (isNaN(dt.getTime())) return { dateStr: '', dayName: '', isSunday: false };
    var dd = ('0' + dt.getUTCDate()).slice(-2);
    var mm = ('0' + (dt.getUTCMonth() + 1)).slice(-2);
    var yy = String(dt.getUTCFullYear()).slice(-2);
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var dow = dt.getUTCDay();
    return {
      dateStr: dd + '.' + mm + '.' + yy,
      dayName: days[dow],
      isSunday: dow === 0
    };
  }

  function createEmptyRow(id, mode, depFrom) {
    return {
      id: id,
      mode: mode || 'HOS',
      depFrom: depFrom || 'AIZAWL',
      depTime: '',
      arrTo: '',
      arrDate: '',
      arrTime: '',
      distance: '',
      workedAt: '',
      nightHalt: '',
      fooding: '',
      allowance: '',
      hotel: '',
      statXerox: '',
      otherMobile: '',
      noOfCalls: '',
      productiveCall: '',
      secondarySales: ''
    };
  }

  function createBlankReport(headerOverrides) {
    var hdr = Object.assign(
      {
        name: '',
        designation: 'ISR',
        branch: 'KOLKATA',
        monthLabel: 'JC-8  2026-2027',
        headquarter: 'AIZAWL',
        grade: '',
        salesCodeNo: '',
        forRole: '',
        startDate: '2026-10-10',
        defaultMode: 'HOS',
        defaultFrom: 'AIZAWL',
        defaultAllowance: '200',
        autoFillAllowance: true
      },
      headerOverrides || {}
    );

    var rows = [];
    for (var i = 0; i < 28; i++) {
      rows.push(createEmptyRow(i, hdr.defaultMode, hdr.defaultFrom));
    }

    return {
      id: 'jc-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      updatedAt: new Date().toISOString(),
      header: hdr,
      rows: rows,
      footer: {
        leaveMonth: { cl: '', pl: '', ml: '' },
        leaveCumulative: { cl: '', pl: '', ml: '' },
        salesBlockLeft: { primary: '', secondary: '' },
        salesBlockRight: { primary: '', secondary: '' },
        syncSecondarySalesToFooter: true,
        approvedPjpAmount: ''
      }
    };
  }

  function createSampleReportFromPhoto() {
    var report = createBlankReport();
    report.id = 'sample-jc8-2026';

    var sample = {
      1: { workedAt: 'Kulikawn', allowance: '200', productiveCall: '2', secondarySales: '9453.59' },
      3: { workedAt: 'Bawngkawn', allowance: '200', statXerox: '300', noOfCalls: '30', productiveCall: '18', secondarySales: '8243.33' },
      4: { workedAt: 'Khatla', allowance: '200', noOfCalls: '31', productiveCall: '22', secondarySales: '8917.15' },
      5: { workedAt: 'Zemabawk', allowance: '200', noOfCalls: '36', productiveCall: '17', secondarySales: '7930.99' },
      6: { workedAt: 'Kulikawn', allowance: '200', otherMobile: '500', noOfCalls: '35', productiveCall: '21', secondarySales: '8999.66' },
      7: { workedAt: 'Bawngkawn', noOfCalls: '24', productiveCall: '15', secondarySales: '11738.84' },
      8: { workedAt: 'Khatla', noOfCalls: '34', productiveCall: '23', secondarySales: '11443.69' },
      9: { workedAt: '-' },
      10: { workedAt: '-' },
      11: { workedAt: '-' },
      12: { workedAt: '-' },
      13: { workedAt: 'Khatla', allowance: '200', noOfCalls: '18', productiveCall: '12', secondarySales: '7058.95' },
      14: { workedAt: 'Bethlehem', allowance: '200', noOfCalls: '37', productiveCall: '15', secondarySales: '9851.44' },
      15: { workedAt: 'Kulikawn', allowance: '200', noOfCalls: '28', productiveCall: '20', secondarySales: '9087.94' },
      17: { workedAt: 'Zemabawk', allowance: '200', noOfCalls: '35', productiveCall: '23', secondarySales: '10171.68' },
      18: { workedAt: 'Khatla', allowance: '200', noOfCalls: '25', productiveCall: '19', secondarySales: '8069.39' },
      19: { workedAt: 'Bawngkawn', allowance: '200', noOfCalls: '22', productiveCall: '17', secondarySales: '6926.41' },
      20: { workedAt: 'Kulikawn', allowance: '200', noOfCalls: '25', productiveCall: '19', secondarySales: '8069.39' },
      21: { workedAt: 'Vaivakawn', allowance: '200', noOfCalls: '33', productiveCall: '19', secondarySales: '7341.79' },
      22: { workedAt: 'Chanmari', allowance: '200', noOfCalls: '36', productiveCall: '21', secondarySales: '9034.04' },
      24: { workedAt: 'Ramhlun', allowance: '200', noOfCalls: '26', productiveCall: '16', secondarySales: '8000.20' },
      25: { workedAt: 'Khatla', allowance: '200', noOfCalls: '36', productiveCall: '19', secondarySales: '7341.79' },
      26: { workedAt: 'Bethlehem', allowance: '200', noOfCalls: '30', productiveCall: '16', secondarySales: '7118.24' },
      27: { workedAt: 'Dawrpui', allowance: '200', noOfCalls: '38', productiveCall: '18', secondarySales: '7060.84' }
    };

    for (var i = 0; i < report.rows.length; i++) {
      if (sample[i]) Object.assign(report.rows[i], sample[i]);
    }
    return report;
  }

  function loadReports() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [createSampleReportFromPhoto()];
  }

  // App State
  var reports = loadReports();
  var activeId = localStorage.getItem(ACTIVE_ID_KEY);
  if (!reports.some(function (r) { return r.id === activeId; })) {
    activeId = reports[0].id;
  }
  var viewMode = 'edit';
  var showExtraCols = false;
  var expandedDayIndex = 0;
  var mobileExtraDayOpen = {};
  var fitPreviewToPhone = true;
  var paperSize = localStorage.getItem(PAPER_KEY) === 'A4' ? 'A4' : 'legal';
  var currentTheme = localStorage.getItem(THEME_KEY) || 'lavender';
  if (!THEME_META_COLORS[currentTheme]) currentTheme = 'lavender';

  function getActiveReport() {
    for (var i = 0; i < reports.length; i++) {
      if (reports[i].id === activeId) return reports[i];
    }
    return reports[0];
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
      localStorage.setItem(ACTIVE_ID_KEY, activeId);
      localStorage.setItem(PAPER_KEY, paperSize);
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch (e) {}
  }

  // Toast helper
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2600);
  }

  // DOM References
  var elActiveLabel = document.getElementById('active-cycle-label');
  var elHeaderSummary = document.getElementById('header-summary-text');
  var elCyclesCount = document.getElementById('cycles-count');
  var elCyclesMenu = document.getElementById('cycles-menu');
  var elCyclesList = document.getElementById('cycles-list');
  var elTabEdit = document.getElementById('tab-edit');
  var elTabPreview = document.getElementById('tab-preview');
  var elEditorView = document.getElementById('editor-view');
  var elPreviewBanner = document.getElementById('preview-banner');
  var elPrintWrapper = document.getElementById('print-sheet-wrapper');
  var elPrintZoomStage = document.getElementById('print-zoom-stage');
  var elPrintableSheet = document.getElementById('printable-sheet');
  var elPaperSelect = document.getElementById('paper-size-select');
  var elDynamicPageStyle = document.getElementById('dynamic-page-style');
  var elEntryTbody = document.getElementById('entry-tbody');
  var elMobileCards = document.getElementById('mobile-day-cards');

  var headerInputMap = {
    name: document.getElementById('hdr-name'),
    monthLabel: document.getElementById('hdr-monthLabel'),
    startDate: document.getElementById('hdr-startDate'),
    designation: document.getElementById('hdr-designation'),
    branch: document.getElementById('hdr-branch'),
    headquarter: document.getElementById('hdr-headquarter'),
    grade: document.getElementById('hdr-grade'),
    salesCodeNo: document.getElementById('hdr-salesCodeNo'),
    forRole: document.getElementById('hdr-forRole'),
    defaultMode: document.getElementById('hdr-defaultMode'),
    defaultFrom: document.getElementById('hdr-defaultFrom'),
    defaultAllowance: document.getElementById('hdr-defaultAllowance'),
    autoFillAllowance: document.getElementById('hdr-autoFillAllowance')
  };

  var footerInputs = {
    lmCl: document.getElementById('ftr-lm-cl'),
    lmPl: document.getElementById('ftr-lm-pl'),
    lmMl: document.getElementById('ftr-lm-ml'),
    lcCl: document.getElementById('ftr-lc-cl'),
    lcPl: document.getElementById('ftr-lc-pl'),
    lcMl: document.getElementById('ftr-lc-ml'),
    syncSec: document.getElementById('ftr-syncSecondary'),
    slPrimary: document.getElementById('ftr-sl-primary'),
    slSecondary: document.getElementById('ftr-sl-secondary'),
    srPrimary: document.getElementById('ftr-sr-primary'),
    srSecondary: document.getElementById('ftr-sr-secondary'),
    pjp: document.getElementById('ftr-pjp')
  };

  function applyTheme(theme) {
    currentTheme = THEME_META_COLORS[theme] ? theme : 'lavender';
    document.documentElement.setAttribute('data-theme', currentTheme);
    var meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', THEME_META_COLORS[currentTheme]);
    var dots = document.querySelectorAll('.theme-dot');
    for (var i = 0; i < dots.length; i++) {
      var isAct = dots[i].getAttribute('data-theme-choice') === currentTheme;
      dots[i].classList.toggle('active', isAct);
    }
    saveState();
  }

  function updatePaperStyle() {
    elPaperSelect.value = paperSize;
    var sizeCss = paperSize === 'legal' ? 'legal landscape' : 'A4 landscape';
    elDynamicPageStyle.textContent = '@page { size: ' + sizeCss + '; margin: 7mm; }';
    elPrintableSheet.style.width = paperSize === 'legal' ? '1220px' : '1060px';
  }

  function applyPreviewZoom() {
    if (viewMode !== 'preview') return;
    var sheetW = paperSize === 'legal' ? 1220 : 1060;
    var availW = elPrintWrapper.clientWidth || window.innerWidth - 24;
    var btnFit = document.getElementById('btn-fit-preview');
    if (fitPreviewToPhone && availW < sheetW) {
      var scale = Math.max(0.25, availW / sheetW);
      elPrintZoomStage.style.transform = 'scale(' + scale.toFixed(4) + ')';
      elPrintZoomStage.style.width = sheetW + 'px';
      elPrintZoomStage.style.height = Math.ceil(elPrintableSheet.offsetHeight * scale + 16) + 'px';
      btnFit.textContent = '100% Zoom';
    } else {
      elPrintZoomStage.style.transform = 'none';
      elPrintZoomStage.style.width = 'auto';
      elPrintZoomStage.style.height = 'auto';
      btnFit.textContent = 'Fit to Phone';
    }
  }

  function isRowFilled(r) {
    return !!(
      (r.workedAt && r.workedAt.trim()) ||
      computeRowTotal(r) > 0 ||
      parseNum(r.noOfCalls) > 0 ||
      parseNum(r.productiveCall) > 0 ||
      parseNum(r.secondarySales) > 0
    );
  }

  function computeTotals(report) {
    var totalCalls = 0;
    var totalProductive = 0;
    var totalSales = 0;
    var grandTotal = 0;
    var filledCount = 0;

    for (var i = 0; i < report.rows.length; i++) {
      var r = report.rows[i];
      totalCalls += parseNum(r.noOfCalls);
      totalProductive += parseNum(r.productiveCall);
      totalSales += parseNum(r.secondarySales);
      grandTotal += computeRowTotal(r);
      if (isRowFilled(r)) filledCount++;
    }

    return {
      totalCalls: totalCalls,
      totalProductive: totalProductive,
      totalSales: totalSales,
      grandTotal: grandTotal,
      filledCount: filledCount
    };
  }

  function applyAllowanceAutomation(report, row, prevAllowance, newWorkedAt) {
    if (
      report.header.autoFillAllowance &&
      String(report.header.defaultAllowance || '').trim() !== ''
    ) {
      var trimmed = String(newWorkedAt || '').trim();
      var isOff = !!NON_WORKING[trimmed.toLowerCase()];
      if (trimmed && !isOff && !prevAllowance) {
        row.allowance = report.header.defaultAllowance;
      } else if ((!trimmed || isOff) && prevAllowance === report.header.defaultAllowance) {
        row.allowance = '';
      }
    }
  }

  function renderTotalsAndKPIs() {
    var report = getActiveReport();
    var totals = computeTotals(report);

    document.getElementById('progress-count').textContent = String(totals.filledCount);
    document.getElementById('progress-bar').style.width = Math.round((totals.filledCount / 28) * 100) + '%';

    var expText = '₹' + totals.grandTotal.toLocaleString('en-IN');
    document.getElementById('kpi-expense').textContent = expText;
    document.getElementById('bottom-total').textContent = expText;
    document.getElementById('kpi-sales').textContent =
      '₹' + totals.totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    document.getElementById('kpi-calls').textContent = String(totals.totalCalls);

    var pct = totals.totalCalls > 0 ? ' (' + Math.round((totals.totalProductive / totals.totalCalls) * 100) + '%)' : '';
    document.getElementById('kpi-productive').textContent = totals.totalProductive + pct;

    document.getElementById('tfoot-expense').textContent = String(totals.grandTotal);
    document.getElementById('tfoot-calls').textContent = String(totals.totalCalls);
    document.getElementById('tfoot-productive').textContent = String(totals.totalProductive);
    document.getElementById('tfoot-sales').textContent = totals.totalSales > 0 ? formatMoney(totals.totalSales) : '0.00';

    document.getElementById('lbl-leave-month-total').textContent = String(computeLeaveTotal(report.footer.leaveMonth));
    document.getElementById('lbl-leave-cum-total').textContent = String(computeLeaveTotal(report.footer.leaveCumulative));

    if (report.footer.syncSecondarySalesToFooter) {
      footerInputs.slSecondary.disabled = true;
      footerInputs.slSecondary.value = totals.totalSales > 0 ? totals.totalSales.toFixed(2) : '';
    } else {
      footerInputs.slSecondary.disabled = false;
      footerInputs.slSecondary.value = report.footer.salesBlockLeft.secondary;
    }
  }

  function renderMobileDayCards() {
    var report = getActiveReport();
    var html = '';

    for (var i = 0; i < report.rows.length; i++) {
      var r = report.rows[i];
      var dayInfo = getDayInfo(report.header.startDate, i);
      var rt = computeRowTotal(r);
      var sec = parseNum(r.secondarySales);
      var isOpen = expandedDayIndex === i;
      var filled = isRowFilled(r);
      var extraOpen = !!mobileExtraDayOpen[i];

      var cls = 'day-card';
      if (isOpen) cls += ' is-open';
      if (dayInfo.isSunday) cls += ' is-sunday';
      if (filled) cls += ' is-filled';

      html += '<div class="' + cls + '" data-card-idx="' + i + '">';
      html +=
        '<button type="button" class="day-card-head" data-toggle-card="' + i + '">' +
        '<div class="day-card-left">' +
        '<span class="day-num">' + ('0' + (i + 1)).slice(-2) + '</span>' +
        '<div>' +
        '<div class="day-card-date">' +
        escapeHtml(dayInfo.dateStr || 'Day ' + (i + 1)) +
        '<span class="day-pill ' + (dayInfo.isSunday ? 'sun' : '') + '">' + escapeHtml(dayInfo.dayName) + '</span>' +
        '</div>' +
        '<div class="day-card-loc ' + (r.workedAt ? 'has-loc' : '') + '">' +
        escapeHtml(r.workedAt || (dayInfo.isSunday ? 'Sunday / Off' : 'Tap to enter day')) +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="day-card-right">' +
        (rt > 0 ? '<span class="badge-amt">₹' + rt + '</span>' : '<span class="badge-amt" style="opacity:0.35">₹0</span>') +
        (sec > 0 ? '<span class="badge-sales">Sales ₹' + sec.toFixed(0) + '</span>' : '') +
        '</div>' +
        '</button>';

      if (isOpen) {
        html += '<div class="day-card-body">';
        html += '<div class="chips-label">Quick Tap Locality:</div>';
        html += '<div class="loc-chips">';
        for (var c = 0; c < QUICK_LOCALITIES.length; c++) {
          var loc = QUICK_LOCALITIES[c];
          var isChipAct = r.workedAt && r.workedAt.trim().toLowerCase() === loc.toLowerCase();
          html +=
            '<button type="button" class="loc-chip ' + (isChipAct ? 'active' : '') + '" data-chip-idx="' + i + '" data-chip-val="' + escapeHtml(loc) + '">' +
            escapeHtml(loc) +
            '</button>';
        }
        html += '</div>';

        html += '<div class="card-fields-grid">';
        html +=
          '<label class="field full-span"><span>Worked At (Locality / Beat)</span>' +
          '<input type="text" list="localities-list" data-mfield="workedAt" data-midx="' + i + '" placeholder="Type or tap chip above" value="' + escapeHtml(r.workedAt) + '" /></label>';
        html +=
          '<label class="field"><span>Allowance (₹)</span>' +
          '<input type="number" inputmode="numeric" data-mfield="allowance" data-midx="' + i + '" placeholder="200" value="' + escapeHtml(r.allowance) + '" /></label>';
        html +=
          '<label class="field"><span>Secondary Sales (₹)</span>' +
          '<input type="number" inputmode="decimal" step="0.01" data-mfield="secondarySales" data-midx="' + i + '" placeholder="0.00" value="' + escapeHtml(r.secondarySales) + '" /></label>';
        html +=
          '<label class="field"><span>No. of Calls</span>' +
          '<input type="number" inputmode="numeric" data-mfield="noOfCalls" data-midx="' + i + '" placeholder="0" value="' + escapeHtml(r.noOfCalls) + '" /></label>';
        html +=
          '<label class="field"><span>Productive Calls</span>' +
          '<input type="number" inputmode="numeric" data-mfield="productiveCall" data-midx="' + i + '" placeholder="0" value="' + escapeHtml(r.productiveCall) + '" /></label>';
        html +=
          '<label class="field"><span>Stat / Xerox (₹)</span>' +
          '<input type="number" inputmode="numeric" data-mfield="statXerox" data-midx="' + i + '" placeholder="0" value="' + escapeHtml(r.statXerox) + '" /></label>';
        html +=
          '<label class="field"><span>Other / Mobile (₹)</span>' +
          '<input type="number" inputmode="numeric" data-mfield="otherMobile" data-midx="' + i + '" placeholder="0" value="' + escapeHtml(r.otherMobile) + '" /></label>';
        html += '</div>';

        html +=
          '<button type="button" class="card-extra-toggle" data-mextra="' + i + '">' +
          (extraOpen ? '− Hide Travel, Fooding & Hotel Fields' : '+ More Fields (Mode, From, Time, Fooding, Hotel)') +
          '</button>';

        if (extraOpen) {
          html += '<div class="card-fields-grid" style="margin-top:8px">';
          html += '<label class="field"><span>Mode</span><input type="text" data-mfield="mode" data-midx="' + i + '" value="' + escapeHtml(r.mode) + '" /></label>';
          html += '<label class="field"><span>From</span><input type="text" data-mfield="depFrom" data-midx="' + i + '" value="' + escapeHtml(r.depFrom) + '" /></label>';
          html += '<label class="field"><span>Dep Time</span><input type="text" data-mfield="depTime" data-midx="' + i + '" placeholder="09:00" value="' + escapeHtml(r.depTime) + '" /></label>';
          html += '<label class="field"><span>Arrival To</span><input type="text" data-mfield="arrTo" data-midx="' + i + '" value="' + escapeHtml(r.arrTo) + '" /></label>';
          html += '<label class="field"><span>Arrival Date</span><input type="text" data-mfield="arrDate" data-midx="' + i + '" placeholder="DD.MM.YY" value="' + escapeHtml(r.arrDate) + '" /></label>';
          html += '<label class="field"><span>Arrival Time</span><input type="text" data-mfield="arrTime" data-midx="' + i + '" placeholder="18:00" value="' + escapeHtml(r.arrTime) + '" /></label>';
          html += '<label class="field"><span>Distance (KM)</span><input type="number" inputmode="decimal" data-mfield="distance" data-midx="' + i + '" value="' + escapeHtml(r.distance) + '" /></label>';
          html += '<label class="field"><span>Night Halt At</span><input type="text" data-mfield="nightHalt" data-midx="' + i + '" value="' + escapeHtml(r.nightHalt) + '" /></label>';
          html += '<label class="field"><span>Fooding (₹)</span><input type="number" inputmode="numeric" data-mfield="fooding" data-midx="' + i + '" value="' + escapeHtml(r.fooding) + '" /></label>';
          html += '<label class="field"><span>Hotel (₹)</span><input type="number" inputmode="numeric" data-mfield="hotel" data-midx="' + i + '" value="' + escapeHtml(r.hotel) + '" /></label>';
          html += '</div>';
        }

        html +=
          '<div class="card-nav-row">' +
          '<div class="card-nav-group">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-mclear="' + i + '">Clear</button>' +
          (i > 0 ? '<button type="button" class="btn btn-secondary btn-sm" data-mcopyprev="' + i + '">Copy Prev</button>' : '') +
          '</div>' +
          '<div class="card-nav-group">' +
          (i > 0 ? '<button type="button" class="btn btn-secondary btn-sm" data-mgoto="' + (i - 1) + '">&larr; Prev</button>' : '') +
          (i < 27 ? '<button type="button" class="btn btn-primary btn-sm" data-mgoto="' + (i + 1) + '">Next Day &rarr;</button>' : '') +
          '</div>' +
          '</div>';

        html += '</div>';
      }

      html += '</div>';
    }

    elMobileCards.innerHTML = html;
  }

  function renderDesktopTableRows() {
    var report = getActiveReport();
    var html = '';

    for (var i = 0; i < report.rows.length; i++) {
      var r = report.rows[i];
      var dayInfo = getDayInfo(report.header.startDate, i);
      var rowTotal = computeRowTotal(r);
      var extraClass = showExtraCols ? 'extra-col' : 'extra-col hidden';

      html +=
        '<tr data-idx="' + i + '" class="' + (dayInfo.isSunday ? 'is-sunday' : '') + '">' +
        '<td class="text-center tabular">' + (i + 1) + '</td>' +
        '<td class="date-cell">' +
        escapeHtml(dayInfo.dateStr || 'Day ' + (i + 1)) +
        '<span class="day-pill ' + (dayInfo.isSunday ? 'sun' : '') + '">' + escapeHtml(dayInfo.dayName) + '</span>' +
        '</td>' +
        '<td><input type="text" data-field="mode" class="ctr" style="width:54px" value="' + escapeHtml(r.mode) + '" /></td>' +
        '<td><input type="text" data-field="depFrom" style="width:76px" value="' + escapeHtml(r.depFrom) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="text" data-field="depTime" style="width:54px" placeholder="09:00" value="' + escapeHtml(r.depTime) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="text" data-field="arrTo" style="width:74px" value="' + escapeHtml(r.arrTo) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="text" data-field="arrDate" style="width:72px" placeholder="DD.MM.YY" value="' + escapeHtml(r.arrDate) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="text" data-field="arrTime" style="width:54px" placeholder="18:00" value="' + escapeHtml(r.arrTime) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="number" data-field="distance" class="num" style="width:58px" value="' + escapeHtml(r.distance) + '" /></td>' +
        '<td><input type="text" list="localities-list" data-field="workedAt" placeholder="' + (dayInfo.isSunday ? 'Sunday / Off' : 'Locality...') + '" value="' + escapeHtml(r.workedAt) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="text" data-field="nightHalt" style="width:74px" value="' + escapeHtml(r.nightHalt) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="number" data-field="fooding" class="num" style="width:62px" value="' + escapeHtml(r.fooding) + '" /></td>' +
        '<td><input type="number" data-field="allowance" class="num" style="width:68px" placeholder="0" value="' + escapeHtml(r.allowance) + '" /></td>' +
        '<td class="' + extraClass + '"><input type="number" data-field="hotel" class="num" style="width:62px" value="' + escapeHtml(r.hotel) + '" /></td>' +
        '<td><input type="number" data-field="statXerox" class="num" style="width:68px" placeholder="0" value="' + escapeHtml(r.statXerox) + '" /></td>' +
        '<td><input type="number" data-field="otherMobile" class="num" style="width:68px" placeholder="0" value="' + escapeHtml(r.otherMobile) + '" /></td>' +
        '<td class="row-total-cell">' + (rowTotal > 0 ? rowTotal : '—') + '</td>' +
        '<td><input type="number" data-field="noOfCalls" class="ctr" style="width:54px" placeholder="0" value="' + escapeHtml(r.noOfCalls) + '" /></td>' +
        '<td><input type="number" data-field="productiveCall" class="ctr" style="width:54px" placeholder="0" value="' + escapeHtml(r.productiveCall) + '" /></td>' +
        '<td><input type="number" step="0.01" data-field="secondarySales" class="num" style="width:94px" placeholder="0.00" value="' + escapeHtml(r.secondarySales) + '" /></td>' +
        '<td class="text-center"><button type="button" class="btn-clear-row" data-clear="' + i + '" title="Clear row">&#10005;</button></td>' +
        '</tr>';
    }

    elEntryTbody.innerHTML = html;

    var ths = document.querySelectorAll('#entry-table thead th.extra-col');
    for (var j = 0; j < ths.length; j++) {
      ths[j].classList.toggle('hidden', !showExtraCols);
    }
    document.getElementById('entry-tfoot-label').setAttribute('colspan', showExtraCols ? '16' : '8');
  }

  function renderPrintableSheet() {
    var report = getActiveReport();
    var h = report.header;
    var f = report.footer;
    var totals = computeTotals(report);
    var lmTotal = computeLeaveTotal(f.leaveMonth);
    var lcTotal = computeLeaveTotal(f.leaveCumulative);
    var leftSec = f.syncSecondarySalesToFooter
      ? (totals.totalSales > 0 ? totals.totalSales.toFixed(2) : '')
      : f.salesBlockLeft.secondary;

    var rowsHtml = '';
    for (var i = 0; i < report.rows.length; i++) {
      var r = report.rows[i];
      var dayInfo = getDayInfo(h.startDate, i);
      var rt = computeRowTotal(r);
      var sec = parseNum(r.secondarySales);

      rowsHtml +=
        '<tr class="ps-daily-row">' +
        '<td class="ps-center">' + escapeHtml(r.mode) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.depFrom) + '</td>' +
        '<td class="ps-center">' + escapeHtml(dayInfo.dateStr) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.depTime) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.arrTo) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.arrDate) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.arrTime) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.distance) + '</td>' +
        '<td class="ps-left ps-bold">' + escapeHtml(r.workedAt) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.nightHalt) + '</td>' +
        '<td class="ps-right">' + escapeHtml(r.fooding) + '</td>' +
        '<td class="ps-right">' + escapeHtml(r.allowance) + '</td>' +
        '<td class="ps-right">' + escapeHtml(r.hotel) + '</td>' +
        '<td class="ps-right">' + escapeHtml(r.statXerox) + '</td>' +
        '<td class="ps-right">' + escapeHtml(r.otherMobile) + '</td>' +
        '<td class="ps-right ps-bold">' + (rt > 0 ? rt : '') + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.noOfCalls) + '</td>' +
        '<td class="ps-center">' + escapeHtml(r.productiveCall) + '</td>' +
        '<td class="ps-right">' + (sec > 0 ? formatMoney(sec) : '') + '</td>' +
        '</tr>';
    }

    elPrintableSheet.innerHTML =
      '<table>' +
      '<colgroup>' +
      '<col style="width:4.2%" /><col style="width:5.5%" /><col style="width:5.8%" /><col style="width:4.2%" />' +
      '<col style="width:5.0%" /><col style="width:5.2%" /><col style="width:4.2%" /><col style="width:5.2%" />' +
      '<col style="width:9.0%" /><col style="width:5.0%" /><col style="width:4.5%" /><col style="width:5.5%" />' +
      '<col style="width:4.2%" /><col style="width:4.8%" /><col style="width:5.2%" /><col style="width:5.0%" />' +
      '<col style="width:5.0%" /><col style="width:5.5%" /><col style="width:7.0%" />' +
      '</colgroup>' +
      '<tbody>' +
      '<tr class="ps-meta-row">' +
      '<td colspan="6" class="ps-left">NAME - ' + escapeHtml(h.name) + '</td>' +
      '<td colspan="4" class="ps-left">DESIGNATION - ' + escapeHtml(h.designation) + '</td>' +
      '<td colspan="5" class="ps-left">BRANCH - ' + escapeHtml(h.branch) + '</td>' +
      '<td colspan="4" class="ps-left">MONTH- ' + escapeHtml(h.monthLabel) + '</td>' +
      '</tr>' +
      '<tr class="ps-meta-row">' +
      '<td colspan="5"></td>' +
      '<td colspan="4" class="ps-left">HEADQUATER- ' + escapeHtml(h.headquarter) + '</td>' +
      '<td colspan="3" class="ps-left">GRADE - ' + escapeHtml(h.grade) + '</td>' +
      '<td colspan="3" class="ps-left">SALES CODE NO.- ' + escapeHtml(h.salesCodeNo) + '</td>' +
      '<td colspan="4" class="ps-left">FOR SO\\SSO\\PSR - ' + escapeHtml(h.forRole) + '</td>' +
      '</tr>' +
      '<tr>' +
      '<th rowspan="2">MODE</th>' +
      '<th colspan="2">DEPARTURE</th>' +
      '<th rowspan="2">TIMES IN HRS</th>' +
      '<th colspan="2">ARRIVAL</th>' +
      '<th rowspan="2">TIMES IN HRS</th>' +
      '<th rowspan="2">DISTANCE UP\\DOWN (KM)</th>' +
      '<th rowspan="2">WORKED AT</th>' +
      '<th rowspan="2">NIGHT HALT AT</th>' +
      '<th rowspan="2">FOODING</th>' +
      '<th rowspan="2">ALLOWENCE</th>' +
      '<th rowspan="2">HOTEL</th>' +
      '<th rowspan="2">STAT\\ XEROX</th>' +
      '<th rowspan="2">OTHER MOBILE</th>' +
      '<th rowspan="2">TOTAL</th>' +
      '<th rowspan="2">NO OF CALLS</th>' +
      '<th rowspan="2">PRODUCTIVE CALL</th>' +
      '<th rowspan="2">SECONDARY SALES</th>' +
      '</tr>' +
      '<tr><th>FROM</th><th>DATE</th><th>TO</th><th>DATE</th></tr>' +
      rowsHtml +
      '<tr class="ps-daily-row ps-bold ps-shade">' +
      '<td colspan="16" class="ps-right" style="padding-right:6px">CYCLE TOTALS</td>' +
      '<td class="ps-center">' + (totals.totalCalls > 0 ? totals.totalCalls : '') + '</td>' +
      '<td class="ps-center">' + (totals.totalProductive > 0 ? totals.totalProductive : '') + '</td>' +
      '<td class="ps-right">' + (totals.totalSales > 0 ? formatMoney(totals.totalSales) : '') + '</td>' +
      '</tr>' +
      '<tr class="ps-daily-row ps-bold">' +
      '<td></td>' +
      '<td colspan="10"></td>' +
      '<td colspan="4" class="ps-right" style="padding-right:6px">TOTAL EXPENSES</td>' +
      '<td class="ps-right ps-shade">' + (totals.grandTotal > 0 ? totals.grandTotal : '') + '</td>' +
      '<td colspan="3"></td>' +
      '</tr>' +
      '<tr style="height:26px" class="ps-bold">' +
      '<td colspan="2"></td>' +
      '<td colspan="3" class="ps-center">ASM Sign &amp; Date</td>' +
      '<td colspan="4" class="ps-center">RSM Sign &amp; Date</td>' +
      '<td colspan="3" class="ps-center">BCM Sign &amp; Date</td>' +
      '<td colspan="2" class="ps-center">Grand Total</td>' +
      '<td class="ps-center ps-shade" style="font-size:10px">' + totals.grandTotal + '</td>' +
      '<td colspan="4" class="ps-center">SIGN DATE</td>' +
      '</tr>' +
      '<tr style="height:22px" class="ps-bold ps-center">' +
      '<td rowspan="3"></td>' +
      '<td colspan="4">LEAVE AVAILED DURING THE MONTH</td>' +
      '<td colspan="4">CUMULATIVE</td>' +
      '<td colspan="3">DURING THE MONTHS SALES</td>' +
      '<td colspan="4">DURING THE MONTH SALES</td>' +
      '<td colspan="3" rowspan="3" class="ps-center">' +
      '<div>AS PER APPROVED PJP AMOUNT</div>' +
      (f.approvedPjpAmount ? '<div style="margin-top:4px;font-size:10px">' + escapeHtml(f.approvedPjpAmount) + '</div>' : '') +
      '</td>' +
      '</tr>' +
      '<tr style="height:18px" class="ps-bold ps-center">' +
      '<td>CL</td><td>PL</td><td>ML</td><td>TOTAL</td>' +
      '<td>CL</td><td>PL</td><td>ML</td><td>TOTAL</td>' +
      '<td>PRIMARY</td><td colspan="2">SECONDARY</td>' +
      '<td colspan="2">PRIMARY</td><td colspan="2">SECONDARY</td>' +
      '</tr>' +
      '<tr style="height:22px" class="ps-center">' +
      '<td>' + escapeHtml(f.leaveMonth.cl) + '</td>' +
      '<td>' + escapeHtml(f.leaveMonth.pl) + '</td>' +
      '<td>' + escapeHtml(f.leaveMonth.ml) + '</td>' +
      '<td class="ps-bold">' + (lmTotal > 0 ? lmTotal : '') + '</td>' +
      '<td>' + escapeHtml(f.leaveCumulative.cl) + '</td>' +
      '<td>' + escapeHtml(f.leaveCumulative.pl) + '</td>' +
      '<td>' + escapeHtml(f.leaveCumulative.ml) + '</td>' +
      '<td class="ps-bold">' + (lcTotal > 0 ? lcTotal : '') + '</td>' +
      '<td>' + escapeHtml(f.salesBlockLeft.primary) + '</td>' +
      '<td colspan="2" class="ps-bold">' + escapeHtml(leftSec) + '</td>' +
      '<td colspan="2">' + escapeHtml(f.salesBlockRight.primary) + '</td>' +
      '<td colspan="2">' + escapeHtml(f.salesBlockRight.secondary) + '</td>' +
      '</tr>' +
      '</tbody>' +
      '</table>';

    if (viewMode === 'preview') {
      requestAnimationFrame(applyPreviewZoom);
    }
  }

  function renderHeaderAndFooterInputs() {
    var report = getActiveReport();
    var h = report.header;
    var f = report.footer;

    elActiveLabel.textContent = h.monthLabel || 'Untitled';
    elHeaderSummary.textContent = (h.designation || 'ISR') + ' • ' + (h.headquarter || 'AIZAWL') + ' • ' + (h.monthLabel || '');
    elCyclesCount.textContent = String(reports.length);

    headerInputMap.name.value = h.name || '';
    headerInputMap.monthLabel.value = h.monthLabel;
    headerInputMap.startDate.value = h.startDate;
    headerInputMap.designation.value = h.designation;
    headerInputMap.branch.value = h.branch;
    headerInputMap.headquarter.value = h.headquarter;
    headerInputMap.grade.value = h.grade;
    headerInputMap.salesCodeNo.value = h.salesCodeNo;
    headerInputMap.forRole.value = h.forRole;
    headerInputMap.defaultMode.value = h.defaultMode;
    headerInputMap.defaultFrom.value = h.defaultFrom;
    headerInputMap.defaultAllowance.value = h.defaultAllowance;
    headerInputMap.autoFillAllowance.checked = !!h.autoFillAllowance;

    footerInputs.lmCl.value = f.leaveMonth.cl;
    footerInputs.lmPl.value = f.leaveMonth.pl;
    footerInputs.lmMl.value = f.leaveMonth.ml;
    footerInputs.lcCl.value = f.leaveCumulative.cl;
    footerInputs.lcPl.value = f.leaveCumulative.pl;
    footerInputs.lcMl.value = f.leaveCumulative.ml;
    footerInputs.syncSec.checked = !!f.syncSecondarySalesToFooter;
    footerInputs.slPrimary.value = f.salesBlockLeft.primary;
    footerInputs.srPrimary.value = f.salesBlockRight.primary;
    footerInputs.srSecondary.value = f.salesBlockRight.secondary;
    footerInputs.pjp.value = f.approvedPjpAmount;
  }

  function renderCyclesMenu() {
    var html = '';
    for (var i = 0; i < reports.length; i++) {
      var r = reports[i];
      var isAct = r.id === activeId;
      html +=
        '<div class="cycle-item ' + (isAct ? 'active' : '') + '">' +
        '<button type="button" class="cycle-select-btn" data-select-id="' + escapeHtml(r.id) + '">' +
        '<div>' + escapeHtml(r.header.monthLabel || 'Untitled Cycle') + '</div>' +
        '<div class="cycle-date">Start: ' + escapeHtml(r.header.startDate || '—') + '</div>' +
        '</button>' +
        '<button type="button" class="cycle-del-btn" data-delete-id="' + escapeHtml(r.id) + '" title="Delete">&#10005;</button>' +
        '</div>';
    }
    elCyclesList.innerHTML = html;
  }

  function renderAll() {
    applyTheme(currentTheme);
    updatePaperStyle();
    renderHeaderAndFooterInputs();
    renderMobileDayCards();
    renderDesktopTableRows();
    renderTotalsAndKPIs();
    renderPrintableSheet();
    renderCyclesMenu();
    saveState();
  }

  function setViewMode(nextMode) {
    viewMode = nextMode;
    if (viewMode === 'edit') {
      elTabEdit.classList.add('active');
      elTabPreview.classList.remove('active');
      elEditorView.classList.remove('hidden');
      elPreviewBanner.classList.add('hidden');
      elPrintWrapper.classList.add('hidden-on-screen');
    } else {
      elTabPreview.classList.add('active');
      elTabEdit.classList.remove('active');
      elEditorView.classList.add('hidden');
      elPreviewBanner.classList.remove('hidden');
      elPrintWrapper.classList.remove('hidden-on-screen');
      renderPrintableSheet();
      requestAnimationFrame(applyPreviewZoom);
    }
  }

  // Exports
  function getSafeFilename(ext) {
    var report = getActiveReport();
    var base = (report.header.monthLabel || 'jc-report')
      .replace(/[^a-z0-9-_]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase();
    return (base || 'jc-report') + '.' + ext;
  }

  function triggerDownload(bytes, mime, filename) {
    var blob = new Blob([bytes], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function downloadExcel() {
    if (!window.JCXlsxExport) {
      showToast('Excel exporter not loaded.');
      return;
    }
    var report = getActiveReport();
    var bytes = window.JCXlsxExport.generateXlsxBytes(report, {
      getDayInfo: getDayInfo,
      computeRowTotal: computeRowTotal,
      computeLeaveTotal: computeLeaveTotal
    });
    var name = getSafeFilename('xlsx');
    triggerDownload(
      bytes,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      name
    );
    showToast('Downloaded ' + name + ' (Legal Landscape)');
  }

  function downloadPdf() {
    if (!window.JCPdfExport) {
      showToast('PDF exporter not loaded.');
      return;
    }
    var report = getActiveReport();
    var bytes = window.JCPdfExport.buildLegalPdfBytes(report, {
      getDayInfo: getDayInfo,
      computeRowTotal: computeRowTotal,
      computeLeaveTotal: computeLeaveTotal
    });
    var name = getSafeFilename('pdf');
    triggerDownload(bytes, 'application/pdf', name);
    showToast('Downloaded ' + name + ' (Legal Landscape)');
  }

  function printSheet() {
    renderPrintableSheet();
    window.print();
  }

  // Theme Switcher
  var themeDots = document.querySelectorAll('.theme-dot');
  for (var t = 0; t < themeDots.length; t++) {
    themeDots[t].addEventListener('click', function () {
      applyTheme(this.getAttribute('data-theme-choice'));
    });
  }

  // View Tabs & Export Buttons
  elTabEdit.addEventListener('click', function () { setViewMode('edit'); });
  elTabPreview.addEventListener('click', function () { setViewMode('preview'); });

  document.getElementById('btn-dl-excel').addEventListener('click', downloadExcel);
  document.getElementById('mob-dl-excel').addEventListener('click', downloadExcel);
  document.getElementById('btn-dl-pdf').addEventListener('click', downloadPdf);
  document.getElementById('mob-dl-pdf').addEventListener('click', downloadPdf);
  document.getElementById('btn-print').addEventListener('click', printSheet);
  document.getElementById('mob-print').addEventListener('click', printSheet);
  document.getElementById('btn-print-banner').addEventListener('click', printSheet);

  document.getElementById('btn-fit-preview').addEventListener('click', function () {
    fitPreviewToPhone = !fitPreviewToPhone;
    applyPreviewZoom();
  });

  window.addEventListener('resize', applyPreviewZoom);

  elPaperSelect.addEventListener('change', function (e) {
    paperSize = e.target.value === 'A4' ? 'A4' : 'legal';
    updatePaperStyle();
    applyPreviewZoom();
    saveState();
  });

  // Header Inputs
  Object.keys(headerInputMap).forEach(function (key) {
    var el = headerInputMap[key];
    var evt = key === 'autoFillAllowance' ? 'change' : 'input';
    el.addEventListener(evt, function () {
      var report = getActiveReport();
      report.header[key] = key === 'autoFillAllowance' ? el.checked : el.value;
      report.updatedAt = new Date().toISOString();
      elActiveLabel.textContent = report.header.monthLabel || 'Untitled';
      elHeaderSummary.textContent =
        (report.header.designation || 'ISR') + ' • ' +
        (report.header.headquarter || 'AIZAWL') + ' • ' +
        (report.header.monthLabel || '');
      if (key === 'startDate') {
        renderMobileDayCards();
        renderDesktopTableRows();
      }
      renderPrintableSheet();
      renderCyclesMenu();
      saveState();
    });
  });

  document.getElementById('btn-apply-defaults').addEventListener('click', function () {
    var report = getActiveReport();
    for (var i = 0; i < report.rows.length; i++) {
      report.rows[i].mode = report.header.defaultMode;
      report.rows[i].depFrom = report.header.defaultFrom;
    }
    renderAll();
    showToast('Applied defaults to all 28 days');
  });

  document.getElementById('btn-toggle-extra').addEventListener('click', function () {
    showExtraCols = !showExtraCols;
    this.textContent = showExtraCols ? 'Hide Extra Columns' : 'Show Extra Columns';
    renderDesktopTableRows();
  });

  // Mobile Day Card Interactions
  elMobileCards.addEventListener('click', function (e) {
    var toggleBtn = e.target.closest('button[data-toggle-card]');
    if (toggleBtn) {
      var idx = Number(toggleBtn.dataset.toggleCard);
      expandedDayIndex = expandedDayIndex === idx ? -1 : idx;
      renderMobileDayCards();
      return;
    }

    var chipBtn = e.target.closest('button[data-chip-idx]');
    if (chipBtn) {
      var cIdx = Number(chipBtn.dataset.chipIdx);
      var val = chipBtn.dataset.chipVal;
      var report = getActiveReport();
      var row = report.rows[cIdx];
      var prevAllow = row.allowance;
      row.workedAt = val;
      applyAllowanceAutomation(report, row, prevAllow, val);
      renderMobileDayCards();
      renderDesktopTableRows();
      renderTotalsAndKPIs();
      renderPrintableSheet();
      saveState();
      return;
    }

    var extraBtn = e.target.closest('button[data-mextra]');
    if (extraBtn) {
      var eIdx = Number(extraBtn.dataset.mextra);
      mobileExtraDayOpen[eIdx] = !mobileExtraDayOpen[eIdx];
      renderMobileDayCards();
      return;
    }

    var clearBtn = e.target.closest('button[data-mclear]');
    if (clearBtn) {
      var clIdx = Number(clearBtn.dataset.mclear);
      var rep = getActiveReport();
      var old = rep.rows[clIdx];
      rep.rows[clIdx] = createEmptyRow(clIdx, old.mode, old.depFrom);
      renderMobileDayCards();
      renderDesktopTableRows();
      renderTotalsAndKPIs();
      renderPrintableSheet();
      saveState();
      showToast('Cleared Day ' + (clIdx + 1));
      return;
    }

    var copyBtn = e.target.closest('button[data-mcopyprev]');
    if (copyBtn) {
      var cpIdx = Number(copyBtn.dataset.mcopyprev);
      if (cpIdx > 0) {
        var rpt = getActiveReport();
        var prevRow = rpt.rows[cpIdx - 1];
        var curr = rpt.rows[cpIdx];
        curr.workedAt = prevRow.workedAt;
        curr.allowance = prevRow.allowance;
        curr.noOfCalls = prevRow.noOfCalls;
        curr.productiveCall = prevRow.productiveCall;
        curr.secondarySales = prevRow.secondarySales;
        renderMobileDayCards();
        renderDesktopTableRows();
        renderTotalsAndKPIs();
        renderPrintableSheet();
        saveState();
        showToast('Copied Day ' + cpIdx + ' into Day ' + (cpIdx + 1));
      }
      return;
    }

    var gotoBtn = e.target.closest('button[data-mgoto]');
    if (gotoBtn) {
      var nextIdx = Number(gotoBtn.dataset.mgoto);
      expandedDayIndex = nextIdx;
      renderMobileDayCards();
      var card = elMobileCards.querySelector('[data-card-idx="' + nextIdx + '"]');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  elMobileCards.addEventListener('input', function (e) {
    var target = e.target;
    if (!target || !target.dataset || !target.dataset.mfield) return;
    var idx = Number(target.dataset.midx);
    var field = target.dataset.mfield;
    var report = getActiveReport();
    var row = report.rows[idx];
    var prevAllow = row.allowance;
    row[field] = target.value;

    if (field === 'workedAt') {
      applyAllowanceAutomation(report, row, prevAllow, target.value);
      var allowInput = elMobileCards.querySelector('input[data-mfield="allowance"][data-midx="' + idx + '"]');
      if (allowInput) allowInput.value = row.allowance;
    }

    // Update this card's header summary badges smoothly without losing focus
    var card = elMobileCards.querySelector('[data-card-idx="' + idx + '"]');
    if (card) {
      var locEl = card.querySelector('.day-card-loc');
      if (locEl) {
        locEl.textContent = row.workedAt || 'Tap to enter day';
        locEl.classList.toggle('has-loc', !!row.workedAt);
      }
      var rt = computeRowTotal(row);
      var amtEl = card.querySelector('.badge-amt');
      if (amtEl) {
        amtEl.textContent = '₹' + rt;
        amtEl.style.opacity = rt > 0 ? '1' : '0.35';
      }
      var rightEl = card.querySelector('.day-card-right');
      var sec = parseNum(row.secondarySales);
      var salesBadge = card.querySelector('.badge-sales');
      if (sec > 0) {
        if (!salesBadge && rightEl) {
          salesBadge = document.createElement('span');
          salesBadge.className = 'badge-sales';
          rightEl.appendChild(salesBadge);
        }
        if (salesBadge) salesBadge.textContent = 'Sales ₹' + sec.toFixed(0);
      } else if (salesBadge) {
        salesBadge.remove();
      }
    }

    renderDesktopTableRows();
    renderTotalsAndKPIs();
    renderPrintableSheet();
    saveState();
  });

  // Desktop Table Input
  elEntryTbody.addEventListener('input', function (e) {
    var target = e.target;
    if (!target || !target.dataset || !target.dataset.field) return;
    var tr = target.closest('tr');
    if (!tr) return;
    var idx = Number(tr.dataset.idx);
    var field = target.dataset.field;
    var report = getActiveReport();
    var row = report.rows[idx];
    var prevAllowance = row.allowance;
    row[field] = target.value;

    if (field === 'workedAt') {
      applyAllowanceAutomation(report, row, prevAllowance, target.value);
      var allowanceInput = tr.querySelector('input[data-field="allowance"]');
      if (allowanceInput) allowanceInput.value = row.allowance;
    }

    var rowTotal = computeRowTotal(row);
    var totalCell = tr.querySelector('.row-total-cell');
    if (totalCell) totalCell.textContent = rowTotal > 0 ? String(rowTotal) : '—';

    renderMobileDayCards();
    renderTotalsAndKPIs();
    renderPrintableSheet();
    saveState();
  });

  elEntryTbody.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-clear]');
    if (!btn) return;
    var idx = Number(btn.dataset.clear);
    var report = getActiveReport();
    var old = report.rows[idx];
    report.rows[idx] = createEmptyRow(idx, old.mode, old.depFrom);
    renderMobileDayCards();
    renderDesktopTableRows();
    renderTotalsAndKPIs();
    renderPrintableSheet();
    saveState();
  });

  // Footer listeners
  function bindFooter(el, updater, isCheckbox) {
    el.addEventListener(isCheckbox ? 'change' : 'input', function () {
      var report = getActiveReport();
      updater(report.footer, isCheckbox ? el.checked : el.value);
      renderTotalsAndKPIs();
      renderPrintableSheet();
      saveState();
    });
  }

  bindFooter(footerInputs.lmCl, function (f, v) { f.leaveMonth.cl = v; });
  bindFooter(footerInputs.lmPl, function (f, v) { f.leaveMonth.pl = v; });
  bindFooter(footerInputs.lmMl, function (f, v) { f.leaveMonth.ml = v; });
  bindFooter(footerInputs.lcCl, function (f, v) { f.leaveCumulative.cl = v; });
  bindFooter(footerInputs.lcPl, function (f, v) { f.leaveCumulative.pl = v; });
  bindFooter(footerInputs.lcMl, function (f, v) { f.leaveCumulative.ml = v; });
  bindFooter(footerInputs.syncSec, function (f, v) { f.syncSecondarySalesToFooter = v; }, true);
  bindFooter(footerInputs.slPrimary, function (f, v) { f.salesBlockLeft.primary = v; });
  bindFooter(footerInputs.slSecondary, function (f, v) { f.salesBlockLeft.secondary = v; });
  bindFooter(footerInputs.srPrimary, function (f, v) { f.salesBlockRight.primary = v; });
  bindFooter(footerInputs.srSecondary, function (f, v) { f.salesBlockRight.secondary = v; });
  bindFooter(footerInputs.pjp, function (f, v) { f.approvedPjpAmount = v; });

  // Cycles Dropdown
  document.getElementById('btn-cycles').addEventListener('click', function (e) {
    e.stopPropagation();
    elCyclesMenu.classList.toggle('hidden');
  });

  document.addEventListener('click', function (e) {
    if (!elCyclesMenu.contains(e.target) && e.target.id !== 'btn-cycles') {
      elCyclesMenu.classList.add('hidden');
    }
  });

  elCyclesList.addEventListener('click', function (e) {
    var selBtn = e.target.closest('button[data-select-id]');
    if (selBtn) {
      activeId = selBtn.dataset.selectId;
      elCyclesMenu.classList.add('hidden');
      expandedDayIndex = 0;
      renderAll();
      return;
    }

    var delBtn = e.target.closest('button[data-delete-id]');
    if (delBtn) {
      var idToDelete = delBtn.dataset.deleteId;
      if (reports.length <= 1) {
        reports = [createBlankReport()];
        activeId = reports[0].id;
      } else {
        reports = reports.filter(function (r) { return r.id !== idToDelete; });
        if (activeId === idToDelete) activeId = reports[0].id;
      }
      renderAll();
    }
  });

  document.getElementById('btn-new-cycle').addEventListener('click', function () {
    var current = getActiveReport();
    var blank = createBlankReport({
      name: current.header.name || '',
      designation: current.header.designation,
      branch: current.header.branch,
      headquarter: current.header.headquarter,
      grade: current.header.grade,
      salesCodeNo: current.header.salesCodeNo,
      forRole: current.header.forRole,
      defaultMode: current.header.defaultMode,
      defaultFrom: current.header.defaultFrom,
      defaultAllowance: current.header.defaultAllowance,
      autoFillAllowance: current.header.autoFillAllowance,
      monthLabel: 'JC-9  2026-2027'
    });
    reports.unshift(blank);
    activeId = blank.id;
    expandedDayIndex = 0;
    elCyclesMenu.classList.add('hidden');
    setViewMode('edit');
    renderAll();
    showToast('Started new blank cycle');
  });

  document.getElementById('btn-load-sample').addEventListener('click', function () {
    var sample = createSampleReportFromPhoto();
    sample.id = 'sample-' + Date.now();
    reports.unshift(sample);
    activeId = sample.id;
    expandedDayIndex = 0;
    elCyclesMenu.classList.add('hidden');
    renderAll();
    showToast('Loaded sample JC-8 report');
  });

  document.getElementById('btn-export-json').addEventListener('click', function () {
    var report = getActiveReport();
    var blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = getSafeFilename('json');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    showToast('Backup JSON exported');
  });

  var importInput = document.getElementById('import-file-input');
  document.getElementById('btn-import-json').addEventListener('click', function () {
    importInput.click();
  });
  importInput.addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        if (!parsed.header || !Array.isArray(parsed.rows)) {
          showToast('Invalid backup JSON file');
          return;
        }
        parsed.id = 'imported-' + Date.now();
        reports.unshift(parsed);
        activeId = parsed.id;
        elCyclesMenu.classList.add('hidden');
        renderAll();
        showToast('Restored cycle backup');
      } catch (err) {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Initial render
  renderAll();
})();
