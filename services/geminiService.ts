import { GoogleGenAI, Type } from "@google/genai";
import { Point3D } from "../types";

const initGenAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateShapeWithGemini = async (prompt: string, count: number): Promise<Point3D[]> => {
  try {
    const ai = initGenAI();
    
    const systemInstruction = `
      You are a 3D Geometry Expert.
      Your task is to generate a list of 3D coordinates (x, y, z) that form a specific shape based on the user's description.
      The points should be normalized to fit roughly within a 5x5x5 bounding box (approx -2.5 to 2.5).
      Return ONLY the raw JSON data.
    `;

    const model = "gemini-2.5-flash";

    const response = await ai.models.generateContent({
      model,
      contents: `Generate ${count} points for a 3D shape that looks like: "${prompt}".`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            points: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                },
                required: ["x", "y", "z"],
              },
            },
          },
          required: ["points"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No data returned");

    const data = JSON.parse(text);
    return data.points;

  } catch (error) {
    console.error("Gemini Shape Generation Error:", error);
    throw error;
  }
};
