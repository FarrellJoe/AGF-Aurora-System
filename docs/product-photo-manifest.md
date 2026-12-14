# Manifest Pemetaan Foto Produk Storefront AGF

Dokumen ini mencatat pemetaan antara SKU katalog storefront (`src/modules/storefront/domain/catalog.ts`), file sumber pemotretan studio asli (master di folder **Foto 2026**), dan aset turunan web `.webp` di `public/images/products/`.

- **Standar ekspor web:** Auto-orient (EXIF orientation 8 → 1), ruang warna `sRGB`, sisi panjang maks `1400 px` (`933×1400`, tanpa *upscale* dari `4000×6000`), seluruh metadata EXIF/GPS dihapus (`exif: false`), format WebP kualitas `82`.
- **Total aset web:** **28 file** (13 SKU lengkap × 2–3 sudut berbeda) · **105,66 MB → 1,20 MB** (penghematan 98,9%).
- **Catatan privasi:** Tidak ada URL/ID file Drive privat, token, master kamera, PSD/AI, maupun skrip `.jsx` yang masuk ke repositori atau `public/`.

| ID | SKU | Nama Storefront | Folder Sumber (Foto 2026) | File Sumber Asli (Non-AI) | Peran & Sudut | Path Web (`public/`) | Ukuran Asli → Web | Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `A01` | `PRB-NVY` | Plain Rib | `Plain Rib Series / Raw` | `Plain Rib Navy 2.JPG` | Utama (tampak samping) | `/images/products/prb-nvy/navy-samping.webp` | 3.968 KB → 35 KB | Cocok |
| `A01` | `PRB-NVY` | Plain Rib | `Plain Rib Series / Raw` | `Plain Rib Navy 1.JPG` | Detail (tampak belakang) | `/images/products/prb-nvy/navy-belakang.webp` | 2.848 KB → 19 KB | Cocok |
| `A02` | `CSL-NBS` | Navy Brown Stripes | `Casual Series` | `Navy Brown Stripes 2.JPG` | Utama (tampak samping) | `/images/products/csl-nbs/utama-samping.webp` | 4.256 KB → 56 KB | Cocok |
| `A02` | `CSL-NBS` | Navy Brown Stripes | `Casual Series` | `Navy Brown Stripes 1.JPG` | Detail (tampak belakang) | `/images/products/csl-nbs/utama-belakang.webp` | 3.776 KB → 43 KB | Cocok |
| `A03` | `WDH-HTM` | Wudhu Polos Bukaan Jari | `Wudhu Series` | `Wudhu Hitam 2.JPG` | Utama (tampak samping) | `/images/products/wdh-htm/hitam-samping.webp` | 3.392 KB → 24 KB | Cocok |
| `A03` | `WDH-HTM` | Wudhu Polos Bukaan Jari | `Wudhu Series` | `Wudhu Hitam 6.JPG` | Detail (bukaan jari wudhu) | `/images/products/wdh-htm/hitam-bukaan-jari.webp` | 3.104 KB → 22 KB | Cocok |
| `A03` | `WDH-HTM` | Wudhu Polos Bukaan Jari | `Wudhu Series` | `Wudhu Hitam 1.JPG` | Detail (tampak belakang) | `/images/products/wdh-htm/hitam-belakang.webp` | 3.456 KB → 18 KB | Cocok |
| `A04` | `CSL-ZBS` | Zebra Stripes | `Casual Series` | `Zebra Stripes 2.JPG` | Utama (tampak samping) | `/images/products/csl-zbs/utama-samping.webp` | 4.512 KB → 66 KB | Cocok |
| `A04` | `CSL-ZBS` | Zebra Stripes | `Casual Series` | `Zebra Stripes 1.JPG` | Detail (tampak belakang) | `/images/products/csl-zbs/utama-belakang.webp` | 4.128 KB → 54 KB | Cocok |
| `A05` | `1159-AGFWHT` | True White | `Casual Plain Series` | `AGF True White 2.JPG` | Utama (tampak samping) | `/images/products/1159-agfwht/putih-samping.webp` | 4.000 KB → 49 KB | Cocok |
| `A05` | `1159-AGFWHT` | True White | `Casual Plain Series` | `AGF True White 1.JPG` | Detail (tampak belakang) | `/images/products/1159-agfwht/putih-belakang.webp` | 3.552 KB → 35 KB | Cocok |
| `A06` | `MNC-PST` | Positiv | `Monochrome Series` | `Positiv 2.JPG` | Utama (tampak samping) | `/images/products/mnc-pst/utama-samping.webp` | 4.192 KB → 60 KB | Cocok |
| `A06` | `MNC-PST` | Positiv | `Monochrome Series` | `Positiv 1.JPG` | Detail (tampak belakang) | `/images/products/mnc-pst/utama-belakang.webp` | 3.872 KB → 49 KB | Cocok |
| `A07` | `CSL-JWN` | Jewel Navy | `Casual Series` | `Jewel Navy 2.JPG` | Utama (tampak samping) | `/images/products/csl-jwn/utama-samping.webp` | 3.968 KB → 49 KB | Cocok |
| `A07` | `CSL-JWN` | Jewel Navy | `Casual Series` | `Jewel Navy 1.JPG` | Detail (tampak belakang) | `/images/products/csl-jwn/utama-belakang.webp` | 3.584 KB → 39 KB | Cocok |
| `A08` | `123-NP` | Navy Playground | `Casual Series` | `Navy Playground 2.JPG` | Utama & Hero (samping kanan) | `/images/products/123-np/utama-samping.webp` | 4.256 KB → 59 KB | Cocok |
| `A08` | `123-NP` | Navy Playground | `Casual Series` | `Navy Playground 3.JPG` | Detail (samping kiri) | `/images/products/123-np/utama-samping-kiri.webp` | 4.352 KB → 57 KB | Cocok |
| `A08` | `123-NP` | Navy Playground | `Casual Series` | `Navy Playground 1.JPG` | Detail (tampak belakang) | `/images/products/123-np/utama-belakang.webp` | 3.744 KB → 46 KB | Cocok |
| `A09` | `CPL-MLK` | Plain Milk | `Casual Plain Series` | `Plain Milk 2.JPG` | Utama (tampak samping) | `/images/products/cpl-mlk/utama-samping.webp` | 3.840 KB → 32 KB | Cocok |
| `A09` | `CPL-MLK` | Plain Milk | `Casual Plain Series` | `Plain Milk 1.JPG` | Detail (tampak belakang) | `/images/products/cpl-mlk/utama-belakang.webp` | 3.584 KB → 27 KB | Cocok |
| `A10` | `CPL-BLK` | Plain Black | `Casual Plain Series` | `Plain Black 2.JPG` | Utama (tampak samping) | `/images/products/cpl-blk/utama-samping.webp` | 3.424 KB → 36 KB | Cocok |
| `A10` | `CPL-BLK` | Plain Black | `Casual Plain Series` | `Plain Black 1.JPG` | Detail (tampak belakang) | `/images/products/cpl-blk/utama-belakang.webp` | 3.200 KB → 26 KB | Cocok |
| `A11` | `CSL-EMR` | Emored | `Casual Series` | `Emored 2.JPG` | Utama (tampak samping) | `/images/products/csl-emr/utama-samping.webp` | 4.032 KB → 63 KB | Cocok |
| `A11` | `CSL-EMR` | Emored | `Casual Series` | `Emored 1.JPG` | Detail (tampak belakang) | `/images/products/csl-emr/utama-belakang.webp` | 3.392 KB → 46 KB | Cocok |
| `A12` | `CSL-GRN` | Green Nuances | `Casual Series` | `Green Nuance 2.JPG` | Utama (tampak samping) | `/images/products/csl-grn/utama-samping.webp` | 4.832 KB → 63 KB | Cocok* |
| `A12` | `CSL-GRN` | Green Nuances | `Casual Series` | `Green Nuance 1.JPG` | Detail (tampak belakang) | `/images/products/csl-grn/utama-belakang.webp` | 4.352 KB → 50 KB | Cocok* |
| `A13` | `CSL-CTC` | Cotton Candy | `Casual Series` | `Cotton Candy 2.JPG` | Utama (tampak samping) | `/images/products/csl-ctc/utama-samping.webp` | 4.480 KB → 56 KB | Cocok |
| `A13` | `CSL-CTC` | Cotton Candy | `Casual Series` | `Cotton Candy 1.JPG` | Detail (tampak belakang) | `/images/products/csl-ctc/utama-belakang.webp` | 4.096 KB → 47 KB | Cocok |

*\*Catatan `A12`: Nama file sumber di `Casual Series` menggunakan ejaan tunggal `Green Nuance`, sedangkan nama tampilan storefront menggunakan `Green Nuances`; motif garis hijau sudah diverifikasi visual cocok.*  
*\*Catatan `A01` & `A03`: Folder `Plain Rib Series / Raw` dan `Wudhu Series` juga memiliki varian warna tambahan (mis. Black, Grey, Dark Grey, White untuk Plain Rib; Cream, Putih, Salem, Hijau Tua, Ungu Muda untuk Wudhu). Saat ini storefront menampilkan 1 SKU aktif per produk (`PRB-NVY` dan `WDH-HTM`); varian warna lain dapat ditambahkan pada tahap katalog multi-varian berikutnya tanpa duplikasi master.*

## Aset Editorial Lookbook (Styling & Fit Guide)

Selain 28 foto studio asli produk di atas (`public/images/products/`), storefront menggunakan 3 aset editorial lookbook di `public/images/editorial/` (WebP `864×1152`, total **226,8 KB**) khusus untuk referensi styling OOTD dan tampilan model Fit & Look Guide (tidak menggantikan foto produk SKU):

| Bagian | Path Web (`public/`) | Ukuran Web | Penggunaan |
| :--- | :--- | :---: | :--- |
| Inspirasi OOTD · Ke kantor & Fit Pria | `/images/editorial/ootd-kantor.webp` | 69,4 KB | Panel editorial *Ke kantor* & tab *Tampilan Dipakai (Pria)* |
| Inspirasi OOTD · Ke kampus | `/images/editorial/ootd-kampus.webp` | 117,5 KB | Panel editorial *Ke kampus* |
| Inspirasi OOTD · Acara kreatif | `/images/editorial/ootd-kreatif.webp` | 39,9 KB | Panel editorial *Acara kreatif* |

*Bagian **Keunggulan Wudhu** (3-Step Guide & Anatomi Hotspot) dan **Fit & Look Guide** (tab Wanita & Mode Wudhu) menggunakan langsung foto studio asli `WDH-HTM` (`hitam-samping.webp`, `hitam-bukaan-jari.webp`, `hitam-belakang.webp`).*
