// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [react()],
//   resolve: {
//     alias: {
//       // Directs the bundler to the correct main entry point
//       "react-map-gl": "react-map-gl/dist/esm/index.js",
//     },
//   },
// });

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  // 💥 ADD THIS LINE 💥
  base: "/app/",
  plugins: [react()],
  resolve: {
    alias: {
      // Directs the bundler to the correct main entry point
      "react-map-gl": "react-map-gl/dist/esm/index.js",
    },
  },
});
