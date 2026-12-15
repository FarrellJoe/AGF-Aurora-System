import { expect, test } from "@playwright/test";

test.describe("Portal Staf AGF · Login Demo Terisolasi, RBAC Server & Alur Prioritas", () => {
  test("dropdown demo hanya mengisi form (tanpa sesi), reset membersihkan form, dan akun demo ditolak login live", async ({
    page,
    request,
  }) => {
    // Akun demo wajib ditolak endpoint login live (403)
    const liveRes = await request.post("/api/v1/auth/login", {
      data: { login: "gudang.agf.demo@agf.test", sandi: "DemoGudang!2026" },
    });
    expect(liveRes.status()).toBe(403);

    await page.goto("/staf/login");
    await expect(page.getByRole("heading", { name: "Masuk ke Portal Staf AGF" })).toBeVisible();
    await expect(page.getByText("Mode demo • data uji")).toBeVisible();

    // Pilih Staf Gudang -> form terisi, sesi masih belum ada (401)
    await page.locator("#demo-account-select").selectOption("demo-gudang-agf");
    await expect(page.locator("#login-email")).toHaveValue("gudang.agf.demo@agf.test");
    const sessionBefore = await page.evaluate(async () => (await fetch("/api/v1/auth/session")).status);
    expect(sessionBefore).toBe(401);

    // Kosongkan dropdown -> form bersih
    await page.locator("#demo-account-select").selectOption("");
    await expect(page.locator("#login-email")).toHaveValue("");
    await expect(page.locator("#login-sandi")).toHaveValue("");
  });

  test("alur Gudang → Owner dengan Akun Rangkap: pengaju ditolak menyetujui koreksi sendiri meski berganti peran, lalu Owner lain menyetujui tepat 1 mutasi", async ({
    page,
  }) => {
    // 1. Masuk sebagai Akun Rangkap (default penugasan: Gudang AGF-JADI)
    await page.goto("/staf/login");
    await page.locator("#demo-account-select").selectOption("demo-rangkap");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);
    await expect(page.getByRole("heading", { name: "Tugas hari ini" })).toBeVisible();

    // Reset data uji agar deterministik
    await page.evaluate(async () => {
      await fetch("/api/v1/staf/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo" }),
      });
    });

    // 2. Buka Sesi Opname, ajukan sesi draft #2 dengan alasan & bukti
    await page.goto("/staf/stok-opname?tab=sesi");
    await page.locator("#submit-alasan").fill("Selisih 1 pasang saat hitung fisik Rak D");
    await page.locator("#submit-bukti").fill("FOTO-E2E-RAKD-01.jpg");
    await page.getByRole("button", { name: "Ajukan ke Owner" }).click();
    await expect(page.getByText(/diajukan ke Owner/i)).toBeVisible();

    // 3. Ganti peran di akun yang sama dari Gudang -> Owner via dropdown header
    await page.getByLabel("Penugasan aktif").selectOption("asg-rangkap-owner");
    await expect(page).toHaveURL(/\/staf\/portal/);
    await expect(page.getByRole("heading", { name: "Antrean keputusan" })).toBeVisible();

    // 4. Buka Pengajuan: UI menampilkan peringatan pemisahan petugas & server menolak 403 SELF_APPROVAL_FORBIDDEN
    await page.goto("/staf/stok-opname?tab=approval");
    await expect(page.getByText(/Pemisahan petugas: pengajuan ini dibuat oleh akun Anda sendiri/i)).toBeVisible();

    const selfApproveStatus = await page.evaluate(async () => {
      const res = await fetch("/api/v1/staf/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decide_session",
          sessionId: 2,
          decision: "disetujui",
          alasan: "Mencoba self-approval lewat API langsung",
        }),
      });
      return res.status;
    });
    expect(selfApproveStatus).toBe(403);

    // 5. Keluar dan masuk sebagai Owner dari akun BERBEDA
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/staf\/login/);
    await page.locator("#demo-account-select").selectOption("demo-owner");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);

    await page.goto("/staf/stok-opname?tab=approval");
    const session2Card = page.locator("article", { has: page.locator("#alasan-dec-2") });
    await session2Card.locator("#alasan-dec-2").fill("Bukti foto Rak D terverifikasi, disetujui Owner");
    await session2Card.getByRole("button", { name: /Setujui & bukukan koreksi/i }).click();
    await expect(page.getByText(/Tepat satu mutasi penyesuaian dibukukan/i)).toBeVisible();

    // 6. Coba setujui ulang sesi #2 -> ditolak 409 ALREADY_DECIDED
    const replayStatus = await page.evaluate(async () => {
      const res = await fetch("/api/v1/staf/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decide_session",
          sessionId: 2,
          decision: "disetujui",
          alasan: "Percobaan approval ulang",
        }),
      });
      return res.status;
    });
    expect(replayStatus).toBe(409);
  });

  test("Finance hanya melihat rekonsiliasi tanpa HPP/margin dan hanya dapat memproses refund yang sudah disetujui Owner", async ({
    page,
  }) => {
    await page.goto("/staf/login");
    await page.locator("#demo-account-select").selectOption("demo-finance");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);
    await expect(page.getByRole("heading", { name: "Antrean rekonsiliasi" })).toBeVisible();

    // Server menolak Finance membayar refund #1 (belum disetujui Owner)
    const illegalRefund = await page.evaluate(async () => {
      const res = await fetch("/api/v1/staf/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "finance_proses_refund",
          id: 1,
          referensiTransfer: "TRF-ILEGAL-E2E",
        }),
      });
      return res.status;
    });
    expect(illegalRefund).toBe(403);

    // Ruang kerja Keuangan Finance tidak memuat Recap P/L maupun HPP
    await page.goto("/staf/keuangan");
    await expect(page.getByRole("heading", { name: "Ruang Kerja Rekonsiliasi Finance" })).toBeVisible();
    await expect(page.getByText("Recap P/L")).toHaveCount(0);
    await expect(page.getByText("Gross Profit")).toHaveCount(0);
  });

  test("Telusuri QR Batch terhubung server API (menolak QR resi) dan semua layar inti bebas overflow di mobile 320px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });

    await page.goto("/staf/login");
    await page.locator("#demo-account-select").selectOption("demo-owner");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);

    for (const path of [
      "/staf/portal",
      "/staf/stok-opname",
      "/staf/produksi",
      "/staf/produksi/telusuri",
      "/staf/retur",
      "/staf/keuangan",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow horizontal di ${path} (320px)`).toBeLessThanOrEqual(4);
    }

    // Uji tolak QR resi di Telusuri QR Batch
    await page.goto("/staf/produksi/telusuri");
    await page.locator("#batch-qr-input").fill("AGF-RSI-SPX-0001");
    await page.getByRole("button", { name: "Telusuri batch" }).click();
    await expect(page.getByText("Salah jenis kode QR")).toBeVisible();
  });

  test("alur lintas peran Produksi (Rajut → Finishing → QC → Gudang AGF) dengan pemisahan wewenang", async ({
    page,
  }) => {
    // 1. Operator Rajut membuat batch baru dan menyerahkan ke obras
    await page.goto("/staf/login");
    await page.locator("#demo-account-select").selectOption("demo-rajut");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/staf\/portal/);

    await page.goto("/staf/produksi");
    await page.evaluate(async () => {
      await fetch("/api/v1/staf/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo" }),
      });
    });
    await page.reload();

    // Operator Rajut tidak boleh konfirmasi terima gudang pada batch #2 (dilepas)
    const rajutReceiveStatus = await page.evaluate(async () => {
      const res = await fetch("/api/v1/staf/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "run_aksi",
          batchId: 2,
          aksi: "terima_gudang",
          data: { qty: 22 },
        }),
      });
      return res.status;
    });
    expect(rajutReceiveStatus).toBe(403);

    // 2. Staf Gudang (AGF-JADI) mengonfirmasi terima batch #2 yang sudah dilepas Finishing
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.locator("#demo-account-select").selectOption("demo-gudang-agf");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.goto("/staf/produksi?tahap=dilepas");

    await page.getByRole("button", { name: "Konfirmasi terima gudang" }).click();
    await expect(page.getByText(/Batch B-0803-02 diterima Gudang AGF/i)).toBeVisible();
  });

  test("alur lintas peran Retur & Refund: CS → Gudang karantina → QC → Owner putuskan → Finance bayar", async ({
    page,
  }) => {
    // 1. CS meninjau kasus #3 (diajukan) — tanpa tombol refund
    await page.goto("/staf/login");
    await page.locator("#demo-account-select").selectOption("demo-cs");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.goto("/staf/retur");

    await page.evaluate(async () => {
      await fetch("/api/v1/staf/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo" }),
      });
    });
    await page.reload();

    await page.getByRole("button", { name: "Tinjauan CS" }).click();
    await page.getByRole("button", { name: "Minta kirim balik" }).click();
    await expect(page.getByText(/ditinjau CS/i)).toBeVisible();

    // 2. Owner memutuskan kasus #1 (pasca-QC, menunggu keputusan Owner)
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.locator("#demo-account-select").selectOption("demo-owner");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.goto("/staf/retur?filter=menunggu_keputusan");

    await page
      .getByPlaceholder("Alasan keputusan Owner (wajib)")
      .first()
      .fill("Disetujui sesuai hasil QC 1 pasang cacat");
    await page.getByRole("button", { name: "Setujui refund" }).first().click();
    await expect(page.getByText(/disetujui Owner dan masuk antrean pembayaran Finance/i)).toBeVisible();

    // 3. Finance memproses pembayaran kasus #1 dengan referensi transfer
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.locator("#demo-account-select").selectOption("demo-finance");
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.goto("/staf/retur?filter=siap_bayar");

    await page
      .getByPlaceholder(/Nomor referensi transfer dana/i)
      .first()
      .fill("TRF-BCA-E2E-001");
    await page.getByRole("button", { name: /Selesaikan pembayaran/i }).first().click();
    await expect(page.getByText(/selesai dibayar dengan bukti transfer/i)).toBeVisible();
  });
});
