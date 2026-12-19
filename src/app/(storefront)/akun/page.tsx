"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  Heart,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AgfCategoryBadge,
  AgfPillButton,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import { SockVisual } from "@/components/storefront/sock-visual";
import { STORE_PRODUCTS } from "@/modules/storefront/domain/catalog";
import {
  buildOrderTrackingLog,
  canReturn,
  sfAddProduct,
  sfAdvance,
  sfGetState,
  sfRate,
  sfRequestReturn,
  sfRequireLogin,
  sfSubscribe,
  sfToast,
  sfToggleWishlist,
  sfUpdateProfile,
  type StorefrontState,
  type StoreOrder,
} from "@/shared/demo/storefront-store";

const fieldClass =
  "mt-1.5 block h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none";

function ReturnForm({ order }: { order: StoreOrder }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("photo");
    const note = String(data.get("note")).trim();
    if (note.length < 10) return setError("Jelaskan masalah dalam minimal 10 karakter.");
    if (
      !(file instanceof File) ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      return setError("Pilih foto JPG, PNG atau WebP maksimal 5 MB.");
    }
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const photo = canvas.toDataURL("image/jpeg", 0.78);
      const details = [data.get("item"), data.get("reason"), note].join(" · ");
      if (!sfRequestReturn(order.id, details, photo)) {
        setError("Periksa masa retur dan ukuran foto.");
      }
    } catch {
      setError("Foto gagal dibaca atau disimpan. Coba foto lain atau periksa ruang penyimpanan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-4 border-t border-[#E5E7EB] pt-4">
      <summary className="cursor-pointer text-sm font-semibold text-[#0EA5E9] hover:underline">
        Ajukan retur mandiri
      </summary>
      <form onSubmit={submit} className="mt-4 grid gap-4 text-sm">
        <p className="text-xs leading-relaxed text-[#4B5563]">
          Ajukan sekali per pesanan dalam 14 hari setelah diterima. Simpan kemasan dan jangan
          kirim barang sebelum pengajuan disetujui.
        </p>
        <label className="text-xs font-semibold text-[#374151]">
          Produk
          <select name="item" className={fieldClass}>
            {order.items.map((item) => (
              <option key={item.key}>{item.nama}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-[#374151]">
          Alasan
          <select name="reason" required defaultValue="" className={fieldClass}>
            <option value="">Pilih alasan</option>
            <option>Barang tidak sesuai</option>
            <option>Produk rusak atau cacat</option>
            <option>Karet melar</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-[#374151]">
          Detail kendala
          <textarea
            name="note"
            required
            minLength={10}
            maxLength={800}
            className="mt-1.5 block min-h-24 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
            placeholder="Bagian mana yang bermasalah?"
          />
        </label>
        <label className="text-xs font-semibold text-[#374151]">
          Foto bukti · JPG, PNG atau WebP hingga 5 MB
          <input
            className="mt-1.5 block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-sm"
            required
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-[#374151]">
          <input type="checkbox" required className="accent-[#0EA5E9]" />
          <span>Saya memastikan bukti sesuai dengan barang yang diterima.</span>
        </label>
        {error && (
          <p role="alert" className="text-xs font-semibold text-[#B62A22]">
            {error}
          </p>
        )}
        <AgfPillButton type="submit" variant="primary" disabled={busy}>
          <span>Kirim Pengajuan Retur</span>
        </AgfPillButton>
      </form>
    </details>
  );
}

function OrderCard({ order: o }: { order: StoreOrder }) {
  const checkpoints = buildOrderTrackingLog(o);
  const latest = checkpoints[checkpoints.length - 1];
  const stageIdx = o.completedAt ? 3 : o.status === "dikirim" ? 2 : o.status === "diproses" ? 1 : 0;
  const stageLabels = ["Pesanan dibuat", "Diproses", "Dalam pengiriman", "Selesai"] as const;

  function copyResi() {
    if (!o.resi) return;
    void navigator.clipboard?.writeText(o.resi);
    sfToast(`Nomor resi ${o.resi} disalin.`);
  }

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-semibold text-[#111827]">{o.id}</strong>
          {o.resi && (
            <button
              type="button"
              onClick={copyResi}
              className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#374151] hover:border-[#0EA5E9] hover:text-[#0EA5E9]"
            >
              <span>Resi: {o.resi}</span>
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
        <span>{new Date(o.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</span>
      </div>

      <h3 className="mt-2.5 text-lg font-bold text-[#111827]">
        {o.items.map((i) => `${i.qty} × ${i.nama}`).join(", ")}
      </h3>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold tabular-nums text-[#374151]">
          Rp{o.total.toLocaleString("id-ID")} · {o.kurir} ·{" "}
          <span className="text-[#0EA5E9]">{stageLabels[stageIdx]}</span>
        </p>
        {latest && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0EA5E9]/10 px-3 py-1 text-xs font-semibold text-[#0369A1]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Posisi: {latest.lokasi}, {latest.kota}
            </span>
          </span>
        )}
      </div>

      {/* Ringkasan Rute Kota */}
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs">
        <Truck className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
        <span className="font-semibold text-[#111827]">Cimahi</span>
        <span className="text-[#6B7280]">→</span>
        <span className={stageIdx >= 2 ? "font-semibold text-[#111827]" : "text-[#6B7280]"}>
          Hub Bandung
        </span>
        <span className="text-[#6B7280]">→</span>
        <span className={stageIdx >= 2 ? "font-semibold text-[#0EA5E9]" : "text-[#6B7280]"}>
          {o.kota} ({o.penerima})
        </span>
      </div>

      <details className="my-4" open={stageIdx === 2}>
        <summary className="cursor-pointer text-sm font-semibold text-[#111827] underline underline-offset-4">
          Lacak progres &amp; lokasi perjalanan paket ({checkpoints.length} titik)
        </summary>

        <ol className="my-5 ml-3">
          {[...checkpoints].reverse().map((cp, idx) => {
            const isLatest = idx === 0;
            return (
              <li
                key={`${cp.waktu}-${cp.status}`}
                className="relative border-l border-[#E5E7EB] pb-5 pl-6 last:border-transparent"
                aria-current={isLatest ? "step" : undefined}
              >
                <span
                  className={`absolute -left-3 grid size-6 place-items-center rounded-full text-xs font-bold ${
                    isLatest
                      ? "bg-[#0EA5E9] text-white ring-4 ring-[#0EA5E9]/15"
                      : "bg-[#111827] text-white"
                  }`}
                >
                  <Check size={13} />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm text-[#111827]">{cp.status}</strong>
                  <span className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-semibold text-[#374151]">
                    {cp.kota}
                  </span>
                  {isLatest && (
                    <span className="rounded-full bg-[#0EA5E9]/15 px-2 py-0.5 text-[11px] font-semibold text-[#0EA5E9]">
                      Terbaru
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-[#374151]">
                  {cp.lokasi} ·{" "}
                  <span className="text-[#6B7280]">
                    {new Date(cp.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">{cp.keterangan}</p>
              </li>
            );
          })}
        </ol>

        {(stageIdx === 1 || stageIdx === 2) && (
          <AgfPillButton variant="primary" onClick={() => sfAdvance(o.id)}>
            <span>
              {stageIdx === 1 ? "Simulasikan Pengiriman (Cimahi → Bandung)" : "Konfirmasi Paket Diterima"}
            </span>
          </AgfPillButton>
        )}
      </details>

      {o.completedAt && (
        <div className="flex flex-wrap items-center gap-1 border-t border-[#E5E7EB] pt-4">
          <strong className="mr-2 text-sm text-[#111827]">
            Rating {o.rating ? `${o.rating}/5` : "pesanan"}
          </strong>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={!!o.rating}
              aria-label={`${n} bintang`}
              className="grid size-10 place-items-center text-[#E9B93F] disabled:opacity-75"
              onClick={() => sfRate(o.id, n)}
            >
              <Star className="h-5 w-5" fill={n <= (o.rating ?? 0) ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      )}

      {o.status === "retur_diajukan" ? (
        <div className="mt-4 rounded-xl border border-[#E9B93F]/40 bg-[#E9B93F]/10 p-4 text-sm">
          <strong className="text-[#111827]">Retur diajukan · Menunggu verifikasi foto</strong>
          <p className="mt-1 text-xs text-[#374151]">{o.returCatatan}</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Refund belum disetujui. Simpan barang hingga ada keputusan.
          </p>
        </div>
      ) : canReturn(o) ? (
        <ReturnForm order={o} />
      ) : (
        <p className="mt-2 text-xs text-[#6B7280]">
          {o.completedAt
            ? "Masa retur berakhir."
            : "Rating dan retur tersedia setelah paket diterima."}
        </p>
      )}
    </article>
  );
}

export default function AccountPage() {
  const [state, setState] = useState<StorefrontState>();
  const [editingProfile, setEditingProfile] = useState(false);
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [alamat, setAlamat] = useState("");
  const [kota, setKota] = useState("");

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setState(s);
      if (s.profile) {
        setNama(s.profile.nama);
        setTelepon(s.profile.telepon);
        setAlamat(s.profile.alamat);
        setKota(s.profile.kota);
      }
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const products = STORE_PRODUCTS.filter((p) => state?.wishlist[p.id]);
  const profile = state?.profile;

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    sfUpdateProfile({ nama: nama.trim(), telepon: telepon.trim(), alamat: alamat.trim(), kota: kota.trim() });
    setEditingProfile(false);
  }

  return (
    <div className="sf-atelier-grain bg-[#F9FAFB] py-12 md:py-16">
      <div className="mx-auto max-w-4xl space-y-8 px-4 md:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke koleksi</span>
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#111827]/12 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
              <p className="sf-mono text-[11px] font-semibold uppercase text-[#6B7280]">
                Akun Pelanggan AGF
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl">Akun Saya</h1>
          </div>
          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>

        {!state?.email ? (
          <div className="sf-frame rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
            <p className="text-base font-semibold text-[#111827]">
              Masuk dengan Google atau email untuk melihat profil, melacak perjalanan paket, dan menyimpan wishlist.
            </p>
            <div className="mt-5">
              <AgfPillButton variant="primary" onClick={() => sfRequireLogin()}>
                <span>Masuk ke Akun</span>
              </AgfPillButton>
            </div>
          </div>
        ) : (
          <>
            {/* Kartu Profil Pelanggan Lengkap (Google / Email) */}
            <section className="sf-frame rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#0EA5E9] bg-[#F3F4F6]">
                    {profile?.avatarUrl ? (
                      <Image
                        src={profile.avatarUrl}
                        alt={profile.nama}
                        fill
                        loading="eager"
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <span
                        className="flex h-full w-full items-center justify-center text-xl font-bold text-white"
                        style={{ backgroundColor: profile?.avatarBg ?? "#0EA5E9" }}
                      >
                        {(profile?.nama ?? state.email).slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold text-[#111827]">
                        {profile?.nama ?? state.email}
                      </h2>
                      {profile?.provider === "google" && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-0.5 text-xs font-semibold text-[#111827]">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                          Akun Google
                        </span>
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4B5563]">
                      <Mail className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
                      <span>{state.email}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Member sejak{" "}
                      {new Date(profile?.bergabungSejak ?? Date.now()).toLocaleDateString("id-ID", {
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingProfile((v) => !v)}
                  className="inline-flex h-11 items-center gap-2 self-start rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:border-[#111827]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{editingProfile ? "Batal Edit" : "Edit Profil"}</span>
                </button>
              </div>

              {editingProfile ? (
                <form onSubmit={handleSaveProfile} className="mt-6 grid gap-4 border-t border-[#E5E7EB] pt-5 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-[#374151]">
                    Nama Lengkap
                    <input
                      required
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#374151]">
                    Nomor WhatsApp
                    <input
                      required
                      value={telepon}
                      onChange={(e) => setTelepon(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#374151] sm:col-span-2">
                    Alamat Pengiriman Utama
                    <input
                      required
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#374151]">
                    Kota / Kabupaten
                    <input
                      required
                      value={kota}
                      onChange={(e) => setKota(e.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <div className="flex items-end">
                    <AgfPillButton type="submit" variant="primary" className="w-full">
                      <span>Simpan Perubahan</span>
                    </AgfPillButton>
                  </div>
                </form>
              ) : (
                <div className="mt-6 grid gap-4 border-t border-[#E5E7EB] pt-5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                      <Phone className="h-3.5 w-3.5 text-[#0EA5E9]" aria-hidden="true" />
                      WhatsApp
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                      {profile?.telepon ?? "Belum diatur"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 sm:col-span-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                      <MapPin className="h-3.5 w-3.5 text-[#C026D3]" aria-hidden="true" />
                      Alamat Pengiriman Utama
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">
                      {profile?.alamat ? `${profile.alamat}, ${profile.kota}` : "Belum diatur"}
                    </p>
                  </div>
                </div>
              )}

              {/* Ringkasan Statistik Akun */}
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#E5E7EB] pt-4 text-center">
                <div>
                  <p className="text-xl font-bold tabular-nums text-[#111827]">
                    {state.orders.length}
                  </p>
                  <p className="text-xs text-[#6B7280]">Pesanan</p>
                </div>
                <div className="border-x border-[#E5E7EB]">
                  <p className="text-xl font-bold tabular-nums text-[#111827]">
                    {products.length}
                  </p>
                  <p className="text-xs text-[#6B7280]">Wishlist</p>
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-[#0EA5E9]">
                    {state.cart.reduce((s, c) => s + c.qty, 0)}
                  </p>
                  <p className="text-xs text-[#6B7280]">Di Keranjang</p>
                </div>
              </div>
            </section>

            {/* Riwayat Pesanan & Pelacakan Lokasi */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-[#0EA5E9]" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-[#111827]">Riwayat &amp; Lacak Pesanan</h2>
              </div>
              {!state.orders.length ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm text-[#6B7280]">
                  Belum ada pesanan. Coba checkout kaos kaki favoritmu di beranda.
                </div>
              ) : (
                <div className="space-y-4">
                  {state.orders.map((o) => (
                    <OrderCard key={o.id} order={o} />
                  ))}
                </div>
              )}
            </section>

            {/* Wishlist */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-[#C026D3]" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-[#111827]">Wishlist</h2>
              </div>
              {!products.length ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm text-[#6B7280]">
                  Ketuk ikon hati pada kartu produk untuk menyimpannya di sini.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4"
                    >
                      <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6]">
                        <SockVisual product={p} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <AgfCategoryBadge category={p.kategori} />
                        <p className="mt-1.5 font-bold text-[#111827]">{p.nama}</p>
                        <p className="text-sm font-semibold tabular-nums text-[#374151]">
                          Rp{p.harga.toLocaleString("id-ID")}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <AgfPillButton
                            variant="primary"
                            onClick={() => sfAddProduct(p)}
                            className="h-9 px-4 text-xs"
                          >
                            <span>+ Keranjang</span>
                          </AgfPillButton>
                          <button
                            type="button"
                            onClick={() => sfToggleWishlist(p.id)}
                            className="text-xs font-medium text-[#6B7280] underline hover:text-[#B62A22]"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
