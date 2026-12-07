# Checklist Definition of Done — v1.0 (`docs/definition-of-done.md`)

Mengacu pada **PRD Bagian 17 (Definition of Done v1.0)**:

- [x] **Simulator**: tiga kanal (`shopee`, `tiktok`, `tokopedia`) dapat dijalankan dengan tujuh skenario uji (`normal`, `duplikat`, `sku_tak_dikenal`, `batal`, `belum_dibayar`, `instant_sameday`, `konflik_payload`), riwayat run tercatat di `sim_run`, dan run ganda ditolak `409 RUN_IN_PROGRESS`.
  - *Bukti*: `src/modules/channel-simulator/`, `src/app/api/v1/simulator/runs/`, `src/app/(staf)/staf/simulator/page.tsx`, `adapter-contract.test.ts` (9/9 lulus), `simulator-service.test.ts` (3/3 lulus).
- [x] **Ingest**: pesanan baru, duplikat, dan konflik diproses sesuai FR-2.3, serta tidak ada pesanan ganda (UAT-02, UAT-04).
  - *Bukti*: `src/modules/channel-ingest/`, `ingest-service.test.ts` (10/10 lulus termasuk tes konkurensi).
- [x] **Pemetaan**: SKU tak dikenal tertahan di `antrean_tinjauan`, dan dapat dipetakan tanpa membuat ulang pesanan (UAT-03).
  - *Bukti*: `src/modules/sku-mapping/`, `src/app/api/v1/review-queue/`, `src/app/(staf)/staf/tinjauan/page.tsx`, `sku-mapping-service.test.ts` (3/3 lulus).
- [x] **Daftar**: summary bar 7 tahap (cache 15 detik), filter kombinasi (Marketplace 3 kanal, 9 Ekspedisi, Batas Kirim), pencarian, dan cursor pagination (tanpa `OFFSET`) berfungsi di desktop dan HP.
  - *Bukti*: `src/modules/order-management/`, `src/components/orders/orders-dashboard.tsx`, `order-service.test.ts` (6/6 lulus).
- [x] **Fulfillment**: satu pesanan dapat berjalan dari Diproses Admin sampai Selesai, termasuk atur pengiriman non-atomik (UAT-07), resi uji `AGF-RSI-...`, scan QR resi idempoten (UAT-08), penolakan QR batch (UAT-09), packing, pickup dengan mutasi stok keluar 1×, dan lacak paket.
  - *Bukti*: `src/modules/shipping-fulfillment/`, `src/app/api/v1/shipments/`, `src/app/(staf)/staf/scan/page.tsx`, `src/app/(staf)/staf/lacak/page.tsx`, `fulfillment-service.test.ts` (4/4 lulus).
- [x] **Keamanan**: akses lintas toko ditolak (`404 NOT_FOUND`), Demo Tester di toko produksi ditolak (`403 FORBIDDEN_SCOPE`), data penerima ter-mask, dan audit dekripsi tercatat (UAT-10, UAT-11, UAT-13), ditambah rate limit login 5×/15m, refresh token rotasi, Argon2id, dan HMAC-SHA256 ingest.
  - *Bukti*: `auth-service.test.ts` (7/7 lulus), `order-service.test.ts`, `simulator-service.test.ts`.
- [x] **Konkurensi**: perubahan status bersamaan tidak merusak data (UAT-12: satu berhasil, satu `409 VERSION_CONFLICT`), dan dua ingest identik bersamaan menghasilkan satu pesanan.
  - *Bukti*: `simulator-service.test.ts` (UAT-12), `ingest-service.test.ts`.
- [x] **Performa**: p95 daftar (`43.25 ms` ≤ 2.000 ms) dan pencarian (`20.74 ms` ≤ 1.000 ms) memenuhi NFR-02 pada 10.000 pesanan uji.
  - *Bukti*: `scripts/seed-and-benchmark.ts` dan [performa.md](file:///d:/project-agf/docs/performa.md). *(Catatan: verifikasi `EXPLAIN ANALYZE` live pada PostgreSQL 16 siap dijalankan begitu Docker Desktop aktif di lokal.)*
- [x] **Kepatuhan**: data penerima dienkripsi AES-256-GCM di level aplikasi dengan `key_id` dan nonce acak, serta field penerima pada JSONB `ingest_event.payload` juga terenkripsi.
  - *Bukti*: `src/shared/security/encryption.ts`, `ingest-service.test.ts`.
- [x] **Lintas perangkat**: layar scan HP satu tangan dan daftar pesanan responsif pada viewport 320, 768, dan 1440 px tanpa overflow.
  - *Bukti*: `playwright.config.ts` & `tests/e2e/omnichannel-prototype.spec.ts`.
