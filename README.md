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
| **CORE-01** | Workspace Dashboard | Selesai | Buat kanvas baru (5 starter template + strip mulai cepat), *Live SVG Mini-Preview*, cari/urutkan, gabung via link/token, rename, hapus tunggal/massal, dan salin Share Link. |
| **CORE-02** | Responsive Infinite Canvas | Selesai | Kanvas tak terbatas dengan pan & zoom (`20%–300%`, scroll, pinch 2 jari, Fit-to-Content, Fullscreen), Select/Marquee multi-select, Coret, Stabilo, Smart Auto-Snap Connector berlabel, Eraser, Teks, Sticky Note *resizable*, Undo/Redo, tooltip instan, Avatar Stack, dan auto-save PostgreSQL. |
| **CORE-03** | Smart Document Drop | Selesai (Dasar) | Upload / drag-and-drop PDF, `.txt`, dan `.md` (mode *Materi Kuliah* & *Soal Tugas*) dengan ekstraksi teks per halaman ke `document_chunks`, pratinjau file, serta tombol klip langsung di Karsa AI Agent. |
| **CORE-05** | Actionable Task Card & Karsa AI Agent | Selesai | **Karsa AI Agent** (*Gemini Interactions API `gemini-3.5-flash-lite`*, Structured JSON Output) sadar isi kanvas & tampilan aktif (*Kanvas* / *Board Kanban 3 Kolom*) untuk membuat mindmap berpanah, memecah dokumen/catatan jadi Task Card dengan deadline akurat WIB (`+07:00`) dan *assignee* `@Nama`, plus mode Task Manual & urgensi tenggat. |

### Direncanakan — Final Build Session (7–16 Des 2026)

| Kode | Fitur | Status | Rencana Implementasi |
| :--- | :--- | :--- | :--- |
| **CORE-04** | Karsa AI Smart Input | Tahap Final | Voice Command (Web Speech API STT) & Camera Scan (Tesseract.js OCR) untuk menangkap suara dan foto catatan fisik ke teks mentah. |
| **CORE-06** | Auto-Resource Placement | Tahap Final | Gemini Text Embeddings disimpan pada `document_chunks.embedding` (`JSONB`) + perhitungan Cosine Similarity di server untuk menempelkan kartu referensi + auto-connector otomatis. |
| **CORE-07** | Real-Time Collaboration | Tahap Final | Live cursor berlabel nama dan sinkronisasi teks serta coretan dasar via Socket.io pada Docker VPS. |

---

## Tech Stack & Arsitektur

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Database & ORM:** PostgreSQL standar + Prisma ORM 7 (`@prisma/adapter-pg`, `pg`)
- **AI Engine:** Google Gemini Interactions API (`gemini-3.5-flash-lite`, Structured JSON Output)
- **Document Parsing:** `unpdf` (ekstraksi teks PDF per halaman) + parser teks/markdown
- **Validasi & Ikon:** Zod 4, Lucide React

### Struktur Direktori

```text
app/            # Next.js App Router (halaman, layout, API route handler tipis)
modules/        # Modul domain (auth, workspaces, canvas, documents, tasks, ai)
  <domain>/
    *.schema.ts       # Skema Zod & tipe DTO
    *.repository.ts   # Query Prisma ORM
    *.service.ts      # Logika bisnis & otorisasi
    components/       # Komponen UI khusus domain
    hooks/            # Client hooks khusus domain
components/     # Komponen UI reusable & landing page
lib/            # Utilitas inti (prisma, env, auth-session, storage, document-parser, ai/gemini)
prisma/         # Skema database (schema.prisma) & riwayat migrasi SQL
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
| `npm run dev` | Menjalankan server pengembangan lokal (`http://localhost:3000`) |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run db:migrate` | Menjalankan migrasi Prisma pada database lokal |
| `npm run db:deploy` | Menerapkan migrasi Prisma untuk lingkungan produksi / Docker VPS |
| `npm run db:generate` | Menghasilkan ulang Prisma Client (`generated/prisma`) |
| `npm run db:studio` | Membuka Prisma Studio untuk inspeksi data secara visual |

Panduan lengkap perintah Prisma & catatan deployment Docker VPS tersedia di [`PRISMA_COMMANDS.md`](./PRISMA_COMMANDS.md).

---

## Transparansi Pihak Ketiga & Penggunaan AI (STACK 2026)

Sesuai ketentuan keterbukaan kompetisi STACK 2026 GDGoC ITB:

1. **Library Open-Source:** Next.js, React, Tailwind CSS, Prisma ORM, `pg`, `zod`, `unpdf`, dan `lucide-react` digunakan sebagaimana tercantum pada [`package.json`](./package.json).
2. **Layanan AI dalam Aplikasi:** SpaceKarsa menggunakan Google Gemini API (`v1beta/interactions`) untuk mengubah input teks maupun teks hasil ekstraksi dokumen menjadi *Actionable Task Card* terstruktur dalam format JSON.
3. **Peran AI Coding Assistant:** Selama pengembangan prototipe, tim memanfaatkan AI coding assistant untuk membantu scaffolding arsitektur kode, penulisan skema validasi, refactoring komponen UI, dan debugging. Seluruh keputusan arsitektur, pengujian fungsional, dan integrasi sistem direview dan diverifikasi oleh tim.
