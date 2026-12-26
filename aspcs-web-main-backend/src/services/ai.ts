/** Optional Google Gemini integration. Every caller has a deterministic
 *  fallback, so the features work without an API key. */
export function aiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

export async function geminiGenerate(
  contents: { role: "user" | "model"; text: string }[],
  systemInstruction?: string,
  maxOutputTokens = 400
): Promise<string | null> {
  if (!aiConfigured()) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
          ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
          generationConfig: { temperature: 0.7, maxOutputTokens },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    return text || null;
  } catch {
    return null;
  }
}
