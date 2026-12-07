import { describe, expect, it } from "vitest";
import { ShopeeSimulatorAdapter } from "../adapters/shopee-simulator-adapter";
import { TikTokSimulatorAdapter } from "../adapters/tiktok-simulator-adapter";
import { TokopediaSimulatorAdapter } from "../adapters/tokopedia-simulator-adapter";
import { computePayloadHash, SIM_SKENARIO_LIST } from "../domain/entities";
import { normalizeChannelStatusDefault } from "../domain/order-status";
import type { ChannelOrderSource } from "../domain/ports";

/**
 * Contract test yang dapat dijalankan terhadap implementasi port ChannelOrderSource mana pun
 * (adapter simulasi maupun adapter API resmi di masa depan — NFR-11).
 */
function runChannelOrderSourceContract(name: string, factory: () => ChannelOrderSource) {
  describe(`ChannelOrderSource contract · ${name}`, () => {
    const referenceTime = new Date("2026-12-07T08:00:00.000Z");

    it("menghasilkan jumlah pesanan sesuai parameter dan struktur ternormalisasi valid", async () => {
      const adapter = factory();
      const orders = await adapter.ambilPayload({
        tokoKode: `agf-sim-${adapter.kanal}`,
        skenario: "normal",
        jumlah: 5,
        seed: 42,
        referenceTime,
      });

      expect(orders).toHaveLength(5);
      for (const order of orders) {
        expect(order.idAsal.length).toBeGreaterThan(0);
        expect(normalizeChannelStatusDefault(order.statusKanal)).toBe("diproses_admin");
        expect(order.baris.length).toBeGreaterThanOrEqual(1);
        expect(order.total).toBeGreaterThan(0);
        expect(order.penerima.nama.length).toBeGreaterThan(0);
        expect(order.penerima.kota.length).toBeGreaterThan(0);
        expect(order.waktuOrder).toBeInstanceOf(Date);
      }
    });

    it("deterministik: seed sama menghasilkan payload_hash yang identik", async () => {
      const adapter = factory();
      const first = await adapter.ambilPayload({
        tokoKode: `agf-sim-${adapter.kanal}`,
        skenario: "duplikat",
        jumlah: 3,
        seed: 77,
        referenceTime,
      });
      const second = await adapter.ambilPayload({
        tokoKode: `agf-sim-${adapter.kanal}`,
        skenario: "duplikat",
        jumlah: 3,
        seed: 77,
        referenceTime,
      });

      expect(first.map((o) => computePayloadHash(o.rawPayload))).toEqual(
        second.map((o) => computePayloadHash(o.rawPayload)),
      );
    });

    it("mendukung seluruh 7 skenario uji PRD dan menghasilkan status/konflik yang sesuai", async () => {
      const adapter = factory();
      for (const skenario of SIM_SKENARIO_LIST) {
        const list = await adapter.ambilPayload({
          tokoKode: `agf-sim-${adapter.kanal}`,
          skenario,
          jumlah: 2,
          seed: 99,
          referenceTime,
        });
        expect(list).toHaveLength(2);

        if (skenario === "batal") {
          expect(normalizeChannelStatusDefault(list[0]!.statusKanal)).toBe("dibatalkan");
        }
        if (skenario === "belum_dibayar") {
          expect(normalizeChannelStatusDefault(list[0]!.statusKanal)).toBe("belum_dibayar");
          expect(list[0]!.waktuBayar).toBeNull();
        }
        if (skenario === "instant_sameday") {
          expect(list[0]!.batasKirim!.getTime()).toBeLessThan(referenceTime.getTime());
        }
      }

      // konflik_payload harus memakai idAsal yang sama dengan normal, tetapi payload_hash berbeda
      const normal = await adapter.ambilPayload({
        tokoKode: `agf-sim-${adapter.kanal}`,
        skenario: "normal",
        jumlah: 2,
        seed: 99,
        referenceTime,
      });
      const konflik = await adapter.ambilPayload({
        tokoKode: `agf-sim-${adapter.kanal}`,
        skenario: "konflik_payload",
        jumlah: 2,
        seed: 99,
        referenceTime,
      });

      expect(konflik.map((o) => o.idAsal)).toEqual(normal.map((o) => o.idAsal));
      expect(computePayloadHash(konflik[0]!.rawPayload)).not.toBe(
        computePayloadHash(normal[0]!.rawPayload),
      );
    });
  });
}

runChannelOrderSourceContract("ShopeeSimulatorAdapter", () => new ShopeeSimulatorAdapter());
runChannelOrderSourceContract("TikTokSimulatorAdapter", () => new TikTokSimulatorAdapter());
runChannelOrderSourceContract(
  "TokopediaSimulatorAdapter",
  () => new TokopediaSimulatorAdapter(),
);
