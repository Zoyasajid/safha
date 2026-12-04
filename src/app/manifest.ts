import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

/** /manifest.webmanifest: name and colours when the shop is saved to a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} — Bookshop in Karachi`,
    short_name: SITE.name,
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f7f1e8",
    theme_color: "#f7f1e8",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
