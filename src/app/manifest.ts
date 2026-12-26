import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Benteng Privasi — Perisai Anti-Penipuan & Brankas Lokal",
    short_name: "Benteng Privasi",
    description:
      "Aplikasi 100% lokal & offline-ready untuk cek pesan penipuan, watermark & sensor KTP, brankas dokumen terenkripsi, serta bukti lapor resmi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#0f766e",
    orientation: "portrait",
    lang: "id",
    categories: ["security", "utilities", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
