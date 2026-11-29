# SpaceKarsa — Progress & Roadmap Tracker

> **Proyek:** SpaceKarsa: Infinite AI Study Canvas  
> **Kompetisi:** STACK 2026 GDGoC ITB — Case 1: *Smarter Campus and Learning*  
> **Tim:** polindra goes to itb (Muhamad Azmi Agil, Bintang Julian Hidayat, Romi Setiawan)  
> **Pembaruan Terakhir:** 29 November 2026  
> **Acuan Spesifikasi:** [`PRD.md`](./PRD.md) (MVP v1.2)

---

## Ringkasan Status Fitur (PRD v1.2)

| Kode | Fitur | Target Milestone | Status | Progres |
| :--- | :--- | :--- | :--- | :--- |
| **AUTH-01** | Google OAuth 2.0 Login (+ Email/Password) | Semifinal (30 Nov) | Selesai | 100% |
| **AUTH-02** | Guest / Demo Mode | Semifinal (30 Nov) | Selesai | 100% |
| **AUTH-03** | Session & Share Link Redirect (`/join/[token]`) | Semifinal (30 Nov) | Selesai | 100% |
| **CORE-01** | Workspace Dashboard | Semifinal (30 Nov) | Selesai | 100% |
| **CORE-02** | Responsive Infinite Canvas | Semifinal (30 Nov) | Selesai | 100% |
| **CORE-03** | Smart Document Drop (Dual Mode) | Semifinal → Final | Tahap Dasar Selesai | 75% |
| **CORE-04** | Karsa AI Smart Input (Voice STT & Camera OCR) | Final (7–16 Des) | Belum Dimulai | 0% |
| **CORE-05** | Actionable Task Card (Gemini Structured Output) | Semifinal (30 Nov) | Selesai | 100% |
| **CORE-06** | Auto-Resource Placement (Embeddings + Cosine Similarity) | Final (7–16 Des) | Belum Dimulai | 0% |
| **CORE-07** | Real-Time Collaboration (Socket.io + Docker VPS) | Semifinal → Final | Socket.io Aktif (Docker VPS di Final) | 75% |

---

## 1. Sudah Selesai — Semifinal Early Prototype (Target 30 Nov 2026)

### Autentikasi & Manajemen Sesi (`modules/auth/`, `app/api/auth/`)
- [x] **AUTH-01 — Google OAuth 2.0:** Alur Authorization Code + PKCE + CSRF state yang menarik nama, email, dan avatar Google otomatis.
- [x] **Email & Password Auth:** Halaman daftar (`/register`) dan masuk (`/login`) dengan hash kata sandi aman serta layout responsif desktop & mobile.
- [x] **AUTH-02 — Guest / Demo Mode:** Masuk 1 klik tanpa registrasi; otomatis menyemai 1 kanvas contoh siap pakai (*Demo SpaceKarsa — Cloud Computing*) lengkap dengan sticky note, panah berlabel, dan Task Card, disertai banner pengingat di Dashboard.
- [x] **AUTH-03 — Session & Link Redirect:** Cookie sesi HTTP-only bertanda tangan HMAC-SHA256, redirect otomatis ke kanvas tujuan setelah login melalui `/join/[token]`, dan isolasi cache sesi antar akun saat berpindah pengguna.

### Workspace Dashboard (`modules/workspaces/`, `app/dashboard/`)
- [x] **CRUD Workspace:** Buat papan baru, ubah nama (*inline* maupun dari kartu), hapus tunggal, dan salin *Share Link*.
- [x] **Live SVG Mini-Preview:** Tiap kartu workspace menampilkan pratinjau vektor nyata dari elemen kanvas & kartu tugas yang ada di dalamnya.
- [x] **5 Template Belajar + Strip Mulai Cepat:** *Kanvas Kosong*, *Tugas Kelompok*, *Catatan Kuliah (Cornell Visual)*, *Mindmap Konsep*, dan *Persiapan UTS/UAS*, lengkap dengan penomoran otomatis untuk judul kembar `(2)`, `(3)`.
- [x] **Navigasi & Manajemen Massal:** Pencarian, sortir (*Terbaru*, *Nama A–Z*, *Terlama*), modal *Gabung* via link/token kolaborasi, mode *Pilih* + hapus massal dengan popup konfirmasi terpusat.

### Responsive Infinite Canvas (`modules/canvas/`, `app/workspace/[id]/`)
- [x] **Pan & Zoom Halus (`20%–300%`):** Tombol `-` / `100%` / `+` (snap kelipatan `20%` & status `disabled` di batas), scroll mouse/trackpad mengarah ke kursor, pintasan `Ctrl++`/`Ctrl+-`/`Ctrl+0` (termasuk Numpad), *pinch* 2 jari layar sentuh (termasuk di atas kartu), *Fit-to-Content* (`F`), dan *Fullscreen*.
- [x] **Alat Kanvas Lengkap:**
  - *Select & Marquee* (`V`) untuk blok banyak objek, *multi-drag*, **Rapikan otomatis (grid)**, `Ctrl+A`, `Ctrl+C`/`Ctrl+V`, `Ctrl+D`, geser presisi panah keyboard (`↑↓←→`), dan hapus massal.
  - *Pan* (`H` / tahan `Space`), *Coret/Pen* (`P`), *Stabilo/Highlighter* (`M`), *Eraser* (`E`) — seluruh alat warna mendukung **5 warna preset + Color Picker bebas semua warna**.
  - *Smart Auto-Snap Connector* (`C`) dengan panah menempel ke sisi kartu, ujung bisa diseret ulang, warna bebas & label panah dapat diedit *inline*.
  - *Teks* (`T`) dengan lebar otomatis, warna teks & latar bebas, format **B / I / U** serta perataan (**Kiri / Tengah / Kanan**), dan *Sticky Note* (`S`) *resizable* dengan warna bebas + kontras teks otomatis.
- [x] **2-Layer HTML5 Canvas:** Layer panah berada di belakang kartu agar tidak menimpa teks kartu, sedangkan layer Pen/Stabilo berada di atas kartu agar bisa mencoret/menyorot langsung di atas catatan.
- [x] **Produktivitas & Ekspor Kanvas:** *Undo/Redo*, **Context Menu klik kanan khusus kanvas** (*Tanya AI* pada teks terblok, *Salin Teks*, *Sorot pakai Stabilo*, *Salin/Tempel di sini*, *Duplikat*, *Bawa ke Depan*, *Ekspor PNG*), **Ekspor Kanvas ke PNG (2x Retina)**, **Toggle Grid Titik/Polos**, tombol **Task Card Manual** tersendiri di toolbar kiri, **custom tooltip instan**, sisipkan template di kanvas, blok catatan → 1 klik **Jadikan Task AI**, rename judul *inline*, **Avatar Stack** + popover daftar anggota, popover pintasan keyboard (`?`), `spellCheck={false}`, dan *auto-save* ke PostgreSQL.

### Smart Document Drop — Tahap Dasar (`modules/documents/`)
- [x] **Unggah & Drag-and-Drop:** Mendukung file `.pdf`, `.txt`, dan `.md` dengan pemilihan klasifikasi (*Soal Tugas* / *Materi Kuliah*).
- [x] **Ekstraksi & Persistensi:** Ekstraksi teks per halaman (menggunakan `unpdf` untuk PDF) yang disimpan ke tabel `documents` dan `document_chunks`.
- [x] **Document Card di Kanvas:** Menampilkan metadata file, tombol **Buka** (pratinjau file), dan tombol 1 klik **Buat Task**.

### Actionable Task Card — Karsa AI (`modules/tasks/`, `lib/ai/gemini.ts`)
- [x] **Generasi AI Terstruktur:** Integrasi Gemini Interactions API (`gemini-3.5-flash-lite`) dengan *Structured JSON Output* + validasi Zod.
- [x] **Multi-Sumber Input:** Mendukung teks bebas, isi dokumen terunggah (hingga 10.000 karakter), maupun Sticky Note/Teks yang diblok di kanvas.
- [x] **Akurasi Deadline WIB (`+07:00`):** Mengurai keterangan waktu relatif (misal *"besok jam 23.59"*) secara akurat sesuai zona waktu `Asia/Jakarta`.
- [x] **Manajemen Task Interaktif:** Mode *Buat Manual*, progres checklist otomatis, edit judul/mata kuliah/deadline/teks sub-task secara *inline*, tambah/hapus sub-task, serta penugasan anggota tim (`@Nama`) per sub-task.

---

## 2. Belum Selesai — Target Final Build Session (7–16 Des 2026)

### CORE-03 — Lanjutan Smart Document Drop
- [ ] Generate vektor *embedding* otomatis per *chunk* saat dokumen materi diunggah (`document_chunks.embedding`).
- [ ] Dukungan drop file gambar (JPG/PNG) langsung ke kanvas (terhubung dengan pipeline OCR `CORE-04`).

### CORE-04 — Karsa AI Smart Input (ML Layer)
- [ ] **Voice Command (STT):** Rekam perintah suara mahasiswa di browser (*Web Speech API*) untuk diubah menjadi teks mentah sebelum dikirim ke Karsa AI.
- [ ] **Camera Scan (OCR):** Ambil foto papan tulis/buku catatan fisik (optimal di kamera browser mobile) dan ekstrak teks memakai `Tesseract.js`.

### CORE-06 — Auto-Resource Placement (RAG / Semantic Matching)
- [ ] Hitung vektor embedding dari topik *Actionable Task Card* menggunakan Gemini Embeddings API.
- [ ] Ambil `document_chunks` khusus pada `workspace_id` aktif via Prisma ORM lalu hitung *Cosine Similarity* di server TypeScript untuk memilih halaman materi paling relevan (terbatas pada dokumen workspace agar bebas halusinasi).
- [ ] Munculkan **Reference Card** di sebelah Task Card lengkap dengan ringkasan singkat, nama dokumen, nomor halaman relevan, serta **panah penghubung otomatis (*auto-connector*)**.

### CORE-07 — Real-Time Collaboration & Deployment VPS
- [x] Integrasi server WebSocket **Socket.io** (`server/realtime.ts`, `modules/realtime/`, `app/api/workspaces/[id]/realtime-token/`) untuk *live cursor tracking* berlabel nama akun pengguna & indikator *online presence* di Avatar Stack.
- [x] Sinkronisasi *real-time* pembaruan Sticky Note, Teks, Coretan, Panah, Dokumen, Task Card, Board Kanban, dan hasil Karsa AI Agent antar kolaborator dalam satu workspace tanpa refresh (dijalankan otomatis bersama Next.js lewat 1 perintah `npm run dev`).
- [ ] Konfigurasi **Docker & Docker Compose** (`node:20-slim` + `postgres:16-alpine` + Socket.io container + `prisma migrate deploy`) untuk deployment stabil di VPS.

---

## 3. Peningkatan Tambahan yang Sudah Diterapkan

- [x] **Upgrade `CORE-05` menjadi Canvas-Native AI Agent (`modules/ai/`, `app/api/workspaces/[id]/ai/agent/`):** Panel mengambang **Karsa AI Agent** di sisi kanan yang sadar isi papan (Sticky Note, Teks, Task Card, Dokumen, dan daftar anggota) serta tampilan aktif (`Kanvas` vs `Board`), dilengkapi tombol klip (**Paperclip**) untuk unggah file PDF/teks langsung dari kotak chat (otomatis terpasang sebagai *Fokus Dokumen*), mampu mengobrol multi-turn sekaligus langsung mengeksekusi aksi nyata (membuat Mindmap / papan terstruktur lengkap Sticky Note + panah penghubung berlabel, mengisi kolom Kanban Task Card + deadline WIB + pembagian `@Nama` anggota, merangkum isi kanvas, serta tombol 1-klik *Lihat di Kanvas* dan *Tempel ke Kanvas*).
- [x] **Tampilan Toggle `Kanvas | Board` (Kanban 3 Kolom) + Avatar Stack & Indikator Urgensi Deadline (`modules/tasks/components/TaskBoardView.tsx`, `TaskCardNode.tsx`):** Sinkronisasi langsung antara tampilan *Infinite Canvas* dan papan *To Do / Proses / Selesai* (drag-and-drop antar kolom, filter mata kuliah, fokus balik ke posisi kartu di kanvas, dropdown status *inline* di kartu, dan warna urgensi tenggat waktu *Terlewat / < 24 jam / Selesai*) tanpa perubahan skema database.

---

## 4. Verifikasi Kualitas & Kesiapan Demo

- [x] **TypeScript Check:** `npx tsc --noEmit` — lulus (`0` error).
- [x] **Linting:** `npm run lint` — lulus (`0` error, `0` warning).
- [x] **Production Build:** `npm run build` — lulus penuh (`18/18` halaman & API route Next.js 16 Turbopack terkompilasi bersih).
- [x] **Audit Arsitektur `AGENTS.md`:** Seluruh 86 file TS/TSX lulus cek batas layer Clean Architecture, DRY, keamanan env/authz, dan aturan UI (`min-h-dvh`).
- [x] **End-to-End QA:** Seluruh alur utama (*Landing → Auth → Dashboard → Infinite Canvas & Board Kanban → Document Upload → Karsa AI Agent & Task Card → Share Link*) terverifikasi di desktop (`1280×720`) dan mobile (`390×844`).
- [x] **Dokumentasi & Video Demo:** [`README.md`](./README.md), [`PRD.md`](./PRD.md), dan [`PROGRESS.md`](./PROGRESS.md) sudah sinkron penuh, dan video demo Full HD tersedia di `demo-spacekarsa.mp4` *(pastikan tidak ikut di-commit ke Git jika tidak ingin menyimpan file video biner di repositori)*.
