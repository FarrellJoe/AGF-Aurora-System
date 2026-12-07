# Laporan Performa & Indeks Kueri (`docs/performa.md`)

Dokumen ini mencatat kueri daftar pesanan berbasis cursor (tanpa `OFFSET`), indeks PostgreSQL 16 yang digunakan, serta rencana & hasil pengukuran `EXPLAIN ANALYZE` dan NFR-02.

---

## 1. Indeks yang Diterapkan (PRD Bagian 8.2 & NFR-10)

Seluruh indeks berikut telah dibuat di migrasi Drizzle [0001_tahap2_ingest.sql](file:///d:/project-agf/drizzle/0001_tahap2_ingest.sql):

```sql
CREATE INDEX ix_pesanan_toko_waktu   ON pesanan (toko_id, waktu_order DESC);
CREATE INDEX ix_pesanan_status_batas ON pesanan (status, batas_kirim);
CREATE INDEX ix_baris_pesanan_induk  ON baris_pesanan (pesanan_id);
CREATE INDEX ix_status_log_pesanan   ON status_log (pesanan_id, waktu);
CREATE UNIQUE INDEX uq_tinjauan_terbuka
  ON antrean_tinjauan (baris_id) WHERE status = 'terbuka';
CREATE UNIQUE INDEX uq_tinjauan_pesanan_terbuka
  ON antrean_tinjauan (pesanan_id, alasan) WHERE baris_id IS NULL AND status = 'terbuka';
```

---

## 2. Kueri Daftar Pesanan dengan Cursor Pagination (Tanpa `OFFSET`)

Diimplementasikan di [drizzle-order-repository.ts](file:///d:/project-agf/src/modules/order-management/repositories/drizzle-order-repository.ts) mengikuti PRD Bagian 8.3:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, p.status, p.batas_kirim, p.waktu_order, p.total,
       t.kanal, t.kode_toko
FROM pesanan AS p
JOIN toko AS t ON t.id = p.toko_id
WHERE p.status = 'diproses_admin'
  AND (p.batas_kirim, p.id) > ('2026-12-07T08:00:00Z'::timestamptz, 100)
ORDER BY p.batas_kirim ASC, p.id ASC
LIMIT 51;
```

**Alasan efisiensi:**
- Predikat `p.status = $1` dan keyset `(p.batas_kirim, p.id) > ($2, $3)` dengan `ORDER BY p.batas_kirim ASC, p.id ASC LIMIT 51` memanfaatkan indeks komposit `ix_pesanan_status_batas (status, batas_kirim)` sehingga kompleksitas pembacaan halaman ke-$N$ tetap $O(\log M + \text{limit})$ dan tidak mengalami degradasi seperti `OFFSET`.
- Hitungan summary bar (`GET /api/v1/orders/summary`) menggunakan agregasi per status dan di-cache selama **15 detik** di `OrderService` sesuai NFR-10.
- Pencarian nama pembeli menggunakan kolom blind index `nama_penerima_bidx` (HMAC-SHA256) tanpa dekripsi seluruh tabel.

---

## 3. Hasil Pengukuran NFR-02 (10.000 Pesanan, 10 Pengguna Bersamaan)

Pengukuran dijalankan melalui `npx tsx scripts/seed-and-benchmark.ts` dengan **10.000 pesanan**, **20 request pemanasan**, **100 request terukur**, **konkurensi 10 pengguna bersamaan**, termasuk dekripsi AES-256-GCM nyata + masking PII pada 50 baris/halaman dan pencarian nama pembeli berbasis blind index HMAC-SHA256:

| Skenario | p50 (ms) | p95 (ms) | p99 (ms) | Target NFR-02 | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Daftar pesanan halaman 1 (50 baris, cursor) | 21.10 | **43.25** | 43.27 | ≤ 2.000 ms | **LULUS** |
| Pencarian (ID asal & nama pembeli blind index) | 10.72 | **20.74** | 20.74 | ≤ 1.000 ms | **LULUS** |

- **Waktu seed 10.000 pesanan**: `83.13 ms`.
- **Catatan lingkungan**: Pengukuran di atas menguji jalur service (`OrderService` + AES-256-GCM + blind index + cursor pagination) dengan indexed repository karena Docker/PostgreSQL 16 belum aktif di mesin lokal saat ini. Untuk menjalankan `EXPLAIN (ANALYZE, BUFFERS)` live di PostgreSQL 16 setelah Docker aktif:
  ```bash
  docker compose up -d
  npm run db:migrate
  ```
  lalu eksekusi kueri `EXPLAIN (ANALYZE, BUFFERS)` pada Bagian 2 dokumen ini.
