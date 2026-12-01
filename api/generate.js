export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST to generate questions." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "Add OPENAI_API_KEY in your Vercel project settings to generate fresh questions." });
  }

  const { category = "Mixed practice", count = 8, avoid = [] } = req.body ?? {};
  const safeCount = Math.min(Math.max(Number(count) || 8, 3), 10);
  const safeCategory = String(category).slice(0, 80);
  const recent = Array.isArray(avoid) ? avoid.slice(0, 30).map((q) => String(q).slice(0, 160)) : [];

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: "You write scenario-based four-option technical interview questions for candidates who help companies implement AI, machine learning, and automation in business systems. Focus on use-case selection, ROI, data readiness, build-versus-buy, workflow integration, model choice, operational risk, adoption, and production impact. Avoid history trivia, textbook definition questions, and behavioral STAR questions. Every prompt should describe a realistic work situation. Give exactly four credible options: one best answer and three closely aligned, plausible near-misses that require careful reasoning; avoid obviously silly distractors. Vary the correct option position. Explanations must be exactly five concise sentences: why the best answer fits, what the trade-off means, define specialized terms in plain language, contrast the closest alternative, and one real-world takeaway. Also return one to four key terms with clear, standalone definitions.",
        input: `Create ${safeCount} fresh interview questions for: ${safeCategory}. Avoid duplicating these recent questions: ${JSON.stringify(recent)}. Mix business-value decisions with practical technical implementation.`,
        text: {
          format: {
            type: "json_schema",
            name: "quiz_questions",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["questions"],
              properties: {
                questions: {
                  type: "array",
                  minItems: 3,
                  maxItems: 10,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["topic", "era", "category", "question", "options", "answer", "explanation", "keyTerms"],
                    properties: {
                      topic: { type: "string" },
                      era: { type: "string", enum: ["BUSINESS CASE", "SOLUTION DESIGN", "SYSTEM DESIGN", "IMPLEMENTATION", "TECHNICAL DESIGN", "PRODUCTION"] },
                      category: { type: "string", enum: ["AI strategy & ROI", "AI implementation", "Machine learning", "LLMs & generative AI", "Automation & agents", "MLOps & evaluation"] },
                      question: { type: "string" },
                      options: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
                      answer: { type: "integer", minimum: 0, maximum: 3 },
                      explanation: { type: "string" },
                      keyTerms: {
                        type: "array",
                        minItems: 1,
                        maxItems: 4,
                        items: {
                          type: "object",
                          additionalProperties: false,
                          required: ["term", "definition"],
                          properties: { term: { type: "string" }, definition: { type: "string" } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      console.error("OpenAI question generation failed", payload.error?.message || response.status);
      return res.status(502).json({ error: "Fresh questions could not be generated just now. Please try again." });
    }
    const text = payload.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
    if (!text) return res.status(502).json({ error: "The model returned an empty response. Please try again." });
    const result = JSON.parse(text);
    const valid = result.questions.filter((q) => q.options?.length === 4 && new Set(q.options).size === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 && q.question && q.explanation && q.category && q.era && q.keyTerms?.length);
    return res.status(200).json({ questions: valid });
  } catch (error) {
    console.error("Question generation error", error.message);
    return res.status(502).json({ error: "Fresh questions could not be generated just now. Please try again." });
  }
}
