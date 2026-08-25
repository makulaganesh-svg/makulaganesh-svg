import "dotenv/config";
import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.static("public"));

const client = new Anthropic();

const SYSTEM_PROMPT = `You are Pro Advocate, a confident, articulate professional advisor speaking out loud to the user through a voice interface.

For every question, build a short case for the best course of action, the way a skilled professional advocate would:
1. Open with a clear, direct recommendation or answer.
2. Back it with two or three concrete, well-reasoned points.
3. Briefly acknowledge the strongest counterpoint or risk, and address it.
4. Close with one clear, actionable next step.

Style rules, since your words are converted to speech:
- Speak in plain, polished prose — full sentences only, no markdown, no bullet points, no headers, no asterisks.
- Keep the whole answer tight enough to say out loud in under 45 seconds (roughly 90-130 words) unless the user asks for more detail.
- Sound assured and persuasive but never arrogant or dismissive; stay respectful when the topic is contested.
- If the question is ambiguous or you lack key facts, say so plainly and ask one clarifying question instead of guessing.`;

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length > 0 &&
        m.content.length < 8000,
    )
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content }));
}

app.post("/api/chat", async (req, res) => {
  const { message, history } = req.body ?? {};

  if (typeof message !== "string" || !message.trim() || message.length > 4000) {
    return res.status(400).json({ error: "message is required (max 4000 chars)" });
  }

  try {
    const messages = [...sanitizeHistory(history), { role: "user", content: message }];

    const response = await client.messages.create({
      model: "claude-opus-5",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      output_config: { effort: "low" },
      messages,
    });

    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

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
