# SpaceKarsa — Progress & Roadmap Tracker

> **Proyek:** SpaceKarsa: Infinite AI Study Canvas  
> **Kompetisi:** STACK 2026 GDGoC ITB — Case 1: *Smarter Campus and Learning*  
> **Tim:** polindra goes to itb (Muhamad Azmi Agil, Bintang Julian Hidayat, Romi Setiawan)  
> **Pembaruan Terakhir:** 30 November 2026  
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
| **CORE-07** | Real-Time Collaboration (Socket.io + Docker VPS) | Semifinal → Final | Socket.io Live Penuh (Docker VPS di Final) | 85% |

---

## 1. Sudah Selesai — Semifinal Early Prototype (Target 30 Nov 2026)

### Autentikasi & Manajemen Sesi (`modules/auth/`, `app/api/auth/`)
- [x] **AUTH-01 — Google OAuth 2.0:** Alur Authorization Code + PKCE + CSRF state yang menarik nama, email, dan avatar Google otomatis.
- [x] **Email & Password Auth:** Halaman daftar (`/register`) dan masuk (`/login`) dengan hash kata sandi aman serta layout responsif desktop & mobile.
- [x] **AUTH-02 — Guest / Demo Mode:** Masuk 1 klik tanpa registrasi; otomatis menyemai 1 kanvas contoh siap pakai (*Demo SpaceKarsa — Cloud Computing*) lengkap dengan sticky note, panah berlabel, dan Task Card, disertai banner pengingat di Dashboard.
- [x] **AUTH-03 — Session & Link Redirect:** Cookie sesi HTTP-only bertanda tangan HMAC-SHA256, redirect otomatis ke kanvas tujuan setelah login melalui `/join/[token]`, dan isolasi cache sesi antar akun saat berpindah pengguna.

### Workspace Dashboard (`modules/workspaces/`, `app/dashboard/`)
- [x] **CRUD Workspace & Auto-Fetch:** Buat papan baru, ubah nama (*inline* maupun dari kartu), hapus tunggal, serta *auto-fetch* otomatis (`GET /api/workspaces`) saat kembali dari kanvas, ganti filter, atau fokus tab kembali sehingga papan bersama selalu segar tanpa refresh.
- [x] **Live SVG Mini-Preview & Sidebar Pintas:** Tiap kartu workspace menampilkan pratinjau vektor nyata berlatar kertas kotak SpaceKarsa; sidebar `sticky` dilengkapi daftar **Terakhir dibuka** dan logo klik-kembali ke Beranda.
- [x] **9 Template Belajar + Galeri Mini-Preview Visual:** *Blank Canvas*, *Group Project*, *Lecture Notes (Cornell)*, *Concept Mindmap*, *Exam Prep (Midterm / Final)*, *System Flowchart*, *Thesis & Research*, *Compare & Pros/Cons*, dan *Weekly Study Plan* — seluruhnya tersedia dalam dua bahasa (`EN` / `ID`) dengan mini-preview SVG otomatis, tampilan empty state ringkas (**4 kartu starter utama + tombol *All templates***), strip galeri horizontal bebas scrollbar dengan *soft edge fade* + pemisah *Your canvases*, serta penomoran otomatis untuk judul kembar `(2)`, `(3)`.
- [x] **Share & Kontrol Akses ala Figma/Drive (`ShareWorkspaceModal`):** Undang kolaborator lewat email terdaftar, atur izin peran per anggota (`Editor` / `Hanya Lihat`), cabut akses atau keluar dari kanvas, toggle akses umum (*Siapa saja dengan link* vs *Dibatasi*), pilih peran default link, **Reset Link** untuk menghanguskan tautan lama, serta kirim cepat ke WhatsApp.
- [x] **Navigasi & Manajemen Massal:** Pencarian, sortir (*Terbaru*, *Nama A–Z*, *Terlama*), modal *Gabung* via link/token kolaborasi, mode *Pilih* + hapus massal dengan popup konfirmasi terpusat.

### Responsive Infinite Canvas (`modules/canvas/`, `app/workspace/[id]/`)
- [x] **Identitas Visual & 3 Pola Kertas Kuliah:** Latar khas SpaceKarsa dengan switcher 1 klik: **Kertas Kotak Kuliah** (*engineering grid* default), **Kertas Garis Buku**, dan **Polos**, lengkap dengan favicon SpaceKarsa & judul tab browser dinamis mengikuti nama kanvas.
- [x] **Pan & Zoom Halus (`20%–300%`):** Geser 2 jari / scroll untuk *pan* 2D segala arah (`Shift+Scroll` horizontal), cubit 2 jari (*pinch-to-zoom*) atau `Ctrl+Scroll` mengarah ke kursor, tombol `-` / `100%` / `+` (snap kelipatan `20%` & status `disabled` di batas), pintasan `Ctrl++`/`Ctrl+-`/`Ctrl+0` (termasuk Numpad), *Fit-to-Content* (`F`), dan *Fullscreen*.
- [x] **Alat Kanvas Lengkap:**
  - *Select & Marquee* (`V`) untuk blok banyak objek, *multi-drag*, **Rapikan otomatis (grid)**, `Ctrl+A`, `Ctrl+C`/`Ctrl+V` (termasuk tempel teks/file eksternal dari clipboard menjadi Sticky Note / dialog unggah dokumen), `Ctrl+D`, geser presisi panah keyboard (`↑↓←→`), dan hapus massal.
  - *Pan* (`H` / tahan `Space`), *Coret/Pen* (`P`), *Stabilo/Highlighter* (`M`, **3 ketebalan**: Tipis/Sedang/Tebal), dan *Penghapus Pintar* (`E`, mode **`Semua`** vs **`Coretan Saja`** + aksi massal **`Hapus Coretan`** & **`Bersihkan Kanvas`** berkonfirmasi 2-klik) — seluruh alat warna mendukung **5 warna preset + Color Picker bebas semua warna**.
  - *Smart Auto-Snap Connector* (`C`) dengan **27 kombinasi gaya panah** (`Lurus | Lengkung | Siku` × `Solid | Putus | Titik` × `→ | ↔ | —`), menempel otomatis ke sisi kartu, ujung bisa diseret ulang, warna bebas & label panah dapat diedit *inline*.
  - *Teks* (`T`) dengan lebar otomatis, warna teks & latar bebas, format **B / I / U** serta perataan (**Kiri / Tengah / Kanan**), dan *Sticky Note* (`S`) *resizable* dengan **3 model fungsional (`Klasik | Kartu | Pil`)** yang bisa dipilih sebelum maupun sesudah menempel, plus warna bebas & kontras teks otomatis.
- [x] **2-Layer HTML5 Canvas & Mode Read-Only (`Viewer`):** Layer panah berada di belakang kartu dan layer Pen/Stabilo di atas kartu; pengguna dengan peran `viewer` tampil dalam mode **Hanya Lihat** yang tetap mendukung pan, zoom, `Kanvas | Board`, dan ekspor sambil mengunci seluruh aksi edit di UI, API, maupun WebSocket.
- [x] **Ekspor Multi-Format & Produktivitas:** Menu **Ekspor Ruang Kerja** (*Gambar Kanvas PNG 2x HD*, *Cetak / Simpan PDF* lengkap visual + daftar tugas & catatan, *Unduh Ringkasan Markdown `.md`*, dan *Salin Markdown*), *Undo/Redo*, **Context Menu klik kanan khusus kanvas**, tombol **Buat Kartu Tugas** manual di toolbar kiri, **custom tooltip instan**, sisipkan 8 template di kanvas (otomatis tertata rapi di sebelah kanan konten & auto-fokus kamera), blok catatan → 1 klik **Jadikan Task AI**, rename judul *inline*, **Avatar Stack** (sinkron live saat anggota baru bergabung), popover pintasan keyboard (`?`), optimasi mobile (`360px`+), dan *auto-save* ke PostgreSQL.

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
- [x] Integrasi server WebSocket **Socket.io** (`server/realtime.ts`, `modules/realtime/`, `app/api/workspaces/[id]/realtime-token/`) untuk *live cursor tracking* berlabel nama akun pengguna, *online presence* di Avatar Stack (otomatis memperbarui daftar anggota & `@Assignee` saat anggota baru bergabung), dan proteksi claim `canEdit` untuk peran `viewer`.
- [x] **Live Streaming (~30fps) & Auto-Resync:** Geser kartu tunggal/multi-select, geser ujung panah, dan coretan Pena/Stabilo (`stroke:live`) ikut bergerak real-time di layar teman sebelum mouse dilepas, dilengkapi sinkronisasi penuh Sticky Note, Teks, Dokumen, Task Card, Board Kanban, dan hasil Karsa AI + *auto-resync* saat rekoneksi/offline (dijalankan otomatis bersama Next.js lewat 1 perintah `npm run dev`).
- [ ] Konfigurasi **Docker & Docker Compose** (`node:20-slim` + `postgres:16-alpine` + Socket.io container + `prisma migrate deploy`) untuk deployment stabil di VPS.

---

## 3. Peningkatan Tambahan yang Sudah Diterapkan

- [x] **Upgrade `CORE-05` menjadi Canvas-Native Karsa AI (`modules/ai/`, `app/api/workspaces/[id]/ai/agent/`):** Panel mengambang **Karsa AI** cardless di sisi kanan yang sadar isi papan (Sticky Note, Teks, Task Card, Dokumen, dan daftar anggota) serta tampilan aktif (`Kanvas` vs `Board`), dilengkapi tombol klip (**Paperclip**) untuk unggah file PDF/teks langsung dari kotak chat, mampu mengobrol multi-turn sekaligus langsung mengeksekusi aksi nyata (membuat Mindmap / papan terstruktur lengkap Sticky Note + panah penghubung berlabel, mengisi kolom Kanban Task Card + deadline WIB + pembagian `@Nama` anggota, merangkum isi kanvas, serta tombol 1-klik *Lihat di Kanvas* dan *Tempel ke Kanvas*).
- [x] **Tampilan Toggle `Kanvas | Board` (Kanban 3 Kolom Penuh) + 4 Template Board (`modules/tasks/components/TaskBoardView.tsx`, `BoardTaskCard.tsx`, `BoardContextMenu.tsx`, `tasks.templates.ts`):** Sinkronisasi 2 arah antara *Infinite Canvas* dan papan *To Do / In Progress / Done* — mendukung drag-and-drop antar kolom, **4 Template Board cepat bilingual**, *quick-add* langsung di tiap kolom, edit judul/tag/deadline & kelola checklist penuh *inline* (tambah/edit/hapus/assign `@Nama`), duplikat kartu, pencarian/filter anggota/filter mata kuliah/sortir, **menu klik kanan kustom Board**, fokus balik ke posisi kartu di kanvas, mode read-only untuk `viewer`, dan indikator urgensi tenggat waktu (*Overdue / < 24 jam / Done*).
- [x] **Antarmuka Bilingual Penuh (`EN` Default · `ID` Switchable) (`lib/i18n/`, `components/ui/LanguageSwitcher.tsx`):** Mematuhi standar antarmuka berbahasa Inggris untuk kompetisi dengan cookie preferensi `spacekarsa_lang` (default `"en"`, aman dengan Next.js 16 Partial Prerendering / `cacheComponents`), tombol switcher `EN | ID` di Landing, Auth, Dashboard, dan Header Kanvas, mencakup seluruh UI, 9 template kanvas, 4 template board, ekspor PNG/PDF/Markdown, serta instruksi & output **Karsa AI**.

---

## 4. Verifikasi Kualitas & Kesiapan Demo

- [x] **TypeScript Check:** `npx tsc --noEmit` — lulus (`0` error).
- [x] **Linting:** `npm run lint` — lulus (`0` error, `0` warning).
- [x] **Production Build:** `npm run build` — lulus penuh (`18/18` halaman & 22 API route Next.js 16 Turbopack terkompilasi bersih).
- [x] **Audit Arsitektur `AGENTS.md`:** Seluruh 107 file TS/TSX lulus cek batas layer Clean Architecture, 0 warning DRY, 0 `any`, keamanan env/authz, dan aturan UI (`min-h-dvh`).
- [x] **Database Migration Clean Squash:** Seluruh migrasi digabung rapi ke 1 migrasi awal (`prisma/migrations/20261129221632_init_spacekarsa/migration.sql`) mencakup `WorkspaceRole` (`creator | collaborator | viewer`) dan kontrol Share Link.
- [x] **End-to-End QA:** Seluruh alur utama (*Landing → Auth → Dashboard → Infinite Canvas & Board Kanban → Document Upload → Karsa AI & Task Card → Share Modal & Real-Time Socket.io*) terverifikasi di desktop (`1280×720`) dan mobile (`360px`–`390px`).
- [x] **Dokumentasi & Video Demo:** [`README.md`](./README.md), [`PRD.md`](./PRD.md), dan [`PROGRESS.md`](./PROGRESS.md) sudah sinkron penuh, dan video demo Full HD tersedia di `demo-spacekarsa.mp4` *(pastikan tidak ikut di-commit ke Git jika tidak ingin menyimpan file video biner di repositori)*.
