import { defineConfig } from "vite";

export default defineConfig({
  build: {
    emptyOutDir: false,
    target: "es2022",
    rollupOptions: {
      input: {
        content: "./src/content/leetcodePrompt.ts",
      },
      output: {
        format: "iife",
        entryFileNames: "assets/[name].js",
      },
    },
  },
});
