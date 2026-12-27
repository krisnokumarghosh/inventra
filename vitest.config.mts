import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      // The pure rules in src/lib. Code that needs the database, the request or the browser is not unit tested.
      include: ["src/lib/*.ts", "src/lib/core/custom-roles.ts"],
      exclude: ["src/lib/prisma.ts", "src/lib/auth.ts", "src/lib/auth-client.ts", "src/lib/fonts.ts", "src/lib/use-add-form.ts"],
      thresholds: {
        statements: 80,
        branches: 70,
        // Money and access rules are held to 90%.
        "src/lib/{valuation,profit,payment,plan-price,billing,purchase-order,custom-role,member}.ts": { statements: 90, branches: 90 },
      },
    },
  },
});
