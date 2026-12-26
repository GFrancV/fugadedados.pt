// @ts-check
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

// Fonts are downloaded at build time and served by this site: visitors never connect to Google.
const google = fontProviders.google();

// https://astro.build/config
export default defineConfig({
  site: "https://fugadedados.pt",
  trailingSlash: "always",
  integrations: [mdx(), sitemap()],
  fonts: [
    {
      provider: google,
      name: "Newsreader",
      cssVariable: "--font-newsreader",
      weights: [500],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Georgia", "serif"],
      options: { experimental: { variableAxis: { opsz: [["6", "72"]] } } },
    },
    {
      provider: google,
      name: "Public Sans",
      cssVariable: "--font-public-sans",
      weights: ["400 600"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    // Social images only: Satori reads neither woff2 nor variable fonts.
    {
      provider: google,
      name: "Newsreader",
      cssVariable: "--font-og-title",
      weights: [500],
      styles: ["normal"],
      subsets: ["latin"],
      formats: ["woff"],
    },
    {
      provider: google,
      name: "Public Sans",
      cssVariable: "--font-og-text",
      weights: [400, 600],
      styles: ["normal"],
      subsets: ["latin"],
      formats: ["woff"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    // Keep scripts in files so the CSP can forbid inline ones.
    build: { assetsInlineLimit: 0 },
  },
});
