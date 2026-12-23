import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pulse",
    short_name: "Pulse",
    description: "Fast, text-first conversations with transparent recommendations and real-time trending.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0e11",
    theme_color: "#1d9bf0",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
