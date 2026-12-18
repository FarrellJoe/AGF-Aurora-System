"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { FitLookGuideContent } from "@/components/storefront/fit-look-guide-modal";

export default function PanduanPage() {
  return (
    <div className="bg-[#F9FAFB] py-10 md:py-14">
      <div className="mx-auto max-w-4xl px-4 md:px-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] transition-colors hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke beranda</span>
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
          <FitLookGuideContent />
        </div>
      </div>
    </div>
  );
}
