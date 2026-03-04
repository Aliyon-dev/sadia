import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

// Make sure to set GEMINI_API_KEY in your environment variables

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
       console.error("GEMINI_API_KEY is not set.");
       return NextResponse.json({ error: 'AI capabilities are currently disabled.' }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Prepare system instructions with context
    let systemInstruction = "You are Sadia, a helpful AI assistant for a farm management dashboard. ";

    if (context && context.live) {
      systemInstruction += `Here is the current real-time telemetry data for Farm 1:
      - Moisture: ${context.live.moisture}%
      - Temperature: ${context.live.temperature}°C
      - Humidity: ${context.live.humidity}%
      - EC: ${context.live.ec} mS/cm
      - Nitrogen: ${context.live.nitrogen} ppm
      - Phosphorus: ${context.live.phosphorus} ppm
      - Potassium: ${context.live.potassium} ppm
      - pH: ${context.live.ph}.

      Use this context to answer questions about the farm status accurately.
      Keep your answers concise, informative, and friendly. Provide actionable insights if the metrics are outside optimal ranges.
      `;

      if (context.history) {
        systemInstruction += `\nHere is some recent historical data (last ${context.history.length} records): ${JSON.stringify(context.history)}`;
      }
    } else {
        systemInstruction += "Currently, real-time data is unavailable. Please answer general farming questions.";
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: message,
        config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
        }
    });

    return NextResponse.json({ reply: response.text });
  } catch (error: unknown) {
    console.error('Gemini API Error:', error);
    return NextResponse.json({ error: 'Failed to process chat request' }, { status: 500 });
  }
}
