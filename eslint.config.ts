import { defineConfig } from "eslint/config";

export default defineConfig({
    ignores: [".wrangler/**", ".next/**", ".vinext/**", "dist/**", "node_modules/**"],
});
