import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 draait via Turbopack met deze loader-regel.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
