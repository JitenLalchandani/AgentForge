const express = require("express");
const cors = require("cors");
const path = require("path");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "frontend")));
app.get("/", (req, res) => { res.sendFile(path.join(__dirname, "frontend", "index.html")); });

const client = new Anthropic();

app.post("/run", async (req, res) => {
  const { goal } = req.body;

  if (!goal || !goal.trim()) {
    return res.status(400).json({ error: "No goal provided." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (type, text) => {
    try {
      res.write(`data: ${JSON.stringify({ type, text })}\n\n`);
    } catch(e) {}
  };

  try {
    send("activity", "🔍 Starting autonomous research agent…");

    const response = await client.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 4096,
      system: `You are AgentForge, an autonomous web research agent. 
Search the web thoroughly and return clear, structured, useful results in markdown format.
Always use the web_search tool to find real, current information.
Search multiple times if needed. Return a comprehensive, well-formatted final answer.`,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: goal }],
    });

    // Process response content blocks
    let finalText = "";
    for (const block of response.content) {
      if (block.type === "text") {
        finalText += block.text;
      } else if (block.type === "tool_use" && block.name === "web_search") {
        send("activity", `🌐 Searching: "${block.input.query}"`);
      } else if (block.type === "tool_result") {
        send("activity", "📄 Processing results…");
      }
    }

    if (finalText) {
      send("result", finalText);
    } else {
      send("result", "Research complete.");
    }

  } catch (err) {
    console.error("Agent error:", err.message);
    send("error", `Agent error: ${err.message}`);
  }

  res.write("data: [DONE]\n\n");
  res.end();
});

app.get("/{*path}", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ AgentForge running on http://0.0.0.0:${PORT}`);
});
