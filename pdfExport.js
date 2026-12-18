(function (global) {
  'use strict';

  // Pure-JS Legal Landscape (14" x 8.5" = 1008pt x 612pt) Vector PDF 1.4 Generator

  function pdfStr(text) {
    var s = String(text == null ? '' : text)
      .replace(/₹/g, 'Rs.')
      .replace(/[^\x20-\x7E]/g, ' ');
    return '(' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ')';
  }

  function parseNum(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/,/g, '').trim());
    return isFinite(n) ? n : 0;
  }

  function estimateTextWidth(str, fontSize, isBold) {
    var s = String(str || '');
    var factor = isBold ? 0.56 : 0.52;
    return s.length * fontSize * factor;
  }

  function buildLegalPdfBytes(report, helpers) {
    var W = 1008; // 14 inches * 72
    var H = 612;  // 8.5 inches * 72
    var marginX = 22;
    var usableW = W - marginX * 2; // 964pt

    // 19 column percentages matching PrintableSheet
    var pcts = [
      4.2, 5.5, 5.8, 4.2, 5.0, 5.2, 4.2, 5.2, 9.0, 5.0,
      4.5, 5.5, 4.2, 4.8, 5.2, 5.0, 5.0, 5.5, 7.0
    ];
    var colW = [];
    var colX = [marginX];
    for (var i = 0; i < pcts.length; i++) {
      var w = (pcts[i] / 100) * usableW;
      colW.push(w);
      colX.push(colX[i] + w);
    }

    function spanWidth(cStart, cEnd) {
      return colX[cEnd + 1] - colX[cStart];
    }

    var cmds = [];
    cmds.push('0.6 w');
    cmds.push('0 0 0 RG');
    cmds.push('0 0 0 rg');

    function drawBox(x, topY, w, h, fillGray) {
      var y = H - topY - h;
      if (fillGray !== undefined) {
        cmds.push(fillGray + ' g');
        cmds.push(x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f');
        cmds.push('0 0 0 rg');
      }
      cmds.push(x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re S');
    }

    function drawText(text, x, topY, w, h, opts) {
      var s = String(text == null ? '' : text);
      if (!s) return;
      opts = opts || {};
      var font = opts.bold ? '/F2' : '/F1';
      var size = opts.size || 7.5;
      var align = opts.align || 'center';
      var pad = opts.pad || 3;

      // Trim if wider than cell
      var maxW = Math.max(4, w - pad * 2);
      while (s.length > 1 && estimateTextWidth(s, size, opts.bold) > maxW) {
        s = s.slice(0, -1);
      }

      var tw = estimateTextWidth(s, size, opts.bold);
      var tx = x + pad;
      if (align === 'center') tx = x + (w - tw) / 2;
      else if (align === 'right') tx = x + w - pad - tw;
      if (tx < x + 1.5) tx = x + 1.5;

      var baselineY = H - topY - h / 2 - size * 0.34;
      cmds.push('BT ' + font + ' ' + size.toFixed(1) + ' Tf ' + tx.toFixed(2) + ' ' + baselineY.toFixed(2) + ' Td ' + pdfStr(s) + ' Tj ET');
    }

    function drawWrappedHeader(lines, x, topY, w, h, size) {
      for (var i = 0; i < lines.length; i++) {
        var lineH = h / lines.length;
        drawText(lines[i], x, topY + i * lineH, w, lineH, { bold: true, size: size || 6.5, align: 'center' });
      }
    }

    var h = report.header;
    var f = report.footer;
    var curY = 22;

    // Row 2: Metadata 1 (18pt)
    var r2H = 18;
    drawBox(colX[0], curY, spanWidth(0, 5), r2H);
    drawText('NAME - ' + (h.name || ''), colX[0], curY, spanWidth(0, 5), r2H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[6], curY, spanWidth(6, 9), r2H);
    drawText('DESIGNATION - ' + (h.designation || ''), colX[6], curY, spanWidth(6, 9), r2H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[10], curY, spanWidth(10, 14), r2H);
    drawText('BRANCH - ' + (h.branch || ''), colX[10], curY, spanWidth(10, 14), r2H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[15], curY, spanWidth(15, 18), r2H);
    drawText('MONTH- ' + (h.monthLabel || ''), colX[15], curY, spanWidth(15, 18), r2H, { bold: true, size: 8, align: 'left' });
    curY += r2H;

    // Row 3: Metadata 2 (18pt)
    var r3H = 18;
    drawBox(colX[0], curY, spanWidth(0, 4), r3H);
    drawBox(colX[5], curY, spanWidth(5, 8), r3H);
    drawText('HEADQUATER- ' + (h.headquarter || ''), colX[5], curY, spanWidth(5, 8), r3H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[9], curY, spanWidth(9, 11), r3H);
    drawText('GRADE - ' + (h.grade || ''), colX[9], curY, spanWidth(9, 11), r3H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[12], curY, spanWidth(12, 14), r3H);
    drawText('SALES CODE NO.- ' + (h.salesCodeNo || ''), colX[12], curY, spanWidth(12, 14), r3H, { bold: true, size: 8, align: 'left' });
    drawBox(colX[15], curY, spanWidth(15, 18), r3H);
    drawText('FOR SO\\SSO\\PSR - ' + (h.forRole || ''), colX[15], curY, spanWidth(15, 18), r3H, { bold: true, size: 8, align: 'left' });
    curY += r3H;

    // Row 4-5: Table Headers (26pt)
    var hdrH = 26;
    var halfH = 13;
    var shade = undefined;

    drawBox(colX[0], curY, colW[0], hdrH, shade);
    drawText('MODE', colX[0], curY, colW[0], hdrH, { bold: true, size: 6.5 });

    drawBox(colX[1], curY, spanWidth(1, 2), halfH, shade);
    drawText('DEPARTURE', colX[1], curY, spanWidth(1, 2), halfH, { bold: true, size: 6.5 });
    drawBox(colX[1], curY + halfH, colW[1], halfH, shade);
    drawText('FROM', colX[1], curY + halfH, colW[1], halfH, { bold: true, size: 6.5 });
    drawBox(colX[2], curY + halfH, colW[2], halfH, shade);
    drawText('DATE', colX[2], curY + halfH, colW[2], halfH, { bold: true, size: 6.5 });

    drawBox(colX[3], curY, colW[3], hdrH, shade);
    drawWrappedHeader(['TIMES', 'IN HRS'], colX[3], curY, colW[3], hdrH, 6.2);

    drawBox(colX[4], curY, spanWidth(4, 5), halfH, shade);
    drawText('ARRIVAL', colX[4], curY, spanWidth(4, 5), halfH, { bold: true, size: 6.5 });
    drawBox(colX[4], curY + halfH, colW[4], halfH, shade);
    drawText('TO', colX[4], curY + halfH, colW[4], halfH, { bold: true, size: 6.5 });
    drawBox(colX[5], curY + halfH, colW[5], halfH, shade);
    drawText('DATE', colX[5], curY + halfH, colW[5], halfH, { bold: true, size: 6.5 });

    drawBox(colX[6], curY, colW[6], hdrH, shade);
    drawWrappedHeader(['TIMES', 'IN HRS'], colX[6], curY, colW[6], hdrH, 6.2);

    drawBox(colX[7], curY, colW[7], hdrH, shade);
    drawWrappedHeader(['DISTANCE', 'UP/DN(KM)'], colX[7], curY, colW[7], hdrH, 6.0);

    drawBox(colX[8], curY, colW[8], hdrH, shade);
    drawText('WORKED AT', colX[8], curY, colW[8], hdrH, { bold: true, size: 6.5 });

    drawBox(colX[9], curY, colW[9], hdrH, shade);
    drawWrappedHeader(['NIGHT', 'HALT AT'], colX[9], curY, colW[9], hdrH, 6.2);

    drawBox(colX[10], curY, colW[10], hdrH, shade);
    drawText('FOODING', colX[10], curY, colW[10], hdrH, { bold: true, size: 6.0 });

    drawBox(colX[11], curY, colW[11], hdrH, shade);
    drawText('ALLOWENCE', colX[11], curY, colW[11], hdrH, { bold: true, size: 6.2 });

    drawBox(colX[12], curY, colW[12], hdrH, shade);
    drawText('HOTEL', colX[12], curY, colW[12], hdrH, { bold: true, size: 6.2 });

    drawBox(colX[13], curY, colW[13], hdrH, shade);
    drawWrappedHeader(['STAT /', 'XEROX'], colX[13], curY, colW[13], hdrH, 6.2);

    drawBox(colX[14], curY, colW[14], hdrH, shade);
    drawWrappedHeader(['OTHER', 'MOBILE'], colX[14], curY, colW[14], hdrH, 6.2);

    drawBox(colX[15], curY, colW[15], hdrH, shade);
    drawText('TOTAL', colX[15], curY, colW[15], hdrH, { bold: true, size: 6.5 });

    drawBox(colX[16], curY, colW[16], hdrH, shade);
    drawWrappedHeader(['NO OF', 'CALLS'], colX[16], curY, colW[16], hdrH, 6.2);

    drawBox(colX[17], curY, colW[17], hdrH, shade);
    drawWrappedHeader(['PRODUCTIVE', 'CALL'], colX[17], curY, colW[17], hdrH, 6.0);

    drawBox(colX[18], curY, colW[18], hdrH, shade);
    drawWrappedHeader(['SECONDARY', 'SALES'], colX[18], curY, colW[18], hdrH, 6.2);

    curY += hdrH;

    // 28 Daily Rows (13.5pt each = 378pt)
    var rowH = 13.5;
    var totalCalls = 0;
    var totalProductive = 0;
    var totalSales = 0;
    var grandTotal = 0;

    for (var rIdx = 0; rIdx < 28; rIdx++) {
      var r = report.rows[rIdx] || {};
      var dayInfo = helpers.getDayInfo(h.startDate, rIdx);
      var rt = helpers.computeRowTotal(r);
      var sec = parseNum(r.secondarySales);

      totalCalls += parseNum(r.noOfCalls);
      totalProductive += parseNum(r.productiveCall);
      totalSales += sec;
      grandTotal += rt;

      for (var c = 0; c < 19; c++) {
        drawBox(colX[c], curY, colW[c], rowH);
      }

      drawText(r.mode, colX[0], curY, colW[0], rowH, { size: 7 });
      drawText(r.depFrom, colX[1], curY, colW[1], rowH, { size: 7 });
      drawText(dayInfo.dateStr, colX[2], curY, colW[2], rowH, { size: 7 });
      drawText(r.depTime, colX[3], curY, colW[3], rowH, { size: 7 });
      drawText(r.arrTo, colX[4], curY, colW[4], rowH, { size: 7 });
      drawText(r.arrDate, colX[5], curY, colW[5], rowH, { size: 7 });
      drawText(r.arrTime, colX[6], curY, colW[6], rowH, { size: 7 });
      drawText(r.distance, colX[7], curY, colW[7], rowH, { size: 7 });
      drawText(r.workedAt, colX[8], curY, colW[8], rowH, { size: 7.2, bold: true, align: 'left' });
      drawText(r.nightHalt, colX[9], curY, colW[9], rowH, { size: 7 });
      drawText(r.fooding, colX[10], curY, colW[10], rowH, { size: 7, align: 'right' });
      drawText(r.allowance, colX[11], curY, colW[11], rowH, { size: 7, align: 'right' });
      drawText(r.hotel, colX[12], curY, colW[12], rowH, { size: 7, align: 'right' });
      drawText(r.statXerox, colX[13], curY, colW[13], rowH, { size: 7, align: 'right' });
      drawText(r.otherMobile, colX[14], curY, colW[14], rowH, { size: 7, align: 'right' });
      drawText(rt > 0 ? String(rt) : '', colX[15], curY, colW[15], rowH, { size: 7, bold: true, align: 'right' });
      drawText(r.noOfCalls, colX[16], curY, colW[16], rowH, { size: 7 });
      drawText(r.productiveCall, colX[17], curY, colW[17], rowH, { size: 7 });
      drawText(sec > 0 ? sec.toFixed(2) : '', colX[18], curY, colW[18], rowH, { size: 7, align: 'right' });

      curY += rowH;
    }

    // Row 34: Cycle Totals
    var r34H = 15;
    drawBox(colX[0], curY, spanWidth(0, 15), r34H, shade);
    drawText('CYCLE TOTALS', colX[0], curY, spanWidth(0, 15), r34H, { bold: true, size: 7.5, align: 'right', pad: 6 });
    drawBox(colX[16], curY, colW[16], r34H, shade);
    drawText(totalCalls > 0 ? String(totalCalls) : '', colX[16], curY, colW[16], r34H, { bold: true, size: 7.5 });
    drawBox(colX[17], curY, colW[17], r34H, shade);
    drawText(totalProductive > 0 ? String(totalProductive) : '', colX[17], curY, colW[17], r34H, { bold: true, size: 7.5 });
    drawBox(colX[18], curY, colW[18], r34H, shade);
    drawText(totalSales > 0 ? totalSales.toFixed(2) : '', colX[18], curY, colW[18], r34H, { bold: true, size: 7.5, align: 'right' });
    curY += r34H;

    // Row 35: Total Expenses
    var r35H = 15;
    drawBox(colX[0], curY, colW[0], r35H);
    drawBox(colX[1], curY, spanWidth(1, 10), r35H);
    drawBox(colX[11], curY, spanWidth(11, 14), r35H);
    drawText('TOTAL EXPENSES', colX[11], curY, spanWidth(11, 14), r35H, { bold: true, size: 7.2, align: 'right', pad: 5 });
    drawBox(colX[15], curY, colW[15], r35H, shade);
    drawText(grandTotal > 0 ? String(grandTotal) : '', colX[15], curY, colW[15], r35H, { bold: true, size: 7.5, align: 'right' });
    drawBox(colX[16], curY, spanWidth(16, 18), r35H);
    curY += r35H;

    // Row 36: Signatures & Grand Total
    var r36H = 22;
    drawBox(colX[0], curY, spanWidth(0, 1), r36H);
    drawBox(colX[2], curY, spanWidth(2, 4), r36H);
    drawText('ASM Sign & Date', colX[2], curY, spanWidth(2, 4), r36H, { bold: true, size: 7.5 });
    drawBox(colX[5], curY, spanWidth(5, 8), r36H);
    drawText('RSM Sign & Date', colX[5], curY, spanWidth(5, 8), r36H, { bold: true, size: 7.5 });
    drawBox(colX[9], curY, spanWidth(9, 11), r36H);
    drawText('BCM Sign & Date', colX[9], curY, spanWidth(9, 11), r36H, { bold: true, size: 7.5 });
    drawBox(colX[12], curY, spanWidth(12, 13), r36H);
    drawText('Grand Total', colX[12], curY, spanWidth(12, 13), r36H, { bold: true, size: 7.5 });
    drawBox(colX[14], curY, colW[14], r36H, shade);
    drawText(String(grandTotal), colX[14], curY, colW[14], r36H, { bold: true, size: 8.5 });
    drawBox(colX[15], curY, spanWidth(15, 18), r36H);
    drawText('SIGN DATE', colX[15], curY, spanWidth(15, 18), r36H, { bold: true, size: 7.5 });
    curY += r36H;

    // Rows 37-39: Footer
    var r37H = 16;
    var r38H = 14;
    var r39H = 18;
    var fTotH = r37H + r38H + r39H;

    drawBox(colX[0], curY, colW[0], fTotH);
    drawBox(colX[1], curY, spanWidth(1, 4), r37H);
    drawText('LEAVE AVAILED DURING THE MONTH', colX[1], curY, spanWidth(1, 4), r37H, { bold: true, size: 6.5 });
    drawBox(colX[5], curY, spanWidth(5, 8), r37H);
    drawText('CUMULATIVE', colX[5], curY, spanWidth(5, 8), r37H, { bold: true, size: 6.5 });
    drawBox(colX[9], curY, spanWidth(9, 11), r37H);
    drawText('DURING THE MONTHS SALES', colX[9], curY, spanWidth(9, 11), r37H, { bold: true, size: 6.5 });
    drawBox(colX[12], curY, spanWidth(12, 15), r37H);
    drawText('DURING THE MONTH SALES', colX[12], curY, spanWidth(12, 15), r37H, { bold: true, size: 6.5 });

    drawBox(colX[16], curY, spanWidth(16, 18), fTotH);
    if (f.approvedPjpAmount) {
      drawText('AS PER APPROVED PJP AMOUNT', colX[16], curY + 4, spanWidth(16, 18), 18, { bold: true, size: 6.5 });
      drawText(f.approvedPjpAmount, colX[16], curY + 22, spanWidth(16, 18), 18, { bold: true, size: 8 });
    } else {
      drawText('AS PER APPROVED PJP AMOUNT', colX[16], curY, spanWidth(16, 18), fTotH, { bold: true, size: 6.5 });
    }

    // Row 38
    var y38 = curY + r37H;
    var r38SingleCols = [
      [1, 'CL'], [2, 'PL'], [3, 'ML'], [4, 'TOTAL'],
      [5, 'CL'], [6, 'PL'], [7, 'ML'], [8, 'TOTAL'],
      [9, 'PRIMARY']
    ];
    for (var s = 0; s < r38SingleCols.length; s++) {
      var ci = r38SingleCols[s][0];
      drawBox(colX[ci], y38, colW[ci], r38H);
      drawText(r38SingleCols[s][1], colX[ci], y38, colW[ci], r38H, { bold: true, size: 6.5 });
    }
    drawBox(colX[10], y38, spanWidth(10, 11), r38H);
    drawText('SECONDARY', colX[10], y38, spanWidth(10, 11), r38H, { bold: true, size: 6.5 });
    drawBox(colX[12], y38, spanWidth(12, 13), r38H);
    drawText('PRIMARY', colX[12], y38, spanWidth(12, 13), r38H, { bold: true, size: 6.5 });
    drawBox(colX[14], y38, spanWidth(14, 15), r38H);
    drawText('SECONDARY', colX[14], y38, spanWidth(14, 15), r38H, { bold: true, size: 6.5 });

    // Row 39
    var y39 = y38 + r38H;
    var lmTot = helpers.computeLeaveTotal(f.leaveMonth);
    var lcTot = helpers.computeLeaveTotal(f.leaveCumulative);
    var leftSec = f.syncSecondarySalesToFooter
      ? (totalSales > 0 ? totalSales.toFixed(2) : '')
      : f.salesBlockLeft.secondary;

    var r39Single = [
      [1, f.leaveMonth.cl, false],
      [2, f.leaveMonth.pl, false],
      [3, f.leaveMonth.ml, false],
      [4, lmTot > 0 ? String(lmTot) : '', true],
      [5, f.leaveCumulative.cl, false],
      [6, f.leaveCumulative.pl, false],
      [7, f.leaveCumulative.ml, false],
      [8, lcTot > 0 ? String(lcTot) : '', true],
      [9, f.salesBlockLeft.primary, false]
    ];
    for (var v = 0; v < r39Single.length; v++) {
      var ci2 = r39Single[v][0];
      drawBox(colX[ci2], y39, colW[ci2], r39H);
      drawText(r39Single[v][1], colX[ci2], y39, colW[ci2], r39H, { bold: r39Single[v][2], size: 7.5 });
    }
    drawBox(colX[10], y39, spanWidth(10, 11), r39H);
    drawText(leftSec, colX[10], y39, spanWidth(10, 11), r39H, { bold: true, size: 7.5 });
    drawBox(colX[12], y39, spanWidth(12, 13), r39H);
    drawText(f.salesBlockRight.primary, colX[12], y39, spanWidth(12, 13), r39H, { size: 7.5 });
    drawBox(colX[14], y39, spanWidth(14, 15), r39H);
    drawText(f.salesBlockRight.secondary, colX[14], y39, spanWidth(14, 15), r39H, { size: 7.5 });

    // Assemble PDF 1.4 objects with exact byte offsets
    var streamContent = cmds.join('\n');
    var objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
      '6 0 obj\n<< /Length ' + streamContent.length + ' >>\nstream\n' + streamContent + '\nendstream\nendobj\n'
    ];

    var pdf = '%PDF-1.4\n';
    var offsets = [0];
    for (var o = 0; o < objects.length; o++) {
      offsets.push(pdf.length);
      pdf += objects[o];
    }

    var xrefPos = pdf.length;
    pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
    pdf += '0000000000 65535 f \n';
    for (var x = 1; x <= objects.length; x++) {
      pdf += ('0000000000' + offsets[x]).slice(-10) + ' 00000 n \n';
    }
    pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';

    var bytes = new Uint8Array(pdf.length);
    for (var b = 0; b < pdf.length; b++) {
      bytes[b] = pdf.charCodeAt(b) & 0xff;
    }
    return bytes;
  }

  global.JCPdfExport = {
    buildLegalPdfBytes: buildLegalPdfBytes
  };
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
