(function (global) {
  'use strict';

  // CRC32 table for valid uncompressed (STORED) ZIP archive -> .xlsx
  var crcTable = (function () {
    var table = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function strToUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var utf8 = unescape(encodeURIComponent(str));
    var arr = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i++) {
      arr[i] = utf8.charCodeAt(i);
    }
    return arr;
  }

  function buildZip(files) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    for (var i = 0; i < files.length; i++) {
      var nameBytes = strToUtf8(files[i].name);
      var dataBytes = strToUtf8(files[i].content);
      var crc = crc32(dataBytes);
      var size = dataBytes.length;

      // Local File Header (30 bytes + filename)
      var lh = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // method: STORED
      lv.setUint16(10, 0, true); // mod time
      lv.setUint16(12, 0x5421, true); // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      // Central Directory Header (46 bytes + filename)
      var ch = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centralParts.push(ch);
      offset += lh.length + dataBytes.length;
    }

    var centralSize = 0;
    for (var j = 0; j < centralParts.length; j++) {
      centralSize += centralParts[j].length;
    }

    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    var totalSize = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalSize);
    var pos = 0;
    for (var k = 0; k < localParts.length; k++) {
      out.set(localParts[k], pos);
      pos += localParts[k].length;
    }
    for (var m = 0; m < centralParts.length; m++) {
      out.set(centralParts[m], pos);
      pos += centralParts[m].length;
    }
    out.set(eocd, pos);
    return out;
  }

  function xmlEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseNum(v) {
    if (v === null || v === undefined || v === '') return 0;
    var n = Number(String(v).replace(/,/g, '').trim());
    return isFinite(n) ? n : 0;
  }

  function isNumericText(v) {
    if (v === null || v === undefined) return false;
    var s = String(v).replace(/,/g, '').trim();
    return s !== '' && isFinite(Number(s));
  }

  function cellStr(ref, text, styleId) {
    return '<c r="' + ref + '" t="inlineStr" s="' + styleId + '"><is><t>' + xmlEsc(text) + '</t></is></c>';
  }

  function cellNum(ref, num, styleId) {
    return '<c r="' + ref + '" s="' + styleId + '"><v>' + num + '</v></c>';
  }

  function cellFormula(ref, formula, cachedVal, styleId) {
    return '<c r="' + ref + '" s="' + styleId + '"><f>' + xmlEsc(formula) + '</f><v>' + cachedVal + '</v></c>';
  }

  function cellEmpty(ref, styleId) {
    return '<c r="' + ref + '" s="' + styleId + '"/>';
  }

  function cellValOrEmpty(ref, raw, styleId) {
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      return cellEmpty(ref, styleId);
    }
    if (isNumericText(raw)) {
      return cellNum(ref, Number(String(raw).replace(/,/g, '').trim()), styleId);
    }
    return cellStr(ref, raw, styleId);
  }

  var COLS = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S'];

  function buildStylesXml() {
    // Style indices:
    // 0: default (no border)
    // 1: bold meta left, thin border
    // 2: bold header centered wrap shaded, thin border
    // 3: daily cell centered, thin border
    // 4: daily cell left bold (Worked At), thin border
    // 5: daily cell right integer, thin border
    // 6: daily cell right 2-decimal (Secondary Sales), thin border
    // 7: total/summary bold shaded right 2-decimal, thin border
    // 8: total/summary bold shaded center integer, thin border
    // 9: total/summary bold shaded right integer, thin border
    // 10: footer bold centered wrap, thin border
    // 11: footer value centered, thin border
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="1">' +
      '<numFmt numFmtId="164" formatCode="0.00"/>' +
      '</numFmts>' +
      '<fonts count="3">' +
      '<font><sz val="9"/><name val="Arial"/></font>' +
      '<font><b/><sz val="9"/><name val="Arial"/></font>' +
      '<font><b/><sz val="10"/><name val="Arial"/></font>' +
      '</fonts>' +
      '<fills count="3">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="2">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border>' +
      '<left style="thin"><color rgb="FF000000"/></left>' +
      '<right style="thin"><color rgb="FF000000"/></right>' +
      '<top style="thin"><color rgb="FF000000"/></top>' +
      '<bottom style="thin"><color rgb="FF000000"/></bottom>' +
      '<diagonal/>' +
      '</border>' +
      '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="12">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '</cellXfs>' +
      '</styleSheet>';
  }

  function buildWorksheetXml(report, helpers) {
    var h = report.header;
    var f = report.footer;
    var rowsXml = [];

    // Row 1: blank banner
    rowsXml.push('<row r="1" ht="10" customHeight="1">' + cellEmpty('A1', 0) + '</row>');

    // Row 2: Top metadata
    var r2 = [];
    for (var c2 = 0; c2 < 19; c2++) {
      var ref2 = COLS[c2] + '2';
      if (c2 === 0) r2.push(cellStr(ref2, 'NAME - ' + (h.name || ''), 1));
      else if (c2 === 6) r2.push(cellStr(ref2, 'DESIGNATION - ' + (h.designation || ''), 1));
      else if (c2 === 10) r2.push(cellStr(ref2, 'BRANCH - ' + (h.branch || ''), 1));
      else if (c2 === 15) r2.push(cellStr(ref2, 'MONTH- ' + (h.monthLabel || ''), 1));
      else r2.push(cellEmpty(ref2, 1));
    }
    rowsXml.push('<row r="2" ht="20" customHeight="1">' + r2.join('') + '</row>');

    // Row 3: Secondary metadata
    var r3 = [];
    for (var c3 = 0; c3 < 19; c3++) {
      var ref3 = COLS[c3] + '3';
      if (c3 === 5) r3.push(cellStr(ref3, 'HEADQUATER- ' + (h.headquarter || ''), 1));
      else if (c3 === 9) r3.push(cellStr(ref3, 'GRADE - ' + (h.grade || ''), 1));
      else if (c3 === 12) r3.push(cellStr(ref3, 'SALES CODE NO.- ' + (h.salesCodeNo || ''), 1));
      else if (c3 === 15) r3.push(cellStr(ref3, 'FOR SO\\SSO\\PSR - ' + (h.forRole || ''), 1));
      else r3.push(cellEmpty(ref3, 1));
    }
    rowsXml.push('<row r="3" ht="19" customHeight="1">' + r3.join('') + '</row>');

    // Row 4 & 5: Table Headers
    var hdr4 = [
      'MODE', 'DEPARTURE', '', 'TIMES IN HRS', 'ARRIVAL', '', 'TIMES IN HRS',
      'DISTANCE UP\\DOWN (KM)', 'WORKED AT', 'NIGHT HALT AT', 'FOODING',
      'ALLOWENCE', 'HOTEL', 'STAT\\ XEROX', 'OTHER MOBILE', 'TOTAL',
      'NO OF CALLS', 'PRODUCTIVE CALL', 'SECONDARY SALES'
    ];
    var r4 = [];
    for (var c4 = 0; c4 < 19; c4++) {
      r4.push(hdr4[c4] ? cellStr(COLS[c4] + '4', hdr4[c4], 2) : cellEmpty(COLS[c4] + '4', 2));
    }
    rowsXml.push('<row r="4" ht="22" customHeight="1">' + r4.join('') + '</row>');

    var hdr5 = ['', 'FROM', 'DATE', '', 'TO', 'DATE', '', '', '', '', '', '', '', '', '', '', '', '', ''];
    var r5 = [];
    for (var c5 = 0; c5 < 19; c5++) {
      r5.push(hdr5[c5] ? cellStr(COLS[c5] + '5', hdr5[c5], 2) : cellEmpty(COLS[c5] + '5', 2));
    }
    rowsXml.push('<row r="5" ht="16" customHeight="1">' + r5.join('') + '</row>');

    // Rows 6-33: 28 daily rows
    var totalCalls = 0;
    var totalProductive = 0;
    var totalSecondarySales = 0;
    var grandTotalExpenses = 0;

    for (var i = 0; i < 28; i++) {
      var rowNum = 6 + i;
      var row = report.rows[i] || {};
      var dayInfo = helpers.getDayInfo(h.startDate, i);
      var rowTotal = helpers.computeRowTotal(row);

      totalCalls += parseNum(row.noOfCalls);
      totalProductive += parseNum(row.productiveCall);
      totalSecondarySales += parseNum(row.secondarySales);
      grandTotalExpenses += rowTotal;

      var cells = [
        cellValOrEmpty('A' + rowNum, row.mode, 3),
        cellValOrEmpty('B' + rowNum, row.depFrom, 3),
        cellValOrEmpty('C' + rowNum, dayInfo.dateStr, 3),
        cellValOrEmpty('D' + rowNum, row.depTime, 3),
        cellValOrEmpty('E' + rowNum, row.arrTo, 3),
        cellValOrEmpty('F' + rowNum, row.arrDate, 3),
        cellValOrEmpty('G' + rowNum, row.arrTime, 3),
        cellValOrEmpty('H' + rowNum, row.distance, 3),
        cellValOrEmpty('I' + rowNum, row.workedAt, 4),
        cellValOrEmpty('J' + rowNum, row.nightHalt, 3),
        cellValOrEmpty('K' + rowNum, row.fooding, 5),
        cellValOrEmpty('L' + rowNum, row.allowance, 5),
        cellValOrEmpty('M' + rowNum, row.hotel, 5),
        cellValOrEmpty('N' + rowNum, row.statXerox, 5),
        cellValOrEmpty('O' + rowNum, row.otherMobile, 5),
        cellFormula('P' + rowNum, 'SUM(K' + rowNum + ':O' + rowNum + ')', rowTotal, 9),
        cellValOrEmpty('Q' + rowNum, row.noOfCalls, 3),
        cellValOrEmpty('R' + rowNum, row.productiveCall, 3),
        isNumericText(row.secondarySales)
          ? cellNum('S' + rowNum, parseNum(row.secondarySales), 6)
          : cellEmpty('S' + rowNum, 6)
      ];
      rowsXml.push('<row r="' + rowNum + '" ht="15" customHeight="1">' + cells.join('') + '</row>');
    }

    // Row 34: Cycle totals (sums ALL 28 rows 6:33)
    var r34 = [];
    for (var c34 = 0; c34 < 16; c34++) {
      r34.push(c34 === 0 ? cellStr('A34', 'CYCLE TOTALS', 9) : cellEmpty(COLS[c34] + '34', 9));
    }
    r34.push(cellFormula('Q34', 'SUM(Q6:Q33)', totalCalls, 8));
    r34.push(cellFormula('R34', 'SUM(R6:R33)', totalProductive, 8));
    r34.push(cellFormula('S34', 'SUM(S6:S33)', Number(totalSecondarySales.toFixed(2)), 7));
    rowsXml.push('<row r="34" ht="16" customHeight="1">' + r34.join('') + '</row>');

    // Row 35: Total Expenses
    var r35 = [];
    for (var c35 = 0; c35 < 19; c35++) {
      var ref35 = COLS[c35] + '35';
      if (c35 === 0) r35.push(cellEmpty(ref35, 3));
      else if (c35 === 11) r35.push(cellStr(ref35, 'TOTAL EXPENSES', 9));
      else if (c35 === 15) r35.push(cellFormula(ref35, 'SUM(P6:P33)', grandTotalExpenses, 9));
      else r35.push(cellEmpty(ref35, 3));
    }
    rowsXml.push('<row r="35" ht="16" customHeight="1">' + r35.join('') + '</row>');

    // Row 36: Signatures & Grand Total
    var r36 = [];
    for (var c36 = 0; c36 < 19; c36++) {
      var ref36 = COLS[c36] + '36';
      if (c36 === 2) r36.push(cellStr(ref36, 'ASM Sign & Date', 10));
      else if (c36 === 5) r36.push(cellStr(ref36, 'RSM Sign & Date', 10));
      else if (c36 === 9) r36.push(cellStr(ref36, 'BCM Sign & Date', 10));
      else if (c36 === 12) r36.push(cellStr(ref36, 'Grand Total', 10));
      else if (c36 === 14) r36.push(cellFormula(ref36, 'P35', grandTotalExpenses, 8));
      else if (c36 === 15) r36.push(cellStr(ref36, 'SIGN DATE', 10));
      else r36.push(cellEmpty(ref36, 10));
    }
    rowsXml.push('<row r="36" ht="22" customHeight="1">' + r36.join('') + '</row>');

    // Row 37: Footer headers
    var pjpText = 'AS PER APPROVED PJP AMOUNT' + (f.approvedPjpAmount ? '\n' + f.approvedPjpAmount : '');
    var r37 = [];
    for (var c37 = 0; c37 < 19; c37++) {
      var ref37 = COLS[c37] + '37';
      if (c37 === 1) r37.push(cellStr(ref37, 'LEAVE AVAILED DURING THE MONTH', 10));
      else if (c37 === 5) r37.push(cellStr(ref37, 'CUMULATIVE', 10));
      else if (c37 === 9) r37.push(cellStr(ref37, 'DURING THE MONTHS SALES', 10));
      else if (c37 === 12) r37.push(cellStr(ref37, 'DURING THE MONTH SALES', 10));
      else if (c37 === 16) r37.push(cellStr(ref37, pjpText, 10));
      else r37.push(cellEmpty(ref37, 10));
    }
    rowsXml.push('<row r="37" ht="18" customHeight="1">' + r37.join('') + '</row>');

    // Row 38: Footer subheaders
    var r38Labels = ['','CL','PL','ML','TOTAL','CL','PL','ML','TOTAL','PRIMARY','SECONDARY','','PRIMARY','','SECONDARY','','','',''];
    var r38 = [];
    for (var c38 = 0; c38 < 19; c38++) {
      r38.push(r38Labels[c38] ? cellStr(COLS[c38] + '38', r38Labels[c38], 10) : cellEmpty(COLS[c38] + '38', 10));
    }
    rowsXml.push('<row r="38" ht="16" customHeight="1">' + r38.join('') + '</row>');

    // Row 39: Footer values
    var lmTot = helpers.computeLeaveTotal(f.leaveMonth);
    var lcTot = helpers.computeLeaveTotal(f.leaveCumulative);
    var r39 = [
      cellEmpty('A39', 11),
      cellValOrEmpty('B39', f.leaveMonth.cl, 11),
      cellValOrEmpty('C39', f.leaveMonth.pl, 11),
      cellValOrEmpty('D39', f.leaveMonth.ml, 11),
      cellFormula('E39', 'SUM(B39:D39)', lmTot, 8),
      cellValOrEmpty('F39', f.leaveCumulative.cl, 11),
      cellValOrEmpty('G39', f.leaveCumulative.pl, 11),
      cellValOrEmpty('H39', f.leaveCumulative.ml, 11),
      cellFormula('I39', 'SUM(F39:H39)', lcTot, 8),
      cellValOrEmpty('J39', f.salesBlockLeft.primary, 11),
      f.syncSecondarySalesToFooter
        ? cellFormula('K39', 'S34', Number(totalSecondarySales.toFixed(2)), 7)
        : cellValOrEmpty('K39', f.salesBlockLeft.secondary, 11),
      cellEmpty('L39', 11),
      cellValOrEmpty('M39', f.salesBlockRight.primary, 11),
      cellEmpty('N39', 11),
      cellValOrEmpty('O39', f.salesBlockRight.secondary, 11),
      cellEmpty('P39', 11),
      cellEmpty('Q39', 11),
      cellEmpty('R39', 11),
      cellEmpty('S39', 11)
    ];
    rowsXml.push('<row r="39" ht="18" customHeight="1">' + r39.join('') + '</row>');

    var merges = [
      'A1:S1','A2:F2','G2:J2','K2:O2','P2:S2',
      'A3:E3','F3:I3','J3:L3','M3:O3','P3:S3',
      'A4:A5','B4:C4','D4:D5','E4:F4','G4:G5','H4:H5','I4:I5','J4:J5',
      'K4:K5','L4:L5','M4:M5','N4:N5','O4:O5','P4:P5','Q4:Q5','R4:R5','S4:S5',
      'A34:P34','B35:K35','L35:O35','Q35:S35',
      'A36:B36','C36:E36','F36:I36','J36:L36','M36:N36','P36:S36',
      'A37:A39','B37:E37','F37:I37','J37:L37','M37:P37','Q37:S39',
      'K38:L38','M38:N38','O38:P38',
      'K39:L39','M39:N39','O39:P39'
    ];

    var colWidths = [
      7.5, 9.5, 10.5, 7.5, 8.5, 10.0, 7.5, 9.5, 15.0, 9.0,
      7.5, 10.5, 7.5, 9.0, 9.5, 9.5, 8.5, 10.0, 14.0
    ];
    var colsXml = colWidths.map(function (w, idx) {
      var n = idx + 1;
      return '<col min="' + n + '" max="' + n + '" width="' + w + '" customWidth="1"/>';
    }).join('');

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      '<cols>' + colsXml + '</cols>' +
      '<sheetData>' + rowsXml.join('') + '</sheetData>' +
      '<mergeCells count="' + merges.length + '">' +
      merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') +
      '</mergeCells>' +
      '<pageMargins left="0.3" right="0.3" top="0.35" bottom="0.35" header="0.2" footer="0.2"/>' +
      '<pageSetup paperSize="5" orientation="landscape" fitToWidth="1" fitToHeight="1"/>' +
      '</worksheet>';
  }

  function sanitizeSheetName(label) {
    var clean = String(label || 'JC Report').replace(/[\\/?*\[\]:]/g, '-').trim();
    if (!clean) clean = 'JC Report';
    return clean.slice(0, 31);
  }

  function generateXlsxBytes(report, helpers) {
    var sheetName = sanitizeSheetName(report.header.monthLabel || 'JC8');
    var files = [
      {
        name: '[Content_Types].xml',
        content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
          '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
          '</Types>'
      },
      {
        name: '_rels/.rels',
        content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
          '</Relationships>'
      },
      {
        name: 'xl/workbook.xml',
        content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets><sheet name="' + xmlEsc(sheetName) + '" sheetId="1" r:id="rId1"/></sheets>' +
          '</workbook>'
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
          '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
          '</Relationships>'
      },
      {
        name: 'xl/styles.xml',
        content: buildStylesXml()
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        content: buildWorksheetXml(report, helpers)
      }
    ];
    return buildZip(files);
  }

  global.JCXlsxExport = {
    generateXlsxBytes: generateXlsxBytes
  };
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
