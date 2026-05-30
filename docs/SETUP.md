# 🛠 คู่มือติดตั้ง — Expense Tracker

ใช้เวลารวมประมาณ **20-30 นาที** ทำตามลำดับเป๊ะๆ ไม่มีพลาด

---

## Part 1 — Google Sheets + Apps Script (Backend)

### 1.1 สร้าง Google Sheet เปล่า
1. ไปที่ https://sheets.google.com → คลิก **+ Blank**
2. ตั้งชื่อเช่น "Expense Tracker DB"
3. **คัดลอก Sheet ID** จาก URL — อยู่ระหว่าง `/d/` กับ `/edit`
   ```
   https://docs.google.com/spreadsheets/d/1AbC123xyz_THIS_IS_YOUR_ID_xyz/edit
                                          └──────────── นี่คือ ID ──────────┘
   ```
   เก็บไว้ใช้ขั้นถัดไป

### 1.2 เปิด Apps Script Editor
1. ในไฟล์ Sheet ที่เพิ่งสร้าง → เมนู **Extensions → Apps Script**
2. จะเปิดหน้า editor ใหม่ — ลบโค้ดเริ่มต้น `function myFunction() {}` ออก

### 1.3 วางโค้ด GAS ทั้ง 3 ไฟล์
1. คลิก **➕ ข้าง Files** → **Script** → ตั้งชื่อ `Code` → วางเนื้อหา [`gas/Code.gs`](../gas/Code.gs)
2. ทำซ้ำ สร้าง `LineBot` → วาง [`gas/LineBot.gs`](../gas/LineBot.gs)
3. ทำซ้ำ สร้าง `SheetDB` → วาง [`gas/SheetDB.gs`](../gas/SheetDB.gs)
4. ลบไฟล์ `Code.gs` เดิมก็ได้ (ถ้ามีของซ้ำกัน)
5. กดบันทึก 💾 (Ctrl+S)

### 1.4 (สำคัญ) ตั้ง appsscript.json manifest
1. ที่หน้า Apps Script → **⚙️ Project Settings** (เกียร์ซ้ายมือ)
2. ติ๊ก ✅ **Show "appsscript.json" manifest file in editor**
3. กลับมาที่ Editor — เปิดไฟล์ `appsscript.json` → แทนเนื้อหาทั้งหมดด้วย [`gas/appsscript.json`](../gas/appsscript.json)
4. บันทึก

### 1.5 ตั้ง Script Properties (ตัวแปรลับ)
1. **⚙️ Project Settings** → เลื่อนลงไป **Script Properties** → **Add script property**
2. เพิ่ม **2 ตัวขั้นต่ำ**:

   | Property | Value |
   |----------|-------|
   | `SHEET_ID` | Sheet ID จากข้อ 1.1 |
   | `LINE_CHANNEL_ACCESS_TOKEN` | (ใส่ใน Part 2 แล้วกลับมาเติม) |

3. (Optional) เพิ่มได้อีก:
   - `API_TOKEN` — สุ่มสตริงสัก 20 ตัว เพื่อกันคนอื่นเรียก API
   - `DASHBOARD_URL` — URL ของ GitHub Pages (Part 3)

### 1.6 รัน setupSheets() ครั้งเดียว
1. ใน Editor → เลือกฟังก์ชัน `setupSheets` จาก dropdown ด้านบน
2. คลิก **▶ Run**
3. ครั้งแรกจะขอ permission — กด **Review permissions** → เลือก account → **Advanced → Go to (project name) (unsafe)** → **Allow**
   > เห็น "unsafe" ไม่ต้องตกใจ — Google เตือนเพราะเป็นโค้ดส่วนตัว ไม่ได้ผ่าน Google verified แต่เป็นโค้ดของคุณเอง
4. กลับไปดูที่ Sheet — จะมี tab `Transactions`, `Categories`, `Budgets` พร้อม keyword หมวดเริ่มต้น

### 1.7 Deploy เป็น Web App
1. คลิก **Deploy** (มุมขวาบน) → **New deployment**
2. คลิกเฟือง ⚙️ ข้างคำว่า "Select type" → เลือก **Web app**
3. ตั้งค่า:
   - **Description**: `Expense Tracker v1`
   - **Execute as**: `Me (your-email)`
   - **Who has access**: `Anyone` ← สำคัญ! LINE ต้องเรียกได้
4. คลิก **Deploy** → **Authorize access** อีกครั้งถ้าถาม
5. **คัดลอก Web app URL** — ลักษณะ:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```
   เก็บไว้ใช้ Part 2 และ Part 3

> 💡 ถ้าแก้โค้ดในภายหลัง ให้ **Deploy → Manage deployments → ✏️ Edit → Version: New → Deploy**
> URL จะคงเดิม

---

## Part 2 — LINE Messaging API

### 2.1 สมัคร LINE Developer
1. ไปที่ https://developers.line.biz/console/
2. Login ด้วยบัญชี LINE ปกติ
3. สร้าง **Provider** (เหมือนบริษัท) — ใส่ชื่ออะไรก็ได้ เช่น "Personal"

### 2.2 สร้าง Channel (Messaging API)
1. ในหน้า Provider → **+ Create a new channel** → เลือก **Messaging API**
2. กรอก:
   - **Channel name**: เช่น "💰 My Expense"
   - **Channel description**: บันทึกรายรับรายจ่ายส่วนตัว
   - **Category / Subcategory**: เลือกอะไรก็ได้
3. ยอมรับ ToS → **Create**

### 2.3 เอา Channel Access Token
1. ในหน้า channel → tab **Messaging API**
2. เลื่อนลงสุด → **Channel access token (long-lived)** → **Issue**
3. **คัดลอก token** → กลับไป Apps Script → Script Properties → ใส่ค่าที่ `LINE_CHANNEL_ACCESS_TOKEN`

### 2.4 ปิด Auto-reply & Greeting (ไม่งั้นบอท default จะตอบทับ)
1. ในหน้า channel → tab **Messaging API** → คลิก **Edit** ตรง LINE Official Account features
2. ตั้ง:
   - **Auto-reply messages**: `Disabled`
   - **Greeting messages**: `Enabled` (จะใช้ welcome ของเราเอง — ดูข้อ 2.6) หรือปิดก็ได้

### 2.5 ตั้ง Webhook URL
1. กลับมา tab **Messaging API** → ช่อง **Webhook URL** → **Edit**
2. วาง Web app URL จาก Part 1.7 → **Update**
3. คลิก **Verify** → ต้องขึ้น `Success` (ถ้าไม่ขึ้น ตรวจว่า GAS deploy แบบ `Anyone` แล้วยัง)
4. เปิด toggle **Use webhook** = ✅ ON

### 2.6 เพิ่มเป็นเพื่อน + ทดลอง
1. ในหน้าเดียวกัน → มี **QR code** ของบอท → สแกนด้วย LINE มือถือ → Add Friend
2. ลองพิมพ์:
   ```
   ช่วย          ← ดูคู่มือ
   -50 กาแฟ      ← บันทึกรายจ่าย
   +25000 เงินเดือน
   สรุป          ← ดูยอดรวม
   ```
3. ไปเช็คใน Google Sheet → tab Transactions ต้องมีข้อมูลเข้ามา ✅

> ❗ **ถ้าบอทไม่ตอบ**: เปิด Apps Script → **Executions** (ไอคอนนาฬิกาซ้ายมือ) — จะเห็น error ที่นี่

---

## Part 3 — Dashboard บน GitHub Pages

### 3.1 ตั้งค่า API_URL ในไฟล์ web/app.js
1. เปิด `web/app.js`
2. แก้บรรทัด:
   ```js
   const API_URL = 'PASTE_YOUR_GAS_WEB_APP_URL_HERE';
   const API_TOKEN = '';
   ```
   เป็น URL จาก Part 1.7 และ token (ถ้าตั้ง)

### 3.2 ทดลอง local ก่อน
เปิดไฟล์ `web/index.html` ใน browser ตรงๆ — ควรเห็น dashboard มีข้อมูล

### 3.3 Push ขึ้น GitHub
```bash
cd D:\claude\expense-tracker-pj
git init
git add .
git commit -m "Initial expense tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/expense-tracker.git
git push -u origin main
```

> ⚠️ **อย่า** push `Script Properties` หรือ token ขึ้น GitHub — โค้ดในโปรเจกต์นี้ไม่มี secret ฝังไว้แล้ว แต่ถ้าคุณตั้ง `API_TOKEN` ใน `app.js` ก็เท่ากับเปิดเผยใน repo สาธารณะ
>
> วิธีปลอดภัยกว่า: ทำ repo เป็น **Private** หรือไม่ใช้ `API_TOKEN` แล้วใช้ Google Account access control แทน (Web app deploy แบบ `Only myself`)

### 3.4 เปิด GitHub Pages
1. ไปที่ repo บน GitHub → **Settings → Pages**
2. **Source**: `Deploy from a branch`
3. **Branch**: `main` / Folder: `/web` (หรือถ้า push เฉพาะ `web/` ก็ใช้ `/(root)`)
4. **Save** → รอ 1-2 นาที จะได้ URL:
   ```
   https://YOUR_USERNAME.github.io/expense-tracker/
   ```
5. กลับไป GAS → Script Properties → เพิ่ม `DASHBOARD_URL` = URL ข้างบน
   (เพื่อให้บอท LINE ตอบลิงก์ได้เวลาผู้ใช้พิมพ์ "dashboard")

---

## ✅ เช็คลิสต์ขั้นสุดท้าย

- [ ] Google Sheet มี tab Transactions / Categories / Budgets
- [ ] Script Properties ครบ: `SHEET_ID`, `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] GAS Web App deploy แบบ `Anyone` แล้ว
- [ ] LINE Webhook Verify = Success, toggle ON
- [ ] LINE Auto-reply = Disabled
- [ ] บันทึก `-50 ทดสอบ` ใน LINE แล้วเห็นใน Sheet
- [ ] เปิด Dashboard เห็นข้อมูล (ถ้าตั้ง GitHub Pages)

---

## 🆘 Troubleshooting

| อาการ | สาเหตุ / วิธีแก้ |
|------|------------------|
| Webhook Verify = Failed | GAS deploy `Who has access` ไม่ใช่ `Anyone` |
| บอทไม่ตอบ แต่ Verify ผ่าน | LINE Auto-reply ยังเปิด, ปิดที่ LINE Official Account Manager |
| `Script Property SHEET_ID is not set` | ลืม add Script Property, หรือพิมพ์ผิด (case-sensitive) |
| ตอบช้า 5-10 วินาที | ปกติของ GAS — cold start ครั้งแรก ครั้งถัดไปเร็วขึ้น |
| Dashboard CORS error | GAS Web App ปกติไม่มี CORS — เช็คว่า `API_URL` ลงท้ายด้วย `/exec` |
| แก้ Code แล้วบอทยังตอบแบบเดิม | ต้อง **Deploy → Manage deployments → Edit → Version: New** ทุกครั้ง |
| รูปสลิปบันทึกไม่ได้ | ไปดู Execution log — มักเป็น permission Drive ที่ยังไม่ได้ allow |
