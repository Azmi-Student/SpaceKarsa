# SpaceKarsa — Infinite AI Study Canvas

> **Platform Kanvas Belajar Kolaboratif Berbasis AI untuk Mahasiswa**  
> STACK 2026 GDGoC ITB — Case 1: *Smarter Campus and Learning*

**Tim:** polindra goes to itb  
**Anggota:** Muhamad Azmi Agil (Leader), Bintang Julian Hidayat, Romi Setiawan

---

## Ringkasan Produk

**SpaceKarsa** menyatukan kebebasan papan tulis digital (*infinite study canvas*) dengan manajemen tugas terstruktur (*Actionable Task Card*) dan indeksasi dokumen kuliah dalam satu ruang kerja. Mahasiswa dapat meletakkan materi PDF/teks, menggambar coretan bebas, menulis catatan, lalu menghasilkan kartu tugas beserta checklist sub-task secara otomatis menggunakan Karsa AI.

Dokumen spesifikasi lengkap tersedia di [`PRD.md`](./PRD.md) (MVP v1.2) dan pelacakan progres detail di [`PROGRESS.md`](./PROGRESS.md).

---

## Status Fitur

### Selesai — Semifinal Early Prototype (30 Nov 2026)

| Kode | Fitur | Status | Ringkasan Implementasi |
| :--- | :--- | :--- | :--- |
| **AUTH-01** | Google OAuth 2.0 | Selesai | Login 1-klik akun Google (OAuth 2.0 Authorization Code + PKCE + CSRF state) yang otomatis menarik nama, email, dan foto profil Google. |
| **AUTH-02** | Guest / Demo Mode | Selesai | Masuk instan 1-klik dengan auto-seed kanvas demo siap pakai (*Demo SpaceKarsa — Cloud Computing*), plus autentikasi Email & Password. |
| **AUTH-03** | Session & Link Redirect | Selesai | Sesi HTTP-only cookie bertanda tangan HMAC-SHA256 + redirect otomatis ke kanvas tujuan setelah login lewat Share Link (`/join/[token]`). |
| **CORE-01** | Workspace Dashboard | Selesai | Antarmuka **Bilingual (`EN` default · `ID` switchable)**, 9 template kuliah dengan mini-preview SVG (empty state ringkas 4 kartu + *All templates* & strip *Quick-start* dengan *soft fade*), *Live SVG Mini-Preview* kanvas, *auto-fetch* tanpa refresh, sidebar `Recently opened`, cari/urutkan, gabung via link/token, rename, hapus tunggal/massal, dan kontrol bagikan ala Figma/Drive. |
| **CORE-02** | Responsive Infinite Canvas | Selesai | Kanvas tak terbatas dengan 3 pola kertas kuliah (*Kotak*, *Garis Buku*, *Polos*), pan 2D trackpad & zoom (`20%–300%`, cubit 2 jari / `Ctrl+Scroll`), Select/Marquee, Coret, Stabilo 3 ketebalan, Penghapus (`Semua` / `Coretan Saja` + hapus massal), **27 gaya Panah auto-snap berlabel**, Teks berformat, 3 model Sticky Note (*Klasik*, *Kartu*, *Pil*) + Color Picker bebas, paste clipboard (`Ctrl+V`), ekspor **PNG 2x / PDF / Markdown**, dan mode *Read-Only* (`Viewer`). |
| **CORE-03** | Smart Document Drop | Selesai (Dasar) | Upload / drag-and-drop / paste PDF, `.txt`, dan `.md` (mode *Materi Kuliah* & *Soal Tugas*) dengan ekstraksi teks per halaman ke `document_chunks`, pratinjau file, serta tombol klip langsung di Karsa AI. |
| **CORE-05** | Actionable Task Card & Karsa AI | Selesai | **Karsa AI** (*Gemini Interactions API `gemini-3.5-flash-lite`*, Structured JSON Output) sadar isi kanvas & tampilan aktif (*Kanvas* / *Board Kanban 3 Kolom*) untuk membuat mindmap berpanah, merangkum kanvas, dan memecah dokumen/catatan jadi Task Card berdeadline WIB (`+07:00`) + *assignee* `@Nama`; dilengkapi **Board Kanban penuh** (4 Template Board, quick-add per kolom, edit/assign inline, cari/filter/sortir, & menu klik kanan kustom). |
| **CORE-07** | Real-Time Collaboration (Socket.io) | Selesai (Lokal) | Live cursor berlabel nama, *online presence* Avatar Stack, **live drag kartu & live stroke Pena/Stabilo (~30fps)**, sinkronisasi elemen/Kanban/AI tanpa refresh, auto-resync saat rekoneksi, serta kontrol akses `Editor` vs `Hanya Lihat` + undang email & reset Share Link. |

### Direncanakan — Final Build Session (7–16 Des 2026)

| Kode | Fitur | Status | Rencana Implementasi |
| :--- | :--- | :--- | :--- |
| **CORE-04** | Karsa AI Smart Input | Tahap Final | Voice Command (Web Speech API STT) & Camera Scan (Tesseract.js OCR) untuk menangkap suara dan foto catatan fisik ke teks mentah. |
| **CORE-06** | Auto-Resource Placement | Tahap Final | Gemini Text Embeddings disimpan pada `document_chunks.embedding` (`JSONB`) + perhitungan Cosine Similarity di server untuk menempelkan kartu referensi + auto-connector otomatis. |
| **CORE-07** | Deployment Docker VPS | Tahap Final | Paket Docker & Docker Compose (`Next.js + Socket.io + PostgreSQL + prisma migrate deploy`) untuk deployment stabil di VPS. |

---

## Tech Stack & Arsitektur

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Database & ORM:** PostgreSQL standar + Prisma ORM 7 (`@prisma/adapter-pg`, `pg`)
- **Real-Time Engine:** Socket.io (`server/realtime.ts` + `socket.io-client`) dengan otorisasi token HMAC-SHA256
- **AI Engine:** Google Gemini Interactions API (`gemini-3.5-flash-lite`, Structured JSON Output)
- **Document Parsing:** `unpdf` (ekstraksi teks PDF per halaman) + parser teks/markdown
- **Validasi & Ikon:** Zod 4, Lucide React

### Struktur Direktori

```text
app/            # Next.js App Router (halaman, layout, API route handler tipis)
modules/        # Modul domain (auth, workspaces, canvas, documents, tasks, ai, realtime)
  <domain>/
    *.schema.ts       # Skema Zod & tipe DTO
    *.repository.ts   # Query Prisma ORM
    *.service.ts      # Logika bisnis & otorisasi
    components/       # Komponen UI khusus domain
    hooks/            # Client hooks khusus domain
components/     # Komponen UI reusable & landing page
lib/            # Utilitas inti (prisma, env, i18n, auth-session, realtime-token, storage, document-parser, ai/gemini)
server/         # Server Socket.io real-time (realtime.ts)
scripts/        # Launcher single-command dev (dev.mjs: Next.js + Socket.io)
prisma/         # Skema database (schema.prisma) & migrasi SQL
```

---

## Cara Menjalankan Secara Lokal

### Prasyarat

- **Node.js** v20 atau lebih baru
- **PostgreSQL** v16 atau lebih baru
- **Gemini API Key** (untuk fitur generate Task Card Karsa AI)

### Langkah Instalasi

1. **Install dependensi**

   ```bash
   npm install
   ```

2. **Konfigurasi environment**

   Salin `.env.example` menjadi `.env`:

   ```bash
   cp .env.example .env
   ```

   Isi variabel penting di `.env`:

   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/karsaspace"
   AUTH_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
   GEMINI_API_KEY="api-key-gemini-anda"
   GEMINI_MODEL="gemini-3.5-flash-lite"
   UPLOAD_DIR="storage/uploads"
   ```

3. **Jalankan migrasi database & generate Prisma Client**

   ```bash
   npm run db:migrate
   npm run db:generate
   ```

4. **Jalankan development server**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser. Klik **Coba Demo** untuk langsung mencoba alur SpaceKarsa tanpa registrasi.

---

## Perintah Berguna

| Perintah | Keterangan |
| :--- | :--- |
| `npm run dev` | Menjalankan Next.js (`http://localhost:3000`) & server Socket.io (`http://localhost:3001`) sekaligus |
| `npm run dev:web` | Menjalankan Next.js saja tanpa server real-time |
| `npm run dev:realtime` | Menjalankan server Socket.io real-time secara terpisah |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan hasil build produksi Next.js |
| `npm run start:realtime` | Menjalankan server Socket.io untuk lingkungan produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run db:migrate` | Menjalankan migrasi Prisma pada database lokal |
| `npm run db:deploy` | Menerapkan migrasi Prisma untuk lingkungan produksi / Docker VPS |
| `npm run db:generate` | Menghasilkan ulang Prisma Client (`generated/prisma`) |
| `npm run db:studio` | Membuka Prisma Studio untuk inspeksi data secara visual |

Panduan lengkap perintah Prisma & catatan deployment Docker VPS tersedia di [`PRISMA_COMMANDS.md`](./PRISMA_COMMANDS.md).

---

## Transparansi Pihak Ketiga & Penggunaan AI (STACK 2026)

Sesuai ketentuan keterbukaan kompetisi STACK 2026 GDGoC ITB:

1. **Library Open-Source:** Next.js, React, Tailwind CSS, Prisma ORM, `pg`, `socket.io`, `socket.io-client`, `zod`, `unpdf`, dan `lucide-react` digunakan sebagaimana tercantum pada [`package.json`](./package.json).
2. **Layanan AI dalam Aplikasi:** SpaceKarsa menggunakan Google Gemini API (`v1beta/interactions`) untuk mengubah input teks maupun teks hasil ekstraksi dokumen menjadi *Actionable Task Card* terstruktur dalam format JSON.
3. **Peran AI Coding Assistant:** Selama pengembangan prototipe, tim memanfaatkan AI coding assistant untuk membantu scaffolding arsitektur kode, penulisan skema validasi, refactoring komponen UI, dan debugging. Seluruh keputusan arsitektur, pengujian fungsional, dan integrasi sistem direview dan diverifikasi oleh tim.
