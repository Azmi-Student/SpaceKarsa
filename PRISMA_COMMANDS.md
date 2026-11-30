# Panduan & Daftar Perintah Prisma ORM (SpaceKarsa)

Referensi cepat perintah **Prisma ORM 7 + PostgreSQL Standar (`JSONB`)** untuk development lokal maupun deployment via Docker VPS pada project SpaceKarsa.

---

## 1. Instalasi Awal

```bash
# Runtime dependencies
npm install @prisma/client @prisma/adapter-pg pg dotenv zod

# Dev dependencies
npm install -D prisma @types/pg tsx
```

---

## 2. Konfigurasi `.env`

Pastikan file `.env` (jangan di-commit ke Git) memiliki `DATABASE_URL`:

```env
# PostgreSQL lokal
DATABASE_URL="postgresql://postgres:password@localhost:5432/spacekarsa"

# Contoh jika pakai service "db" di Docker Compose VPS
# DATABASE_URL="postgresql://postgres:password@db:5432/spacekarsa"
```

---

## 3. Script di `package.json`

Shortcut yang sudah tersedia di `package.json`:

```json
{
  "scripts": {
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:push": "prisma db push",
    "db:studio": "prisma studio",
    "db:reset": "prisma migrate reset",
    "db:validate": "prisma validate"
  }
}
```

---

## 4. Daftar Lengkap Perintah Prisma CLI

| Perintah (`npx`) | Shortcut `npm` | Fungsi | Kapan Dipakai |
| :--- | :--- | :--- | :--- |
| `npx prisma generate` | `npm run db:generate` | Generate Prisma Client TypeScript ke `generated/prisma/` berdasarkan `prisma/schema.prisma`. | **Setiap kali mengubah `schema.prisma`** dan saat tahap `docker build`. |
| `npx prisma migrate dev --name nama_migrasi` | `npm run db:migrate` | Membuat file migrasi SQL baru di `prisma/migrations/` dan menerapkannya ke DB lokal (di Prisma 7, lanjutkan dengan `npm run db:generate`). | **Development lokal** setiap menambah/mengubah model di `schema.prisma`. |
| `npx prisma migrate deploy` | `npm run db:deploy` | Menjalankan seluruh file migrasi SQL yang belum dieksekusi (tanpa prompt interaktif, tanpa membuat migrasi baru). | **Production / Docker VPS** saat container start. |
| `npx prisma db push` | `npm run db:push` | Langsung sinkronkan `schema.prisma` ke DB lokal tanpa membuat file migrasi. | Prototyping super cepat saat skema masih eksperimental. |
| `npx prisma studio` | `npm run db:studio` | Membuka GUI browser untuk melihat, menambah, mengedit, dan menghapus data di PostgreSQL. | Pengelolaan data operasional selama MVP (pengganti panel Admin). |
| `npx prisma migrate reset` | `npm run db:reset` | Drop & recreate database lokal lalu jalankan ulang semua migrasi dari awal (**menghapus data lokal!**). | Saat ingin reset DB lokal ke kondisi bersih. |
| `npx prisma validate` | `npm run db:validate` | Memvalidasi sintaks dan relasi di `prisma/schema.prisma`. | Cek cepat validitas skema sebelum migrasi. |
| `npx prisma format` | — | Merapikan format file `prisma/schema.prisma`. | Setelah mengedit `schema.prisma`. |

---

## 5. Alur Kerja Harian

### A. Mengubah Skema di Lokal
1. Edit model di `prisma/schema.prisma`
2. Buat & jalankan migrasi, lalu generate Prisma Client:
   ```bash
   npx prisma migrate dev --name nama_perubahan
   npm run db:generate
   ```
3. Cek hasilnya lewat Prisma Studio:
   ```bash
   npm run db:studio
   ```
4. **Commit folder `prisma/migrations/` ke Git** supaya anggota tim lain dan Docker VPS mendapat migrasi yang sama.

### B. Deployment di Docker VPS (Sesuai PRD v1.2)
- Gunakan base image **`node:20-slim`** (bukan `alpine`) untuk container Next.js agar kompatibel dengan OpenSSL/Prisma.
- Gunakan image **`postgres:16-alpine`** untuk service PostgreSQL standar.
- Jalankan `npx prisma generate` pada tahap `Dockerfile` build, lalu `npx prisma migrate deploy` saat container start:

```bash
# Di Dockerfile (build stage)
npx prisma generate && npm run build

# Saat container start di VPS
npx prisma migrate deploy && npm run start
```

---

## 6. Contoh Pemakaian Prisma Client di Next.js

Selalu import singleton `prisma` dari `@/lib/prisma` di dalam `modules/<domain>/*.repository.ts`:

```ts
import { prisma } from "@/lib/prisma";

// 1. Ambil semua task card pada workspace tertentu
const cards = await prisma.taskCard.findMany({
  where: { workspaceId },
  orderBy: { createdAt: "desc" },
});

// 2. Buat task card baru
const newCard = await prisma.taskCard.create({
  data: {
    workspaceId,
    title: "Kerjakan Latihan Basis Data",
    courseTag: "Basis Data",
    subtasks: [{ id: "1", text: "Buat ERD", done: false }],
    sourceType: "voice",
  },
});

// 3. Ambil DocumentChunk milik workspace aktif untuk Cosine Similarity di TypeScript (CORE-06)
const chunks = await prisma.documentChunk.findMany({
  where: {
    document: { workspaceId },
  },
  select: {
    id: true,
    pageNumber: true,
    contentText: true,
    embedding: true,
    document: {
      select: { fileName: true },
    },
  },
});
```
