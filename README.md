# 💰 Expense Tracker — LINE Bot + Web Dashboard

ระบบบันทึกรายรับรายจ่ายผ่าน LINE พร้อม Dashboard สรุปบนเว็บ — **ฟรี 100%** ใช้ได้ยาวๆ ไม่มีค่าใช้จ่ายซ่อน

---

## 🏗️ สถาปัตยกรรม

```
┌─────────────┐   webhook    ┌──────────────────────┐    ┌──────────────────┐
│  LINE App   │ ───────────► │ Google Apps Script   │ ──►│  Google Sheets   │
│ (มือถือ)    │              │  (Web App / API)     │    │   (ฐานข้อมูล)    │
└─────────────┘              └──────────────────────┘    └──────────────────┘
                                       │                          ▲
                                       ▼                          │
                                  ┌──────────┐              fetch JSON
                                  │  Drive   │                    │
                                  │ (สลิป)   │              ┌─────┴───────┐
                                  └──────────┘              │  Dashboard  │
                                                            │ GitHub Pages│
                                                            └─────────────┘
```

---

## ✨ Features

- ✅ บันทึกรายรับ/รายจ่ายผ่าน LINE chat แบบสั้นๆ เช่น `-50 กาแฟ` หรือ `+1500 เงินเดือน`
- ✅ หมวดหมู่อัตโนมัติ (อาหาร, เดินทาง, เงินเดือน, ฯลฯ) + แก้ไขเองได้
- ✅ Web Dashboard สรุปรายวัน/เดือน + กราฟ (Chart.js)
- ✅ Export CSV/Excel ได้ทันที (Google Sheets มีให้อยู่แล้ว)
- ✅ Upload สลิปโอนเงิน → เก็บใน Google Drive อัตโนมัติ
- ✅ ตั้ง budget รายเดือนได้ (โครงไว้ในโค้ดแล้ว)

---

## 📂 โครงสร้างโฟลเดอร์

```
expense-tracker-pj/
├── README.md                  ← ไฟล์นี้
├── gas/                       ← Google Apps Script (ฝั่ง server)
│   ├── Code.gs                ← Webhook + API endpoints
│   ├── LineBot.gs             ← Logic ตอบกลับ LINE
│   ├── SheetDB.gs             ← Read/Write Google Sheets
│   └── appsscript.json        ← Manifest
├── web/                       ← Dashboard (deploy ขึ้น GitHub Pages)
│   ├── index.html
│   ├── app.js
│   └── style.css
└── docs/
    ├── SETUP.md               ← คู่มือติดตั้งทีละขั้น (ภาษาไทย)
    └── COMMANDS.md            ← คำสั่งที่ใช้ใน LINE
```

---

## 🚀 เริ่มใช้งาน

อ่าน **[docs/SETUP.md](docs/SETUP.md)** ทีละขั้น ใช้เวลาประมาณ 20-30 นาที

ขั้นตอนคร่าวๆ:
1. สร้าง Google Sheet เปล่า → copy โค้ด `gas/` ใส่ใน Apps Script Editor
2. Deploy GAS เป็น Web App → ได้ URL webhook
3. สร้าง LINE Official Account ฟรี → ตั้ง webhook URL
4. (Optional) Push folder `web/` ขึ้น GitHub → เปิด GitHub Pages

---

## 💬 ตัวอย่างการใช้งานใน LINE

```
You:  -50 กาแฟ
Bot:  ✅ บันทึกแล้ว
      💸 รายจ่าย 50 บาท
      🏷️ หมวด: อาหาร
      📅 26 พ.ค. 2026
      💰 ยอดคงเหลือเดือนนี้: -1,250 บาท

You:  +25000 เงินเดือน
Bot:  ✅ บันทึกแล้ว
      💰 รายรับ 25,000 บาท
      🏷️ หมวด: เงินเดือน

You:  สรุป
Bot:  📊 สรุปเดือน พ.ค. 2026
      รายรับ:  25,000 ฿
      รายจ่าย:  3,450 ฿
      คงเหลือ: 21,550 ฿
      ดู dashboard: https://yourname.github.io/expense-tracker
```

---

## 🛠 Tech Stack

| ส่วน | เทคโนโลยี | ฟรี? |
|------|----------|------|
| Bot platform | LINE Messaging API | ✅ (1,000 push msg/เดือน, reply ฟรีไม่จำกัด) |
| Backend | Google Apps Script | ✅ (ฟรีไม่จำกัด) |
| Database | Google Sheets | ✅ |
| File storage | Google Drive | ✅ (15GB) |
| Dashboard host | GitHub Pages | ✅ |
| Chart | Chart.js (CDN) | ✅ |

---

## 📜 License

MIT — ใช้/แก้ไข/แจกต่อได้ตามสะดวก
