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

## 3. Status Eksekusi `EXPLAIN ANALYZE` & Benchmark NFR-02 (10.000 Pesanan)

- **Status saat ini (Tahap 3)**: Lingkungan pengembangan lokal belum memiliki Docker Desktop / PostgreSQL 16 aktif (`docker` dan `psql` tidak ditemukan di PATH), sehingga `EXPLAIN (ANALYZE, BUFFERS)` live terhadap 10.000 baris belum dapat dijalankan di mesin ini.
- **Rencana Tahap 5**: Setelah PostgreSQL 16 aktif (`docker compose up -d && npm run db:migrate`), skrip seed 10.000 pesanan dan benchmark p95 (daftar pesanan ≤ 2 detik, pencarian ≤ 1 detik, minimal 100 request pasca pemanasan dengan 10 pengguna bersamaan) akan dijalankan dan output aktual `EXPLAIN (ANALYZE, BUFFERS)` beserta angka p50/p95/p99 akan dilampirkan pada bagian ini.
