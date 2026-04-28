
'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses gemini-flash-latest with optimized retry logic for speed and resilience.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant, tree, or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific botanical name.'),
  conservationStatus: z.string().describe('The conservation status of the plant (e.g., Least Concern, Vulnerable).'),
  description: z.string().describe('A professional botanical description focused on SDG 15 (Life on Land).'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

export async function identifyPlantFromImage(input: { photoDataUri: string }): Promise<IdentifyPlantFromImageOutput> {
  const maxRetries = 4;
  let currentDelay = 3000; 

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await ai.generate({
        model: 'googleai/gemini-flash-latest',
        prompt: [
          {
            media: {
              url: input.photoDataUri,
            },
          },
          {
            text: `You are an expert botanist and conservationist specializing in SDG 15 (Life on Land). 
            Analyze the image and provide a highly accurate species identification.
            
            If the image is not a plant, tree, or flower:
            1. Set isPlant to false.
            2. In commonName, briefly state what the object is (e.g., 'Architectural Structure', 'Domestic Animal').
            3. In description, explain that the object is not a botanical species and briefly mention its relevance (or lack thereof) to biodiversity.
            
            If it IS a plant, focus on scientific accuracy to support global biodiversity monitoring.
            
            Return ONLY the identification data for the primary species or object visible.`,
          },
        ],
        output: {
          schema: IdentifyPlantFromImageOutputSchema,
        },
      });

      const output = response.output;
      if (!output) {
        throw new Error("No identification output returned.");
      }
      return output;
    } catch (error: any) {
      const errorMsg = error.message?.toLowerCase() || "";
      const isRetryable = 
        error.status === 503 || 
        error.status === 429 || 
        errorMsg.includes('503') || 
        errorMsg.includes('429') ||
        errorMsg.includes('fetch failed') ||
        errorMsg.includes('quota');
      
      if (isRetryable && attempt < maxRetries - 1) {
        // SMART RETRY: Try to parse the wait time from the error message
        // Example: "Please retry in 19.275868809s."
        const match = errorMsg.match(/retry in ([\d.]+)s/);
        const waitTime = match ? parseFloat(match[1]) * 1000 + 1500 : currentDelay;
        
        console.warn(`[Sylva AI] Quota reached. Attempt ${attempt + 1}/${maxRetries}. Waiting ${Math.round(waitTime/1000)}s...`);
        
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        currentDelay *= 3; // Fallback backoff
        continue;
      }
      
      console.error(`AI Flow Error:`, error);
      throw new Error(error.message || "Identification service error.");
    }
  }
  throw new Error("The botanical service is currently at maximum capacity. Please wait 30 seconds before your next discovery.");
}
