"use client";

import { ArrowLeft, Check, Heart, Package, Star } from "lucide-react";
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
  canReturn,
  sfAddProduct,
  sfAdvance,
  sfGetState,
  sfRate,
  sfRequestReturn,
  sfRequireLogin,
  sfSubscribe,
  sfToggleWishlist,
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
  const steps = [
    ["Pesanan dibuat", "Rincian belanja dan alamat tujuan tercatat."],
    ["Diproses", "Pembayaran diterima. Tim menyiapkan dan mengemas barang."],
    ["Dikirim", `${o.kurir} membawa paket menuju ${o.kota}.`],
    ["Selesai", "Penerima mengonfirmasi paket sudah tiba."],
  ] as const;

  const index = o.completedAt ? 3 : o.status === "dikirim" ? 2 : o.status === "diproses" ? 1 : 0;

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
        <strong className="font-semibold text-[#111827]">{o.id}</strong>
        <span>{new Date(o.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</span>
      </div>

      <h3 className="mt-2 text-lg font-bold text-[#111827]">
        {o.items.map((i) => `${i.qty} × ${i.nama}`).join(", ")}
      </h3>
      <p className="mt-1 text-sm font-semibold tabular-nums text-[#374151]">
        Rp{o.total.toLocaleString("id-ID")} ·{" "}
        <span className="text-[#0EA5E9]">{steps[index]?.[0]}</span>
      </p>

      <details className="my-4">
        <summary className="cursor-pointer text-sm font-semibold text-[#111827] underline underline-offset-4">
          Lacak progres pesanan
        </summary>
        <ol className="my-5 ml-3">
          {steps.map(([title, desc], i) => (
            <li
              key={title}
              className="relative border-l border-[#E5E7EB] pb-5 pl-6 last:border-transparent"
              aria-current={i === index ? "step" : undefined}
            >
              <span
                className={`absolute -left-3 grid size-6 place-items-center rounded-full text-xs font-bold ${
                  i <= index ? "bg-[#0EA5E9] text-white" : "bg-[#F3F4F6] text-[#6B7280]"
                }`}
              >
                {i <= index ? <Check size={14} /> : i + 1}
              </span>
              <strong className="text-sm text-[#111827]">{title}</strong>
              {i === index && (
                <span className="ml-2 rounded-full bg-[#0EA5E9]/15 px-2 py-0.5 text-[11px] font-semibold text-[#0EA5E9]">
                  Saat ini
                </span>
              )}
              <p className="mt-0.5 text-xs text-[#6B7280]">{desc}</p>
            </li>
          ))}
        </ol>
        {(index === 1 || index === 2) && (
          <AgfPillButton variant="primary" onClick={() => sfAdvance(o.id)}>
            <span>
              {index === 1 ? "Simulasikan Pengiriman" : "Konfirmasi Paket Diterima"}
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

  useEffect(() => {
    const sync = () => setState(sfGetState());
    sync();
    return sfSubscribe(sync);
  }, []);

  const products = STORE_PRODUCTS.filter((p) => state?.wishlist[p.id]);

  return (
    <div className="bg-[#F9FAFB] py-10 md:py-14">
      <div className="mx-auto max-w-4xl space-y-8 px-4 md:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke koleksi</span>
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                Akun Pelanggan AGF
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl">Akun Saya</h1>
            {state?.email && <p className="mt-1 text-sm text-[#4B5563]">{state.email}</p>}
          </div>
          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>

        {!state?.email ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
            <p className="text-base font-semibold text-[#111827]">
              Masuk untuk melihat riwayat pesanan dan wishlist kamu.
            </p>
            <div className="mt-5">
              <AgfPillButton variant="primary" onClick={() => sfRequireLogin()}>
                <span>Masuk ke Akun</span>
              </AgfPillButton>
            </div>
          </div>
        ) : (
          <>
            {/* Riwayat Pesanan */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-[#0EA5E9]" aria-hidden="true" />
                <h2 className="text-2xl font-bold text-[#111827]">Riwayat Pesanan</h2>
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
