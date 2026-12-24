import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "evals/**/*.ts", "mcp/**/*.ts"],
      exclude: [
        "**/*.test.*",
        "src/lib/test-support.ts",
        // scripts/ is left out too: command-line tools that need the real database.
        // Wiring that needs the real database, the 118 MB embedding model or the Claude API.
        // It is exercised by `npm run build`, the Docker checks and `npm run eval` instead.
        "src/app/**",
        "src/server/service.ts",
        "src/server/read-preferences.ts",
        // Has a test, but it only runs where the model was downloaded, so not in CI.
        "src/lib/embeddings.ts",
        "mcp/stdio.ts",
        "evals/run.ts",
        "evals/crisis.ts",
        "evals/mood.ts",
      ],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
