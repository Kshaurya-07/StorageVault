import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard/",
          "/files/",
          "/favorites/",
          "/recent/",
          "/ai-search/",
          "/analytics/",
          "/connect-telegram/",
          "/settings/",
        ],
      },
    ],
    sitemap: "https://storagevault-jl2g.onrender.com/sitemap.xml",
  };
}
