import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GALAXY INSURANCE",
    short_name: "Galaxy Insure",
    description:
      "GALAXY INSURANCE mobile application for LIC Premium Calculator, PAN India Network Hospital Finder (10,891+ hospitals), Insurance Services & Customer Portal.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0B1B36",
    theme_color: "#0B1B36",
    categories: ["finance", "business", "medical"],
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
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Find Network Hospitals",
        short_name: "Hospitals",
        description: "Search 10,891+ PAN India hospitals by State, District & Place",
        url: "/hospitals",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "LIC Premium Calculator",
        short_name: "LIC Calculator",
        description: "Calculate LIC premiums, bonuses, survival payouts & PDF quotes",
        url: "/lic-calculator",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Insurance Services",
        short_name: "Services",
        description: "LIC, Oriental Insurance & Customer Advisory Services",
        url: "/services",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
