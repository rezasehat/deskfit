import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DeskFit Coach",
    short_name: "DeskFit",
    description:
      "Pendamping diet dan olahraga untuk pekerja yang banyak duduk.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f5ef",
    theme_color: "#f59e0b",
    lang: "id-ID",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
