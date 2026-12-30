import type { MetadataRoute } from "next";

// Required for `output: "export"`: emit the manifest once at build time.
export const dynamic = "force-static";

// Web app manifest: lets Android/Chrome "Add to Home screen" install the site
// as a standalone app with its own icon and name (no browser bar).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ຈົດລາຍຮັບ-ລາຍຈ່າຍ",
    short_name: "ລາຍຮັບ-ຈ່າຍ",
    description: "ຈົດລາຍຮັບ-ລາຍຈ່າຍ ແລະ ສິ່ງທີ່ຕ້ອງເຮັດ",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7F5F2",
    theme_color: "#F7F5F2",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
