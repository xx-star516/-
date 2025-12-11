import { GoogleGenAI, Type } from "@google/genai";
import { HandData } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// System instruction to guide the model's behavior
const SYSTEM_INSTRUCTION = `
You are a vision analyzer for a 3D interactive installation. 
Your task is to analyze the user's hand gesture and position in the image.

1. **Gesture Detection**:
   - Detect if the hand is "OPEN" (fingers splayed/palm open) or "CLOSED" (fist/grabbing).
   - If no hand is clearly visible, default to "CLOSED".
   - "OPEN" represents chaos/unleash. "CLOSED" represents order/form.

2. **Position Detection**:
   - Determine the approximate center of the hand in the image.
   - Return coordinates normalized from 0.0 to 1.0 (Top-Left is 0,0; Bottom-Right is 1,1).
   - If no hand, return x: 0.5, y: 0.5.

Return ONLY valid JSON matching the schema.
`;

export const analyzeGesture = async (base64Image: string): Promise<HandData> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Analyze the hand gesture and position."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            state: {
              type: Type.STRING,
              enum: ['OPEN', 'CLOSED'],
              description: "The state of the hand gesture."
            },
            x: {
              type: Type.NUMBER,
              description: "Normalized X coordinate of the hand (0-1)."
            },
            y: {
              type: Type.NUMBER,
              description: "Normalized Y coordinate of the hand (0-1)."
            }
          },
          required: ['state', 'x', 'y']
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    return JSON.parse(text) as HandData;

  } catch (error) {
    console.error("Gemini Vision Error:", error);
    // Fail safe to formed tree if error occurs
    return { state: 'CLOSED', x: 0.5, y: 0.5 };
  }
};
