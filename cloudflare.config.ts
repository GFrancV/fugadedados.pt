import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    // Worker names cannot contain dots.
    name: "fugadedados",
    domains: ["fugadedados.pt"],
    compatibilityDate: "2026-12-24",
    assets: { notFoundHandling: "404-page" },
    observability: { enabled: false },
  },
});
