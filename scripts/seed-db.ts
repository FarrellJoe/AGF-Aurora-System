import { eq } from "drizzle-orm";
import { Argon2PasswordHasher } from "@/modules/auth-access/adapters/argon2-hasher";
import { getDb, getPool } from "@/shared/db/client";
import {
  ekspedisi,
  item,
  pengguna,
  penugasanPeran,
  skuMapping,
  toko,
} from "@/shared/db/schema";

async function main() {
  const db = getDb();
  const hasher = new Argon2PasswordHasher();

  console.log("Menjalankan seed data contoh AGF (mode simulasi)...");

  // 1. Toko (3 simulasi + 1 produksi contoh)
  await db
    .insert(toko)
    .values([
      {
        kanal: "shopee",
        kodeToko: "agf-sim-shopee",
        nama: "AGF Simulasi Shopee",
        aktif: true,
        modeUji: true,
      },
      {
        kanal: "tiktok",
        kodeToko: "agf-sim-tiktok",
        nama: "AGF Simulasi TikTok",
        aktif: true,
        modeUji: true,
      },
      {
        kanal: "tokopedia",
        kodeToko: "agf-sim-tokopedia",
        nama: "AGF Simulasi Tokopedia",
        aktif: true,
        modeUji: true,
      },
      {
        kanal: "shopee",
        kodeToko: "agf-official-shopee",
        nama: "AGF Official Shopee (Contoh Produksi)",
        aktif: true,
        modeUji: false,
      },
    ])
    .onConflictDoNothing();

  // 2. Ekspedisi master (FR-4.2)
  await db
    .insert(ekspedisi)
    .values([
      { kode: "SPX_HEMAT", nama: "SPX Hemat", jenis: "reguler", aktif: true },
      { kode: "SPX_STANDARD", nama: "SPX Standard", jenis: "reguler", aktif: true },
      { kode: "SPX_SAMEDAY", nama: "SPX Sameday", jenis: "sameday", aktif: true },
      { kode: "JNT_EXPRESS", nama: "J&T Express", jenis: "reguler", aktif: true },
      { kode: "JNE_TRUCKING", nama: "JNE Trucking (JTR)", jenis: "reguler", aktif: true },
      { kode: "JNE_REGULER", nama: "JNE Reguler", jenis: "reguler", aktif: true },
      { kode: "JNT_CARGO", nama: "J&T Cargo", jenis: "reguler", aktif: true },
      { kode: "GOSEND_SAMEDAY", nama: "GoSend Same Day", jenis: "sameday", aktif: true },
    ])
    .onConflictDoNothing();

  // 3. Master item stub
  await db
    .insert(item)
    .values([
      { sku: "AGF-EC-BK-M", nama: "AGF Everyday Crew Hitam M" },
      { sku: "AGF-SA-WH-L", nama: "AGF Sport Ankle Putih L" },
      { sku: "AGF-DR-EM-M", nama: "AGF Daily Rib Emerald M" },
    ])
    .onConflictDoNothing();

  const allToko = await db.select().from(toko);
  const allItems = await db.select().from(item);

  const prefixByKanal: Record<string, string> = {
    shopee: "SHP",
    tiktok: "TTK",
    tokopedia: "TKP",
  };

  for (const t of allToko) {
    const pref = prefixByKanal[t.kanal];
    if (!pref) continue;
    for (const it of allItems) {
      await db
        .insert(skuMapping)
        .values({
          tokoId: t.id,
          listingIdAsal: `${pref}-${it.sku}`,
          itemId: it.id,
          aktif: true,
        })
        .onConflictDoNothing();
    }
  }

  // 4. Akun contoh lokal (bukan kredensial produksi)
  const demoAccounts = [
    { login: "wimar@agf.id", nama: "Kak Wimar (Owner)", sandi: "OwnerDemo#2026" },
    { login: "ilham@agf.id", nama: "Mas Ilham (Admin/Fulfillment)", sandi: "StafDemo#2026" },
    { login: "tester@agf.id", nama: "Demo Tester", sandi: "TesterDemo#2026" },
  ];

  for (const acc of demoAccounts) {
    const existing = await db
      .select()
      .from(pengguna)
      .where(eq(pengguna.login, acc.login))
      .limit(1);
    if (existing.length === 0) {
      const hashSandi = await hasher.hash(acc.sandi);
      await db.insert(pengguna).values({
        login: acc.login,
        nama: acc.nama,
        hashSandi,
        status: "aktif",
      });
    }
  }

  const users = await db.select().from(pengguna);
  const wimar = users.find((u) => u.login === "wimar@agf.id");
  const ilham = users.find((u) => u.login === "ilham@agf.id");
  const tester = users.find((u) => u.login === "tester@agf.id");

  if (wimar) {
    await db
      .insert(penugasanPeran)
      .values({ penggunaId: wimar.id, peran: "owner", tokoId: null })
      .onConflictDoNothing();
  }

  for (const t of allToko) {
    if (ilham) {
      await db
        .insert(penugasanPeran)
        .values([
          { penggunaId: ilham.id, peran: "sales_admin", tokoId: t.id },
          { penggunaId: ilham.id, peran: "fulfillment", tokoId: t.id },
        ])
        .onConflictDoNothing();
    }
    if (tester && t.modeUji) {
      await db
        .insert(penugasanPeran)
        .values({ penggunaId: tester.id, peran: "demo_tester", tokoId: t.id })
        .onConflictDoNothing();
    }
  }

  console.log("Seed selesai! Akun uji lokal: wimar@agf.id, ilham@agf.id, tester@agf.id");
  await getPool().end();
}

main().catch(async (err) => {
  console.error(err);
  await getPool().end();
  process.exit(1);
});
