# Catatan Keputusan Teknis & Arsitektur (`docs/keputusan.md`)

Dokumen ini mencatat seluruh keputusan teknis, penyesuaian skema, dan resolusi ambiguitas dari [PRD_Omnichannel_Pesanan_AGF.md](file:///d:/project-agf/docs/PRD_Omnichannel_Pesanan_AGF.md) beserta alasannya.

---

## K-01 · Struktur Repositori dan Strategi URL (Multi-Sistem Internal + Website Eksternal)
- **Keputusan**: Menggunakan **satu repositori Next.js (App Router)** di root `d:\project-agf` dengan pemisahan route group:
  - `src/app/(storefront)/` untuk website eksternal publik (URL root `/`, `/produk`, `/lacak`, dll.).
  - `src/app/(staf)/staf/...` untuk sistem internal staf (mis. `/staf/pesanan`, `/staf/tinjauan`, `/staf/scan`, `/staf/simulator`, dan modul internal mendatang seperti `/staf/gudang`, `/staf/produksi`, `/staf/keuangan`).
  - `src/app/api/v1/` untuk seluruh REST API versi 1.
- **Alasan**:
  - Satu codebase memudahkan berbagi design system AGF, komponen UI, tipe TypeScript, dan skema Drizzle tanpa duplikasi.
  - Secara produksi nanti, **1 domain terpisah (subdomain) lebih aman daripada 1 link publik bercampur**: misalnya `agf.id` (storefront) dan `app.agf.id` (staf internal, sesuai Base URL di PRD Bagian 12: `https://app.agf.id/api/v1`). Dengan struktur route group Next.js ini, di lokal cukup 1 server (`localhost:3000/` dan `localhost:3000/staf/...`), dan saat deploy ke produksi dapat langsung dipetakan ke dua subdomain lewat Next.js middleware/reverse proxy tanpa membongkar kode.

## K-02 · Skema Tabel Tambahan & Penyesuaian dari PRD Bagian 8.1
Atas persetujuan pemilik proyek, tabel pendukung berikut ditambahkan agar seluruh FR/NFR dapat dijalankan secara konsisten di PostgreSQL 16:
1. **`login_attempts`** (Tahap 1): Mencatat stempel waktu login gagal per akun untuk menegakkan rate limit 5 percobaan gagal per 15 menit (PRD 11.5).
2. **`idempotency_keys`** (Tahap 1): Implementasi `IdempotencyStore` persisten untuk header `Idempotency-Key` pada seluruh endpoint tulis (PRD Bagian 12 & NFR-01).
3. **`pengguna.nama`**: Ditambahkan kolom `nama VARCHAR(120) NOT NULL DEFAULT ''` pada tabel `pengguna` agar klaim JWT `nama` (PRD 11.1) bersumber langsung dari database.
4. **Partial Unique Index `uq_penugasan_global_peran`**: Ditambahkan di `penugasan_peran (pengguna_id, peran) WHERE toko_id IS NULL` karena `UNIQUE (pengguna_id, peran, toko_id)` di PostgreSQL memperlakukan nilai `NULL` sebagai berbeda.
5. *(Direncanakan untuk Tahap 2–5)*: `pemetaan_status_kanal` (FR-2.4), pengaturan SLA batas kirim (FR-6.2), tiket retur ringkas (`POST /returns`, FR-6.4), dan notifikasi dalam aplikasi (FR-7.1).

## K-03 · Resolusi Kontradiksi Minor di PRD
1. **Tipe kolom terenkripsi `pesanan`**: Mengikuti PRD Bagian 8.1 — `nama_penerima_enc`, `hp_enc`, dan `alamat_enc` bertipe `BYTEA` (menyimpan format `key_id | nonce | authTag | ciphertext`), bukan `VARCHAR` seperti pada diagram ERD.
2. **`antrean_tinjauan`**: Mengikuti PRD Bagian 8.1 (`baris_id` nullable + `pesanan_id` NOT NULL) disertai partial unique index tambahan pada `(pesanan_id, alasan) WHERE baris_id IS NULL AND status = 'terbuka'` agar konflik level pesanan tidak ganda.
3. **`status_log.sumber`**: Mengikuti PRD Bagian 8.1 (`'staf'`, `'simulator'`, `'sistem'`), sehingga ingest dari simulator dicatat dengan `sumber = 'simulator'`.
4. **Pencarian nama pembeli terenkripsi (FR-4.4 vs NFR-04)**: Akan menggunakan kolom **blind index** (`nama_penerima_bidx` berupa array/token HMAC-SHA256 ter-normalisasi dengan kunci terpisah `BLIND_INDEX_KEY_HEX`) pada Tahap 2/3 agar pencarian ≤ 1 detik pada 10.000 pesanan tanpa pernah menyimpan plaintext.
5. **Retry kegagalan adapter (NFR-06 vs UAT-14)**: Mengikuti UAT-14 & backoff NFR-06 dengan parameter konfigurabel (default **3 kali retry** setelah percobaan awal = 1s, 2s, 4s, dapat dinaikkan hingga 5 via konfigurasi).
6. **Format resi uji & QR batch**: Resi uji memakai prefix `AGF-RSI-<KODE_EKSP>-<ID>` (mudah dibedakan dari resi nyata), dan QR batch produksi memakai prefix `AGF-BCH-...` yang ditolak di endpoint scan resi dengan `422 WRONG_CODE_TYPE`.
7. **Notifikasi WhatsApp internal (FR-7.2)**: Diimplementasikan melalui port `NotificationSender` dengan **adapter simulator/log** (tanpa koneksi ke WhatsApp Business API sungguhan).
8. **Mutasi stok keluar saat pickup (FR-5.6)**: Diimplementasikan lewat port `InventoryWriter` / stub idempoten di modul `inventory` sehingga tidak menulis langsung ke tabel modul lain dan menjaga batas arsitektur hexagonal.
9. **Dekripsi PII di `GET /orders/{order_id}` (UAT-13 & 11.2)**: Respons daftar & detail default ter-mask; dekripsi penuh hanya untuk peran berhak (`owner`, `sales_admin`, `fulfillment`) melalui parameter eksplisit `?reveal_pii=true` dan wajib menulis entri `audit`.
10. **Visual UI**: Tata letak mengikuti screenshot modul E-Commerce > Pesanan; seluruh warna, tipografi (Poppins SemiBold + Inter), ukuran tombol (48 px), input (56 px), badge (36 px), dan spacing (8 pt) mengikuti Style Guide AGF v1.0, dengan dukungan 3 kanal (Shopee, TikTok, Tokopedia).

## K-04 · Infrastruktur Database Lokal
- Disediakan [docker-compose.yml](file:///d:/project-agf/docker-compose.yml) dengan image `postgres:16-alpine` (zona waktu `UTC`) serta [.env.example](file:///d:/project-agf/.env.example) tanpa kredensial produksi.
- Untuk pengujian otomatis (`npm test`), layanan domain & use case diuji melalui port hexagonal dengan in-memory repository agar dapat berjalan cepat dan deterministik di lingkungan tanpa Docker aktif, sementara migrasi Drizzle SQL tetap dihasilkan dan siap dijalankan ke PostgreSQL 16.

## K-05 · Aturan Logika Ekspedisi & Sumber Pengaturan (Marketplace vs Internal)
- **Keputusan**:
  1. Ekspedisi pada pesanan marketplace (Shopee, TikTok Shop, Tokopedia) secara default **diatur oleh Marketplace/pembeli** (`diatur_oleh: "marketplace"`). Aksi **Atur Pengiriman** default menggunakan `SESUAI_PESANAN` sehingga tidak menimpa ekspedisi pembeli pada operasi massal campuran.
  2. Jika admin/internal melakukan override ekspedisi secara manual (`diatur_oleh: "internal"`), sistem memvalidasi dua aturan domain di `ekspedisi-rules.ts`:
     - **Kesesuaian kanal**: kurir `SPX` (`SPX_HEMAT`, `SPX_STANDARD`, `SPX_SAMEDAY`) hanya diizinkan untuk kanal `shopee` dan ditolak (`EKSPEDISI_KANAL_MISMATCH`) pada `tiktok` maupun `tokopedia`.
     - **Proteksi SLA**: pesanan `instant/sameday` tidak boleh diturunkan ke layanan `reguler` (`SLA_DOWNGRADE_FORBIDDEN`).
  3. Setiap kartu pesanan menampilkan lencana sumber ekspedisi secara eksplisit (`Diatur Marketplace` vs `Diatur Internal`).

## K-06 · Modul Produksi & Tracker QR Batch (Aurora → AGF)
- **Acuan**: Laporan Analisis Operasional AGF Bab 9 (*Tracker QR dan Stock Opname*).
- **Keputusan**:
  1. Menambahkan peran `'produksi'` (Tim Produksi Aurora — Rajut, Finishing & QC) pada `PERAN_LIST` dan constraint `chk_penugasan_peran` di PostgreSQL.
  2. Tabel `batch_produksi` dan `jejak_batch` (migrasi `0005_produksi_qr_batch.sql`) melacak 8 tahap: `rajut → di_obras → kembali_obras → qr_terbit → oven → qc_selesai → dilepas → diterima_gudang`.
  3. **Aturan QR Batch (UC-35A & UC-35B)**: QR batch (`AGF-BCH-...`) hanya boleh terbit setelah bukti kembali dari obras/makloon dan sebelum oven; cetak ulang bersifat idempoten (mengembalikan token sama tanpa mengubah jumlah); layar `/staf/produksi/telusuri` menerima QR batch dan menolak QR resi (`AGF-RSI-...`) dengan `WRONG_CODE_TYPE`, serta tidak membukukan mutasi stok.
  4. **Pemisahan Tanggung Jawab Serah Aurora → AGF (UC-09C & UC-09D)**: Finishing melepas barang baik hasil QC (`lepas_ke_agf`), lalu hanya peran `warehouse` atau `owner` yang dapat mengonfirmasi terima (`terima_gudang`). Konfirmasi terima otomatis mencatat baris baru di `PO Masuk` dan menambah kolom `Masuk` pada Kartu Stok AS-IS.

## K-07 · Modul Keuangan & Rekonsiliasi Payout (Khusus Owner)
- **Acuan**: Google Sheets AS-IS AGF (`Recap PL`, `Dana Cair Bulan Ini/Depan`, `Income TikTok Bulan Ini/Depan`, `Sales Shopee`, `Sales TikTok-Tokopedia`, `Sales WhatsApp/Offline`) dan Laporan Analisis AGF (pemisahan data keuangan).
- **Keputusan**:
  1. **Akses Khusus Owner (`canViewFinance`)**: HPP, margin, potongan marketplace, dan Recap P/L hanya dapat dibuka oleh peran `owner`. Peran lain yang mengakses `/staf/keuangan` akan melihat layar akses dibatasi tanpa memuat data sensitif.
  2. **Basis Akrual 3 Kolom**: `Order Bulan Ini (Resmi)` = `Dicairkan Bulan Ini` + `Pending (Cair Bulan Depan)`, dengan validasi silang otomatis `Gross + Potongan = NETT` dan `Gross Profit = NETT − HPP − Kerugian Barang Hilang`.
  3. **Alarm Rekonsiliasi**: Order selesai yang belum masuk laporan pencairan manapun (`belum_cocok`) dipisahkan dari angka resmi dan ditampilkan pada banner peringatan hingga dicocokkan oleh Owner.
  4. **Skema DB**: Tabel `rekonsiliasi_payout` (migrasi `0006_keuangan_rekonsiliasi.sql`) memakai `NUMERIC(16,2)` untuk seluruh nominal uang dan siap diekspor ke CSV untuk *Combined Income Statement*.

## K-08 · Website Eksternal Storefront B2C & Pemisahan Link Development/Production
- **Acuan**: Desain Figma Make (`AGF Studio Collection Storefront`) dan Laporan Analisis AGF Bab 10.
- **Keputusan**:
  1. **Satu Repositori, Dua Link Terpisah Penuh**: Dikendalikan melalui `src/middleware.ts` dan variabel `NEXT_PUBLIC_APP_SURFACE`:
     - `storefront`: Hanya menyajikan Website Eksternal B2C (`/`, `/panduan`, `/grosir`, `/checkout`) dan memblokir `/staf/*` (404) agar pelanggan tidak pernah melihat sistem internal.
     - `internal`: Hanya menyajikan Sistem Internal Staf (`/staf/*`) dan mengarahkan `/` serta rute storefront langsung ke `/staf/login`.
     - Lokal: `npm run dev:store` (`http://localhost:3000`) dan `npm run dev:internal` (`http://localhost:3001`).
  2. **Isolasi Tema CSS**: Seluruh tampilan editorial Storefront (font `DM Sans`, `Barlow Condensed`, `Instrument Serif`, sudut `0px`, palet `#ffffff`/`#111111`/`#bd3628`) diisolasi di kelas `.sf-theme` pada `src/app/(storefront)/layout.tsx` agar tidak mengubah token `--agf-*` pada ruang kerja staf.
  3. **Domain `storefront`**: Modul murni `src/modules/storefront/domain/catalog.ts` didaftarkan pada `eslint.config.mjs` dan memuat 13 artikel katalog AGF (`A01`–`A13`), Paket 3/5 Casual, diskon grosir bertingkat MOQ 24 (kelipatan 12), dan kalkulator estimasi custom.

## K-09 · Revisi Portal Staf: Beranda Berbasis Pekerjaan, Pemisahan Sesi Demo vs Live, dan Penegakan RBAC Server
- **Acuan**: `Laporan_Analisis_AGF_Rapi.docx` (§7.1, §7.3, Bab 8, §10.6, §12.7).
- **Keputusan**:
  1. **Login Tunggal + Pengisian Otomatis Demo Terisolasi (`/staf/login`)**: Kartu pemilihan peran dihapus. Mode prototipe menampilkan label *"Mode demo • data uji"* dan dropdown *"Isi otomatis akun demo"* dengan kredensial sintetis (`@agf.test`) yang hanya mengisi form (tidak membuat sesi). Endpoint live (`POST /api/v1/auth/login`) secara eksplisit menolak email `@agf.test` (`403 FORBIDDEN_SCOPE`).
  2. **Sesi Tertandatangani HttpOnly & Multi-Penugasan (`agf_staf_session`)**: Sesi staf memuat `accountId` tetap, `mode` (`demo` | `live`), `activeAssignmentId`, dan daftar `assignments` (peran + zona). Mengganti penugasan (`POST /api/v1/auth/switch-assignment`) hanya memilih dari penugasan aktif milik akun yang sama dan tidak pernah mengubah `accountId`.
  3. **Aturan Bersama & Penegakan Server (`portal-rbac.ts` + `/api/v1/staf/*`)**:
     - `StafShell` memakai satu sidebar desktop + bottom nav mobile dan hanya menampilkan menu yang berhak diakses peran aktif.
     - `/staf/portal` menjadi beranda berbasis pekerjaan (Owner → *Antrean keputusan*, Finance → *Antrean rekonsiliasi*, Gudang → *Tugas hari ini*) dengan satu tindakan primer dan sisanya sekunder.
     - HPP, margin, dan Recap P/L lengkap dihapus dari respons JSON & CSV server untuk semua peran selain `owner` (termasuk `finance`).
     - Opname (`UC-11`, `UC-12A/B`): saldo buku tetap selama draft & menunggu; anti-self-approval menolak persetujuan dari `accountId` yang sama meski berganti peran (`403 SELF_APPROVAL_FORBIDDEN`); persetujuan berulang ditolak (`409 ALREADY_DECIDED`) agar mutasi ledger selalu tepat satu.
     - Retur & Refund (`UC-19A–E`, `UC-20A–B`): memisahkan `statusFisik` dan `statusDana`; Finance hanya bisa memproses pembayaran jika `statusDana === "disetujui_owner"`.
     - Sesi `live` tidak pernah disajikan data sintetis demo (`501 LIVE_MODULE_UNAVAILABLE` / status jujur belum terhubung).
  4. **Gap & Keputusan yang Masih Perlu Validasi Owner**:
     - Modul `Purchasing` (vendor, PO bahan baku, klaim retur pemasok), `PPC` (kapasitas mesin, jadwal/lembur), dan `System Admin` (backup/uji pemulihan) belum memiliki backend penuh — tidak disamakan dengan peran yang lebih luas.
     - Integrasi PostgreSQL live untuk `inventory`, `production`, `finance`, dan `returns` (Tahap 13) belum aktif pada branch ini; seluruh alur baru terverifikasi pada repository sintetis server terisolasi.
     - Pembagian penugasan orang nyata ke peran operasional (§7.1: usulan Kak Wimar, Mas Ilham, Mas Kiki) masih perlu konfirmasi Owner sebelum migrasi produksi.
     - Pengukuran NFR-06 (target ≤2 menit opname satu batch di HP oleh petugas baru) belum diukur dengan responden manusia di lapangan.


## 15 Desember 2026 — Review storefront lokal

Sesi email simulasi memisahkan wishlist dan pesanan di browser. Pesanan tanpa identitas lama tidak dikaitkan otomatis. Pembayaran dan wishlist membutuhkan login. Rating sekali setelah diterima. Usulan retur satu kali dalam 14 hari sejak konfirmasi, dengan alasan, uraian, dan foto lokal. Menunggu validasi kebijakan AGF. RFQ menghitung ulang diskon per artikel.

## K-10 · Finishing Luxury Editorial Storefront, Style Studio & Portal B2B (100% Identitas AGF)
- **Keputusan**: Menyempurnakan tampilan editorial mewah dan alur lengkap storefront B2C & B2B (`https://agf-storefront.vercel.app/`) tanpa mengubah palet 50-30-20 AGF (`#F9FAFB`, `#FFFFFF`, `#F3F4F6`, `#111827`, `#0EA5E9`, `#C026D3`, `#10B981`, `#EAB308`), tipografi utama (`Poppins` Bold + `Inter`), maupun konsep brand AGF (`CloudHero` langit cerah, ikonografi pixel AGF, Soft Knit Gray product cutouts, Panduan Wudhu 3 langkah, Inspirasi OOTD, dan AGF for Business).
- **Elemen yang Diimplementasikan**:
  1. **Tipografi Resmi AGF & Hairline Craft (`globals.css`, `layout.tsx`)**: Memuat `Poppins` (Bold untuk headline) dan `Inter` (body, label uppercase tracked, dan harga IDR `tabular-nums`) secara self-hosted melalui `next/font/google` sesuai AGF Desktop UI Style Guide. Menambahkan micro-grain canvas (`.sf-atelier-grain`), permukaan Deep Black halus (`.sf-atelier-dark`), double-inset frame dengan siku L-bracket (`.sf-frame` & `.sf-frame-dark`), garis bawah animasi (`.sf-hover-underline`), dan kurva gerak decelerated luxury (`cubic-bezier(0.22, 0.8, 0.2, 1)`).
  2. **Hero Bersih, Orbital Atelier Dial & Preloaded Colourway (`cloud-hero.tsx`, `agf-featured-showcase.tsx`)**: Pedestal putih solid `#FFFFFF` + kotak kanan Soft Knit Gray `#F3F4F6` dengan cincin kalibrasi SVG konsentris (`AgfOrbitalDial`) dan seluruh foto cutout ter-preload agar pergantian warna instan tanpa jeda kosong.
  3. **Living Chapter Telemetry HUD & Bab Deep Black Atelier (`agf-chapter-telemetry.tsx`, `agf-atelier-section.tsx`)**: Rel bab kanan yang non-intrusif, bab kontras *05 / Atelier & Kerajinan Aurora* dengan penomoran normal `01`–`04`, kartu spesifikasi taktil, dan status *Produksi Aktif*.
  4. **Akun Google, Checkout QRIS/VA/E-Wallet & Lacak Rute (`storefront-store.ts`, `storefront-shell.tsx`, `checkout/page.tsx`, `akun/page.tsx`)**: Sign-in akun Google pelanggan dengan foto profil & edit alamat, layar pembayaran QRIS scannable / Virtual Account BCA-Mandiri-BNI / E-Wallet beserta timer, serta pelacakan perjalanan paket per lokasi kota (`Cimahi → Hub Bandung → Kota Tujuan`).
  5. **Fit & Look Guide: AGF Style Studio + Pinterest Mix & Match (`agf-style-studio.tsx`, `panduan/page.tsx`)**: Studio padu padan 3 kolom dengan panggung 360° turntable + mode Lookbook + skor Gaya & Fit, dilanjutkan papan inspirasi Masonry bergaya Pinterest yang terhubung langsung ke studio.
  6. **Portal B2B Fokus Pelanggan & Dokumen Resmi A4 (`grosir/page.tsx`, `agf-b2b-document-modal.tsx`)**: Alur pelanggan B2B transparan (pengajuan Grosir RFQ & Custom, persetujuan/revisi penawaran, konfirmasi transfer DP 30% & pelunasan 70%, status read-only saat diproses internal Aurora/Finance) dilengkapi 4 pratinjau dokumen formal standar korporasi Indonesia siap cetak A4 (*Quotation*, *Proforma Invoice DP 30%*, *Berita Acara QC Batch QR*, dan *Invoice Pelunasan 70% & Surat Jalan*).
  7. **Aksesibilitas & Reduced Motion**: Seluruh animasi dilindungi `@media (prefers-reduced-motion: reduce)` dan mempertahankan tombol primer 48 px (`h-12`) serta target sentuh minimal 44 px.

## Padu padan 360° di Panduan

Studio menampilkan dua kaki dengan bawahan, kaus kaki dan sepatu dalam satu adegan Three.js. Ketiga pilihan dapat diubah secara terpisah. Perubahan pilihan dan pembatalan mempertahankan sudut pandang. Bawahan dan sepatu merupakan contoh gaya. Harga serta isi keranjang tetap mengacu pada artikel kaus kaki yang dipilih. Model tidak mengukur ukuran tubuh atau kecocokan fisik. Foto katalog tetap tersedia jika WebGL tidak didukung.

### Pemetaan rajutan ke model

Studio memakai foto katalog lokal sebagai sumber warna, motif dan logo 13 artikel. Profil di `knit-texture.ts` mengacu pada foto 933 × 1400 piksel. Jika foto diganti, periksa titik manset, sisi betis dan pergelangan, lalu uji tampilan depan serta belakang di mode perbesar. Navy Playground juga menggunakan dua sudut samping. Pola diteruskan di sisi yang tidak terdokumentasi. Hasilnya merupakan visualisasi produk, bukan pengukuran fisik atau hasil pemindaian 3D. Batas jari dan tumit tertutup sepatu. Foto katalog tetap menjadi acuan utama.
