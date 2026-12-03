# คู่มือตั้งค่า Backend (Supabase) — Christmas Wonderland Phase 4

Christmas Wonderland ออกแบบให้ทำงานแบบ **Offline-First**: แม้ยังไม่ตั้งค่า Backend เกมทั้งหมด (Phase 1–3 + เสียงเพลง) จะทำงานจาก `localStorage` ได้ 100% เมื่อพร้อมเปิดระบบ **Visitors Online** และ **Community Memory Board** ให้ทำตาม 4 ขั้นตอนด้านล่างครับ

---

## ขั้นที่ 1: สร้างโปรเจกต์ Supabase (Free Tier)
1. ไปที่ https://supabase.com แล้วสร้างโปรเจกต์ใหม่ (เลือก Region ใกล้ผู้เล่น เช่น `ap-southeast-1` Singapore)
2. ไปที่ **Authentication → Providers → Anonymous Sign-Ins** แล้วกด **Enable** (เพื่อให้ผู้เล่นทุกคนได้รับ `auth.uid()` อัตโนมัติโดยไม่ต้องสมัครอีเมล/รหัสผ่าน)

## ขั้นที่ 2: รัน SQL Migration
1. ไปที่ **SQL Editor → New Query**
2. คัดลอกเนื้อหาทั้งหมดจากไฟล์ `supabase/migrations/001_phase4_schema.sql` มาวางแล้วกด **Run**
3. ตรวจสอบว่าสร้างสิ่งเหล่านี้สำเร็จ:
   - ตาราง `public.players` และ `public.memory_board_posts` (เปิด RLS ครบทุกตาราง)
   - Storage Bucket ชื่อ `board-photos` (Public Read, JPEG ไม่เกิน 150 KB, เขียนได้เฉพาะ `{auth.uid()}/board.jpg`)

## ขั้นที่ 3: เชื่อมต่อค่าจากโปรเจกต์เข้าสู่เกม
ไปที่ **Project Settings → API** แล้วคัดลอกเฉพาะ:
- **Project URL** (เช่น `https://xxxx.supabase.co`)
- **Publishable / Anon Key** (`eyJ...` หรือ `sb_publishable_...`)

> **คำเตือนด้านความปลอดภัย**: ห้ามนำ `service_role` หรือ Secret Key มาใส่ในโค้ดฝั่ง Client เด็ดขาด! สิทธิ์ทั้งหมดถูกป้องกันด้วย Row Level Security (`auth.uid() = user_id`) เรียบร้อยแล้ว

ใส่ค่าได้ 2 วิธี:
- **วิธีที่ 1 (แก้ไฟล์ Config)**: เปิด `src/net/config.js` แล้วใส่ `url` และ `anonKey` ใน `BACKEND_CONFIG`
- **วิธีที่ 2 (Inject ตอน Deploy / หน้า HTML)**: กำหนด `window.CW_BACKEND = { url: '...', anonKey: '...' }` ก่อน `<script type="module" src="src/main.js">`

## ขั้นที่ 4: การสำรองและกู้คืนข้อมูล (Backup & Rollback)
- **สำรองตารางเป็น JSON/CSV**: ไปที่ Supabase Dashboard → **Table Editor** → เลือกตาราง `players` หรือ `memory_board_posts` → **Export to CSV** หรือใช้ `pg_dump` จาก Connection String
- **ป้องกัน Free Tier Pause (7 วันไม่มีการใช้งาน)**: โปรเจกต์ Free Tier จะหยุดพักหากไม่มี API request เลยครบ 7 วัน สามารถเข้าเปิดเว็บสัปดาห์ละครั้ง หรือตั้ง GitHub Actions Cron เรียก `GET /rest/v1/players?select=user_id&limit=1` สัปดาห์ละ 2 ครั้ง
- **โหมดทดสอบออฟไลน์ (Mock Mode)**: เพิ่ม `?mock=1` ท้าย URL (เช่น `http://localhost:8000/?mock=1`) เพื่อจำลองผู้มาเยือนออนไลน์และบอร์ดชุมชนในเครื่องโดยไม่ต้องต่อ Supabase จริง
