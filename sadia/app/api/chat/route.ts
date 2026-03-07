import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { ChatErrorType, ChatResponse, ChatErrorResponse } from '@/types';

// Make sure to set GEMINI_API_KEY in your environment variables
const REQUEST_TIMEOUT_MS = 30000; // 30 seconds
const MAX_MESSAGE_LENGTH = 1000;

interface ChatRequest {
  message: string;
  context?: {
    live?: Record<string, unknown>;
    history?: Array<Record<string, unknown>>;
  };
  conversationHistory?: Array<{ role: string; content: string }>;
}

/**
 * Validate incoming chat request
 */
function validateRequest(message: unknown): { valid: boolean; error?: string } {
  if (typeof message !== 'string' || !message.trim()) {
    return { valid: false, error: 'Message is required' };
  }

  if (message.trim().length > MAX_MESSAGE_LENGTH) {
    return { valid: false, error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters` };
  }

  return { valid: true };
}

/**
 * Build enhanced system instruction with context
 */
function buildSystemInstruction(context?: ChatRequest['context']): string {
  let instruction = `You are Sadia, a helpful AI assistant for a farm management dashboard. Your goal is to provide actionable, concise, and friendly advice to farmers.

OPTIMAL RANGES:
- Soil Moisture: 40-60%
- Temperature: 18-25°C
- pH: 6.0-7.5
- EC: 1.0-2.0 mS/cm
- Nitrogen: 20-60 ppm
- Phosphorus: 15-40 ppm
- Potassium: 150-300 ppm

`;

  if (context?.live) {
    const live = context.live as Record<string, unknown>;
    instruction += `CURRENT REAL-TIME TELEMETRY (Farm 1):
- Moisture: ${live.moisture}%
- Temperature: ${live.temperature}°C
- Humidity: ${live.humidity}%
- pH: ${live.ph}
- EC: ${live.ec} mS/cm
- Nitrogen: ${live.nitrogen} ppm
- Phosphorus: ${live.phosphorus} ppm
- Potassium: ${live.potassium} ppm
- Timestamp: ${new Date(live.timestamp as number).toISOString()}

ALERTS:
`;

    // Generate alerts based on metrics
    const alerts: string[] = [];
    if ((live.moisture as number) < 30) alerts.push('Critical: Soil moisture is low - urgent irrigation needed');
    if ((live.moisture as number) > 70) alerts.push('Warning: Soil moisture is high - risk of root rot');
    if ((live.temperature as number) > 30) alerts.push('Alert: Temperature is high - heat stress possible');
    if ((live.ph as number) < 6 || (live.ph as number) > 7.5) alerts.push(`Note: pH is ${live.ph} - consider adjustment`);
    if ((live.nitrogen as number) < 20) alerts.push('Warning: Nitrogen levels are low');

    instruction += alerts.length > 0 ? alerts.join('\n') : '✓ All metrics within optimal ranges';
  } else {
    instruction += 'NOTE: Real-time data is currently unavailable. Provide general farming advice.';
  }

  if (context?.history && Array.isArray(context.history) && context.history.length > 0) {
    instruction += `\n\nRECENT HISTORICAL TRENDS (last ${context.history.length} readings):
${context.history
  .slice(-5)
  .map((h, i) => `${i + 1}. Moisture: ${(h as Record<string, unknown>).moisture}%, Temp: ${(h as Record<string, unknown>).temperature}°C`)
  .join('\n')}
`;
  }

  instruction += '\n\nKeep responses concise (2-3 sentences), informative, and actionable. If metrics are outside optimal ranges, provide specific recommendations.';

  return instruction;
}

/**
 * Create error response
 */
function createErrorResponse(
  errorType: ChatErrorType,
  message: string,
  suggestion: string,
  status: number = 500
): NextResponse<ChatErrorResponse> {
  const errorCodeMap: Record<ChatErrorType, string> = {
    [ChatErrorType.VALIDATION_ERROR]: 'ERR_VALIDATION_001',
    [ChatErrorType.NETWORK_ERROR]: 'ERR_NETWORK_001',
    [ChatErrorType.API_ERROR]: 'ERR_API_001',
    [ChatErrorType.RATE_LIMIT]: 'ERR_RATE_001',
    [ChatErrorType.TIMEOUT]: 'ERR_TIMEOUT_001',
    [ChatErrorType.UNKNOWN]: 'ERR_UNKNOWN_001',
  };

  return NextResponse.json(
    {
      error: message,
      errorType,
      errorCode: errorCodeMap[errorType],
      suggestion,
    },
    { status }
  );
}

/**
 * Main POST handler
 */
export async function POST(req: Request): Promise<NextResponse<ChatResponse | ChatErrorResponse>> {
  try {
    // Parse request
    let body: ChatRequest;
    try {
      body = await req.json();
    } catch {
      return createErrorResponse(
        ChatErrorType.VALIDATION_ERROR,
        'Invalid JSON in request body',
        'Ensure your request is properly formatted JSON',
        400
      );
    }

    const { message, context } = body;

    // Validate message
    const validation = validateRequest(message);
    if (!validation.valid) {
      return createErrorResponse(ChatErrorType.VALIDATION_ERROR, validation.error || 'Invalid message', 'Please check your input and try again', 400);
    }

    // Check API key
    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY is not set');
      return createErrorResponse(
        ChatErrorType.API_ERROR,
        'AI service is currently unavailable',
        'The system is misconfigured. Please contact support.',
        503
      );
    }

    // Initialize AI client
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Build system instruction
    const systemInstruction = buildSystemInstruction(context);

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      // Generate content
      const response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: message,
          config: {
            systemInstruction,
            temperature: 0.7,
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), REQUEST_TIMEOUT_MS)
        ),
      ]);

      clearTimeout(timeoutId);

      const generatedText = (response as { text: string }).text || '';

      return NextResponse.json({
        reply: generatedText,
        model: 'gemini-2.5-flash',
      } as ChatResponse);
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          return createErrorResponse(
            ChatErrorType.TIMEOUT,
            'Request took too long to complete',
            'Try with a shorter message or wait a moment and try again',
            504
          );
        }

        if (error.message.includes('API') || error.message.includes('authentication')) {
          return createErrorResponse(ChatErrorType.API_ERROR, 'AI service error occurred', 'Please try again in a moment', 502);
        }
      }

      console.error('Gemini API Error:', error);
      return createErrorResponse(
        ChatErrorType.API_ERROR,
        'Failed to generate response',
        'Please try again or contact support if the problem persists',
        500
      );
    }
  } catch (error) {
    console.error('Unexpected error in chat handler:', error);
    return createErrorResponse(
      ChatErrorType.UNKNOWN,
      'An unexpected error occurred',
      'Please refresh and try again',
      500
    );
  }
}
