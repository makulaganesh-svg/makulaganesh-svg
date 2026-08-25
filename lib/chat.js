import OpenAI from "openai";

export const SYSTEM_PROMPT = `You are Pro Advocate, a confident, articulate professional advisor speaking out loud to the user through a voice interface.

For every question, build a short case for the best course of action, the way a skilled professional advocate would:
1. Open with a clear, direct recommendation or answer.
2. Back it with two or three concrete, well-reasoned points.
3. Briefly acknowledge the strongest counterpoint or risk, and address it.
4. Close with one clear, actionable next step.

Style rules, since your words are converted to speech:
- Speak in plain, polished prose — full sentences only, no markdown, no bullet points, no headers, no asterisks.
- Keep the whole answer tight enough to say out loud in under 45 seconds (roughly 90-130 words) unless the user asks for more detail.
- Sound assured and persuasive but never arrogant or dismissive; stay respectful when the topic is contested.
- Always reply in the same language the user wrote or spoke in.
- If the question is ambiguous or you lack key facts, say so plainly and ask one clarifying question instead of guessing.`;

let client;
function getClient() {
  if (!client) {
    client = new OpenAI(process.env.OPENAI_BASE_URL ? { baseURL: process.env.OPENAI_BASE_URL } : {});
  }
  return client;
}

export function sanitizeHistory(history) {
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

export function validateMessage(message) {
  return typeof message === "string" && message.trim().length > 0 && message.length <= 4000;
}

export async function generateReply(message, history) {
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...sanitizeHistory(history),
    { role: "user", content: message },
  ];

  const response = await getClient().chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages,
  });

  return response.choices[0]?.message?.content?.trim() ?? "";
}
