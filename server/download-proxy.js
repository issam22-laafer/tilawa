import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());

app.get("/download-image", async (req, res) => {
  const { id, number } = req.query;
  const imageUrl = `https://cdn.islamic.network/quran/images/${id}_${number}.png`;

  try {
    const response = await fetch(imageUrl);
    const buffer = await response.buffer();

    res.set("Content-Type", "image/png");
    res.set("Content-Disposition", `attachment; filename="${id}_${number}.png"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).send("Error downloading image.");
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Proxy server running at http://localhost:${PORT}`);
});
