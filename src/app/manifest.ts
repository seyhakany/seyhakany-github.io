import type { MetadataRoute } from "next";
import { person } from "@/content/portfolio";
import { basePath, site } from "@/content/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: person.name,
    short_name: "SK",
    description: site.description,
    start_url: `${basePath}/`,
    display: "browser",
    background_color: "#070a20",
    theme_color: "#070a20",
    icons: [192, 512].map((size) => ({
      src: `${basePath}/brand/icons/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}
