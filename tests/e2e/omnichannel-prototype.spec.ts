import { expect, test } from "@playwright/test";

test.describe("Modul Omnichannel Pesanan AGF — Alur Prototype & Responsif", () => {
  test("alur lengkap: login → simulator → pesanan muncul → tinjauan SKU → scan resi (termasuk tolak QR batch) → lacak paket", async ({
    page,
  }) => {
    // Stub API v1 agar tes E2E deterministik tanpa wajib PostgreSQL live
    await page.route("**/api/v1/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: "e2e-access-token",
          token_type: "Bearer",
          session: {
            accountId: 1,
            login: "wimar@agf.id",
            nama: "Kak Wimar",
            mode: "live",
            activeAssignmentId: "live-1-owner",
            assignments: [
              {
                id: "live-1-owner",
                peran: "owner",
                labelPeran: "Owner",
                zonaKode: null,
                zonaLabel: "Semua zona",
                tokoScope: null,
                aktif: true,
              },
            ],
          },
          pengguna: {
            id: 1,
            login: "wimar@agf.id",
            nama: "Kak Wimar",
            peran: ["owner"],
            toko_scope: null,
          },
        }),
      });
    });

    await page.route("**/api/v1/auth/session", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          authenticated: true,
          demoModeEnabled: true,
          session: {
            accountId: 1,
            login: "wimar@agf.id",
            nama: "Kak Wimar",
            mode: "live",
            activeAssignmentId: "live-1-owner",
            assignments: [
              {
                id: "live-1-owner",
                peran: "owner",
                labelPeran: "Owner",
                zonaKode: null,
                zonaLabel: "Semua zona",
                tokoScope: null,
                aktif: true,
              },
            ],
          },
        }),
      });
    });

    await page.route("**/api/v1/staf/simulator", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ allowed: true, mode: "live", toko_kode: "agf-sim-shopee", mode_uji: true }),
      });
    });

    await page.route("**/api/v1/simulator/runs", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 202,
          contentType: "application/json",
          body: JSON.stringify({
            run_id: 5001,
            status: "selesai",
            kanal: "shopee",
            toko_kode: "agf-sim-shopee",
            skenario: "normal",
            jumlah_baru: 5,
            jumlah_duplikat: 0,
            jumlah_tinjauan: 1,
            jumlah_gagal: 0,
            mulai_at: "2026-12-07T08:00:00.000Z",
            selesai_at: "2026-12-07T08:00:01.000Z",
            tautan_status: "/api/v1/simulator/runs/5001",
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: [
              {
                id: 5001,
                kanal: "shopee",
                tokoKode: "agf-sim-shopee",
                skenario: "normal",
                seed: 42,
                jumlahBaru: 5,
                jumlahDuplikat: 0,
                jumlahTinjauan: 1,
                jumlahGagal: 0,
                status: "selesai",
                mulaiAt: "2026-12-07T08:00:00.000Z",
              },
            ],
          }),
        });
      }
    });

    await page.route("**/api/v1/orders/summary**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tahap: [
            { kode: "diproses_admin", label: "Diproses Admin", keterangan: "Atur pengiriman", jumlah: 5 },
            { kode: "menunggu_diresi", label: "Menunggu Diresi", keterangan: "Cetak dan tempel resi", jumlah: 0 },
            { kode: "sudah_diresi", label: "Sudah Diresi", keterangan: "Tunggu packing", jumlah: 0 },
            { kode: "menunggu_pickup", label: "Menunggu Pickup", keterangan: "Tunggu kurir", jumlah: 0 },
            { kode: "dikirim", label: "Dikirim", keterangan: "Dibawa kurir", jumlah: 0 },
            { kode: "selesai", label: "Selesai", keterangan: "Sudah diterima", jumlah: 0 },
          ],
          belum_dibayar: 0,
          terlambat: 1,
          dibuat_pada: "2026-12-07T08:00:01.000Z",
          cache_detik: 15,
        }),
      });
    });

    await page.route("**/api/v1/orders?**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: 88231,
              id_asal: "SHP-42-0001",
              kanal: "shopee",
              toko: { id: 1, kode: "agf-sim-shopee", nama: "AGF Simulasi Shopee", mode_uji: true },
              status: "diproses_admin",
              status_label: "Diproses Admin",
              batas_kirim: "2026-12-07T05:00:00.000Z",
              terlambat: true,
              lewat_jam: 3,
              versi: 1,
              ada_tinjauan_terbuka: false,
              catatan_tim: "dh input",
              pembayaran: { metode: "prepaid", total: 35000 },
              penerima: { kota: "Bandung", nama: "Bu** *******", hp: "08xx-xxxx-7890" },
              pengiriman: { ekspedisi: "GoSend Same Day", status: "belum_diatur", resi: null },
              baris: [
                {
                  id: 1,
                  listing_id_asal: "SHP-AGF-EC-BK-M",
                  sku: "AGF-EC-BK-M",
                  nama: "AGF Everyday Crew Hitam M",
                  qty: 1,
                  harga: 35000,
                  status_pemetaan: "terpetakan",
                },
              ],
              waktu: { order: "2026-12-07T01:00:00.000Z", dibayar: "2026-12-07T01:05:00.000Z" },
            },
          ],
          next_cursor: null,
          limit: 50,
        }),
      });
    });

    await page.route("**/api/v1/review-queue", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: 501,
              barisId: 9001,
              pesananId: 88232,
              tokoId: 1,
              tokoKode: "agf-sim-shopee",
              kanal: "shopee",
              idAsal: "SHP-SKU-0001",
              listingIdAsal: "SHP-UNKNOWN-1",
              alasan: "sku_tak_dikenal",
              status: "terbuka",
              pesananVersi: 1,
            },
          ],
        }),
      });
    });

    await page.route("**/api/v1/review-queue/501/resolve", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          review_id: 501,
          status: "selesai",
          pemetaan_id: 1204,
          pesanan_diperbarui: [88232],
          pesanan_status: "diproses_admin",
        }),
      });
    });

    await page.route("**/api/v1/shipments/scan", async (route) => {
      const body = route.request().postDataJSON() as { kode: string };
      if (body.kode.startsWith("AGF-BCH-")) {
        await route.fulfill({
          status: 422,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "WRONG_CODE_TYPE",
              message: "Kode ini bukan QR resi.",
              details: [{ field: "kode", issue: "prefix_batch" }],
              request_id: "req_e2e_batch",
            },
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            pesanan_id: 88231,
            status_sebelum: "menunggu_diresi",
            status_sesudah: "sudah_diresi",
            perubahan: true,
          }),
        });
      }
    });

    await page.route("**/api/v1/shipments/track/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          resi: "AGF-RSI-GSD-7F3C9A2B",
          ekspedisi: "GoSend Same Day",
          status_saat_ini: "selesai",
          riwayat: [
            { status: "menunggu_diresi", waktu: "2026-12-07T08:01:00.000Z", sumber: "staf" },
            { status: "sudah_diresi", waktu: "2026-12-07T08:05:00.000Z", sumber: "staf" },
            { status: "menunggu_pickup", waktu: "2026-12-07T08:10:00.000Z", sumber: "staf" },
            { status: "dikirim", waktu: "2026-12-07T09:00:00.000Z", sumber: "staf" },
            { status: "selesai", waktu: "2026-12-07T11:00:00.000Z", sumber: "simulator" },
          ],
        }),
      });
    });

    // 1. Login
    await page.goto("/staf/login");
    await page.getByLabel("Email").fill("wimar@agf.id");
    await page.getByLabel("Kata sandi").fill("OwnerBenar#2026");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);

    // 2. Pesanan tampil di daftar + lencana keterlambatan & kanal
    await page.goto("/staf/pesanan");
    await expect(page.getByText("SHP-42-0001")).toBeVisible();
    await expect(page.getByText("Lewat 3 jam")).toBeVisible();

    // 3. Jalankan simulator
    await page.goto("/staf/simulator");
    await page.getByRole("button", { name: "Jalankan simulasi" }).click();
    await expect(page.getByText(/Run #5001 selesai/)).toBeVisible();

    // 4. Petakan SKU tertahan di Antrean Tinjauan
    await page.goto("/staf/tinjauan");
    await expect(page.getByText("SHP-SKU-0001")).toBeVisible();
    await page.getByLabel("SKU internal").fill("AGF-EC-BK-M");
    await page.getByRole("button", { name: "Petakan dan lanjutkan" }).click();
    await expect(page.getByText(/berhasil dipetakan/)).toBeVisible();

    // 5. Scan QR: tolak QR batch, terima QR resi
    await page.goto("/staf/scan");
    await page.getByLabel("Kode QR resi").fill("AGF-BCH-20261207-01");
    await page.getByRole("button", { name: "Konfirmasi scan resi" }).click();
    await expect(page.getByText("Kode ini bukan QR resi").first()).toBeVisible();

    await page.getByLabel("Kode QR resi").fill("AGF-RSI-GSD-7F3C9A2B");
    await page.getByRole("button", { name: "Konfirmasi scan resi" }).click();
    await expect(page.getByText(/berubah ke Sudah Diresi/)).toBeVisible();

    // 6. Lacak paket
    await page.goto("/staf/lacak");
    await page.getByLabel("Nomor resi").fill("AGF-RSI-GSD-7F3C9A2B");
    await page.getByRole("button", { name: "Lacak" }).click();
    await expect(page.getByText("GoSend Same Day · selesai")).toBeVisible();
  });

  test("tampilan responsif tanpa horizontal overflow pada halaman Pesanan dan Scan Resi", async ({
    page,
  }) => {
    for (const path of ["/staf/pesanan", "/staf/scan", "/staf/simulator"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(4);
    }
  });
});
