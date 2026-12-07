# Ringkasan Pemahaman — Modul Omnichannel Pesanan AGF (Mode Simulasi)

Dokumen ini disusun setelah membaca secara menyeluruh seluruh sumber acuan wajib:
1. [PRD_Omnichannel_Pesanan_AGF.md](file:///d:/project-agf/docs/PRD_Omnichannel_Pesanan_AGF.md) (prioritas 1)
2. [AGF • Style guide & UI design system.pdf](file:///d:/project-agf/docs/AGF%20%E2%80%A2%20Style%20guide%20%26%20UI%20design%20system.pdf) (prioritas 2)
3. [Screenshot modul E-Commerce.jpeg](file:///d:/project-agf/docs/Screenshot%20modul%20E-Commerce.jpeg) (prioritas 3)

---

## 1. Kondisi Repository Saat Ini

Hasil pemeriksaan direktori kerja `d:\project-agf`:
- **Status Git**: Direktori saat ini **belum merupakan Git repository** (folder `.git` tidak ditemukan; belum terhubung ke remote `https://github.com/FarrellJoe/AGF-Aurora-System.git`, belum ada branch `main`, belum ada `.gitignore`).
- **Kode & Migrasi**: Belum ada kode aplikasi, `package.json`, `README.md`, ataupun folder `drizzle/`.
- **Berkas yang sudah ada** (seluruhnya berada di `docs/`, bukan `docs/prd/`):
  - `docs/PRD_Omnichannel_Pesanan_AGF.md`
  - `docs/AGF • Style guide & UI design system.pdf`
  - `docs/Screenshot modul E-Commerce.jpeg`
  - `docs/Laporan_Analisis_AGF_Rapi.docx`
  - `docs/panduan_master_analisis_dan_perancangan_sistem_informasi_apsi.md`

---

## 2. Daftar Modul dan Urutan Dependensi

Arsitektur menggunakan **Hexagonal Architecture (Ports & Adapters)** dengan arah dependensi satu arah (dicek oleh lint batas modul):

| Urutan | Modul | Tanggung Jawab Utama | Bergantung Pada |
| :---: | :--- | :--- | :--- |
| 1 | `auth-access` | Autentikasi (JWT 15 menit, refresh token opaque + rotasi, cookie `HttpOnly/Secure/SameSite=Strict`, Argon2id), otorisasi peran (`owner`, `sales_admin`, `fulfillment`, `warehouse`, `demo_tester`) dan cakupan toko (`penugasan_peran`), rate limit login, sesi. | `shared` |
| 2 | `sku-mapping` | Pemetaan `listing_id_asal` per toko ke `item` (`sku_internal`) secara unik untuk mapping aktif. | `auth-access`, `shared` |
| 3 | `channel-ingest` | Port keluar `ChannelOrderSource`, adapter simulasi (Shopee, TikTok, Tokopedia), penyimpanan payload mentah + SHA-256 `payload_hash` di `ingest_event`, deduplikasi, normalisasi status kanal, enkripsi data penerima (AES-256-GCM), pengelolaan `antrean_tinjauan`. | `auth-access`, `sku-mapping`, `shared` |
| 4 | `order-management` | Daftar pesanan terpadu (cursor pagination tanpa `OFFSET`), summary bar 7 tahap (cache 15 detik), detail pesanan, masking & audit dekripsi penerima, catatan tim, aturan transisi status + `status_log` (optimistic locking `versi`), perubahan status mundur oleh Owner, tiket retur ringkas. | `channel-ingest`, `inventory` (port baca `InventoryReader`), `shared` |
| 5 | `shipping-fulfillment` | Atur pengiriman (massal non-atomik per pesanan), penerbitan resi uji unik per ekspedisi, cetak label QR resi (menolak QR batch), scan QR resi idempoten, konfirmasi packing, konfirmasi pickup kurir (mencatat mutasi stok keluar 1x), pembaruan status kirim, lacak paket. | `order-management`, `shared` |
| 6 | `channel-simulator` | Antarmuka dan layanan penguji untuk memilih kanal & toko aktif, menjalankan 7 skenario uji dengan `seed`, riwayat `sim_run`, pencegahan run ganda (`409 RUN_IN_PROGRESS`), penanda `mode_uji`. | `channel-ingest` (port), `auth-access`, `shared` |
| — | `inventory` *(stub)* | Di luar cakupan implementasi penuh; hanya menyediakan port baca `InventoryReader`, stub, dan tabel referensi `item`. | — |
| — | `shared` | Standar error respons API, `IdempotencyStore`, `audit`, enkripsi AES-256-GCM (`key_id`), masking penerima, konfigurasi, logging terstruktur JSON. | — |
| — | `worker` | Proses ingest terjadwal (Penjadwal) dan outbox/notifikasi. | Layanan modul terkait |

**Aturan batas modul yang akan ditegakkan oleh lint:**
- `domain/` murni: dilarang mengimpor Drizzle, Next.js, React, atau SDK kanal.
- `app/` (halaman & route handler) hanya memanggil `services/`, tidak langsung ke `repositories/`.
- Modul tidak boleh mengimpor `repositories/` milik modul lain.
- Format payload kanal hanya boleh berada di `adapters/`.
- Penggantian adapter simulasi ke API resmi tidak mengubah domain dan diverifikasi dengan contract test.

---

## 3. Daftar Kebutuhan Fungsional (FR)

### 3.1 Simulator Kanal (`channel-simulator`)
- **FR-1.1**: Pilih kanal (`shopee`, `tiktok`, `tokopedia`) dan toko simulasi berstatus aktif di tabel `toko`.
- **FR-1.2**: Jalankan 7 skenario uji (`normal`, `duplikat`, `sku_tak_dikenal`, `batal`, `belum_dibayar`, `instant_sameday`, `konflik_payload`) dengan `run_id` dan `seed` deterministik.
- **FR-1.3**: Tombol **Sinkronkan** di halaman Pesanan memicu run simulasi untuk semua toko aktif; mencegah run ganda (status "Menyinkronkan…", `409 RUN_IN_PROGRESS`).
- **FR-1.4**: Riwayat run (`sim_run`) mencatat jumlah baru, duplikat, tinjauan, gagal, waktu mulai & selesai.
- **FR-1.5**: Hanya peran `owner` dan `demo_tester` yang dapat mengakses simulator; run pada toko produksi wajib bertanda `mode_uji = true` dan `demo_tester` ditolak di toko produksi (`403 FORBIDDEN_SCOPE`).

### 3.2 Ingest, Normalisasi, dan Deduplikasi (`channel-ingest`)
- **FR-2.1**: Simpan payload mentah + `payload_hash` (SHA-256) di `ingest_event` sebelum diproses (retensi min. 90 hari).
- **FR-2.2**: Identitas unik pesanan adalah kombinasi `(toko_id, id_asal)`.
- **FR-2.3**: Deduplikasi: `(toko_id, id_asal)` sama + `payload_hash` sama → abaikan (`duplikat`); `payload_hash` beda → masuk `antrean_tinjauan` (`konflik_payload`), pesanan asli tidak berubah.
- **FR-2.4**: Normalisasi status asli kanal ke status internal melalui pemetaan status kanal; status tak dikenal masuk `antrean_tinjauan`.
- **FR-2.5**: Enkripsi AES-256-GCM level aplikasi untuk nama, HP, dan alamat penerima; `kota` (dan kode pos jika ada) tidak dienkripsi agar dapat difilter.
- **FR-2.6**: Penanganan pengecualian: SKU tak dikenal, harga nol tanpa keterangan, atau qty nol masuk `antrean_tinjauan`; pesanan tetap tersimpan (`diproses_admin`) tetapi pengiriman diblokir sampai tinjauan selesai.

### 3.3 Pemetaan SKU & Antrean Tinjauan (`sku-mapping`)
- **FR-3.1**: Sales Admin mengelola pemetaan `(toko_id, listing_id_asal)` ke `item_id` (satu listing ke satu SKU aktif).
- **FR-3.2**: Tinjauan SKU tak dikenal: pilih SKU lalu "Petakan dan lanjutkan"; pesanan tertahan berpindah ke daftar utama tanpa membuat ulang.
- **FR-3.3**: Pemetaan berulang: pesanan berikutnya dengan listing yang sama otomatis terpetakan.
- **FR-3.4**: Pemrosesan ulang pesanan tertahan tanpa membuat pesanan baru.

### 3.4 Daftar Pesanan Terpadu (`order-management`)
- **FR-4.1**: Summary bar 7 tahap yang dapat diklik sebagai filter: Diproses Admin, Menunggu Diresi, Sudah Diresi, Menunggu Pickup, Dikirim, Selesai, dan Belum Dibayar.
- **FR-4.2**: Filter kombinasi bertingkat: Marketplace (Semua, Shopee, TikTok, Tokopedia), Toko (sesuai kanal), Ekspedisi (SPX Hemat, SPX Standard, SPX Sameday, J&T Express, JNE Trucking, JNE Reguler, J&T Cargo, GoSend Same Day, Instant & Sameday).
- **FR-4.3**: Filter batas kirim: Semua, Kurang dari 24 jam, Sudah lewat (tanda merah + "Lewat X jam"), dan Ada catatan.
- **FR-4.4**: Pencarian berdasarkan nomor pesanan, nomor resi, nama pembeli (jika berhak), dan SKU (≤ 1 detik pada 10.000 pesanan).
- **FR-4.5**: Kartu pesanan per toko dengan kolom Produk, Pembayaran, Penerima (kota tampil), Pengiriman, Waktu (dibayar & batas kirim), dan Catatan Tim.
- **FR-4.6**: Lencana sumber kanal (`SHOPEE`, `TIKTOK`, `TOKOPEDIA`) dan kode toko; warna selalu disertai teks.
- **FR-4.7**: Pilih banyak (checkbox per pesanan + "Pilih semua di halaman ini", pilihan tidak hilang saat pindah halaman) dan aksi massal: Atur Pengiriman & Tandai Packing.
- **FR-4.8**: Detail pesanan: baris produk lengkap, `status_log`, catatan tim, ID asal kanal, dokumen resi; data penerima hanya tampil sesuai peran.
- **FR-4.9**: Indikator waktu sinkron terakhir di header + tombol **Sinkronkan**.
- **FR-4.10**: Cursor pagination (default 50, maks 100 baris/halaman, tanpa `OFFSET`).

### 3.5 Atur Pengiriman, Resi, dan Packing (`shipping-fulfillment`)
- **FR-5.1**: Atur pengiriman (tunggal/massal, non-atomik per pesanan) dari `diproses_admin` → pilih ekspedisi → terbitkan resi uji unik → status `menunggu_diresi`.
- **FR-5.2**: Pesanan Instant/Sameday yang lewat batas diberi penanda merah, tetap bisa diatur pengirimannya, dan keterlambatan dicatat di `status_log` dengan alasan.
- **FR-5.3**: Cetak label resi (tunggal/massal) berisi QR resi (bukan QR batch); layar scan resi menolak QR batch (`422 WRONG_CODE_TYPE`).
- **FR-5.4**: Scan QR resi (HP, ZXing Browser) memindahkan `menunggu_diresi` → `sudah_diresi` secara idempoten (scan ulang `perubahan: false`, tanpa log baru).
- **FR-5.5**: Konfirmasi packing: `sudah_diresi` → `menunggu_pickup`.
- **FR-5.6**: Konfirmasi pickup kurir: `menunggu_pickup` → `dikirim`, mutasi stok keluar dicatat tepat sekali.
- **FR-5.7**: Pembaruan status pengiriman: `dikirim` → `selesai` (via skenario simulator `sumber = simulator` atau konfirmasi staf).
- **FR-5.8**: Lacak paket (`GET /shipments/track/{resi}`) menampilkan riwayat status internal dan simulator.

### 3.6 Catatan Tim, Batas Kirim, dan Retur Ringkas
- **FR-6.1**: Catatan tim per pesanan (maks 500 karakter) dengan penulis dan waktu.
- **FR-6.2**: Perhitungan `batas_kirim` dari payload kanal; fallback dari `waktu_bayar` + SLA default (`reguler` 2 hari kerja, `instant/sameday` 1 hari kerja), dapat diubah di pengaturan.
- **FR-6.3**: Peringatan batas kirim (< 4 jam) dan notifikasi saat lewat batas ke Owner & Admin.
- **FR-6.4**: Retur ringkas: status `dikirim` → `retur` dan membuat tiket retur (`POST /returns`).

### 3.7 Notifikasi dan Ringkasan Owner
- **FR-7.1**: Notifikasi dalam aplikasi untuk pesanan baru, antrean tinjauan, lewat batas kirim, dan run gagal.
- **FR-7.2**: Notifikasi WhatsApp internal untuk batas kirim terlewat dan run gagal *(lihat poin ambiguitas di Bagian 5)*.
- **FR-7.3**: Ringkasan harian Owner: jumlah pesanan per kanal hari ini, penjualan kotor per kanal, jumlah pesanan terlambat.

---

## 4. Daftar Kebutuhan Non-Fungsional (NFR)

| ID | Target & Bukti Verifikasi |
| :--- | :--- |
| **NFR-01** | **Konsistensi & Idempotensi**: 3× run sinkron identik & 2 `POST` bersamaan dengan `Idempotency-Key` sama menghasilkan 1 pesanan tanpa duplikasi; key sama + payload beda → `409 IDEMPOTENCY_MISMATCH`. |
| **NFR-02** | **Kecepatan**: Pada 10.000 pesanan & 10 pengguna bersamaan (≥ 100 request pasca pemanasan), p95 daftar pesanan halaman 1 ≤ 2 detik dan p95 pencarian ≤ 1 detik. |
| **NFR-03** | **Akses & Otorisasi**: Cek peran & `toko_scope` di database untuk setiap operasi tulis; akses lintas toko → `404 NOT_FOUND`; Demo Tester di toko produksi → `403 FORBIDDEN_SCOPE`; Penjadwal tidak bisa login manusia. |
| **NFR-04** | **Kerahasiaan Data Pembeli**: Enkripsi AES-256-GCM dengan nonce acak & `key_id` dari env var; masking default pada daftar; dekripsi penuh hanya peran berhak & dicatat di `audit`; log bebas PII plaintext. |
| **NFR-05** | **Keamanan Transport & Sesi**: TLS ≥ 1.2; JWT access token 15 menit; refresh token opaque 7 hari disimpan sebagai hash + rotasi; cookie `HttpOnly`, `Secure`, `SameSite=Strict`; Argon2id; HMAC-SHA256 + timestamp ≤ 5 menit untuk endpoint ingest; rate limit login 5 gagal / 15 menit; rate limit ingest 60 req/menit/toko. |
| **NFR-06** | **Keandalan Ingest**: Retry *exponential backoff* (1s, 2s, 4s, maks 5 percobaan — *lihat catatan konflik dengan UAT-14 di Bagian 5*); gagal permanen masuk `ingest_event (hasil='gagal')` + antrean tinjauan teknis. |
| **NFR-07** | **Ketersediaan**: Target 99% uptime (07.00–22.00 WIB), backup harian (RPO 24 jam, RTO 4 jam). |
| **NFR-08** | **Kemudahan Penggunaan**: Selesaikan 1 pesanan dari Diproses Admin ke Menunggu Pickup ≤ 2 menit; responsif desktop (1024/1440), tablet (768), dan HP (320, satu tangan untuk scan resi); kepatuhan penuh Style Guide AGF (warna 50/30/20, Poppins/Inter, kontras ≥ 4.5:1, target sentuh ≥ 44×44 px, focus ring 2 px offset 2 px). |
| **NFR-09** | **Audit**: Setiap perubahan status, pemetaan SKU, catatan, dan akses dekripsi penerima dicatat di `audit` (pelaku, peran, waktu, aksi, sebelum/sesudah). |
| **NFR-10** | **Skalabilitas & Efisiensi Kueri**: Indeks komposit `pesanan(toko_id, waktu_order DESC)`, `pesanan(status, batas_kirim)`, `pengiriman(resi)`, `baris_pesanan(pesanan_id)`, `status_log(pesanan_id, waktu)`, partial unique `antrean_tinjauan`; cursor `(batas_kirim, id)`; cache summary 15 detik; diverifikasi dengan `EXPLAIN ANALYZE`. |
| **NFR-11** | **Modularitas**: Format payload kanal hanya di adapter; penggantian ke API resmi tidak mengubah domain; diverifikasi contract test. |
| **NFR-12** | **Observabilitas**: Log terstruktur JSON per run sinkron (`run_id`, durasi, jumlah hasil), pemantau error, uptime check 5 menit. |

---

## 5. Daftar Hal yang Ambigu atau Bertentangan *(Sudah Dikonfirmasi & Dirapikan)*

> **Status**: Seluruh poin di bawah ini telah dikonfirmasi oleh pemilik proyek. Resolusi lengkap dan keputusan teknis yang diterapkan dicatat di [keputusan.md](file:///d:/project-agf/docs/keputusan.md).

### A. Repository, Git, dan Struktur Direktori
1. **Inisialisasi Git & Remote**: Direktori `d:\project-agf` saat ini belum memiliki `.git`. Apakah saya harus melakukan `git init` dan menghubungkannya ke `https://github.com/FarrellJoe/AGF-Aurora-System.git` (atau melakukan `git fetch/pull` dulu dari remote jika sudah ada isi di GitHub)?
2. **Root Proyek Next.js**: Prompt Bagian 4 menampilkan `agf/src/...`, sementara workspace berada di `d:\project-agf` dengan dokumen di `docs/`. Apakah proyek Next.js diinisialisasi langsung di root `d:\project-agf\` (`src/`, `drizzle/`, `docs/`), atau di subfolder `d:\project-agf\agf\`?
3. **Lokasi Dokumen PRD**: Dokumen PRD dan style guide saat ini ada di `docs/` (bukan `docs/prd/`). Apakah biarkan di `docs/` saja?
4. **PostgreSQL 16 Lokal**: Apakah PostgreSQL 16 sudah berjalan di mesin lokal Anda, atau perlu saya siapkan `docker-compose.yml` untuk PostgreSQL 16?

### B. Ketidakkonsistenan Skema Database & Aturan Teknis di PRD
5. **Tabel yang disebut di FR/API namun tidak ada di PRD Bagian 8.1**:
   - `pemetaan_status_kanal` (FR-2.4)
   - `idempotency_keys` (untuk `IdempotencyStore`, Bagian 12 & NFR-01)
   - Tabel pengaturan SLA batas kirim (FR-6.2 & Menu Pengaturan)
   - Tabel tiket retur (`POST /returns`, FR-6.4)
   - Tabel notifikasi aplikasi (FR-7.1)
   - Penyimpanan percobaan gagal login untuk rate limit 5×/15 menit (PRD 11.5 & Tahap 1)
   - **Pertanyaan**: Apakah seluruh tabel tambahan di atas disetujui untuk dibuat di migrasi Drizzle (dan dicatat di `docs/keputusan.md`), atau ada yang cukup disimpan sebagai konfigurasi/in-memory?
6. **Tipe kolom `nama_penerima_enc` & `hp_enc` di `pesanan`**: ERD (Bagian 8) menulis `VARCHAR`, sedangkan Rincian Tabel 8.1 menulis `BYTEA` untuk ketiga kolom terenkripsi (`nama_penerima_enc`, `hp_enc`, `alamat_enc`). Konfirmasi: kita ikuti **Bagian 8.1 (`BYTEA`)**?
7. **`antrean_tinjauan` untuk konflik level pesanan**: ERD hanya mencantumkan `baris_id`, sedangkan Bagian 8.1 mencantumkan `baris_id` (nullable) dan `pesanan_id` (NOT NULL). Indeks `uq_tinjauan_terbuka ON antrean_tinjauan (baris_id) WHERE status = 'terbuka'` tidak mencegah duplikat jika `baris_id IS NULL` (misalnya `konflik_payload`). Apakah kita ikuti Bagian 8.1 dan menambahkan partial unique index tambahan pada `(pesanan_id, alasan) WHERE baris_id IS NULL AND status = 'terbuka'`?
8. **Nilai `sumber` pada `status_log`**: Bagian 8.1 mendefinisikan `CHECK IN ('staf','simulator','sistem')`, sedangkan Diagram 5.2 dan Kriteria FR-2 menyebut `sumber = kanal`. Mana yang digunakan: tetap `'simulator'` sesuai 8.1, atau tambahkan `'kanal'` ke CHECK constraint?
9. **Daftar nilai baku `pengiriman.status`**: Bagian 8.1 menulis `status VARCHAR(20)` tanpa CHECK constraint. Apakah nilainya mengikuti alur pengiriman: `'menunggu_diresi'`, `'sudah_diresi'`, `'menunggu_pickup'`, `'dikirim'`, `'selesai'`, `'retur'`?
10. **Pencarian Nama Pembeli vs Enkripsi AES-256-GCM (FR-4.4 vs NFR-04)**: NFR-04 mewajibkan enkripsi AES-256-GCM dengan nonce acak per nilai pada `nama_penerima_enc`, sehingga PostgreSQL tidak dapat melakukan pencarian `ILIKE` langsung pada kolom terenkripsi dengan target ≤ 1 detik untuk 10.000 pesanan (NFR-02). Strategi mana yang Anda pilih?
    - Opsi 1: Menambahkan kolom **blind index** (HMAC-SHA256 ter-normalisasi per token kata/nama penuh) di `pesanan` untuk pencarian cepat tanpa menyimpan plaintext.
    - Opsi 2: Pencarian nama pembeli dilakukan dengan memfilter di memori setelah filter lain (berisiko melampaui 1 detik pada 10.000 pesanan).
11. **Mutasi Stok Keluar & Reservasi Lokal vs Batasan `inventory` Stub (FR-5.6 & 2.1 vs Prompt Bagian 5 #7)**: Prompt menegaskan modul lain tidak boleh menulis ke tabel modul lain dan `inventory` hanya port baca `InventoryReader` + stub. Namun FR-5.6 / UC-18C menuntut *"mutasi stok keluar dicatat tepat sekali saat pickup dikonfirmasi"*. Apakah pencatatan mutasi stok keluar pada tahap ini cukup memanggil port keluar/outbox event (diimplementasikan sebagai stub di modul `inventory`) agar idempoten dan dapat diuji tanpa membuat modul inventaris penuh?
12. **Retry Kegagalan Adapter (NFR-06 vs UAT-14)**: NFR-06 menyebut *maksimum 5 percobaan* (backoff 1s, 2s, 4s...), sedangkan UAT-14 menyebut *retry 3 kali* lalu status `gagal`. Mana yang dijadikan acuan?
13. **Format Resi Uji & Prefix QR Batch**: PRD 12.2.5 mencontohkan `GSD-2611193-0001`, sedangkan 12.2.6 & 12.2.9 mencontohkan `AGF-RSI-7f3c9a2b`. Apakah kita standarkan format resi uji misalnya `AGF-RSI-<KODE_EKSP>-<RANDOM>` (atau `TEST-<KODE_EKSP>-...`) dan prefix QR batch produksi `AGF-BCH-...` agar jelas dibedakan?
14. **Notifikasi WhatsApp Internal (FR-7.2 vs Prompt Bagian 8)**: FR-7.2 menyebut pengiriman ke WhatsApp Business API, tetapi Prompt Bagian 8 melarang menghubungi WhatsApp sungguhan. Konfirmasi: untuk v1.0 mode simulasi, FR-7.2 diimplementasikan lewat port notifikasi dengan **adapter simulator/log** (tanpa koneksi WhatsApp nyata)?

### C. Otorisasi, API, dan UI
15. **Dekripsi Data Penerima pada `GET /orders/{order_id}` (UAT-13 & 11.2)**: Apakah `GET /orders/{order_id}` tetap mengembalikan data penerima ter-mask secara default dan membuka dekripsi (serta mencatat ke `audit`) hanya saat diminta eksplisit (mis. `?include_pii=true` atau endpoint khusus), atau langsung didekripsi saat peran berhak membuka detail pesanan?
16. **Akses Peran pada `GET /toko` dan `POST /orders/{id}/notes`**: Tabel 12.1 membatasi `GET /toko` untuk `Owner, Sales Admin` dan `notes` untuk `Sales Admin, Fulfillment`. Apakah `Fulfillment`, `Warehouse`, `Demo Tester` boleh mengakses `GET /toko` (sesuai scope) untuk filter UI, dan `Owner` boleh menambah catatan?
17. **Penerapan Style Guide vs Screenshot**: Sesuai urutan prioritas (1. PRD, 2. Style Guide, 3. Screenshot), UI akan menggunakan **tata letak** dari screenshot (sidebar kiri, summary bar 7 tahap, banner peringatan Instant/Sameday, filter berlapis, kartu pesanan per toko) tetapi menerapkan **warna, tipografi (Poppins + Inter), ukuran tombol (48 px), input (56 px), dan badge (36 px)** dari **Style Guide AGF** (bukan warna ungu pada screenshot), serta menambahkan **Tokopedia** pada filter Marketplace. Mohon konfirmasi.

### D. Pertanyaan Terbuka dari PRD Bagian 16
Sebagai pengingat, PRD Bagian 16 juga mencatat 7 pertanyaan bisnis yang masih terbuka:
1. **Tokopedia pada layar filter**: Apakah Tokopedia tampil di filter Marketplace (sesuai PRD FR-4.2)?
2. **Lokasi gudang**: Apakah pesanan perlu dipetakan ke "Gudang Jogja" / "Gudang Klaten" seperti pada screenshot, atau tidak (satu pabrik)?
3. **Hubungan dengan aplikasi yang sudah ada**: Apakah ini aplikasi baru berdiri sendiri?
4. **WhatsApp**: Tetap ditunda sebagai kanal order (sesuai PRD Bagian 2 & 15)?
5. **SLA Batas kirim**: Apakah 2 hari kerja (reguler) dan 1 hari kerja (instant/sameday) sudah sesuai?
6. **Hak lihat data penerima**: Apakah Fulfillment Staff juga berhak melihat nama & alamat lengkap penerima (sesuai tabel 11.2)?
7. **Retensi data**: Berapa lama data pesanan (di luar 90 hari payload mentah) perlu disimpan?
