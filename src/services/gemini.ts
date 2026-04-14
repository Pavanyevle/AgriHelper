import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function detectPlantDisease(base64Image: string) {
  try {
    const prompt = `Analyze this plant image. Identify the plant and any visible diseases. 
    Provide the following in JSON format:
    {
      "plantName": "string",
      "disease": "string",
      "confidence": number (0-1),
      "description": "string",
      "remedy": "string"
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Image.split(",")[1],
                mimeType: "image/jpeg",
              },
            },
          ],
        },
      ],
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    // Extract JSON from the response text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error("Failed to parse AI response");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
