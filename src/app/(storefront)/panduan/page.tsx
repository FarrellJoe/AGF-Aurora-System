"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { FitLookGuideContent } from "@/components/storefront/fit-look-guide-modal";

export default function PanduanPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-8 md:py-14">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#66635d] hover:text-[#111111]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke beranda
      </Link>

      <div className="border border-[#111111] bg-white">
        <FitLookGuideContent />
      </div>
    </div>
  );
}
