import "dotenv/config";
import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";
import { generateReply, validateMessage } from "./lib/chat.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.static("public"));

app.post("/api/chat", async (req, res) => {
  const { message, history } = req.body ?? {};

  if (!validateMessage(message)) {
    return res.status(400).json({ error: "message is required (max 4000 chars)" });
  }

  try {
    const reply = await generateReply(message, history);
    res.json({ reply });
  } catch (error) {
    console.error("Claude API error:", error);
    if (error instanceof Anthropic.AuthenticationError) {
      return res.status(500).json({ error: "Server is missing a valid ANTHROPIC_API_KEY." });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: "Rate limited — try again in a moment." });
    }
    res.status(500).json({ error: "Something went wrong generating a response." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Pro Advocate voice bot running at http://localhost:${PORT}`);
});
