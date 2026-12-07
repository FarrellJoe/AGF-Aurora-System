# AGF — Modul Omnichannel Pesanan (Mode Simulasi Kanal v1.0)

Sistem internal pengelolaan pesanan omnichannel untuk **A Good Foot (AGF)** yang menyatukan pesanan dari **Shopee**, **TikTok Shop**, dan **Tokopedia** melalui simulator kanal deterministik dengan arsitektur **Hexagonal (Ports & Adapters)**.

## 1. Stack Teknologi
- **Runtime & Bahasa**: Node.js LTS, TypeScript (mode `strict`)
- **Framework**: Next.js 15 (App Router) — halaman UI & REST API v1 dalam satu repositori
- **Database**: PostgreSQL 16 + Drizzle ORM + `drizzle-kit`
- **Validasi**: Zod (`.strict()` pada seluruh endpoint)
- **UI**: React 19, Tailwind CSS v4 (token AGF Style Guide v1.0), TanStack Query, Lucide Icons
- **Autentikasi & Keamanan**: JWT access token (15 menit), refresh token opaque SHA-256 dengan rotasi & reuse detection, cookie `HttpOnly/Secure/SameSite=Strict`, Argon2id, enkripsi PII AES-256-GCM + `key_id`, blind index HMAC-SHA256, `Idempotency-Key`, tanda tangan HMAC-SHA256 ingest
- **Pengujian & Lint**: Vitest, Playwright (viewport 1440 / 768 / 320 px), ESLint batas modul hexagonal

## 2. Arsitektur & Struktur Direktori
```text
src/
  app/
    (storefront)/         # Disiapkan untuk website eksternal publik
    (staf)/staf/          # Ruang kerja internal: login, pesanan, tinjauan, scan, lacak, retur, simulator, pengaturan
    api/v1/               # REST API v1 sesuai PRD Bagian 12
  modules/
    auth-access/          # Login, JWT, refresh rotasi, peran, cakupan toko, rate limit
    sku-mapping/          # Pemetaan listing kanal -> SKU internal, antrean tinjauan
    channel-ingest/       # Port ChannelOrderSource, 3 adapter simulasi, deduplikasi, enkripsi
    order-management/     # Daftar pesanan cursor pagination, summary cache 15 detik, detail & masking/audit PII
    shipping-fulfillment/ # Atur pengiriman non-atomik, resi uji AGF-RSI-, scan QR idempoten, packing, pickup, tracking
    channel-simulator/    # Runner skenario uji & pencegahan run ganda (409)
    inventory/            # Port baca InventoryReader & stub outbound pickup
  shared/                 # Config env, AppError, HTTP response, Drizzle schema/client, AES-256-GCM, HMAC, IdempotencyStore
drizzle/                  # Migrasi SQL PostgreSQL 16 (0000, 0001, 0002)
scripts/                  # Skrip benchmark 10.000 pesanan (NFR-02)
tests/e2e/                # Pengujian Playwright end-to-end & responsif
docs/                     # PRD, Style Guide, keputusan, performa, hasil UAT, Definition of Done
```

## 3. Cara Menjalankan Lokal

### Prasyarat
- Node.js 20+ (disarankan Node 22/24 LTS)
- Docker Desktop (untuk PostgreSQL 16 lokal)

### Langkah Menjalankan
1. **Salin variabel environment** (jangan pernah commit `.env`):
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `JWT_SECRET` (min. 32 karakter), `ENCRYPTION_KEY_HEX` (64 karakter hex), dan `BLIND_INDEX_KEY_HEX` (64 karakter hex).

2. **Instal dependensi**:
   ```bash
   npm install
   ```

3. **Jalankan PostgreSQL 16, migrasi Drizzle, & seed data contoh**:
   ```bash
   docker compose up -d
   npm run db:migrate
   npm run db:seed
   ```

4. **Jalankan aplikasi**:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000/staf/pesanan` (atau `/staf/login`).

## 4. Variabel Environment (`.env.example`)
| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `DATABASE_URL` | Ya | Koneksi PostgreSQL 16 (`postgresql://agf:...@localhost:5432/agf_orders`) |
| `JWT_SECRET` | Ya | Kunci HS256 JWT (minimal 32 karakter acak) |
| `JWT_ISSUER` | Ya | Issuer JWT (`agf-omnichannel`) |
| `JWT_ACCESS_TTL_SECONDS` | Tidak | Umur access token (default `900` = 15 menit) |
| `REFRESH_TOKEN_TTL_DAYS` | Tidak | Umur refresh token (default `7` hari) |
| `ENCRYPTION_KEY_ID` | Ya | Versi kunci AES-256-GCM untuk rotasi (`k1`) |
| `ENCRYPTION_KEY_HEX` | Ya | Kunci 32 byte (64 hex char) untuk enkripsi PII penerima |
| `BLIND_INDEX_KEY_HEX` | Ya | Kunci 32 byte (64 hex char) untuk blind index pencarian nama pembeli |
| `INGEST_SERVICE_TOKEN` | Ya | Bearer token layanan untuk `POST /api/v1/channels/{kanal}/orders` |
| `INGEST_HMAC_SECRET` | Ya | Secret HMAC-SHA256 verifikasi payload ingest |
| `COOKIE_SECURE` | Tidak | `true` pada HTTPS/produksi, `false` untuk lokal HTTP |

## 5. Pengujian & Benchmark
```bash
npm run lint                               # Cek ESLint + batas modul hexagonal
npm run typecheck                          # Cek TypeScript strict
npm test                                   # Jalankan 42 tes Vitest (unit, kontrak, skenario, konkurensi)
npm run build                              # Build produksi Next.js
npx tsx scripts/seed-and-benchmark.ts      # Benchmark 10.000 pesanan (p95 daftar & pencarian)
npm run test:e2e                           # Playwright E2E (desktop 1440, tablet 768, mobile 320)
```

## 6. Dokumentasi Proyek
- [Ringkasan Pemahaman](docs/ringkasan-pemahaman.md)
- [Keputusan Teknis & Arsitektur](docs/keputusan.md)
- [Laporan Performa & NFR-02](docs/performa.md)
- [Hasil 14 Skenario UAT](docs/uat-hasil.md)
- [Checklist Definition of Done](docs/definition-of-done.md)
