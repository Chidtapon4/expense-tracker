/* =========================================================
 *  ⚙️  CONFIG — แก้ตรงนี้หลัง deploy GAS เสร็จ
 * =========================================================
 *  API_URL  : URL ที่ได้จาก "Deploy → New deployment → Web app"
 *             ของ Google Apps Script (เช่น https://script.google.com/macros/s/AKfy.../exec)
 *  API_TOKEN: ถ้าตั้ง Script Property "API_TOKEN" ใน GAS ให้ใส่ตรงนี้ด้วย
 *             ถ้าไม่ได้ตั้ง ให้ปล่อยเป็น ''
 * ========================================================= */
const API_URL = 'https://script.google.com/macros/s/AKfycbwyR1CJ8jmv5ZM7jJaxVq2G3jSnyHxxP4sjTocUJC_otJ2AFIMFSXmz5fI-Ggsr3r7dDw/exec';
const API_TOKEN = '';

// ---------- helpers ----------
const $ = (sel) => document.querySelector(sel);
const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const todayMonth = () => new Date().toISOString().slice(0, 7);

function apiUrl(action, extra = {}) {
  const params = new URLSearchParams({ action, ...extra });
  if (API_TOKEN) params.set('token', API_TOKEN);
  return `${API_URL}?${params.toString()}`;
}

async function fetchJson(action, extra) {
  const res = await fetch(apiUrl(action, extra));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ---------- state ----------
let dailyChart, categoryChart;
let currentTxs = [];

// ---------- render ----------
function renderSummary(s) {
  $('#incomeValue').textContent  = fmt(s.income) + ' ฿';
  $('#expenseValue').textContent = fmt(s.expense) + ' ฿';
  $('#balanceValue').textContent = fmt(s.balance) + ' ฿';
  $('#countValue').textContent   = s.count;
  $('#balanceValue').style.color = s.balance < 0 ? 'var(--expense)' : 'var(--income)';
}

function renderDailyChart(daily) {
  const labels = daily.map(d => d.date.slice(-2)); // วันที่
  const income = daily.map(d => d.income);
  const expense = daily.map(d => d.expense);
  const ctx = document.getElementById('dailyChart').getContext('2d');
  if (dailyChart) dailyChart.destroy();
  dailyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'รายรับ', data: income, backgroundColor: '#22c55e' },
        { label: 'รายจ่าย', data: expense, backgroundColor: '#ef4444' },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#f1f5f9' } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
      },
    },
  });
}

function renderCategoryChart(cats) {
  const labels = cats.map(c => c.category);
  const data = cats.map(c => c.amount);
  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4',
                  '#3b82f6', '#a855f7', '#ec4899', '#64748b', '#84cc16'];
  const ctx = document.getElementById('categoryChart').getContext('2d');
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors.slice(0, labels.length) }],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'right', labels: { color: '#f1f5f9' } } },
    },
  });
}

function renderTable(txs) {
  const tbody = $('#txTable tbody');
  tbody.innerHTML = '';
  txs.forEach(t => {
    const tr = document.createElement('tr');
    const typeClass = t.type === 'income' ? 'tx-income' : 'tx-expense';
    const sign = t.type === 'income' ? '+' : '−';
    tr.innerHTML = `
      <td>${t.date}</td>
      <td class="${typeClass}">${t.type === 'income' ? 'รับ' : 'จ่าย'}</td>
      <td class="${typeClass}">${sign}${fmt(t.amount)}</td>
      <td>${escapeHtml(t.category)}</td>
      <td>${escapeHtml(t.note || '')}</td>
      <td>${t.slip_url ? `<a href="${t.slip_url}" target="_blank">📎</a>` : ''}</td>
    `;
    tbody.appendChild(tr);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

// ---------- export ----------
function exportCsv() {
  if (!currentTxs.length) return;
  const headers = ['date','type','amount','category','note','slip_url'];
  const lines = [headers.join(',')];
  currentTxs.forEach(t => {
    lines.push(headers.map(h => csvCell(t[h])).join(','));
  });
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${$('#monthPicker').value || todayMonth()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s;
}

// ---------- main ----------
async function load() {
  const month = $('#monthPicker').value || todayMonth();
  $('#statusBar').textContent = 'Loading…';
  try {
    if (API_URL.startsWith('PASTE_')) {
      throw new Error('ยังไม่ได้ตั้งค่า API_URL ใน web/app.js');
    }
    const [summary, daily, cats, txs] = await Promise.all([
      fetchJson('summary', { month }),
      fetchJson('daily', { month }),
      fetchJson('categories', { month }),
      fetchJson('transactions', { month, limit: 200 }),
    ]);
    renderSummary(summary);
    renderDailyChart(daily);
    renderCategoryChart(cats);
    renderTable(txs);
    currentTxs = txs;
    $('#statusBar').textContent = `✅ อัปเดตล่าสุด ${new Date().toLocaleString('th-TH')}`;
  } catch (err) {
    console.error(err);
    $('#statusBar').textContent = '❌ ' + err.message;
  }
}

// ---------- init ----------
$('#monthPicker').value = todayMonth();
$('#monthPicker').addEventListener('change', load);
$('#refreshBtn').addEventListener('click', load);
$('#exportCsvBtn').addEventListener('click', exportCsv);
load();
