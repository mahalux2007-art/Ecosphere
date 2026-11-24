import OpenAI from 'openai';
import { REPORT_CATEGORIES } from '../models/Report.js';

let client = null;
export const aiConfigured = Boolean(process.env.OPENAI_API_KEY);

if (aiConfigured) {
  client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

/**
 * Very small, explicitly-labeled offline heuristic used only when no
 * OpenAI API key is configured. It is NOT AI and the controller must
 * always tag its output as "demo" mode so the frontend/API consumer can
 * never mistake it for a real model response.
 */
function heuristicClassify(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const rules = [
    { category: 'Water', keywords: ['leak', 'faucet', 'water', 'sprinkler', 'pipe', 'drip', 'flood'] },
    { category: 'Waste', keywords: ['trash', 'waste', 'recycl', 'bin', 'garbage', 'compost', 'litter'] },
    { category: 'Energy', keywords: ['light', 'energy', 'power', 'electric', 'hvac', 'heating', 'ac ', 'air condition'] },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return {
        suggestedCategory: rule.category,
        explanation: `Demo heuristic match: found keyword(s) related to "${rule.category}" in the title/description.`,
      };
    }
  }
  return {
    suggestedCategory: 'Other',
    explanation: 'Demo heuristic: no strong keyword match for Water, Waste or Energy was found.',
  };
}

/**
 * Calls OpenAI (when configured) to suggest a report category. Throws on
 * any API failure — callers must not invent a fallback "AI" response on
 * error; they should surface the failure or explicitly fall back to the
 * clearly-labeled heuristic above.
 */
export async function classifyReportWithAI({ title, description }) {
  if (!aiConfigured) {
    const err = new Error('AI_NOT_CONFIGURED');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const prompt = `You are classifying a campus sustainability issue report into exactly one category: ${REPORT_CATEGORIES.join(', ')}.
Title: ${title}
Description: ${description}

Respond with strict JSON only, no prose, in this exact shape:
{"category": "<one of ${REPORT_CATEGORIES.join('|')}>", "confidence": <number 0 to 1>, "explanation": "<one short sentence>"}`;

  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const raw = completion.choices?.[0]?.message?.content;
  if (!raw) throw new Error('AI returned an empty response.');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('AI returned a response that could not be parsed.');
  }

  if (!REPORT_CATEGORIES.includes(parsed.category)) {
    throw new Error('AI returned an unrecognized category.');
  }

  return {
    suggestedCategory: parsed.category,
    confidence: typeof parsed.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : undefined,
    explanation: parsed.explanation || '',
  };
}

export function classifyReportHeuristic({ title, description }) {
  return heuristicClassify(title, description);
}

/**
 * Calls OpenAI for practical, safety-conscious sustainability advice.
 * Throws on failure — no fabricated fallback advice is returned under
 * the AI's name; the controller decides how to surface the failure.
 */
export async function getSustainabilityAdviceFromAI({ description, category, context }) {
  if (!aiConfigured) {
    const err = new Error('AI_NOT_CONFIGURED');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const prompt = `A student reported this campus sustainability issue:
Category: ${category || 'Unspecified'}
Description: ${description}
${context ? `Additional context: ${context}` : ''}

Give concise, practical, safety-conscious recommendations (2-4 short bullet points) a student or facilities team could act on. Do not give any advice that could create a safety hazard (e.g. don't tell someone to work on live electrical wiring). Respond in plain text, no markdown headers.`;

  const completion = await client.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.4,
  });

  const text = completion.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('AI returned an empty response.');
  return text;
}
