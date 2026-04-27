'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses gemini-flash-latest with exponential backoff for production resilience.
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
  const maxRetries = 3;
  let currentDelay = 2000;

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
            
            Return ONLY valid JSON. Do not include any markdown formatting like \`\`\`json or any conversational text.
            
            If the image is not a plant, tree, or flower, set isPlant to false.
            Focus on scientific accuracy to support global biodiversity monitoring.`,
          },
        ],
        output: {
          schema: IdentifyPlantFromImageOutputSchema,
        },
      });

      const output = response.output;
      if (!output) {
        throw new Error("The AI could not identify this image. Please ensure the plant is clearly visible.");
      }
      return output;
    } catch (error: any) {
      // Retry logic for 503 (High Demand) or 429 (Rate Limit)
      const isRetryable = error.status === 503 || error.status === 429 || error.message?.includes('503') || error.message?.includes('429');
      
      if (isRetryable && attempt < maxRetries - 1) {
        await new Promise((resolve) => setTimeout(resolve, currentDelay));
        currentDelay *= 2; // Exponential backoff
        continue;
      }
      
      console.error(`AI Generation Error (Attempt ${attempt + 1}):`, error);
      throw new Error(error.message || "Botanical identification is temporarily unavailable.");
    }
  }
  throw new Error("Identification failed after multiple attempts.");
}
