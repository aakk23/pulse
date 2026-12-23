import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pulse",
    short_name: "Pulse",
    description:
      "A modern, text-first stream for daily quotes, movie reviews, and real-time trends.",
    start_url: "/",
    display: "standalone",
    background_color: "#08090c",
    theme_color: "#ff563f",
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
