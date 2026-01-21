
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { AnalysisResult, OutfitType, ImageSize } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeItem = async (base64Image: string): Promise<AnalysisResult> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/jpeg' } },
        { text: 'Analyze this clothing item for a virtual stylist app. Return details about its color palette (hex codes), general style (e.g., bohemian, edgy, classic), a detailed description for image generation, and key features. Respond in JSON.' }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          colorPalette: { type: Type.ARRAY, items: { type: Type.STRING } },
          style: { type: Type.STRING },
          description: { type: Type.STRING },
          keyFeatures: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['colorPalette', 'style', 'description', 'keyFeatures']
      }
    }
  });

  return JSON.parse(response.text);
};

export const searchTrends = async (style: string): Promise<string[]> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `What are the current trending fashion pairings and accessories for a ${style} style in 2024/2025? Provide specific examples of pieces to pair with it.`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });
  
  // Extract URLs if available for citations
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(chunk => chunk.web?.uri).filter(Boolean) || [];
  return sources as string[];
};

export const generateOutfitDescriptions = async (itemAnalysis: AnalysisResult, trends: string[]): Promise<any[]> => {
  const ai = getAI();
  const prompt = `Based on this item: ${itemAnalysis.description} (${itemAnalysis.style} style). 
  Trends to consider: ${trends.join(', ')}.
  Generate 3 distinct outfit ideas (Casual, Business, Night Out). 
  For each, provide a list of 4-5 complementary pieces (including shoes and accessories) that would look great together in a flat-lay photo.
  Return as a JSON array of objects with 'type', 'description', and 'pieces'.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING },
            description: { type: Type.STRING },
            pieces: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['type', 'description', 'pieces']
        }
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateOutfitVisual = async (prompt: string): Promise<string | undefined> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: `A high-end, professional studio flat-lay fashion photography on a clean, solid minimalist light-gray background. The outfit consists of: ${prompt}. Elegant lighting, balanced composition, vogue aesthetic. No human models.` }]
    },
    config: {
      imageConfig: {
        aspectRatio: "3:4"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return undefined;
};

export const editOutfitImage = async (base64Image: string, instruction: string): Promise<string | undefined> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/png' } },
        { text: instruction }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return undefined;
};

export const chatWithStylist = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  const ai = getAI();
  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: 'You are a world-class fashion stylist and personal shopper. You help users style their wardrobe, provide trend advice, and answer fashion-related questions with a sophisticated and helpful tone.'
    }
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};
