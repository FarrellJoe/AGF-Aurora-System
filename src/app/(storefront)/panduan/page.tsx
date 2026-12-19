"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AgfStyleStudio } from "@/components/storefront/agf-style-studio";
import { FitLookGuideContent } from "@/components/storefront/fit-look-guide-modal";

export default function PanduanPage() {
  return (
    <div className="sf-atelier-grain bg-[#F9FAFB] py-10 md:py-14">
      <div className="mx-auto max-w-[1280px] space-y-16 px-4 md:px-8">
        <div>
          <Link
            href="/"
            className="sf-hover-underline mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] transition-colors hover:text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke beranda</span>
          </Link>

          {/* 3-Column Interactive Try-On Studio + Pinterest Mix & Match Board */}
          <AgfStyleStudio />
        </div>

        {/* Detail Panduan Ukuran All Size & Mode Wudhu */}
        <section className="mx-auto max-w-4xl">
          <div className="sf-frame overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_24px_48px_-34px_rgba(17,24,39,0.22)]">
            <FitLookGuideContent />
          </div>
        </section>
      </div>
    </div>
  );
}
