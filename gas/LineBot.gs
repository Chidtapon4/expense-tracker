/**
 * LineBot — Handle LINE events
 * รองรับ:
 *   "-50 กาแฟ"           → รายจ่าย 50 หมวด อาหาร
 *   "+25000 เงินเดือน"   → รายรับ 25000 หมวด เงินเดือน
 *   "50 กาแฟ"            → รายจ่าย (ค่า default ถ้าไม่มีเครื่องหมาย)
 *   "สรุป" / "summary"   → สรุปเดือนนี้
 *   "วันนี้" / "today"   → สรุปวันนี้
 *   "ช่วย" / "help"      → คู่มือ
 *   [รูปภาพ]              → บันทึกเป็นสลิป แนบกับรายการล่าสุด
 */

const LINE_API = 'https://api.line.me/v2/bot';

function handleLineEvent(event) {
  const userId = event.source && event.source.userId;
  const replyToken = event.replyToken;

  if (event.type === 'message') {
    if (event.message.type === 'text') {
      handleText(event.message.text, replyToken, userId);
    } else if (event.message.type === 'image') {
      handleImage(event.message.id, replyToken, userId);
    } else {
      reply(replyToken, 'ส่งข้อความหรือรูปสลิปได้นะ — พิมพ์ "ช่วย" เพื่อดูตัวอย่าง');
    }
  } else if (event.type === 'follow') {
    reply(replyToken, welcomeMessage());
  }
}

function handleText(text, replyToken, userId) {
  const trimmed = String(text || '').trim();
  const lower = trimmed.toLowerCase();

  // คำสั่ง
  if (lower === 'ช่วย' || lower === 'help' || lower === '?') {
    return reply(replyToken, welcomeMessage());
  }
  if (lower === 'สรุป' || lower === 'summary' || lower === 'รวม') {
    return reply(replyToken, formatSummary(getSummary()));
  }
  if (lower === 'วันนี้' || lower === 'today') {
    return reply(replyToken, formatToday());
  }
  if (lower === 'dashboard' || lower === 'เว็บ') {
    const url = PROPS.getProperty('DASHBOARD_URL') || '(ยังไม่ได้ตั้งค่า DASHBOARD_URL)';
    return reply(replyToken, '🌐 Dashboard:\n' + url);
  }

  // รองรับหลายรายการในข้อความเดียว — บรรทัดละ 1 รายการ
  // หรือคั่นด้วย ',' / ';' ก็ได้
  const rawLines = trimmed
    .split(/\r?\n|[;,]/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const results = [];
  const errors = [];
  const lineRegex = /^([+\-])?\s*(\d+(?:[.,]\d+)?)\s*(.*)$/;

  rawLines.forEach((line, idx) => {
    const m = line.match(lineRegex);
    if (!m) {
      errors.push(`บรรทัด ${idx + 1}: "${line}"`);
      return;
    }
    const sign = m[1] || '-';
    const amount = parseFloat(m[2].replace(',', '.'));
    const note = (m[3] || '').trim();
    const type = sign === '+' ? 'income' : 'expense';
    const category = categorize(note, type);
    appendTransaction({ type, amount, category, note, userId });
    results.push({ type, amount, category, note });
  });

  if (results.length === 0) {
    return reply(replyToken,
      '❓ ไม่เข้าใจ — ลองพิมพ์แบบนี้:\n' +
      '  -50 กาแฟ                (รายจ่าย)\n' +
      '  +25000 เงินเดือน          (รายรับ)\n' +
      '  สรุป                       (ดูยอดเดือนนี้)\n\n' +
      '💡 ส่งหลายรายการพร้อมกันได้ — ใส่บรรทัดละรายการ:\n' +
      '  +25000 เงินเดือน\n' +
      '  -120 ข้าวเที่ยง\n' +
      '  -45 กาแฟ');
  }

  const summary = getSummary();
  let msg;

  if (results.length === 1) {
    const r = results[0];
    const emoji = r.type === 'income' ? '💰' : '💸';
    const typeName = r.type === 'income' ? 'รายรับ' : 'รายจ่าย';
    msg =
      `✅ บันทึกแล้ว\n` +
      `${emoji} ${typeName} ${formatMoney(r.amount)} บาท\n` +
      `🏷️ หมวด: ${r.category}\n` +
      (r.note ? `📝 ${r.note}\n` : '') +
      `─────────────\n` +
      `💼 คงเหลือเดือนนี้: ${formatMoney(summary.balance)} ฿`;
  } else {
    let totalIn = 0, totalOut = 0;
    const itemLines = results.map(r => {
      const sign = r.type === 'income' ? '+' : '−';
      const emoji = r.type === 'income' ? '💰' : '💸';
      if (r.type === 'income') totalIn += r.amount; else totalOut += r.amount;
      return `${emoji} ${sign}${formatMoney(r.amount)} · ${r.category}` +
             (r.note ? ` · ${r.note}` : '');
    });
    msg =
      `✅ บันทึก ${results.length} รายการ\n` +
      `─────────────\n` +
      itemLines.join('\n') + '\n' +
      `─────────────\n` +
      `💰 รับรวม:  ${formatMoney(totalIn)} ฿\n` +
      `💸 จ่ายรวม: ${formatMoney(totalOut)} ฿\n` +
      `💼 คงเหลือเดือนนี้: ${formatMoney(summary.balance)} ฿`;
  }

  if (errors.length) {
    msg += '\n\n⚠️ ข้ามไป (parse ไม่ได้):\n' + errors.map(e => '  ' + e).join('\n');
  }

  reply(replyToken, msg);
}

function handleImage(messageId, replyToken, userId) {
  try {
    const blob = getLineMessageContent(messageId);
    const url = saveSlipToDrive(blob, userId);
    // แนบกับรายการล่าสุดของ user นี้
    attachSlipToLatest(userId, url);
    reply(replyToken, '📎 เก็บสลิปแล้ว แนบกับรายการล่าสุด\n' + url);
  } catch (err) {
    console.error('handleImage error:', err);
    reply(replyToken, '❌ บันทึกสลิปไม่สำเร็จ: ' + err.message);
  }
}

function attachSlipToLatest(userId, url) {
  const sh = openSpreadsheet().getSheetByName('Transactions');
  const values = sh.getDataRange().getValues();
  // หาแถวล่าสุดของ user นี้
  for (let i = values.length - 1; i >= 1; i--) {
    if (values[i][7] === userId) { // user_id column
      sh.getRange(i + 1, 9).setValue(url); // slip_url column
      return;
    }
  }
}

function getLineMessageContent(messageId) {
  const token = PROPS.getProperty('LINE_CHANNEL_ACCESS_TOKEN');
  const res = UrlFetchApp.fetch(
    `https://api-data.line.me/v2/bot/message/${messageId}/content`,
    { headers: { Authorization: 'Bearer ' + token } }
  );
  return res.getBlob();
}

function reply(replyToken, text) {
  const token = PROPS.getProperty('LINE_CHANNEL_ACCESS_TOKEN');
  if (!token) {
    console.error('LINE_CHANNEL_ACCESS_TOKEN not set');
    return;
  }
  UrlFetchApp.fetch(LINE_API + '/message/reply', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({
      replyToken: replyToken,
      messages: [{ type: 'text', text: text }],
    }),
    muteHttpExceptions: true,
  });
}

function formatSummary(s) {
  const monthName = formatMonthTH(s.month);
  return (
    `📊 สรุปเดือน ${monthName}\n` +
    `─────────────\n` +
    `💰 รายรับ:   ${formatMoney(s.income)} ฿\n` +
    `💸 รายจ่าย:  ${formatMoney(s.expense)} ฿\n` +
    `💼 คงเหลือ:  ${formatMoney(s.balance)} ฿\n` +
    `📝 ทั้งหมด ${s.count} รายการ`
  );
}

function formatToday() {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const txs = getTransactions({ month: currentMonth() })
    .filter(t => String(t.date) === today);
  let income = 0, expense = 0;
  txs.forEach(t => {
    if (t.type === 'income') income += Number(t.amount);
    else expense += Number(t.amount);
  });
  const lines = txs.slice(0, 10).map(t => {
    const sign = t.type === 'income' ? '+' : '-';
    return `  ${sign}${formatMoney(t.amount)} ${t.category}${t.note ? ' · ' + t.note : ''}`;
  });
  return (
    `📅 วันนี้ (${today})\n` +
    `─────────────\n` +
    `💰 รับ:  ${formatMoney(income)} ฿\n` +
    `💸 จ่าย: ${formatMoney(expense)} ฿\n` +
    (lines.length ? '─────────────\n' + lines.join('\n') : '(ยังไม่มีรายการ)')
  );
}

function welcomeMessage() {
  return (
    `👋 ยินดีต้อนรับสู่ Expense Tracker\n\n` +
    `📝 บันทึก:\n` +
    `  -50 กาแฟ          → รายจ่าย\n` +
    `  +25000 เงินเดือน    → รายรับ\n\n` +
    `💡 ส่งหลายรายการพร้อมกันได้:\n` +
    `  +25000 เงินเดือน\n` +
    `  -120 ข้าวเที่ยง\n` +
    `  -45 กาแฟ\n` +
    `  (บรรทัดละ 1 รายการ หรือคั่นด้วย , ก็ได้)\n\n` +
    `🔎 ดูสรุป:\n` +
    `  สรุป       → ทั้งเดือน\n` +
    `  วันนี้     → เฉพาะวันนี้\n` +
    `  dashboard → ลิงก์เว็บกราฟ\n\n` +
    `📎 ส่งรูปสลิป → แนบกับรายการล่าสุดอัตโนมัติ`
  );
}

function formatMoney(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatMonthTH(ym) {
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
                  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const [y, m] = ym.split('-');
  return `${months[parseInt(m, 10) - 1]} ${y}`;
}
