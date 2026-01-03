import { GoogleGenAI } from "@google/genai";
import { Statistics } from '../types';

export const generateGrantProposalText = async (stats: Statistics, focusArea: string): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key not found");
    }

    const ai = new GoogleGenAI({ apiKey });
    
    // Construct a prompt based on the collected data
    const prompt = `
      You are an expert grant writer for CompassRN, a non-profit education organization.
      We have been contacting students from our programs to track their progress.
      
      Here is the raw data we have collected so far:
      - Total Students Tracked: ${stats.total}
      - Successful Contacts Made: ${stats.completed}
      - Students who say we Influenced their Nursing Decision: ${stats.nursingInterest.Yes}
      - Breakdown of Current Student Status: ${JSON.stringify(stats.educationBreakdown)}
      - Top Barriers Reported by Students: ${JSON.stringify(stats.barriers)}
      - Most Impactful Experiences: ${JSON.stringify(stats.impact)}
      
      User's specific focus for this paragraph: "${focusArea}"

      Please write a compelling, professional, and data-driven paragraph (approx 150-200 words) suitable for a grant proposal. 
      
      Guidelines:
      1. Use the data to substantiate our impact. 
      2. If asking for funding, highlight the "Barriers" (e.g., if many students cite cost/tuition, emphasize the need for scholarships).
      3. Highlight the "Impactful Experiences" to show what works.
      4. Highlight the "Influence" metric to show we are effectively guiding them to nursing.
      5. Do not invent data, only use the metrics provided.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "Could not generate text.";
  } catch (error) {
    console.error("Error generating grant text:", error);
    return "Error generating grant text. Please check your API key and try again.";
  }
};