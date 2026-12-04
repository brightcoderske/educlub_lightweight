// Calling the AI provider the system admin chose, and recording each call in
// ai_usage_logs. Shared by the course builder, learner explanations and quiz
// marking.
const { query } = require("../config");

async function logUsage(user, payload) {
  const result = await query(
    `INSERT INTO ai_usage_logs (
       user_id, school_id, role, provider_key, model, feature, activity_id,
       prompt_tokens, completion_tokens, total_tokens, estimated_cost, status, error_message
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, $11, $12)
     RETURNING id`,
    [
      user.userId || user.id || null,
      user.schoolId || null,
      user.role || null,
      payload.provider_key || null,
      payload.model || null,
      payload.feature || "course_builder",
      payload.activity_id || null,
      payload.prompt_tokens || 0,
      payload.completion_tokens || 0,
      payload.total_tokens || 0,
      payload.status || "pending",
      payload.error_message || null,
    ]
  );
  return result.rows[0];
}

async function callOpenAiCompatibleProvider({
  provider,
  messages,
  temperature = 0.35,
  timeoutMs,
}) {
  const endpoint = `${String(provider.base_url || "").replace(
    /\/$/,
    ""
  )}/chat/completions`;
  const configuredMaxTokens = Number(provider.config?.max_tokens || 12000);
  const maxTokens =
    Number.isFinite(configuredMaxTokens) && configuredMaxTokens > 0
      ? Math.floor(configuredMaxTokens)
      : 12000;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.api_key}`,
    },
    body: JSON.stringify({
      model: provider.default_model,
      messages,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
    }),
    // Marking waits on this while the learner watches; drafting does not.
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || "AI provider request failed.");
  }
  return {
    text: payload.choices?.[0]?.message?.content || "{}",
    usage: payload.usage || {},
  };
}

function stripCodeFences(text) {
  return String(text || "")
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
}

function parseJsonDraft(text) {
  const cleaned = stripCodeFences(text);
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("AI returned content that was not valid JSON.");
  }
}

module.exports = { callOpenAiCompatibleProvider, logUsage, parseJsonDraft };
