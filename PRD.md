# Product Requirements Document (PRD) — SpaceKarsa: Infinite AI Study Canvas

> **Platform Kanvas Belajar Kolaboratif Berbasis AI untuk Mahasiswa**  
> STACK 2026 GDGoC ITB — Case 1: Smarter Campus and Learning

## Metadata Dokumen

| Atribut | Detail |
| :--- | :--- |
| **Nama Proyek** | SpaceKarsa: Infinite AI Study Canvas |
| **Versi & Status** | Version 1.2 (MVP) — Updated Blueprint (MVP v1.2) |
| **Nama Tim** | polindra goes to itb |
| **Anggota Tim** | Muhamad Azmi Agil (Leader), Bintang Julian Hidayat, Romi Setiawan |
| **Kasus Kompetisi** | STACK 2026 GDGoC ITB — Case 1: Smarter Campus and Learning |
| **Target Pengguna** | Mahasiswa Tingkat 1–4 (Single Role: Student) |
| **Tech Stack & Hosting** | Next.js (App Router), PostgreSQL + Prisma ORM, Docker VPS |
| **Target Milestone** | Semifinal (30 Nov 2026) & Final (16 Des 2026) |

---

## Daftar Isi

1. [Ringkasan Produk & Ruang Lingkup](#1-ringkasan-produk--ruang-lingkup)
2. [Arsitektur Sistem & Technology Stack](#2-arsitektur-sistem--technology-stack)
3. [Spesifikasi Fitur Fungsional (Role: Mahasiswa)](#3-spesifikasi-fitur-fungsional-role-mahasiswa)
4. [Rancangan Awal Skema Database (PostgreSQL & Prisma)](#4-rancangan-awal-skema-database-postgresql--prisma)
5. [Alur Pengguna Utama (End-to-End User Flow)](#5-alur-pengguna-utama-end-to-end-user-flow)
6. [Kebutuhan Non-Fungsional & Kepatuhan STACK 2026](#6-kebutuhan-non-fungsional--kepatuhan-stack-2026)
7. [Pemetaan Tahap Eksekusi & Future Roadmap](#7-pemetaan-tahap-eksekusi--future-roadmap)

---

## 1. Ringkasan Produk & Ruang Lingkup

**SpaceKarsa** adalah aplikasi web kanvas belajar tak terbatas (*infinite digital study canvas*) berbasis AI yang dirancang untuk menyatukan manajemen tugas dan kolaborasi kerja kelompok mahasiswa dalam satu ruang kerja. Mahasiswa sering kali terjebak pada penggunaan alat yang terpecah—satu aplikasi untuk daftar tugas, aplikasi lain untuk catatan, serta kertas fisik untuk mengerjakan soal—yang memperlambat kerja kelompok dan memicu keterlambatan tenggat waktu.

> **Batasan Ruang Lingkup MVP (Versi 1.2)**  
> Untuk menjaga kelayakan teknis (*feasibility*) selama periode kompetisi STACK 2026, SpaceKarsa v1.2 difokuskan sepenuhnya pada satu peran pengguna (**Student / Mahasiswa**). Pembedaan hak akses cukup dilakukan pada level ruang kerja (**Creator** vs. **Collaborator** via Share Link), sedangkan pengelolaan data operasional selama MVP memanfaatkan **Prisma Studio** tanpa perlu membangun panel Admin terpisah. Penyimpanan data memakai **PostgreSQL standar (tanpa `pgvector`) dengan Prisma ORM** agar pengembangan lokal hingga deployment di Docker VPS berjalan cepat dan minim hambatan.

- **Target Pengguna:** Mahasiswa tingkat 1 hingga 4 yang mengelola beban tugas kuliah bersamaan dan rutin berkolaborasi pada tugas kelompok dengan kombinasi dokumen digital, buku teks fisik, serta catatan papan tulis.
- **Nilai Pembeda Utama:** Menggabungkan kebebasan visual papan tulis digital (seperti FigJam/Miro) dengan kerapian kartu tugas terstruktur (seperti ClickUp/Trello), diperkuat input pintar suara/kamera/dokumen dan penempatan materi referensi otomatis.
- **Metrik Keberhasilan:** Penghematan waktu penyiapan ruang kerja dan kecepatan pembuatan kartu tugas terstruktur dari input fisik/suara dibandingkan metode manual selama pengujian pengguna.

---

## 2. Arsitektur Sistem & Technology Stack

SpaceKarsa dibangun dengan arsitektur web full-stack modern menggunakan **Next.js** sebagai kerangka kerja utama, **PostgreSQL standar** yang diakses melalui **Prisma ORM** sebagai lapisan basis data, dan di-deploy menggunakan **Docker di atas VPS** agar koneksi WebSocket persisten berjalan stabil. Untuk menjaga efisiensi token dan kejelasan tanggung jawab sistem, pemrosesan kecerdasan buatan dipisahkan secara tegas antara lapisan **Machine Learning** (penangkapan input mentah) dan lapisan **Large Language Model** (penalaran dan strukturisasi tugas).

### 2.1. Technology Stack

| Lapisan Sistem | Teknologi Utama | Peran & Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework Web Full-Stack** | Next.js (App Router, TypeScript, Tailwind CSS) | Menangani rendering UI responsif, API Routes untuk orkestrasi AI/ML serta perhitungan kemiripan materi, dan manajemen autentikasi. |
| **Database & ORM** | PostgreSQL Standar + Prisma ORM (Prisma Client & Studio) | Menyimpan data relasional (`users`, `workspaces`, `task_cards`), state objek kanvas (`JSONB`), dan array vektor embedding dalam kolom `JSONB` dengan skema *type-safe*, migrasi rapi, serta Prisma Studio untuk manajemen data. |
| **Infrastruktur & Hosting** | Docker & Docker Compose di VPS | Menjalankan container Next.js (berbasis `node:20-slim` agar kompatibel dengan OpenSSL/Prisma), server WebSocket, dan PostgreSQL (`postgres:16-alpine`) secara terisolasi dan stabil. |
| **Autentikasi & Sesi** | Google OAuth 2.0 (PKCE) + Signed HTTP-only Session & Email/Password | Login instan sekali klik bagi mahasiswa sekaligus menarik nama dan avatar otomatis untuk identitas kolaborasi; dilengkapi Email/Password dan mode Demo untuk juri. |
| **Kanvas Visual (Frontend)** | HTML5 Canvas 2D API Native + React | Mendukung pan & zoom tak terbatas, *freehand drawing*, stabilo, panah *auto-snap*, *sticky note*, serta antarmuka *cardless* dengan menu alat rata kiri yang responsif di desktop dan mobile. |
| **Machine Learning (Input)** | Web Speech API / Whisper (STT) & Tesseract.js (OCR) | Mengonversi perintah suara dan foto catatan/buku fisik menjadi teks mentah sebelum dikirim ke mesin LLM. |
| **Core AI Engine (LLM)** | Gemini API (Structured JSON Output & Text Embeddings) | Membaca teks hasil ML/dokumen, mengategorikan tugas, menghasilkan *Actionable Task Card* (JSON), dan membentuk vektor embedding materi. |
| **Kolaborasi Real-Time** | WebSockets (Socket.io) | Sinkronisasi *live cursor tracking* dan pembaruan teks serta coretan dasar antar-anggota tim dengan latensi rendah pada server VPS. |

### 2.2. Alur Pipeline Data (`ML → LLM → Prisma / PostgreSQL JSONB → WebSocket`)

1. **Input Capture (ML & Parser Layer):** Perintah suara masuk ke modul Speech-to-Text, foto soal/catatan masuk ke OCR (`Tesseract.js`), dan file PDF/teks masuk ke parser teks (`unpdf` & parser teks/markdown) pada API Route Next.js.
2. **Reasoning & Structuring (LLM Layer):** Teks mentah dikirim ke Gemini API dengan skema *Structured Output* untuk menghasilkan objek JSON kartu tugas (judul, tag mata kuliah, checklist sub-task, dan estimasi deadline).
3. **Semantic Matching (Prisma `JSONB` + Next.js):** Teks tugas diubah menjadi vektor embedding, lalu API Route Next.js mengambil potongan materi (`DocumentChunk`) khusus pada workspace tersebut melalui Prisma Client dan menghitung *Cosine Similarity* langsung di server TypeScript untuk memilih referensi paling relevan.
4. **Persistensi & Broadcast Real-Time:** Kartu tugas baru dan tautan referensi disimpan ke PostgreSQL melalui Prisma ORM (tabel relasional & kolom `Json`), lalu di-broadcast melalui WebSockets ke seluruh kolaborator aktif di kanvas.

---

## 3. Spesifikasi Fitur Fungsional (Role: Mahasiswa)

### 3.1. Modul Autentikasi & Akses (Terpisah)

| Kode | Nama Fitur | Deskripsi Fungsional | Implementasi Teknis |
| :--- | :--- | :--- | :--- |
| **AUTH-01** | Google OAuth Login | Masuk sekali klik menggunakan akun Google untuk mengambil nama dan foto profil sebagai identitas otomatis (didukung pula login/daftar Email & Password). | Next.js Route Handlers (Google OAuth 2.0 PKCE + CSRF State) + Prisma ORM |
| **AUTH-02** | Guest / Demo Mode | Akses cepat tanpa akun Google khusus untuk demonstrasi langsung dan evaluasi juri tanpa hambatan login. | Temporary Session Token (Next.js Middleware) |
| **AUTH-03** | Session & Link Redirect | Menjaga sesi login tetap aman dan otomatis mengarahkan pengguna ke kanvas tujuan setelah login lewat Share Link. | HTTP-only Cookie / JWT + Callback URL Next.js |

### 3.2. Modul Inti Ruang Kerja & Karsa AI

| Kode | Nama Fitur | Deskripsi Fungsional | Layer & Teknologi |
| :--- | :--- | :--- | :--- |
| **CORE-01** | Workspace Dashboard | Membuat papan kanvas baru, melihat daftar kanvas pribadi/bersama, mengubah nama atau menghapus papan, serta menyalin Share Link kolaborasi. | Next.js App Router + Prisma ORM + PostgreSQL |
| **CORE-02** | Responsive Infinite Canvas | Kanvas web tanpa batas (*pan & zoom*) yang responsif di desktop maupun browser mobile, memakai menu alat *cardless* rata kiri, coretan bebas (*drawing*), stabilo, panah *auto-snap*, teks, dan *sticky note* manual. | HTML5 Canvas 2D API Native + React + Tailwind CSS |
| **CORE-03** | Smart Document Drop (Dual Mode) | Drag-and-drop file (PDF/gambar/teks) langsung ke kanvas untuk dua kebutuhan: (1) file soal/instruksi langsung diekstrak menjadi kartu tugas, (2) file slide/modul kuliah diindeks teks dan vektornya ke kolom `Json` PostgreSQL sebagai basis referensi materi. | HTML5 Drag & Drop API + `unpdf` / parser teks + Prisma ORM |
| **CORE-04** | Karsa AI Smart Input | Menangkap perintah suara (*Voice Command*) dan memindai foto catatan/soal fisik (*Camera Scan* — dioptimalkan untuk kamera browser mobile) menjadi teks mentah tanpa mengetik ulang. | **ML Layer:** Web Speech API / Whisper (STT) & Tesseract.js (OCR) |
| **CORE-05** | Actionable Task Card & Karsa AI Agent | Mengubah teks hasil suara, OCR, catatan kanvas, atau dokumen tugas menjadi *Actionable Task Card* (judul, tag mata kuliah, checklist sub-task, penugasan anggota, deadline WIB) sekaligus mendukung **Karsa AI Agent** untuk mengeksekusi mindmap berpanah & papan tugas **Board Kanban (`Kanvas \| Board`)** yang sinkron dua arah. | **LLM Layer:** Gemini Interactions API (Structured JSON Output) via Next.js API Route |
| **CORE-06** | Auto-Resource Placement | Mencocokkan topik *Actionable Task Card* dengan dokumen materi yang telah diunggah pada ruang kerja terkait, lalu menempelkan kartu referensi lengkap dengan garis penghubung otomatis (*auto-connector*), ringkasan singkat, dan nomor halaman relevan. | **ML + LLM:** Gemini Embeddings + Prisma `JSONB` + Cosine Similarity (Next.js) + Gemini API |
| **CORE-07** | Real-Time Collaboration | Kolaborasi kelompok melalui Share Link dengan *live cursor tracking* berlabel nama anggota serta sinkronisasi langsung yang dibatasi pada pembaruan teks dan coretan dasar untuk menjaga kestabilan latensi. | WebSockets (Socket.io di Docker VPS) + Auto-save Prisma/PostgreSQL |

---

## 4. Rancangan Awal Skema Database (PostgreSQL & Prisma)

SpaceKarsa menggunakan **PostgreSQL standar (tanpa ekstensi eksternal)** yang dikelola sepenuhnya lewat file `schema.prisma`. Seluruh model memakai tipe data standar Prisma (`String @id @default(uuid())`, `Int`, `DateTime`, dan `Json`) sehingga migrasi (`prisma migrate`), akses relasi, hingga inspeksi data lewat **Prisma Studio** berjalan mulus baik di komputer lokal tim maupun di container Docker VPS.

| Model Prisma (Tabel) | Field Kunci Utama | Fungsi Penyimpanan |
| :--- | :--- | :--- |
| `User` (`users`) | `id (UUID)`, `email`, `passwordHash`, `name`, `avatarUrl`, `isGuest`, `createdAt` | Menyimpan identitas pengguna Google OAuth (PKCE), akun Email/Password, maupun sesi Guest/Demo. |
| `Workspace` (`workspaces`) | `id (UUID)`, `ownerId (FK)`, `title`, `shareToken (@unique)`, `linkShareEnabled`, `linkShareRole`, `updatedAt` | Menyimpan metadata papan kanvas, token unik Share Link, serta kebijakan akses tautan kolaborasi. |
| `WorkspaceMember` (`workspace_members`) | `workspaceId (FK)`, `userId (FK)`, `accessRole (creator/collaborator/viewer)`, `joinedAt` | Mengatur daftar mahasiswa yang tergabung di satu papan beserta izin aksesnya (`Editor` / `Hanya Lihat`) tanpa memerlukan panel Admin. |
| `CanvasElement` (`canvas_elements`) | `id (UUID)`, `workspaceId (FK)`, `type (stroke/text/sticky/connector/document)`, `posX`, `posY`, `payload (Json)` | Menyimpan posisi dan data elemen visual kanvas secara fleksibel untuk kebutuhan auto-save dan reload. |
| `TaskCard` (`task_cards`) | `id (UUID)`, `workspaceId (FK)`, `title`, `courseTag`, `subtasks (Json)`, `deadline`, `status`, `sourceType`, `posX`, `posY` | Menyimpan *Actionable Task Card* (manual maupun hasil Karsa AI Agent/voice/OCR/drop) beserta status checklist, penugasan anggota, dan posisi di kanvas. |
| `Document` (`documents`) | `id (UUID)`, `workspaceId (FK)`, `fileName`, `fileUrl`, `docType (task/material)`, `pageCount` | Mencatat file PDF/gambar yang dijatuhkan lewat *Smart Document Drop* pada ruang kerja. |
| `DocumentChunk` (`document_chunks`) | `id (UUID)`, `documentId (FK, onDelete: Cascade)`, `pageNumber`, `contentText`, `embedding (Json)` | Menyimpan potongan teks materi kuliah beserta array numerik embedding (`JSONB`) untuk perhitungan *Cosine Similarity* di Next.js. |

---

## 5. Alur Pengguna Utama (End-to-End User Flow)

1. **Langkah 1 — Akses & Autentikasi:** Mahasiswa membuka aplikasi web SpaceKarsa, lalu memilih `'Sign in with Google'` atau tombol `'Try Demo'` untuk evaluasi cepat. Jika mahasiswa mengakses lewat Share Link dalam kondisi belum login, Next.js menyimpan URL tujuan dan langsung membuka kanvas tersebut setelah autentikasi berhasil.
2. **Langkah 2 — Workspace Dashboard:** Pengguna melihat daftar ruang belajar miliknya, dapat membuka kembali kanvas sebelumnya, atau menekan `'+ New Canvas'` untuk membuat ruang kerja baru.
3. **Langkah 3 — Unggah Materi (Smart Document Drop):** Kanvas tak terbatas terbuka dengan menu alat *cardless* di sisi kiri. Mahasiswa men-drag-and-drop file PDF slide kuliah atau modul praktikum ke kanvas agar sistem mengekstrak teks, membentuk vektor embedding, dan menyimpannya ke kolom `Json` PostgreSQL via Prisma di latar belakang.
4. **Langkah 4 — Input Tugas (Karsa AI Smart Input / Drop):** Mahasiswa menekan tombol **Karsa AI** di menu kiri untuk merekam perintah suara (*Voice Command*), memotret catatan/soal fisik (*Camera Scan*, optimal di browser HP), atau menjatuhkan file soal PDF langsung ke kanvas.
5. **Langkah 5 — Generasi Kartu Tugas & Referensi Otomatis:** Layer ML (STT/OCR) mengubah input menjadi teks mentah, lalu Gemini API memunculkan *Actionable Task Card* lengkap dengan checklist sub-task dan deadline. Secara bersamaan, API Route Next.js menarik potongan materi workspace lewat Prisma, menghitung *Cosine Similarity*, lalu menempelkan kartu referensi terdekat di sebelah kartu tugas dengan garis penghubung otomatis serta nomor halaman.
6. **Langkah 6 — Kolaborasi Kelompok Real-Time:** Pembuat kanvas menyalin Share Link ke grup teman sekelompok. Saat teman bergabung, kursor mereka muncul secara real-time dengan nama akun Google masing-masing untuk mencoret pembahasan soal, mengedit teks, dan mencentang progres checklist bersama.
7. **Langkah 7 — Auto-Save Persisten:** Seluruh perubahan kartu tugas, teks, dan coretan dasar disimpan secara berkala ke PostgreSQL melalui Prisma Client sehingga progres belajar tetap utuh saat kanvas dibuka kembali.

---

## 6. Kebutuhan Non-Fungsional & Kepatuhan STACK 2026

- **Desain Responsif (Desktop & Mobile):** Antarmuka *cardless* dan menu alat rata kiri pada Next.js dirancang adaptif untuk layar desktop maupun ponsel, memastikan fitur *Camera Scan* (OCR) praktis dipakai langsung dari HP mahasiswa.
- **Antarmuka Bilingual (`EN` Default · `ID` Switchable):** Seluruh halaman, template, ekspor, dan output Karsa AI tampil dalam **Bahasa Inggris secara default** sesuai ketentuan presentasi kompetisi, dilengkapi tombol ganti bahasa `EN | ID` berbasis cookie (`spacekarsa_lang`) bagi pengguna yang memilih Bahasa Indonesia.
- **Mitigasi Latensi Sinkronisasi:** Sesuai strategi MVP, payload WebSocket dibatasi hanya pada pembaruan koordinat kursor, perubahan teks, dan stroke coretan dasar untuk menekan risiko lag pada koneksi kampus.
- **Kesiapan Build Docker & Prisma:** `Dockerfile` aplikasi Next.js menggunakan base image `node:20-slim` (bukan `alpine`) serta menjalankan `npx prisma generate` pada tahap build dan `npx prisma migrate deploy` saat start container agar bebas kendala kompatibilitas OpenSSL di VPS.
- **Keamanan Data & Kredensial:** Seluruh kunci API (Gemini API Key, Google OAuth Secret, `DATABASE_URL` PostgreSQL) dikelola melalui environment variables (`.env`) pada Docker VPS dan dilarang keras di-commit ke repositori publik.
- **Integritas & Grounding AI:** Fitur *Auto-Resource Placement* dibatasi hanya merujuk dokumen yang diunggah pengguna di workspace tersebut agar bebas dari halusinasi sumber eksternal.
- **Transparansi Pihak Ketiga & AI:** Semua library open-source, API ML/LLM, serta peran AI coding assistant wajib didokumentasikan secara jujur pada dokumen Proposal Semifinal dan file `README.md` repositori.

---

## 7. Pemetaan Tahap Eksekusi & Future Roadmap

| Tahap / Milestone | Target Ruang Lingkup Fitur | Status & Catatan Eksekusi |
| :--- | :--- | :--- |
| **Semifinal Early Prototype**<br>*(Deadline: 30 Nov 2026)* | `AUTH-01/02`, `CORE-01` (Dashboard), `CORE-02` (Infinite Canvas dasar + menu rata kiri), `CORE-03` (Upload PDF dasar), dan integrasi awal `CORE-05` (input teks/dokumen → Actionable Task Card). | Fokus menampilkan produk nyata yang dapat diklik untuk video demo 2 menit. Fitur belum selesai dilaporkan secara transparan. |
| **Product Improvement & Final Day Build Session**<br>*(7–16 Des 2026)* | Menyisakan 2–3 tugas substantif untuk Final Day: integrasi penuh `CORE-04` (Voice Command & OCR Camera Scan), `CORE-06` (Auto-Resource Placement via Embedding + Cosine Similarity di Next.js + auto-connector), dan optimasi `CORE-07` (WebSocket multi-user di Docker VPS). | Wajib memiliki minimal satu *core user flow* berjalan penuh, stabil, dan terdokumentasi progres commit-nya pada saat Build Session. |
| **Future Roadmap**<br>*(Pasca-Kompetisi)* | Panel Admin (manajemen kuota API & moderasi), migrasi pencarian vektor ke `pgvector`/HNSW untuk skala ribuan dokumen, Auto-Summary pembagian peran kelompok, Timeline otomatis dengan deteksi bentrok jadwal, serta penyimpanan lokal *offline-first*. | Sengaja dipisahkan dari MVP v1.2 untuk mencegah *overscope* dan menjadi visi skalabilitas jangka panjang pada sesi Q&A juri. |
