
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Topic } from "../types";

export const generateNotesForTopic = async (
  chapterName: string,
  topic: Topic
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

  const imageParts = topic.pyqs.map(file => ({
    inlineData: {
      data: file.base64.split(',')[1],
      mimeType: file.mimeType,
    },
  }));

  const prompt = `
    You are an expert Professor specialized in Higher Mathematics for the UPSC (Civil Services) Mathematics Optional exam.
    
    Chapter: ${chapterName}
    Topic: ${topic.name}
    
    Attached are images/PDFs of Previous Year Questions (PYQs) related to this topic.
    
    Task:
    1. Analyze the attached PYQs to identify the depth, complexity, and specific sub-techniques required for UPSC.
    2. Write highly comprehensive, in-depth academic notes for this topic.
    3. The notes MUST cover:
       - Core Theoretical Foundations & Definitions.
       - Essential Theorems with Proofs (where applicable to UPSC).
       - Critical Formulas and Short-cut Techniques.
       - Solved Examples specifically designed to demonstrate the methods needed for the attached PYQs.
       - A section on "UPSC Trends" for this specific topic based on the provided questions.
    
    Formatting Requirements:
    - Use Markdown for structure.
    - Use LaTeX for ALL mathematical expressions. Wrap inline math in $...$ and block math in $$...$$.
    - Ensure the tone is rigorous and advanced (e.g., Real Analysis, Linear Algebra, Fluid Dynamics, etc.).
    - The goal is that after reading these notes, a student should be able to solve ALL the attached PYQs.
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { 
        parts: [
          ...imageParts,
          { text: prompt }
        ] 
      },
      config: {
        temperature: 0.7,
        topP: 0.95,
      }
    });

    return response.text || "Failed to generate notes.";
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Failed to communicate with AI. Please try again.");
  }
};
