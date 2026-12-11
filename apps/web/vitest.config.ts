import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The "@/" alias from tsconfig, and "server-only" made a no-op so server modules can be tested.
export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: fileURLToPath(new URL("./", import.meta.url)) },
      { find: "server-only", replacement: fileURLToPath(new URL("./test/server-only.ts", import.meta.url)) },
    ],
  },
});
