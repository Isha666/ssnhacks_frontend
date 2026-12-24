import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { askEarly, onlyUsedThree, packModels } from "./scripts/fastLoad.ts";
export default defineConfig({
  plugins: [react(), onlyUsedThree(), packModels(), askEarly("/src/App.tsx", /hero-[^/]*\.webp$/)],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (
            id.includes("node_modules") &&
            (id.includes("/three/") || id.includes("@react-three"))
          )
            return "spatial-runtime";
          if (id.includes("node_modules") && /react|scheduler/.test(id))
            return "react-runtime";
        },
      },
    },
  },
});
