import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  assetsInclude: ["**/*.tat"],
  resolve: {
    alias: {
      "@tat-core": fileURLToPath(new URL("../tat-core/src", import.meta.url)),
    },
  },
});
