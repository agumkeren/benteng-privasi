import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SeniorModeProvider } from "@/components/SeniorModeContext";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Benteng Privasi — Perisai Anti-Penipuan & Brankas Dokumen Lokal",
  description:
    "Aplikasi 100% lokal di browser (Zero-Upload) untuk cek pesan/tautan penipuan, cek QRIS & QR palsu, watermark & sensor KTP/ijazah, brankas dokumen terenkripsi AES-GCM 256-bit, dan asisten bukti lapor resmi.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Benteng Privasi — Perisai Anti-Penipuan & Brankas Lokal",
    description:
      "Cek pesan scam, periksa QRIS, beri watermark & sensor KTP, dan simpan dokumen terenkripsi 100% lokal di browser tanpa server.",
    type: "website",
    locale: "id_ID",
    siteName: "Benteng Privasi",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Benteng Privasi",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="font-sans min-h-screen">
        <SeniorModeProvider>{children}</SeniorModeProvider>
      </body>
    </html>
  );
}
