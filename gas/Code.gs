/**
 * Expense Tracker — Main entry point
 * Handles LINE webhook (POST) and Dashboard API (GET)
 *
 * Required Script Properties (set in Project Settings → Script Properties):
 *   - LINE_CHANNEL_ACCESS_TOKEN : token จาก LINE Developer Console
 *   - SHEET_ID                  : ID ของ Google Sheet (อยู่ใน URL ระหว่าง /d/ กับ /edit)
 *   - DRIVE_FOLDER_ID           : (optional) folder สำหรับเก็บสลิป — ถ้าไม่ตั้ง จะสร้างให้อัตโนมัติ
 *   - DASHBOARD_URL             : (optional) URL ของ GitHub Pages ที่ deploy dashboard
 *   - API_TOKEN                 : (optional) token กันคนสุ่มเรียก API — ใส่ใน query ?token=xxx
 */

const PROPS = PropertiesService.getScriptProperties();

/** Entry: LINE webhook */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const events = body.events || [];
    events.forEach(handleLineEvent);
  } catch (err) {
    console.error('doPost error:', err, err.stack);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Entry: Dashboard JSON API */
function doGet(e) {
  const params = e.parameter || {};
  const expectedToken = PROPS.getProperty('API_TOKEN');
  if (expectedToken && params.token !== expectedToken) {
    return jsonResponse({ error: 'unauthorized' }, 401);
  }

  const action = params.action || 'summary';
  let data;
  try {
    switch (action) {
      case 'summary':
        data = getSummary(params.month); // YYYY-MM, default = current month
        break;
      case 'transactions':
        data = getTransactions({
          month: params.month,
          limit: parseInt(params.limit || '100', 10),
        });
        break;
      case 'categories':
        data = getCategoryBreakdown(params.month);
        break;
      case 'daily':
        data = getDailyTotals(params.month);
        break;
      default:
        data = { error: 'unknown action: ' + action };
    }
  } catch (err) {
    console.error('doGet error:', err, err.stack);
    return jsonResponse({ error: err.message }, 500);
  }

  return jsonResponse(data);
}

function jsonResponse(obj, _status) {
  // GAS ไม่ support ตั้ง HTTP status — ส่ง field error ใน body แทน
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Setup: เรียกครั้งเดียวตอนติดตั้ง — สร้าง sheet structure */
function setupSheets() {
  const ss = openSpreadsheet();
  ensureSheet(ss, 'Transactions', [
    'id', 'timestamp', 'date', 'type', 'amount', 'category',
    'note', 'user_id', 'slip_url',
  ]);
  ensureSheet(ss, 'Categories', [
    'keyword', 'category', 'type',
  ]).appendRow(['default', 'อื่นๆ', 'expense']); // กันว่าง

  ensureSheet(ss, 'Budgets', [
    'month', 'category', 'limit',
  ]);

  // เพิ่ม keyword หมวดเริ่มต้น
  seedDefaultCategories();
  console.log('✅ Setup complete. Sheet ID:', ss.getId());
}

function ensureSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

function seedDefaultCategories() {
  const sh = openSpreadsheet().getSheetByName('Categories');
  const existing = sh.getDataRange().getValues().slice(1).map(r => r[0]);
  const defaults = [
    // [keyword, category, type]
    ['กาแฟ',     'อาหาร',     'expense'],
    ['ข้าว',     'อาหาร',     'expense'],
    ['อาหาร',    'อาหาร',     'expense'],
    ['ก๋วยเตี๋ยว','อาหาร',     'expense'],
    ['ส้มตำ',    'อาหาร',     'expense'],
    ['เบียร์',   'อาหาร',     'expense'],
    ['ขนม',     'อาหาร',     'expense'],
    ['7-11',    'อาหาร',     'expense'],

    ['น้ำมัน',   'เดินทาง',   'expense'],
    ['แท็กซี่',  'เดินทาง',   'expense'],
    ['grab',    'เดินทาง',   'expense'],
    ['bts',     'เดินทาง',   'expense'],
    ['mrt',     'เดินทาง',   'expense'],

    ['ค่าไฟ',    'บิล',       'expense'],
    ['ค่าน้ำ',   'บิล',       'expense'],
    ['ค่าเน็ต',  'บิล',       'expense'],
    ['ค่าโทรศัพท์','บิล',     'expense'],

    ['shopee',  'ช้อปปิ้ง',   'expense'],
    ['lazada',  'ช้อปปิ้ง',   'expense'],
    ['ของใช้',   'ช้อปปิ้ง',   'expense'],

    ['เงินเดือน','เงินเดือน', 'income'],
    ['salary',  'เงินเดือน',  'income'],
    ['โบนัส',   'โบนัส',      'income'],
    ['ฟรีแลนซ์','ฟรีแลนซ์',   'income'],
  ];
  defaults.forEach(row => {
    if (existing.indexOf(row[0]) === -1) sh.appendRow(row);
  });
}
