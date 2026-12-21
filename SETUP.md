# my-pay — ຈົດລາຍຮັບ-ລາຍຈ່າຍ

Next.js (static export) + Supabase (ฐานข้อมูล / ล็อกอิน) + Firebase Hosting (ขึ้นเว็บ)

- ผู้ใช้แต่ละคนเห็นเฉพาะข้อมูลของตัวเอง (บังคับด้วย Row Level Security ในฐานข้อมูล ไม่ใช่แค่ซ่อนในหน้าเว็บ)
- ไม่เก็บรูปสลิป (ประหยัดพื้นที่) บันทึกแค่วิธีจ่าย: เงินสด / โอน
- ไม่มีหน้าสมัครสมาชิก: แอดมินเป็นคนเพิ่มผู้ใช้ใน Supabase

---

## 1. ตั้งค่า Supabase (ครั้งเดียว)

1. สร้างโปรเจกต์ที่ <https://supabase.com>
2. **SQL Editor** → New query → วางเนื้อหาทั้งหมดของ `supabase/schema.sql` → **Run**
   (สร้างตาราง, RLS, trigger สร้างโปรไฟล์และหมวดเริ่มต้นให้ผู้ใช้ใหม่)
3. **Authentication → Sign In / Providers → Email**
   - ปิด **Allow new users to sign up** (กันคนนอกสมัครเอง)
   - ปิด **Confirm email** ได้ (เพราะอีเมลเป็นแบบสมมติ)
4. **Project Settings → API** คัดลอก `Project URL` และ `anon public` key

## 2. เพิ่มผู้ใช้ (แอดมินทำเอง)

ผู้ใช้ล็อกอินด้วย **ชื่อผู้ใช้ + รหัสผ่าน** โดยระบบแปลงชื่อเป็นอีเมล `<ชื่อผู้ใช้>@mypay.local`
ชื่อผู้ใช้ใช้ได้เฉพาะ ตัวอักษรอังกฤษพิมพ์เล็ก, ตัวเลข และ `. - _` (2–40 ตัว)

**Authentication → Users → Add user → Create new user**

| ช่อง | ตัวอย่าง |
|---|---|
| Email | `namsom@mypay.local` (ชื่อผู้ใช้ภาษาอังกฤษพิมพ์เล็ก) |
| Password | รหัสผ่านที่จะให้ผู้ใช้ |
| Auto Confirm User | ✅ ติ๊ก |

ผู้ใช้ล็อกอินโดยพิมพ์ `namsom` ได้เลย (ตัวพิมพ์ใหญ่/เล็กไม่มีผล)
บัญชีเก่าที่สร้างด้วยเบอร์โทร (`02012345678@mypay.local`) ยังล็อกอินด้วยเบอร์ได้เหมือนเดิม
ชื่อที่แสดง ผู้ใช้ตั้งเองได้ในหน้า **ຕັ້ງຄ່າ**

- **ลืมรหัสผ่าน**: Users → เลือกผู้ใช้ → ตั้งรหัสใหม่
- **ลบผู้ใช้**: Users → Delete user → ข้อมูลรายการจะถูกลบตาม (cascade)

## 3. รันบนเครื่อง

```bash
cp .env.local.example .env.local   # แล้วใส่ URL + anon key
npm install
npm run dev                        # http://localhost:3000
```

> ⚠️ ใส่เฉพาะ **anon** key เท่านั้น ห้ามใส่ `service_role` key ในแอปนี้ เพราะทุกค่า `NEXT_PUBLIC_*` จะถูกส่งไปที่เบราว์เซอร์

## 4. ขึ้นเว็บด้วย Firebase Hosting

1. สร้างโปรเจกต์ที่ <https://console.firebase.google.com> (Hosting ใช้แพ็กเกจฟรี Spark ได้)
2. แก้ `.firebaserc` ใส่ project id ของคุณแทน `YOUR-FIREBASE-PROJECT-ID`
3. Build และ deploy:

```bash
npm run build                 # ได้โฟลเดอร์ out/
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

4. นำ URL ที่ได้ (เช่น `https://<project>.web.app`) ไปใส่ใน Supabase
   **Authentication → URL Configuration → Site URL**

ทุกครั้งที่แก้โค้ด: `npm run build` แล้ว `npx firebase-tools deploy --only hosting`

## โครงสร้าง

| ไฟล์ | หน้าที่ |
|---|---|
| `supabase/schema.sql` | ตาราง, RLS, Storage policy, trigger |
| `lib/supabase.ts` | Supabase client + แปลงชื่อผู้ใช้เป็นอีเมล |
| `components/AuthProvider.tsx` | session, โปรไฟล์, หมวดหมู่, สีธีม |
| `app/login` | เข้าสู่ระบบ |
| `app/(app)/page.tsx` | ภาพรวม (วัน/สัปดาห์/เดือน) |
| `app/(app)/add` | เพิ่มรายการ |
| `app/(app)/list` | รายการทั้งหมด (มือถือ = การ์ด, คอม = ตาราง) |
| `components/TxSheet.tsx` | หน้าต่างรายละเอียด/แก้ไข/ลบ (เปิดจากหน้ารายการและภาพรวม) |
| `app/(app)/report` | รายงานรายเดือน, ส่งออก CSV (เปิดใน Excel), พิมพ์ PDF |
| `app/(app)/settings` | ชื่อ, งบ, สีแอป, หมวดหมู่, การแจ้งเตือน, ออกจากระบบ |

## 5. กันไม่ให้ Supabase หยุดเอง (แพ็กเกจฟรีหยุดเมื่อไม่มีการใช้งาน 7 วัน)

GitHub Actions (`.github/workflows/keep-alive.yml`) จะทำงานเองทุก 3 วัน:
เรียกฐานข้อมูล 1 ครั้ง แล้ว commit ไฟล์ `.github/keep-alive.txt` (ให้ repo มีความเคลื่อนไหว ไม่ให้ GitHub ปิดงานตั้งเวลาหลัง 60 วัน)

ตั้งค่าครั้งเดียว:
1. Supabase → SQL Editor → รัน `supabase/keep-alive.sql`
2. GitHub → repo → Settings → Secrets and variables → Actions → New repository secret
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_ANON_KEY` = anon / publishable key (ห้ามใช้ service_role)
3. GitHub → Settings → Actions → General → Workflow permissions → **Read and write permissions** → Save
4. ทดสอบ: Actions → keep-alive → Run workflow → ต้องขึ้นเครื่องหมายถูกสีเขียว

> เนื่องจากบอท push ไฟล์ทุก 3 วัน ก่อนแก้โค้ดในเครื่องให้รัน `git pull` ก่อนเสมอ
