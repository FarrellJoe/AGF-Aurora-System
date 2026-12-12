# AGENTS.md — Panduan Kerja AI Agent (Orca / Hermes AI / Antigravity)

Dokumen ini adalah acuan wajib untuk setiap AI agent yang melanjutkan pengembangan repositori **AGF Aurora System** (`https://github.com/FarrellJoe/AGF-Aurora-System`).

## 1. Ringkasan Proyek & Status Terkini
Sistem internal modular (**Hexagonal / Ports & Adapters**) untuk **A Good Foot (AGF)** dan unit produksi **Aurora** dalam satu repositori Next.js 15 (App Router) + TypeScript strict + PostgreSQL 16 (Drizzle ORM).

### Modul yang Sudah Selesai (Tahap 1–11)
| Modul | Rute UI | Domain & Store | Migrasi DB | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Login & Portal Multi-Sistem** | `/staf/login`, `/staf/portal` | `src/shared/auth/role-session.ts`, `src/modules/auth-access/` | `0000_tahap1_fondasi.sql` | Selesai |
| **1. Omnichannel Pesanan (Mode Simulasi)** | `/staf/pesanan`, `/staf/pesanan/[order_id]`, `/staf/tinjauan`, `/staf/scan`, `/staf/lacak`, `/staf/retur`, `/staf/simulator`, `/staf/pengaturan` | `channel-ingest/`, `sku-mapping/`, `order-management/`, `shipping-fulfillment/`, `channel-simulator/`, `src/shared/demo/demo-store.ts` | `0001_tahap2_ingest.sql`, `0002_tahap4_fulfillment.sql` | Selesai |
| **2. Kartu Stok AS-IS, PO Aurora & Stok Opname** | `/staf/stok-opname` | `src/modules/inventory/domain/stock-opname.ts`, `src/shared/demo/opname-store.ts` | `0003_stok_opname.sql`, `0004_as_is_inventory_po.sql` | Selesai |
| **3. Produksi & Tracker QR Batch (Aurora → AGF)** | `/staf/produksi`, `/staf/produksi/telusuri` | `src/modules/production/domain/batch.ts`, `src/shared/demo/production-store.ts` | `0005_produksi_qr_batch.sql` | Selesai |
| **4. Keuangan & Rekonsiliasi Payout (Khusus Owner)** | `/staf/keuangan` | `src/modules/finance/domain/reconciliation.ts`, `src/shared/demo/finance-store.ts` | `0006_keuangan_rekonsiliasi.sql` | Selesai |

### Tahap Berikutnya (Roadmap untuk Dilanjutkan)
1. **Tahap 12 · Website Storefront B2C (`src/app/(storefront)/`)**: Katalog kaos kaki & Tawas AGF bebas lihat, keranjang, checkout QRIS/VA (simulasi), live chat, retur mandiri dengan foto, dan pelacakan refund (acuan: Laporan Analisis Bab 10).
2. **Tahap 13 · Integrasi Database Penuh (Live API)**: Menyambungkan endpoint API PostgreSQL + Drizzle untuk `inventory`, `production`, dan `finance` (mengganti fallback `localStorage` demo store saat `DATABASE_URL` aktif), termasuk sinkronisasi dua arah dengan Google Sheets AS-IS jika dibutuhkan.
3. **Tahap 14 · Breakdown Paket / Bundle (BOM)**: Pemecahan otomatis SKU paket (mis. `BNDL5-Casual` → 5 artikel satuan) saat order masuk dan pengurangan Kartu Stok.

## 2. Aturan Arsitektur Wajib (Ditegakkan oleh ESLint)
Aturan batas modul didefinisikan di `eslint.config.mjs`. **Jangan menonaktifkan atau melewati aturan ini**:
1. **`src/modules/*/domain/**` harus 100% murni**: Dilarang mengimpor `drizzle-orm`, `next`, `react`, `adapters/`, `repositories/`, atau `src/shared/db`.
2. **`src/app/**` tidak boleh mengimpor `repositories/` atau `src/shared/db` secara langsung**: Semua akses data lewat `services/` atau demo store di `src/shared/demo/`.
3. **Antarmodul dilarang mengimpor `repositories/` modul lain**: Komunikasi antarmodul melalui `domain/`, `services/`, atau port.
4. **Saat menambah modul baru di `src/modules/<nama>/`**: Daftarkan `<nama>` ke array `MODULES` di `eslint.config.mjs`.
5. **Client components (`"use client"`)** yang mengimpor tipe dari domain yang memakai `node:crypto` wajib memakai `import type`.

## 3. Aturan Database & Keamanan
- Semua primary key memakai `BIGINT GENERATED ALWAYS AS IDENTITY`, nominal uang memakai `NUMERIC(16,2)`, timestamp memakai `TIMESTAMPTZ` (simpan UTC, tampil WIB `Asia/Jakarta`).
- **Jangan pernah mengedit file migrasi lama** (`drizzle/0000`–`0006`). Setiap perubahan di `src/shared/db/schema.ts` wajib membuat migrasi baru:
  ```bash
  npm run db:generate -- --name nama_migrasi
  ```
- **Jangan pernah commit `.env`**, kunci enkripsi, atau kredensial nyata.
- **Pemisahan wewenang (RBAC)**:
  - `owner`: akses penuh seluruh modul, termasuk approval `Adj.` Stok Opname dan modul Keuangan (`/staf/keuangan`).
  - `sales_admin` / `fulfillment`: Omnichannel Pesanan, atur pengiriman, scan resi. Tidak boleh lihat Keuangan/HPP.
  - `warehouse`: Stok Opname (hitung fisik & ajukan approval), konfirmasi terima batch dari Aurora (`terima_gudang`). Tidak boleh approve opname sendiri atau lihat Keuangan.
  - `produksi`: Buat batch rajut, kirim/terima obras/makloon, terbitkan QR batch (`AGF-BCH-`) sebelum oven, QC, lepas barang baik ke AGF. Tidak boleh konfirmasi terima gudang.
  - `demo_tester`: Simulator kanal pada toko uji saja (`mode_uji = true`).

## 4. Aturan UI (AGF Style Guide v1.0)
- **Wajib gunakan variabel CSS** dari `src/app/globals.css`, jangan menyebar nilai hex mentah:
  - `--agf-canvas` (`#F9FAFB`), `--agf-surface` (`#FFFFFF`), `--agf-ink` (`#111827`), `--agf-ink-muted`, `--agf-border` (`#E5E7EB`)
  - `--agf-cta` (`#0EA5E9`), `--agf-cta-hover` (`#0369A1`), `--agf-cta-tint`
  - `--agf-success` (`#10B981`), `--agf-success-tint`, `--agf-warning` (`#EAB308`), `--agf-warning-tint`, `--agf-error` (`#EF4444`), `--agf-error-tint`, `--agf-accent` (`#C026D3`), `--agf-accent-tint`
- Tipografi: Poppins SemiBold untuk heading, Inter untuk body. Sentence case.
- Tombol utama tinggi 48 px (`h-12`), input tinggi 56 px (`h-14`), target sentuh ikon minimal 44 × 44 px (`h-11 w-11`).
- Warna status wajib disertai teks/ikon (tidak boleh mengandalkan warna saja).
- Semua layar harus responsif untuk viewport 320 px, 768 px, 1024 px, dan 1440 px.

## 5. Perintah Verifikasi Wajib Sebelum Commit
Setiap perubahan kode **wajib** lulus 4 perintah berikut sebelum commit/push:
```bash
npm run lint       # ESLint + cek batas modul hexagonal (harus 0 error)
npm run typecheck  # TypeScript strict (tsc --noEmit)
npm test           # Vitest (saat ini 58 tes di 10 file)
npm run build      # Next.js production build (saat ini 30 rute)
```

## 6. Alur Git & Deploy
- **Jangan commit langsung ke `main`**. Selalu buat branch baru per tahap (`feat/tahap-12-...`) dari branch terakhir yang stabil (atau `main` setelah di-merge).
- Gunakan commit kecil berformat Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs: ...`).
- Catat setiap keputusan arsitektur/bisnis baru di `docs/keputusan.md`.
- Catatan Windows PowerShell 5.1: gunakan `;` bukan `&&`.
