import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    // El motor de costeo (T1) y los services corren acá. La app Expo se testea aparte.
    exclude: ["**/node_modules/**", "packages/mobile/**", "dist/**", ".next/**"],
  },
  resolve: {
    alias: {
      "@valubakery/shared": path.resolve(__dirname, "packages/shared"),
      "@": path.resolve(__dirname, "."),
    },
  },
});
