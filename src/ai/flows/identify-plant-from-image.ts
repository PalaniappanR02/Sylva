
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
  const maxRetries = 2;
  let currentDelay = 500; // Faster initial retry delay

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
            
            If the image is not a plant, tree, or flower, set isPlant to false.
            Focus on scientific accuracy to support global biodiversity monitoring.
            
            Return ONLY the identification data for the primary species visible.`,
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
      const isRetryable = error.status === 503 || error.status === 429 || error.message?.includes('503') || error.message?.includes('429');
      
      if (isRetryable && attempt < maxRetries - 1) {
        await new Promise((resolve) => setTimeout(resolve, currentDelay));
        currentDelay *= 2;
        continue;
      }
      
      console.error(`AI Flow Error:`, error);
      throw new Error(error.message || "Identification service error.");
    }
  }
  throw new Error("Botanical identification is currently under high load. Please try again in a moment.");
}
