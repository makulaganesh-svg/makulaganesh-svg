import Anthropic from "@anthropic-ai/sdk";
import { generateReply, validateMessage } from "../lib/chat.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, history } = req.body ?? {};

  if (!validateMessage(message)) {
    return res.status(400).json({ error: "message is required (max 4000 chars)" });
  }

  try {
    const reply = await generateReply(message, history);
    res.status(200).json({ reply });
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
}
