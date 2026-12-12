# Panduan Serah Terima, Kolaborasi Tim & Auto-Deploy Real-Time (AGF Aurora System)

Dokumen ini disiapkan agar:
1. **Orca / Hermes AI** dapat langsung melanjutkan pengembangan dengan rapi (baca juga [AGENTS.md](../AGENTS.md)).
2. **Rekan tim** dapat langsung berkolaborasi di GitHub.
3. **Link aplikasi Vercel selalu aktif 24/7, permanen, dan ter-update otomatis secara real-time** setiap kali ada perubahan di GitHub — **tanpa perlu menjalankan `npm run` atau deploy manual**.

---

## 1. Solusi Link Permanen & Auto-Update Real-Time (Tanpa `npm run`)

Saat ini setiap kali kita deploy manual lewat CLI, Vercel menghasilkan URL preview baru yang acak dan terkunci login Vercel. Agar link **selalu sama, bisa dibuka siapa saja kapan saja, dan otomatis update setiap ada commit baru di GitHub**, lakukan **3 langkah sekali seumur hidup** (butuh ±2 menit):

### Langkah A — Gabungkan Branch Kerja ke `main` di GitHub
Semua hasil pengembangan Tahap 1–11 berada di branch **`feat/tahap-11-keuangan-rekonsiliasi`** (sudah mencakup Tahap 1 s.d. Tahap 11 secara utuh).
1. Buka link Pull Request berikut:
   https://github.com/FarrellJoe/AGF-Aurora-System/pull/new/feat/tahap-11-keuangan-rekonsiliasi
2. Pastikan base branch = `main`, compare = `feat/tahap-11-keuangan-rekonsiliasi`, lalu klik **Create pull request → Merge pull request**.

### Langkah B — Hubungkan GitHub ke Vercel (Auto-Deploy Real-Time)
1. Buka pengaturan Git proyek Vercel:
   https://vercel.com/agf17/project-agf/settings/git
2. Klik **Connect Git Repository** → pilih GitHub → pilih **`FarrellJoe/AGF-Aurora-System`** → **Connect**.
3. Pastikan **Production Branch** diset ke `main`.

**Hasilnya:**
- Setiap kali kamu, Hermes AI, atau temanmu **merge PR ke `main`**, Vercel otomatis mem-build dan memperbarui **link permanen**:
  👉 **`https://project-agf-agf17.vercel.app`** (dalam ±40 detik, tanpa `npm run`!).
- Setiap kali ada push ke branch baru / Pull Request (mis. `feat/tahap-12-storefront-b2c`), Vercel otomatis membuat **Preview URL** dan menaruh komentarnya langsung di halaman PR GitHub.

### Langkah C — Buka Akses Publik untuk Link Production (Opsional, Sangat Disarankan)
Agar teman, Kak Wimar, atau penguji bisa langsung membuka `https://project-agf-agf17.vercel.app` tanpa harus login akun Vercel:
1. Buka: https://vercel.com/agf17/project-agf/settings/deployment-protection
2. Pada **Vercel Authentication**, ubah menjadi **Only Preview Deployments** (atau **Disabled**), lalu klik **Save**.

---

## 2. Cara Rekan Tim Melanjutkan Proyek

### A. Mengundang Teman ke GitHub & Vercel
- **GitHub:** Buka `https://github.com/FarrellJoe/AGF-Aurora-System/settings/access` → **Add people** → masukkan username/email GitHub teman dengan role **Write**.
- **Vercel (opsional jika ingin lihat log build):** Buka `https://vercel.com/teams/agf17/settings/members` → undang email teman.

### B. Cara Kerja Teman di Lokal (atau GitHub Codespaces)
1. **Tanpa install apa-apa (lewat browser):** Di halaman GitHub repo, klik tombol hijau **Code → Codespaces → Create codespace on main**. Semua dependensi & Node.js sudah siap di cloud.
2. **Atau di laptop lokal:**
   ```bash
   git clone https://github.com/FarrellJoe/AGF-Aurora-System.git
   cd AGF-Aurora-System
   npm install
   cp .env.example .env
   npm run dev
   ```
3. **Alur kerja aman untuk setiap fitur baru:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/tahap-12-nama-fitur
   # ... ubah kode ...
   npm run lint && npm run typecheck && npm test && npm run build
   git push -u origin feat/tahap-12-nama-fitur
   ```
   Lalu buka Pull Request di GitHub. GitHub Actions CI (`.github/workflows/ci.yml`) otomatis mengecek lint, typecheck, 58+ unit test, dan build. Setelah di-merge ke `main`, link permanen `https://project-agf-agf17.vercel.app` langsung ter-update otomatis!

---

## 3. Cara Melanjutkan dengan Orca / Hermes AI
Saat memulai sesi baru di Orca / Hermes AI, cukup arahkan Hermes ke repo ini dengan prompt singkat seperti:
> *"Baca `AGENTS.md`, `docs/HANDOFF.md`, dan `docs/keputusan.md`. Lanjutkan pengembangan dari branch `main` ke Tahap 12 (Website Storefront B2C) sesuai aturan arsitektur dan Style Guide AGF."*

Hermes AI akan otomatis mengetahui:
- Seluruh 4 modul internal yang sudah selesai & teruji (58 tes, 30 rute, 28 tabel DB).
- Aturan ESLint batas modul hexagonal & token CSS AGF Style Guide v1.0.
- Rumus AS-IS Kartu Stok, PO Aurora, Tracker QR Batch (`AGF-BCH-`), dan Recap P/L akrual.

---

## 4. Peta Singkat Rute Aplikasi Saat Ini
- `/` — Landing & pintu masuk cepat
- `/staf/login` — Pilih 5 peran demo (*Owner*, *Sales Admin & Fulfillment*, *Warehouse Staff*, *Tim Produksi Aurora*, *Demo Tester*) + login server
- `/staf/portal` — Hub 4 Sistem Internal AGF
- `/staf/pesanan` — Omnichannel Pesanan (Shopee, TikTok, Tokopedia, ekspedisi, 1-klik workflow)
- `/staf/tinjauan` — Antrean Tinjauan & Pemetaan SKU
- `/staf/scan` — Scan QR Resi HP (`AGF-RSI-`, menolak `AGF-BCH-`)
- `/staf/lacak` — Pelacakan Paket
- `/staf/retur` — Tiket Retur Ringkas
- `/staf/simulator` — Simulator Kanal (7 skenario deterministik)
- `/staf/stok-opname` — Kartu Stok AS-IS (`Awal + Masuk PO − Keluar 5 Kanal + Adj.`), PO Masuk Aurora, Sesi Opname, Approval Owner, & Promosi
- `/staf/produksi` — Tracker QR Batch 8 tahap (`rajut → diterima_gudang`), cetak label QR, auto-masuk PO Kartu Stok
- `/staf/produksi/telusuri` — Scan QR Batch HP (`AGF-BCH-`, menolak `AGF-RSI-`, read-only)
- `/staf/keuangan` — Recap P/L Akrual 3 kolom, Rekonsiliasi Payout, Input WA/Offline, & Ekspor CSV (**Khusus Owner**)
