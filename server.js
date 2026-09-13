const express = require("express");
const cors = require("cors");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "frontend")));

app.get("/", (req, res) => {
  const indexPath = path.join(__dirname, "frontend", "index.html");
  console.log("Serving index from:", indexPath);
  res.sendFile(indexPath, (err) => {
    if (err) {
      console.error("Error sending file:", err);
      res.status(500).send("Frontend index.html missing on server at: " + indexPath);
    }
  });
});

});
app.post("/run", async (req, res) => {
  const { goal } = req.body;
  if (!goal) return res.status(400).json({ error: "No goal" });
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const send = (type, text) => res.write(`data: ${JSON.stringify({ type, text })}\n\n`);
  try {
    send("activity", "Starting research...");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });
    const result = await model.generateContent(goal);
    send("result", result.response.text());
  } catch (err) { send("error", err.message); }
  res.write("data: [DONE]\n\n");
  res.end();
});
app.listen(PORT, '0.0.0.0', () => console.log(`AgentForge running on http://0.0.0.0:${PORT}`));
