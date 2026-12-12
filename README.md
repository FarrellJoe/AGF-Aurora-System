# AGF Aurora System — Sistem Internal Terpadu A Good Foot (AGF) & Aurora

Sistem internal modular berarsitektur **Hexagonal (Ports & Adapters)** untuk **A Good Foot (AGF)** dan unit produksi **Aurora** dalam satu repositori Next.js 15 (App Router), mencakup:

1. **Portal & Akses Berbasis Peran** (`/staf/login`, `/staf/portal`) — 5 peran (*Owner*, *Sales Admin & Fulfillment*, *Warehouse Staff*, *Tim Produksi Aurora*, *Demo Tester*).
2. **Omnichannel Pesanan (Mode Simulasi)** (`/staf/pesanan`, `/staf/tinjauan`, `/staf/scan`, `/staf/lacak`, `/staf/retur`, `/staf/simulator`) — Shopee, TikTok Shop, Tokopedia, deduplikasi, aturan ekspedisi (`Diatur Marketplace` vs `Diatur Internal`), dan scan QR resi (`AGF-RSI-`).
3. **Kartu Stok AS-IS, PO Produksi & Stok Opname** (`/staf/stok-opname`) — selaras Google Sheets AS-IS (`Stok Akhir = Awal + Masuk PO − Keluar 5 Kanal + Adj.`), PO Masuk Aurora, hitung fisik, approval `Adj.` khusus Owner, dan pengeluaran Promosi.
4. **Produksi & Tracker QR Batch (Aurora → AGF)** (`/staf/produksi`, `/staf/produksi/telusuri`) — 8 tahap batch (`rajut → diterima_gudang`), terbit QR batch (`AGF-BCH-`) setelah kembali obras & sebelum oven, bukti selisih per tahap, scan HP read-only, dan konfirmasi terima gudang otomatis masuk Kartu Stok.
5. **Keuangan & Rekonsiliasi Payout (Khusus Owner)** (`/staf/keuangan`) — Recap P/L basis akrual 3 kolom (`Order Bulan Ini = Dicairkan Bulan Ini + Pending Bulan Depan`), validasi silang `Gross + Potongan = NETT`, alarm order belum masuk laporan cair, input WA/Offline, dan ekspor CSV.

> **Untuk AI Agent (Orca / Hermes AI):** Baca [AGENTS.md](AGENTS.md) terlebih dahulu sebelum menulis kode.  
> **Untuk Kolaborasi Tim & Auto-Deploy Vercel Tanpa `npm run`:** Baca [docs/HANDOFF.md](docs/HANDOFF.md).

---

## 1. Stack Teknologi
- **Runtime & Bahasa**: Node.js 22+ LTS, TypeScript (`strict`)
- **Framework**: Next.js 15 (App Router) — halaman UI & REST API v1 dalam satu repositori
- **Database**: PostgreSQL 16 + Drizzle ORM + `drizzle-kit` (28 tabel, 6 migrasi `0000`–`0006`)
- **Validasi**: Zod (`.strict()`)
- **UI**: React 19, Tailwind CSS v4 (token CSS AGF Style Guide v1.0 di `src/app/globals.css`), TanStack Query, Lucide Icons, `qrcode`, `@zxing/browser`
- **Keamanan**: JWT access token (15 menit), refresh token opaque SHA-256 dengan rotasi, Argon2id, enkripsi PII AES-256-GCM + `key_id`, blind index HMAC-SHA256, `Idempotency-Key`, tanda tangan HMAC-SHA256 ingest, dan pemisahan data keuangan khusus Owner
- **Pengujian & CI**: Vitest (**58 tes di 10 file**), Playwright, ESLint batas modul hexagonal, GitHub Actions (`.github/workflows/ci.yml`)

## 2. Struktur Direktori
```text
src/
  app/
    (storefront)/         # Landing & persiapan Website Storefront B2C (Tahap 12)
    (staf)/staf/          # Login, Portal, Pesanan, Tinjauan, Scan, Lacak, Retur, Simulator, Stok Opname, Produksi, Keuangan
    api/v1/               # REST API v1 sesuai PRD Bagian 12
  modules/
    auth-access/          # Login, JWT, refresh rotasi, peran (termasuk 'produksi'), cakupan toko
    sku-mapping/          # Pemetaan listing kanal -> SKU internal, antrean tinjauan
    channel-ingest/       # Port ChannelOrderSource, 3 adapter simulasi, deduplikasi, enkripsi
    order-management/     # Daftar pesanan cursor pagination, summary bar, detail & audit PII
    shipping-fulfillment/ # Aturan ekspedisi kanal/SLA, resi uji AGF-RSI-, scan QR idempoten, packing, pickup
    channel-simulator/    # Runner 7 skenario uji & pencegahan run ganda (409)
    inventory/            # Domain Kartu Stok AS-IS, PO Masuk, Stok Opname, & port baca/tulis stok
    production/           # Domain Tracker QR Batch (Aurora -> AGF), 8 tahap, selisih & validasi scan
    finance/              # Domain Recap P/L Akrual, Rekonsiliasi Payout, akses khusus Owner, ekspor CSV
  shared/                 # Config env, AppError, Drizzle schema/client, AES-256-GCM, HMAC, demo stores
drizzle/                  # Migrasi SQL PostgreSQL 16 (0000 s.d. 0006)
docs/                     # HANDOFF, keputusan arsitektur (K-01..K-07), performa, UAT, DoD
.github/workflows/ci.yml  # CI otomatis (lint, typecheck, test, build)
AGENTS.md                 # Panduan khusus untuk AI agent (Orca / Hermes AI)
```

## 3. Link Live & Auto-Deploy (Tanpa `npm run`)
- **Production URL Permanen (setelah GitHub dihubungkan ke Vercel):** `https://project-agf-agf17.vercel.app`
- Panduan lengkap menghubungkan GitHub → Vercel dan kolaborasi tim tersedia di [docs/HANDOFF.md](docs/HANDOFF.md).

## 4. Menjalankan Secara Lokal (Opsional untuk Development)
1. Salin variabel environment (jangan pernah commit `.env`):
   ```bash
   cp .env.example .env
   ```
2. Instal dependensi & jalankan aplikasi (mode demo interaktif langsung jalan tanpa perlu PostgreSQL):
   ```bash
   npm install
   npm run dev
   ```
   Buka `http://localhost:3000/staf/login`.
3. *(Opsional untuk mode PostgreSQL penuh)* Jalankan DB, migrasi, & seed:
   ```bash
   docker compose up -d
   npm run db:migrate
   npm run db:seed
   ```

## 5. Pengujian & Verifikasi
```bash
npm run lint       # ESLint + cek batas modul hexagonal
npm run typecheck  # TypeScript strict
npm test           # 58 tes Vitest di 10 file
npm run build      # Build produksi Next.js (30 rute)
npm run test:e2e   # Playwright E2E (1440 / 768 / 320 px)
```

## 6. Dokumentasi Proyek
- [Panduan AI Agent (Orca / Hermes AI)](AGENTS.md)
- [Panduan Handoff, Kolaborasi & Auto-Deploy Vercel](docs/HANDOFF.md)
- [Keputusan Teknis & Arsitektur (K-01 s.d. K-07)](docs/keputusan.md)
- [Ringkasan Pemahaman](docs/ringkasan-pemahaman.md)
- [Laporan Performa & NFR-02](docs/performa.md)
- [Hasil 14 Skenario UAT](docs/uat-hasil.md)
- [Checklist Definition of Done](docs/definition-of-done.md)
