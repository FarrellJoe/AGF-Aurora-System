import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "A Good Foot (AGF) · Aurora System",
  description:
    "Sistem internal terpadu A Good Foot (AGF) & Aurora: Omnichannel Pesanan, Kartu Stok & Opname, Produksi QR Batch, dan Keuangan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;700&family=Poppins:wght@600&family=Schibsted+Grotesk:wght@400..900&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
