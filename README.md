# Project Aker — Facebook Promotion Dashboard

แดชบอร์ดสร้างและโพสต์โปรโมชั่นลง Facebook สำหรับ **Aker Tech Tire & Auto Center** (ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV)

## ฟีเจอร์หลัก
- **สตูดิโอสร้างโปรโมชั่น & แบนเนอร์ 1:1** (รองรับธีม *โฆษณา Aker Blue* พร้อมตัวสร้างแคปชั่นภาษาไทยและเชื่อมต่อ **Gemini AI**)
- **ตัวอย่างโพสต์ Facebook แบบเรียลไทม์** (สลับดูมุมมอง Desktop / Mobile)
- **ระบบ Login แยกสิทธิ์ (RBAC)** ระหว่าง `Staff (ผู้สร้าง)` และ `Manager (ผู้อนุมัติ)`
- **ระบบอนุมัติก่อนโพสต์** (ล็อกการโพสต์ลง Facebook จนกว่าจะกดอนุมัติ) พร้อม **Audit Log** และแจ้งเตือนตรงเข้า **LINE Messaging API**
- **เชื่อมต่อ Facebook Graph API v21.0** (รองรับทั้งโหมดทดลอง Sandbox และโพสต์จริง)
- **ฐานข้อมูล SQLite** (`node:sqlite`)

## วิธีติดตั้งและรันบนเครื่องของคุณ
```bash
git clone https://github.com/Amps4289/Aker.git
cd Aker
npm install
npm run dev
```
จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:5173`

## บัญชีเริ่มต้นสำหรับทดสอบ
- **Staff (ผู้สร้าง / ส่งอนุมัติ):** `staff@akertech.com` / `aker1234`
- **Manager (ผู้อนุมัติ / โพสต์ Facebook / ตั้งค่า API):** `manager@akertech.com` / `aker1234`
