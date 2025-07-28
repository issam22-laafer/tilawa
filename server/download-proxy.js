import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();

// Configure CORS for production
app.use(
  cors({
    origin: [
      "https://tilawa-website.vercel.app",
      "https://www.tilawa.net",
      "https://tilawa.net", // Add your production domain here
       // Add your production domain here
      "http://localhost:5173", // for local development
      "http://localhost:3000",
    ],
    credentials: true,
  })
);

// Health check endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Tilawa API Server is running",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/tafseer/:tafsir/:surah/:ayah", async (req, res) => {
  const { tafsir, surah, ayah } = req.params;
  const url = `http://api.quran-tafseer.com/tafseer/${tafsir}/${surah}/${ayah}`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tafseer" });
  }
});

app.get("/api/tafasir", async (req, res) => {
  try {
    const response = await fetch("http://api.quran-tafseer.com/tafseer/");
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("Error fetching tafsir data:", err);
    res.status(500).json({ error: "Failed to fetch tafsir data" });
  }
});

app.get("/download-image", async (req, res) => {
  const { id, number } = req.query;
  const imageUrl = `https://cdn.islamic.network/quran/images/${id}_${number}.png`;

  try {
    const response = await fetch(imageUrl);
    const buffer = await response.buffer();

    res.set("Content-Type", "image/png");
    res.set(
      "Content-Disposition",
      `attachment; filename="${id}_${number}.png"`
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).send("Error downloading image.");
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Proxy server running on port ${PORT}`);
});
