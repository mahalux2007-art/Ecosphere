import asyncHandler from 'express-async-handler';
import {
  classifyReportWithAI,
  classifyReportHeuristic,
  getSustainabilityAdviceFromAI,
  aiConfigured,
} from '../services/aiService.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

// POST /api/ai/classify-report
export const classifyReport = asyncHandler(async (req, res) => {
  const { title, description } = req.body;

  if (!aiConfigured) {
    const result = classifyReportHeuristic({ title, description });
    return sendSuccess(res, {
      message: 'Classification suggestion (demo mode — no AI service configured)',
      data: { ...result, mode: 'demo', aiUsed: false },
    });
  }

  try {
    const result = await classifyReportWithAI({ title, description });
    return sendSuccess(res, {
      message: 'Classification suggestion',
      data: { ...result, mode: 'ai', aiUsed: true },
    });
  } catch (err) {
    // Fail honestly: never claim AI classified this if the call failed.
    throw new ApiError(502, `AI classification is currently unavailable: ${err.message}`);
  }
});

// POST /api/ai/sustainability-advice
export const sustainabilityAdvice = asyncHandler(async (req, res) => {
  const { description, category, context } = req.body;

  if (!aiConfigured) {
    return sendSuccess(res, {
      message: 'Sustainability advice (demo mode — no AI service configured)',
      data: {
        advice:
          'Demo mode: connect an OPENAI_API_KEY on the server to receive real AI-generated sustainability recommendations. In the meantime, consider reporting the issue to Facilities with photos, the exact location, and how long the issue has been occurring.',
        mode: 'demo',
        aiUsed: false,
      },
    });
  }

  try {
    const advice = await getSustainabilityAdviceFromAI({ description, category, context });
    return sendSuccess(res, {
      message: 'Sustainability advice',
      data: { advice, mode: 'ai', aiUsed: true },
    });
  } catch (err) {
    throw new ApiError(502, `AI sustainability advice is currently unavailable: ${err.message}`);
  }
});
