/**
 * SheetDB — Read/Write Google Sheets
 * Schema: Transactions(id, timestamp, date, type, amount, category, note, user_id, slip_url)
 */

const TZ = 'Asia/Bangkok';

function openSpreadsheet() {
  const id = PROPS.getProperty('SHEET_ID');
  if (!id) throw new Error('Script Property SHEET_ID is not set. Run setupSheets() first or set it manually.');
  return SpreadsheetApp.openById(id);
}

function appendTransaction(tx) {
  const sh = openSpreadsheet().getSheetByName('Transactions');
  const now = new Date();
  const row = [
    Utilities.getUuid(),
    now.toISOString(),
    Utilities.formatDate(now, TZ, 'yyyy-MM-dd'),
    tx.type,             // 'income' | 'expense'
    Number(tx.amount),
    tx.category || 'อื่นๆ',
    tx.note || '',
    tx.userId || '',
    tx.slipUrl || '',
  ];
  sh.appendRow(row);
  return row;
}

function getTransactions({ month, limit }) {
  const sh = openSpreadsheet().getSheetByName('Transactions');
  const values = sh.getDataRange().getValues();
  const headers = values[0];
  const rows = values.slice(1).map(r => zip(headers, r));

  let filtered = rows;
  if (month) {
    filtered = rows.filter(r => String(r.date).startsWith(month));
  }
  // ใหม่สุดก่อน
  filtered.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  if (limit) filtered = filtered.slice(0, limit);
  return filtered;
}

function getSummary(month) {
  const m = month || currentMonth();
  const txs = getTransactions({ month: m });
  let income = 0, expense = 0;
  txs.forEach(t => {
    if (t.type === 'income') income += Number(t.amount);
    else if (t.type === 'expense') expense += Number(t.amount);
  });
  return {
    month: m,
    income: income,
    expense: expense,
    balance: income - expense,
    count: txs.length,
  };
}

function getCategoryBreakdown(month) {
  const m = month || currentMonth();
  const txs = getTransactions({ month: m });
  const byCat = {};
  txs.forEach(t => {
    if (t.type !== 'expense') return;
    byCat[t.category] = (byCat[t.category] || 0) + Number(t.amount);
  });
  return Object.keys(byCat)
    .map(k => ({ category: k, amount: byCat[k] }))
    .sort((a, b) => b.amount - a.amount);
}

function getDailyTotals(month) {
  const m = month || currentMonth();
  const txs = getTransactions({ month: m });
  const byDay = {};
  txs.forEach(t => {
    const d = String(t.date);
    if (!byDay[d]) byDay[d] = { date: d, income: 0, expense: 0 };
    if (t.type === 'income') byDay[d].income += Number(t.amount);
    else byDay[d].expense += Number(t.amount);
  });
  return Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
}

function categorize(text, type) {
  const sh = openSpreadsheet().getSheetByName('Categories');
  const rows = sh.getDataRange().getValues().slice(1);
  const lower = String(text || '').toLowerCase();
  for (const [keyword, category, catType] of rows) {
    if (!keyword || keyword === 'default') continue;
    if (catType && catType !== type) continue;
    if (lower.indexOf(String(keyword).toLowerCase()) !== -1) {
      return category;
    }
  }
  return type === 'income' ? 'รายรับอื่นๆ' : 'อื่นๆ';
}

function currentMonth() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
}

function zip(keys, vals) {
  const o = {};
  keys.forEach((k, i) => {
    let v = vals[i];
    // Google Sheets auto-converts 'yyyy-MM-dd' strings into Date objects on read-back.
    // Normalize back to string so date filters / startsWith(month) work correctly.
    if (k === 'date' && v instanceof Date) {
      v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
    }
    o[k] = v;
  });
  return o;
}

/** เก็บสลิปลง Drive แล้วคืน URL */
function saveSlipToDrive(blob, userId) {
  let folderId = PROPS.getProperty('DRIVE_FOLDER_ID');
  let folder;
  if (folderId) {
    folder = DriveApp.getFolderById(folderId);
  } else {
    folder = DriveApp.createFolder('Expense Tracker Slips');
    PROPS.setProperty('DRIVE_FOLDER_ID', folder.getId());
  }
  const filename = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss')
    + '_' + (userId || 'unknown').slice(-6) + '.jpg';
  const file = folder.createFile(blob.setName(filename));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}
