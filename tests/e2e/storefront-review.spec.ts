import { test, expect } from "@playwright/test";

test.setTimeout(120000);

test("Wishlist, tracking, rating dan bukti retur", async ({ page }) => {

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Simpan ke Wishlist").click();
  await page.locator("#sf-login-email").fill("review@example.test");
  await page.locator("#sf-login-email").press("Enter");
  await expect(page.getByLabel("Akun review")).toBeVisible();
  await page.goto("/akun");
  await page.getByRole("button", {name:"Ke keranjang", exact:true}).click();
  await expect(page.getByLabel("Keranjang, 1 barang")).toBeVisible();
  await page.goto("/checkout");
  await page.getByRole("button",{name:/Konfirmasi simulasi/}).click();
  await page.getByRole("link",{name:"Lacak pesanan",exact:true}).click();
  const card = page.locator("article").first();
  await card.locator("summary").first().click();
  await card.getByText("Simulasikan pengiriman").click();
  await card.getByText("Konfirmasi paket diterima").click();
  await card.getByLabel("5 bintang").click();
  await card.getByText("Ajukan retur").click();
  await card.locator('[name=reason]').selectOption({index:1});
  await card.locator("textarea").fill("Barang yang datang berbeda warna");
  await card.getByRole("checkbox").check();
  await card.getByText("Kirim pengajuan").click();
  await expect(card.locator("input:invalid")).toHaveCount(1);
  await card.locator("input[type=file]").setInputFiles("public/images/editorial/step1.webp");
  await card.getByText("Kirim pengajuan").click();
  await expect(card.getByText(/Menunggu verifikasi/)).toBeVisible();
  await page.reload();
  await expect(card.getByText("Rating 5/5")).toBeVisible();
  await expect(card.getByText(/Menunggu verifikasi/)).toBeVisible();
});

test("RFQ dan navigasi", async ({page})=>{
  await page.goto("/grosir");
  await page.getByText("Buka katalog grosir").click();
  await page.getByText("Tambah RFQ").first().click();
  const box = page.locator("aside");
  await box.getByLabel(/^Tambah/).click();
  await expect(box.getByText("36 pasang")).toBeVisible();
  await box.getByText("Ajukan Penawaran (RFQ)").click();
  await expect(page.locator("ol li")).toHaveCount(9);
  await page.getByRole("button",{name:"Kembali",exact:true}).click();
  await box.getByText("Hapus").click();
  await expect(box.getByText("Ajukan Penawaran (RFQ)")).toBeDisabled();
});

test("Pembayaran perlu login",async ({page})=>{
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^Tambah .* ke keranjang/).first().click();
  await expect(page.getByLabel("Keranjang, 1 barang")).toBeAttached();
  await page.goto("/checkout");
  await page.getByRole("button",{name:/Masuk untuk membayar/}).click();
  await expect(page.locator("#sf-login-email")).toBeVisible();
});
