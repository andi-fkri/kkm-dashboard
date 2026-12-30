/**
 * ============================================================================
 * BACKEND API GOOGLE APPS SCRIPT - MONITORING KKM GRAPARI MANADO
 * ============================================================================
 * Spreadsheet ID : 1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE
 * Fitur          : Two-Way Sync (GET Read All Active CSR & POST Create / Update)
 * ============================================================================
 */

var SPREADSHEETS_BY_YEAR = {
  '2026': '1SNAO5g7Q5d8UdYuc-LqfROXfCVk4kAjDy7rHQntahQE',
  '2027': '1QnrGhOSeEZ5l7SFUjuSeHhkLON4-oipcs9_DeoVXHKA'
};

var SPREADSHEET_ID = SPREADSHEETS_BY_YEAR['2026'];

var IGNORED_SHEETS = ['Indihome', 'Approval SPV', 'ALL CSR'];

var MONTH_NAMES_ID = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER'
];

/**
 * HTTP GET Handler - Membaca seluruh data valid dari semua sheet CSR aktif.
 */
function doGet(e) {
  try {
    var requestedYear = e && e.parameter ? e.parameter.year : '';
    var targetYear = resolveTargetYear_(requestedYear);
    var forceFresh = e && e.parameter && String(e.parameter.fresh) === '1';
    if (!forceFresh) {
      var cachedJson = readChunkedCache_(targetYear);
      if (cachedJson) {
        return ContentService
          .createTextOutput(cachedJson)
          .setMimeType(ContentService.MimeType.JSON);
      }
    }

    var ss = getTargetSpreadsheet_(targetYear);
    var tz = ss.getSpreadsheetTimeZone() || 'Asia/Makassar';
    var allSheets = ss.getSheets();
    var activeCsrs = [];
    var records = [];
    var sheetStats = [];
    var rangeCache = {};
    var caseDropdownMap = {};
    var caseDropdownList = [];
    var csrDropdownMap = {};
    var csrDropdownList = [];
    var csrFullNames = {};

    for (var s = 0; s < allSheets.length; s++) {
      var sheet = allSheets[s];
      var sheetName = sheet.getName();
      if (isIgnoredSheet_(sheetName)) {
        continue;
      }

      var lastRow = sheet.getLastRow();
      if (lastRow < 1) {
        continue;
      }

      // Baca baris 1..lastRow sekaligus (termasuk header) agar tidak perlu RPC tambahan
      var valuesAll = sheet.getRange(1, 1, lastRow, 8).getValues();
      var headerRow = valuesAll[0] || [];
      if (!isValidCsrTransactionSheet_(headerRow)) {
        continue;
      }

      activeCsrs.push(sheetName);

      if (lastRow === 1) {
        csrFullNames[sheetName] = sheetName;
        sheetStats.push({ sheetName: sheetName, found: true, count: 0, pendingCount: 0, nonRedBgColors: [] });
        continue;
      }

      var numRows = lastRow - 1;
      var values = valuesAll.slice(1); // Baris 2..lastRow (Kolom A - H)
      var colCBackgrounds = sheet.getRange(2, 3, numRows, 1).getBackgrounds();

      // Baca Data Validation maksimal 5 baris pertama (dan hanya kolom F jika dropdown CASE sudah didapat)
      var valRowCount = Math.min(numRows, 5);
      var sheetCaseOptions = [];
      var sheetCsrOptions = [];

      if (caseDropdownList.length === 0) {
        var validationsDF = sheet.getRange(2, 4, valRowCount, 3).getDataValidations();
        sheetCaseOptions = extractDropdownFromValidations_(validationsDF, 0, rangeCache);
        sheetCsrOptions = extractDropdownFromValidations_(validationsDF, 2, rangeCache);
      } else {
        var validationsF = sheet.getRange(2, 6, Math.min(numRows, 3), 1).getDataValidations();
        sheetCsrOptions = extractDropdownFromValidations_(validationsF, 0, rangeCache);
      }

      for (var sc = 0; sc < sheetCaseOptions.length; sc++) {
        var optCase = sheetCaseOptions[sc];
        if (optCase && isAllowedCaseCode_(optCase) && !caseDropdownMap[optCase]) {
          caseDropdownMap[optCase] = true;
          caseDropdownList.push(optCase);
        }
      }

      for (var sr = 0; sr < sheetCsrOptions.length; sr++) {
        var optCsr = sheetCsrOptions[sr];
        if (optCsr && !csrDropdownMap[optCsr]) {
          csrDropdownMap[optCsr] = true;
          csrDropdownList.push(optCsr);
        }
      }

      var currentMonthBlock = '';
      var validCount = 0;
      var pendingCount = 0;
      var skippedColors = {};
      var csrNameCounts = {};

      for (var i = 0; i < numRows; i++) {
        var row = values[i];
        var rowIndex = i + 2;

        var rawTglBerkas = row[0];
        var rawTglDikembalikan = row[1];
        var msisdn = normalizeMsisdn_(row[2]);
        var caseVal = String(row[3] || '').trim();
        var catatan = String(row[4] || '').trim();
        var petugasCsr = String(row[5] || '').trim();
        var fos = String(row[6] || '').trim();
        var ket = String(row[7] || '').trim();

        // Kumpulkan nama lengkap CSR dari Kolom F (termasuk baris template di bawah)
        if (petugasCsr) {
          csrNameCounts[petugasCsr] = (csrNameCounts[petugasCsr] || 0) + 1;
          if (!csrDropdownMap[petugasCsr]) {
            csrDropdownMap[petugasCsr] = true;
            csrDropdownList.push(petugasCsr);
          }
        }

        // 1. Deteksi baris pemisah bulan (bisa berada di kolom A, B, C, D/CASE, maupun E/CATATAN)
        var detectedSeparatorMonth = getSeparatorMonthName_(rawTglBerkas, rawTglDikembalikan, msisdn, caseVal, catatan);
        if (detectedSeparatorMonth) {
          currentMonthBlock = detectedSeparatorMonth;
          continue;
        }

        // 2. Abaikan baris header berulang di tengah sheet
        if (isRepeatedHeaderRow_(rawTglBerkas, msisdn)) {
          continue;
        }

        // 3. Abaikan baris kosong di bagian bawah yang hanya berisi nama CSR & FOS
        if (isEmptyTemplateRow_(rawTglBerkas, rawTglDikembalikan, msisdn, caseVal, catatan)) {
          continue;
        }

        // 4. Parsing tanggal (gunakan timezone spreadsheet agar tidak bergeser ±1 hari) & hitung SLA
        var tglBerkasIso = formatSheetDateIso_(rawTglBerkas, '', tz);
        var tglDikembalikanIso = formatSheetDateIso_(rawTglDikembalikan, '', tz);

        var slaDays = calcSlaDaysFromIso_(tglBerkasIso, tglDikembalikanIso);

        // 5. Deteksi warna latar sel Kolom C (MSSISDN) untuk status belum lengkap (isRed)
        var bgHex = String(colCBackgrounds[i][0] || '').toLowerCase();
        var isRed = isRedBackground_(bgHex);

        // Normalisasi nama header kolom D pada sheet Ayu ("KIP" disamakan sebagai "CASE")
        var normalizedCase = caseVal;

        // Tentukan bulan dari TGL BERKAS, fallback ke blok bulan berjalan
        var bulan = getMonthNameFromIso_(tglBerkasIso) || currentMonthBlock || '';

        records.push({
          id: sheet.getName() + '-' + rowIndex,
          sheetName: sheet.getName(),
          csrAlias: sheetName,
          rowIndex: rowIndex,
          tglBerkas: tglBerkasIso,
          tglDikembalikan: tglDikembalikanIso,
          bulan: bulan,
          msisdn: msisdn,
          caseType: normalizedCase,
          catatan: catatan,
          petugasCsr: petugasCsr || sheetName,
          fos: fos,
          ket: ket,
          isRed: isRed,
          cellBg: bgHex,
          slaDays: slaDays
        });

        if (isRed) {
          pendingCount++;
        } else if (bgHex && bgHex !== '#ffffff' && bgHex !== '#fff' && bgHex !== 'white') {
          skippedColors[bgHex] = (skippedColors[bgHex] || 0) + 1;
        }

        validCount++;
      }

      csrFullNames[sheetName] = resolveBestCsrFullName_(sheetName, csrNameCounts, sheetCsrOptions);

      sheetStats.push({
        sheetName: sheet.getName(),
        found: true,
        count: validCount,
        pendingCount: pendingCount,
        nonRedBgColors: Object.keys(skippedColors)
      });
    }

    var responsePayload = JSON.stringify({
      status: 'success',
      year: targetYear,
      availableYears: ['2027', '2026'],
      spreadsheetId: ss.getId(),
      syncedAt: new Date().toISOString(),
      totalRecords: records.length,
      sheetStats: sheetStats,
      meta: {
        activeCsrs: activeCsrs,
        csrFullNames: csrFullNames,
        csrOptions: csrDropdownList,
        caseOptions: caseDropdownList
      },
      data: records
    });

    writeChunkedCache_(responsePayload, 45, targetYear);

    return ContentService
      .createTextOutput(responsePayload)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return createJsonResponse_({
      status: 'error',
      message: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * HTTP POST Handler - Menerima request `create` atau `update_status`.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    var payload = parsePostPayload_(e);
    var action = String(payload.action || '').trim();
    var yearFromDate = payload.tglBerkas ? String(payload.tglBerkas).trim().slice(0, 4) : '';
    var targetYear = resolveTargetYear_(payload.year || yearFromDate);

    if (action === 'create') {
      var createRes = handleCreate_(payload, targetYear);
      invalidateKkmCache_(targetYear);
      return createJsonResponse_(createRes);
    }
    if (action === 'update_status') {
      var updateRes = handleUpdateStatus_(payload, targetYear);
      invalidateKkmCache_(targetYear);
      return createJsonResponse_(updateRes);
    }

    return createJsonResponse_({
      status: 'error',
      message: 'Action tidak dikenal: ' + action + '. Gunakan "create" atau "update_status".'
    });
  } catch (err) {
    return createJsonResponse_({
      status: 'error',
      message: err && err.message ? err.message : String(err)
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}

/**
 * Menambahkan temuan KKM baru ke sheet CSR pada blok bulan yang sesuai.
 */
function handleCreate_(payload, targetYear) {
  var targetCsr = String(payload.sheetName || payload.csrAlias || '').trim();
  if (!targetCsr) {
    throw new Error('Parameter sheetName (nama CSR) wajib diisi.');
  }
  if (isIgnoredSheet_(targetCsr)) {
    throw new Error('Sheet ' + targetCsr + ' termasuk dalam daftar sheet yang diabaikan.');
  }

  var resolvedYear = resolveTargetYear_(targetYear || payload.year);
  var ss = getTargetSpreadsheet_(resolvedYear);
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Makassar';
  var sheet = findSheetCaseInsensitive_(ss, targetCsr);
  if (!sheet) {
    throw new Error('Sheet untuk CSR "' + targetCsr + '" tidak ditemukan.');
  }

  var tglBerkasDate = parseInputDate_(payload.tglBerkas);
  var tglDikembalikanDate = parseInputDate_(payload.tglDikembalikan);
  if (!tglBerkasDate) {
    throw new Error('Format TGL BERKAS tidak valid.');
  }

  var msisdn = normalizeMsisdn_(payload.msisdn);
  if (!msisdn) {
    throw new Error('MSSISDN wajib diisi.');
  }

  var rawCaseType = String(payload.caseType || '').trim();
  var caseType = resolveCanonicalCaseValue_(sheet, rawCaseType);
  var catatan = String(payload.catatan || '').trim();
  var petugasCsr = String(payload.petugasCsr || sheet.getName()).trim();
  var fos = String(payload.fos || '').trim();
  var ket = String(payload.ket || '').trim();
  var isIncomplete = payload.isIncomplete !== false && ket.toUpperCase() !== 'DONE';

  var targetMonthName = MONTH_NAMES_ID[tglBerkasDate.getMonth()];
  var insertAfterRow = findInsertPositionForMonth_(sheet, targetMonthName);

  sheet.insertRowAfter(insertAfterRow);
  var newRowIndex = insertAfterRow + 1;

  var rowRange = sheet.getRange(newRowIndex, 1, 1, 8);
  rowRange.setBackground('#ffffff');
  rowRange.setFontColor('#000000');
  rowRange.setFontWeight('normal');

  // Set format teks pada kolom C (MSSISDN) agar angka 0 di depan tidak hilang
  sheet.getRange(newRowIndex, 3).setNumberFormat('@');

  rowRange.setValues([[
    tglBerkasDate,
    tglDikembalikanDate || '',
    msisdn,
    caseType,
    catatan,
    petugasCsr,
    fos,
    isIncomplete ? ket : (ket || 'DONE')
  ]]);

  // Format tanggal sesuai spreadsheet: dd/mm/yyyy
  sheet.getRange(newRowIndex, 1).setNumberFormat('dd/MM/yyyy');
  if (tglDikembalikanDate) {
    sheet.getRange(newRowIndex, 2).setNumberFormat('dd/MM/yyyy');
  }

  // Salin Data Validation dropdown (Case, CSR, FOS) agar baris baru tetap memiliki dropdown di Spreadsheet
  copyDropdownValidationsToRow_(sheet, insertAfterRow, newRowIndex);

  // Warnai sel Kolom C menjadi merah jika belum lengkap
  var colCCell = sheet.getRange(newRowIndex, 3);
  if (isIncomplete) {
    colCCell.setBackground('#ea4335');
    colCCell.setFontColor('#ffffff');
  } else {
    colCCell.setBackground('#ffffff');
    colCCell.setFontColor('#000000');
  }

  SpreadsheetApp.flush();

  var slaDays = tglDikembalikanDate
    ? Math.round((tglDikembalikanDate.getTime() - tglBerkasDate.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return {
    status: 'success',
    message: 'Temuan KKM berhasil ditambahkan ke sheet ' + sheet.getName() + ' baris ' + newRowIndex,
    record: {
      id: sheet.getName() + '-' + newRowIndex,
      sheetName: sheet.getName(),
      csrAlias: sheet.getName(),
      rowIndex: newRowIndex,
      tglBerkas: Utilities.formatDate(tglBerkasDate, tz, 'yyyy-MM-dd'),
      tglDikembalikan: tglDikembalikanDate ? Utilities.formatDate(tglDikembalikanDate, tz, 'yyyy-MM-dd') : '',
      bulan: targetMonthName,
      msisdn: msisdn,
      caseType: caseType,
      catatan: catatan,
      petugasCsr: petugasCsr,
      fos: fos,
      ket: isIncomplete ? ket : (ket || 'DONE'),
      isRed: isIncomplete,
      slaDays: slaDays
    }
  };
}

/**
 * Menandai berkas selesai: menghapus warna merah di kolom C dan mengisi kolom H = "DONE".
 */
function handleUpdateStatus_(payload, targetYear) {
  var targetCsr = String(payload.sheetName || payload.csrAlias || '').trim();
  var targetMsisdn = normalizeMsisdn_(payload.msisdn);
  var targetCase = String(payload.caseType || '').trim().toLowerCase();
  var preferredRow = payload.rowIndex ? Number(payload.rowIndex) : null;
  var newKet = String(payload.ket || 'DONE').trim() || 'DONE';

  if (!targetCsr || !targetMsisdn) {
    throw new Error('Parameter sheetName dan msisdn wajib diisi untuk update_status.');
  }

  var resolvedYear = resolveTargetYear_(targetYear || payload.year);
  var ss = getTargetSpreadsheet_(resolvedYear);
  var sheet = findSheetCaseInsensitive_(ss, targetCsr);
  if (!sheet) {
    throw new Error('Sheet untuk CSR "' + targetCsr + '" tidak ditemukan.');
  }

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    throw new Error('Tidak ada data pada sheet ' + sheet.getName());
  }

  var numRows = lastRow - 1;
  var values = sheet.getRange(2, 1, numRows, 8).getValues();
  var displayValues = sheet.getRange(2, 1, numRows, 8).getDisplayValues();
  var colCBgs = sheet.getRange(2, 3, numRows, 1).getBackgrounds();

  var matchedRowIndex = -1;

  // 1. Cek preferredRow terlebih dahulu jika tersedia & MSSISDN cocok
  if (preferredRow && preferredRow >= 2 && preferredRow <= lastRow) {
    var idx = preferredRow - 2;
    var prefMsisdn = normalizeMsisdn_(displayValues[idx][2] || values[idx][2]);
    if (prefMsisdn === targetMsisdn) {
      matchedRowIndex = preferredRow;
    }
  }

  // 2. Jika tidak cocok lewat rowIndex, cari berdasarkan MSSISDN + CASE (prioritaskan yang berwarna merah)
  if (matchedRowIndex === -1) {
    var fallbackMatch = -1;
    for (var i = 0; i < numRows; i++) {
      var rowMsisdn = normalizeMsisdn_(displayValues[i][2] || values[i][2]);
      var rowCase = String(values[i][3] || '').trim().toLowerCase();
      var rowIsRed = isRedBackground_(String(colCBgs[i][0] || '').toLowerCase());

      if (rowMsisdn === targetMsisdn && (!targetCase || rowCase === targetCase)) {
        if (rowIsRed) {
          matchedRowIndex = i + 2;
          break;
        }
        if (fallbackMatch === -1) {
          fallbackMatch = i + 2;
        }
      }
    }
    if (matchedRowIndex === -1) {
      matchedRowIndex = fallbackMatch;
    }
  }

  if (matchedRowIndex === -1) {
    throw new Error('Data dengan MSSISDN ' + targetMsisdn + ' pada sheet ' + sheet.getName() + ' tidak ditemukan.');
  }

  // Hapus warna merah pada Kolom C dan isi Kolom H menjadi DONE
  var colCCell = sheet.getRange(matchedRowIndex, 3);
  colCCell.setBackground('#ffffff');
  colCCell.setFontColor('#000000');

  sheet.getRange(matchedRowIndex, 8).setValue(newKet);
  SpreadsheetApp.flush();

  return {
    status: 'success',
    message: 'Status berkas ' + targetMsisdn + ' pada sheet ' + sheet.getName() + ' berhasil diubah menjadi ' + newKet,
    sheetName: sheet.getName(),
    rowIndex: matchedRowIndex,
    msisdn: targetMsisdn,
    ket: newKet,
    isRed: false
  };
}

/* ==========================================================================
 * HELPER FUNCTIONS
 * ========================================================================== */

function resolveTargetYear_(requestedYear) {
  var candidate = String(requestedYear || '').trim();
  if (candidate && SPREADSHEETS_BY_YEAR[candidate]) {
    return candidate;
  }
  var currentYear = Number(Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy'));
  return currentYear >= 2027 ? '2027' : '2026';
}

function getTargetSpreadsheet_(yearKey) {
  var resolvedYear = resolveTargetYear_(yearKey);
  var targetId = SPREADSHEETS_BY_YEAR[resolvedYear] || SPREADSHEET_ID;
  try {
    return SpreadsheetApp.openById(targetId);
  } catch (e) {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active && active.getId() === targetId) return active;
    throw e;
  }
}

function findSheetCaseInsensitive_(ss, name) {
  var exact = ss.getSheetByName(name);
  if (exact) return exact;
  var targetLower = String(name || '').trim().toLowerCase();
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().trim().toLowerCase() === targetLower) {
      return sheets[i];
    }
  }
  return null;
}

function findInsertPositionForMonth_(sheet, targetMonthName) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;

  var numRows = lastRow - 1;
  var values = sheet.getRange(2, 1, numRows, 8).getValues();
  var displayValues = sheet.getRange(2, 1, numRows, 8).getDisplayValues();

  var monthHeaderRow = -1;
  var lastValidDataRowOverall = 1;

  for (var i = 0; i < numRows; i++) {
    var row = values[i];
    var disp = displayValues[i];
    var rowIndex = i + 2;

    var msisdn = normalizeMsisdn_(disp[2] || row[2]);
    var caseVal = String(row[3] || '').trim();
    var catatan = String(row[4] || '').trim();

    var monthName = getSeparatorMonthName_(row[0], row[1], msisdn, caseVal, catatan);
    if (monthName) {
      if (monthHeaderRow !== -1 && monthName !== targetMonthName) {
        // Sudah melewati blok bulan target -> sisipkan sebelum pemisah bulan berikutnya
        break;
      }
      if (monthName === targetMonthName) {
        monthHeaderRow = rowIndex;
        lastValidDataRowOverall = rowIndex;
      }
      continue;
    }

    var isEmptyTmpl = isEmptyTemplateRow_(row[0], row[1], msisdn, caseVal, catatan);
    if (!isEmptyTmpl) {
      lastValidDataRowOverall = rowIndex;
    } else if (monthHeaderRow !== -1) {
      // Menemukan baris template kosong setelah masuk blok bulan target -> berhenti sebelum baris kosong
      break;
    }
  }

  if (monthHeaderRow !== -1) {
    return lastValidDataRowOverall >= monthHeaderRow ? lastValidDataRowOverall : monthHeaderRow;
  }

  return lastValidDataRowOverall;
}

function getSeparatorMonthName_(colA, colB, msisdn, caseVal, catatan) {
  // Jika ada MSISDN berisi nomor HP (5+ digit) atau tanggal valid, bukan baris pemisah bulan
  if (msisdn && /\d{5,}/.test(msisdn)) return '';
  if ((colA instanceof Date && !isNaN(colA.getTime())) || (colB instanceof Date && !isNaN(colB.getTime()))) {
    return '';
  }

  var candidates = [
    String(catatan || '').trim(),
    String(caseVal || '').trim(),
    String(colA || '').trim(),
    String(colB || '').trim(),
    String(msisdn || '').trim()
  ];

  var foundMonth = '';
  var hasOtherContent = false;

  for (var i = 0; i < candidates.length; i++) {
    var val = candidates[i];
    if (!val) continue;
    var m = extractMonthName_(val);
    if (m && !foundMonth) {
      foundMonth = m;
    } else if (!m) {
      hasOtherContent = true;
    }
  }

  return (foundMonth && !hasOtherContent) ? foundMonth : '';
}

function isRepeatedHeaderRow_(colA, msisdn) {
  var a = String(colA || '').trim().toUpperCase();
  var c = String(msisdn || '').trim().toUpperCase();
  return a === 'TGL BERKAS' || c === 'MSSISDN' || c === 'MSISDN';
}

function extractMonthName_(text) {
  var upper = String(text || '').trim().toUpperCase();
  if (!upper) return '';
  // Tangani format seperti "APRIL", "APRIL 2026", "BULAN APRIL"
  var normalized = upper.replace(/^BULAN\s+/, '').trim();
  for (var i = 0; i < MONTH_NAMES_ID.length; i++) {
    var m = MONTH_NAMES_ID[i];
    if (normalized === m || normalized.indexOf(m + ' ') === 0 || normalized.indexOf(m + '-') === 0) {
      return m;
    }
  }
  return '';
}

function isEmptyTemplateRow_(colA, colB, msisdn, caseVal, catatan) {
  return !String(colA || '').trim() &&
    !String(colB || '').trim() &&
    !msisdn &&
    !caseVal &&
    !catatan;
}

function normalizeMsisdn_(val) {
  if (val === null || val === undefined) return '';
  var s = typeof val === 'number' ? val.toFixed(0) : String(val).trim();
  if (!s) return '';
  var digits = s.replace(/[^\d]/g, '');
  if (!digits) return s.replace(/\s+/g, '');
  if (digits.indexOf('62') === 0) return digits;
  if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
  if (digits.indexOf('8') === 0) return '62' + digits;
  return digits;
}

function isAllowedCaseCode_(val) {
  var s = String(val || '').trim();
  if (!s) return false;
  // Hanya ambil jenis case dari dropdown yang memiliki kode P01 - P100 atau K14
  return /(?:^|[^A-Za-z0-9])(?:P(?:0[1-9]|[1-9]\d|100)|K14)(?=$|[^0-9])/i.test(s);
}

function isRedBackground_(hex) {
  if (!hex) return false;
  var clean = String(hex).trim().toLowerCase();
  if (clean === '#ffffff' || clean === '#fff' || clean === 'white' || clean === 'none' || clean === 'transparent') {
    return false;
  }

  var r, g, b;
  if (clean.charAt(0) === '#' && clean.length === 7) {
    r = parseInt(clean.slice(1, 3), 16);
    g = parseInt(clean.slice(3, 5), 16);
    b = parseInt(clean.slice(5, 7), 16);
  } else if (clean.charAt(0) === '#' && clean.length === 4) {
    r = parseInt(clean.charAt(1) + clean.charAt(1), 16);
    g = parseInt(clean.charAt(2) + clean.charAt(2), 16);
    b = parseInt(clean.charAt(3) + clean.charAt(3), 16);
  } else {
    var rgbMatch = clean.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (!rgbMatch) return false;
    r = Number(rgbMatch[1]);
    g = Number(rgbMatch[2]);
    b = Number(rgbMatch[3]);
  }

  if (isNaN(r) || isNaN(g) || isNaN(b)) return false;

  // Hitung HSV untuk mendeteksi seluruh spektrum warna merah (merah tua #660000/#990000 hingga merah muda #ffebee/#f4cccc)
  var max = Math.max(r, g, b);
  var min = Math.min(r, g, b);
  var delta = max - min;
  if (delta === 0 || max === 0) return false;

  var sat = delta / max;
  var val = max / 255;
  var hue = 0;
  if (max === r) {
    hue = 60 * (((g - b) / delta) % 6);
  } else if (max === g) {
    hue = 60 * ((b - r) / delta + 2);
  } else {
    hue = 60 * ((r - g) / delta + 4);
  }
  if (hue < 0) hue += 360;

  var isRedHue = (hue >= 330 || hue <= 24);
  return isRedHue && sat >= 0.06 && val >= 0.20 && (r - Math.max(g, b)) >= 12;
}

function formatSheetDateIso_(rawVal, displayVal, tz) {
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    return Utilities.formatDate(rawVal, tz, 'yyyy-MM-dd');
  }
  var parsed = parseInputDate_(String(displayVal || rawVal || '').trim());
  if (!parsed) return '';
  var y = parsed.getFullYear();
  var m = ('0' + (parsed.getMonth() + 1)).slice(-2);
  var d = ('0' + parsed.getDate()).slice(-2);
  return y + '-' + m + '-' + d;
}

function getMonthNameFromIso_(isoStr) {
  if (!isoStr) return '';
  var m = String(isoStr).match(/^\d{4}-(\d{2})-\d{2}$/);
  if (!m) return '';
  return MONTH_NAMES_ID[Number(m[1]) - 1] || '';
}

function calcSlaDaysFromIso_(isoBerkas, isoDikembalikan) {
  if (!isoBerkas || !isoDikembalikan) return null;
  var b = isoBerkas.split('-');
  var d = isoDikembalikan.split('-');
  if (b.length !== 3 || d.length !== 3) return null;
  var t1 = Date.UTC(Number(b[0]), Number(b[1]) - 1, Number(b[2]));
  var t2 = Date.UTC(Number(d[0]), Number(d[1]) - 1, Number(d[2]));
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

function parseSheetDate_(rawVal, displayVal) {
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    return new Date(rawVal.getFullYear(), rawVal.getMonth(), rawVal.getDate());
  }
  var str = String(displayVal || rawVal || '').trim();
  return parseInputDate_(str);
}

function parseInputDate_(str) {
  if (!str) return null;
  if (str instanceof Date && !isNaN(str.getTime())) {
    return new Date(str.getFullYear(), str.getMonth(), str.getDate());
  }
  // Hilangkan komponen waktu jika ada (contoh: "30/11/2026 09:15:00")
  var s = String(str).trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?(\s*[APMapm]{2})?$/, '').trim();

  // Format YYYY-MM-DD atau YYYY/MM/DD
  var isoMatch = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  // Format D/M/YYYY, M/D/YYYY, D.M.YYYY, atau D/M/YY (contoh: 2/2/2026 atau 30/11/2026)
  var slashMatch = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (slashMatch) {
    var p1 = Number(slashMatch[1]);
    var p2 = Number(slashMatch[2]);
    var rawYear = Number(slashMatch[3]);
    var year = rawYear < 100 ? 2000 + rawYear : rawYear;
    // Jika p2 > 12 berarti format M/D/YYYY; jika p1 > 12 berarti D/M/YYYY; default D/M/YYYY (Indonesia)
    var day = p1;
    var month = p2;
    if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
    }
    return new Date(year, month - 1, day);
  }

  // Format DD MMM YYYY (contoh: 30 Nov 2026 atau 02-Des-2026)
  var textMonthMatch = s.match(/^(\d{1,2})[\s\-]([A-Za-z]+)[\s\-](\d{2,4})$/);
  if (textMonthMatch) {
    var mMap = {
      jan: 0, januari: 0, january: 0,
      feb: 1, februari: 1, february: 1,
      mar: 2, maret: 2, march: 2,
      apr: 3, april: 3,
      mei: 4, may: 4,
      jun: 5, juni: 5, june: 5,
      jul: 6, juli: 6, july: 6,
      agu: 7, agt: 7, agustus: 7, aug: 7, august: 7,
      sep: 8, sept: 8, september: 8,
      okt: 9, oktober: 9, oct: 9, october: 9,
      nov: 10, november: 10,
      des: 11, desember: 11, dec: 11, december: 11
    };
    var mIdx = mMap[textMonthMatch[2].toLowerCase()];
    if (mIdx !== undefined) {
      var yVal = Number(textMonthMatch[3]);
      var fullYear = yVal < 100 ? 2000 + yVal : yVal;
      return new Date(fullYear, mIdx, Number(textMonthMatch[1]));
    }
  }

  var parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  return null;
}

function parsePostPayload_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (err) {
      // Fallback jika dikirim sebagai form-urlencoded parameter "payload"
    }
  }
  if (e && e.parameter) {
    if (e.parameter.payload) {
      return JSON.parse(e.parameter.payload);
    }
    return e.parameter;
  }
  return {};
}

function createJsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function extractDropdownFromValidations_(validations, colIdx, rangeCache) {
  var seen = {};
  var results = [];
  if (!validations) return results;

  for (var r = 0; r < validations.length; r++) {
    var rule = validations[r][colIdx];
    if (!rule) continue;

    var criteria = rule.getCriteriaType();
    var values = [];

    if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
      values = rule.getCriteriaValues()[0] || [];
    } else if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) {
      var targetRange = rule.getCriteriaValues()[0];
      if (targetRange) {
        var cacheKey = targetRange.getSheet().getName() + '!' + targetRange.getA1Notation();
        if (!rangeCache[cacheKey]) {
          var dispVals = targetRange.getDisplayValues();
          var flat = [];
          for (var rr = 0; rr < dispVals.length; rr++) {
            for (var cc = 0; cc < dispVals[rr].length; cc++) {
              var cellTxt = String(dispVals[rr][cc] || '').trim();
              if (cellTxt) flat.push(cellTxt);
            }
          }
          rangeCache[cacheKey] = flat;
        }
        values = rangeCache[cacheKey];
      }
    }

    for (var i = 0; i < values.length; i++) {
      var item = String(values[i] || '').trim();
      if (item && !seen[item]) {
        seen[item] = true;
        results.push(item);
      }
    }

    if (results.length > 0) {
      break;
    }
  }

  return results;
}

function resolveBestCsrFullName_(sheetName, csrNameCounts, sheetCsrOptions) {
  var sheetLower = String(sheetName || '').trim().toLowerCase();

  // 1. Prioritaskan kecocokan dari dropdown Data Validation kolom F jika lebih lengkap dari nama sheet
  if (sheetCsrOptions && sheetCsrOptions.length > 0) {
    for (var i = 0; i < sheetCsrOptions.length; i++) {
      var opt = String(sheetCsrOptions[i] || '').trim();
      if (opt && opt.toLowerCase().indexOf(sheetLower) === 0 && opt.length > sheetLower.length) {
        return opt;
      }
    }
    if (sheetCsrOptions.length === 1 && sheetCsrOptions[0]) {
      return sheetCsrOptions[0];
    }
  }

  // 2. Pilih nama lengkap yang paling sering muncul di kolom F (memprioritaskan nama lengkap > alias)
  var bestName = sheetName;
  var bestScore = -1;
  for (var name in csrNameCounts) {
    if (!Object.prototype.hasOwnProperty.call(csrNameCounts, name)) continue;
    var count = csrNameCounts[name];
    var bonus = name.trim().length > sheetLower.length ? 1000 : 0;
    var matchBonus = name.toLowerCase().indexOf(sheetLower) !== -1 ? 500 : 0;
    var score = bonus + matchBonus + count;
    if (score > bestScore) {
      bestScore = score;
      bestName = name;
    }
  }

  return bestName;
}

function getRawDropdownValuesFromRule_(rule) {
  if (!rule) return [];
  var criteria = rule.getCriteriaType();
  if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
    return rule.getCriteriaValues()[0] || [];
  }
  if (criteria === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) {
    var targetRange = rule.getCriteriaValues()[0];
    if (targetRange) {
      var dispVals = targetRange.getDisplayValues();
      var flat = [];
      for (var r = 0; r < dispVals.length; r++) {
        for (var c = 0; c < dispVals[r].length; c++) {
          if (dispVals[r][c] !== null && dispVals[r][c] !== undefined && String(dispVals[r][c]).trim() !== '') {
            flat.push(String(dispVals[r][c]));
          }
        }
      }
      return flat;
    }
  }
  return [];
}

function resolveCanonicalCaseValue_(sheet, inputCase) {
  if (!inputCase) return '';
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return inputCase;

  var maxCheck = Math.min(lastRow - 1, 25);
  var validations = sheet.getRange(2, 4, maxCheck, 1).getDataValidations();
  var normalizeKey = function (s) {
    return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
  };
  var targetKey = normalizeKey(inputCase);

  for (var i = 0; i < validations.length; i++) {
    var rule = validations[i][0];
    if (!rule) continue;
    var rawOpts = getRawDropdownValuesFromRule_(rule);
    if (rawOpts.length === 0) continue;

    // 1. Exact match lebih dulu
    for (var j = 0; j < rawOpts.length; j++) {
      if (String(rawOpts[j]) === inputCase) {
        return String(rawOpts[j]);
      }
    }
    // 2. Match toleran spasi/kapitalisasi agar cocok persis dengan dropdown Data Validation spreadsheet
    for (var k = 0; k < rawOpts.length; k++) {
      if (normalizeKey(rawOpts[k]) === targetKey) {
        return String(rawOpts[k]);
      }
    }
    break;
  }

  return inputCase;
}

function copyDropdownValidationsToRow_(sheet, refRow, targetRow) {
  try {
    var lastRow = sheet.getLastRow();
    var sourceRow = refRow >= 2 ? refRow : (lastRow >= 2 ? 2 : -1);
    if (sourceRow < 2) return;

    var cols = [4, 6, 7]; // CASE, PETUGAS (CSR), FOS
    for (var i = 0; i < cols.length; i++) {
      var col = cols[i];
      var existingRule = sheet.getRange(targetRow, col).getDataValidation();
      if (existingRule) continue;

      var refRule = sheet.getRange(sourceRow, col).getDataValidation();
      if (!refRule && lastRow >= 2) {
        var colValidations = sheet.getRange(2, col, Math.min(lastRow - 1, 20), 1).getDataValidations();
        for (var r = 0; r < colValidations.length; r++) {
          if (colValidations[r][0]) {
            refRule = colValidations[r][0];
            break;
          }
        }
      }
      if (refRule) {
        sheet.getRange(targetRow, col).setDataValidation(refRule);
      }
    }
  } catch (ignore) {}
}

function isIgnoredSheet_(sheetName) {
  var lower = String(sheetName || '').trim().toLowerCase();
  if (!lower) return true;
  var normalized = lower.replace(/[_\s]+/g, ' ');
  if (normalized.indexOf('indihome') !== -1) return true;
  if (normalized.indexOf('approval spv') !== -1) return true;
  for (var i = 0; i < IGNORED_SHEETS.length; i++) {
    if (IGNORED_SHEETS[i].toLowerCase() === normalized) {
      return true;
    }
  }
  return false;
}

function isValidCsrTransactionSheet_(headerRow) {
  var joined = '';
  for (var i = 0; i < headerRow.length; i++) {
    joined += ' ' + String(headerRow[i] || '').trim().toUpperCase();
  }
  return (
    joined.indexOf('BERKAS') !== -1 ||
    joined.indexOf('MSSISDN') !== -1 ||
    joined.indexOf('MSISDN') !== -1 ||
    joined.indexOf('DIKEMBALIKAN') !== -1
  );
}

function readChunkedCache_(yearKey) {
  try {
    var yr = resolveTargetYear_(yearKey);
    var cache = CacheService.getScriptCache();
    var countStr = cache.get('kkm_cache_chunks_v3_' + yr);
    if (!countStr) return null;
    var count = Number(countStr);
    if (!count || count < 1) return null;

    var keys = [];
    for (var i = 0; i < count; i++) {
      keys.push('kkm_cache_part_v3_' + yr + '_' + i);
    }
    var parts = cache.getAll(keys);
    var combined = '';
    for (var j = 0; j < keys.length; j++) {
      if (!parts[keys[j]]) return null;
      combined += parts[keys[j]];
    }
    return combined;
  } catch (e) {
    return null;
  }
}

function writeChunkedCache_(jsonStr, ttlSeconds, yearKey) {
  try {
    if (!jsonStr) return;
    var yr = resolveTargetYear_(yearKey);
    var cache = CacheService.getScriptCache();
    var chunkSize = 90000; // Batas CacheService 100KB per key
    var totalChunks = Math.ceil(jsonStr.length / chunkSize);
    if (totalChunks > 20) return;

    var batch = {};
    for (var i = 0; i < totalChunks; i++) {
      batch['kkm_cache_part_v3_' + yr + '_' + i] = jsonStr.slice(i * chunkSize, (i + 1) * chunkSize);
    }
    batch['kkm_cache_chunks_v3_' + yr] = String(totalChunks);
    cache.putAll(batch, ttlSeconds || 45);
  } catch (ignore) {}
}

function invalidateKkmCache_(yearKey) {
  try {
    var yr = resolveTargetYear_(yearKey);
    CacheService.getScriptCache().remove('kkm_cache_chunks_v3_' + yr);
  } catch (ignore) {}
}
