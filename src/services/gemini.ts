/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { Campaign, ImageSize, ChatMessage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateCampaignText(prompt: string): Promise<Partial<Campaign>> {
  const result = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate a complete email marketing campaign based on this prompt: "${prompt}".
    Return a JSON object with: title, subject, previewText, body (markdown supported), and ctaText.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subject: { type: Type.STRING },
          previewText: { type: Type.STRING },
          body: { type: Type.STRING },
          ctaText: { type: Type.STRING },
        },
        required: ["title", "subject", "previewText", "body", "ctaText"],
      },
    },
  });

  return JSON.parse(result.text || "{}");
}

export async function generateCampaignImage(prompt: string, size: ImageSize): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-image-preview",
    contents: {
      parts: [{ text: `A high-quality email marketing visual for: ${prompt}` }],
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
        imageSize: size,
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate image");
}

export async function chatRefinement(
  history: ChatMessage[],
  message: string,
  campaign: Campaign
): Promise<string> {
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: `You are an expert email marketing consultant. 
      You are helping refine this campaign:
      Title: ${campaign.title}
      Subject: ${campaign.subject}
      Body: ${campaign.body}
      
      Provide helpful suggestions, copy edits, or strategic advice. Keep it professional and focused.`,
    },
    history: history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    })),
  });

  const result = await chat.sendMessage({
    message,
  });

  return result.text || "";
}
