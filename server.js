import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

const staticFilesPath = path.join(__dirname, "dist");

app.use("/app", express.static(staticFilesPath));

app.get(/^\/app(\/|$)/, (req, res) => {
  res.sendFile(path.join(staticFilesPath, "index.html"));
});

app.listen(port, () => {
  console.log(`✅ Server listening on port ${port}`);
  console.log(`Serving static files from: ${staticFilesPath}`);
});
