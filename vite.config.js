import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ["VITE_"],
  plugins: [react(), tailwindcss()],
  build: {
    // Question banks are static learning data loaded behind the app route.
    // The gzip size is modest, but the uncompressed module is intentionally large.
    chunkSizeWarningLimit: 1700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replaceAll("\\", "/");
          if (normalized.includes("/node_modules/")) return "vendor";
          if (normalized.includes("/src/data/questions/turkishQuestionBank")) return "questions-turkish";
          if (normalized.includes("/src/data/questions/mathQuestionBank")) return "questions-math";
          if (normalized.includes("/src/data/questions/scienceQuestionBank")) return "questions-science";
          if (normalized.includes("/src/data/questions/revolutionQuestionBank")) return "questions-revolution";
          if (normalized.includes("/src/data/questions/englishQuestionBank")) return "questions-english";
          if (normalized.includes("/src/data/questions/religionQuestionBank")) return "questions-religion";
          if (normalized.includes("/src/data/questions/zorLgsOzgunEk2Questions")) return "questions-zor-ek2";
          if (normalized.includes("/src/data/questions/zorLgsOzgunEk3Questions")) return "questions-zor-ek3";
          if (normalized.includes("/src/data/questions/zorLgsOzgunQuestions")) return "questions-zor";
          if (normalized.includes("/src/data/questions/premiumLgsQuestions")) return "questions-premium";
          if (normalized.includes("/src/data/questions/religionSupplementQuestions")) return "questions-religion-supplement";
          if (normalized.includes("/src/data/questions/")) return "question-core";
          if (normalized.includes("/src/data/videos")) return "video-library";
          if (normalized.includes("/src/data/topicContents")) return "topic-content";
          if (normalized.includes("/src/data/platform")) return "platform-data";
          if (normalized.includes("/src/config/derslit")) return "derslit-core";
          return undefined;
        },
      },
    },
  },
})
