'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses explicit model referencing for maximum reliability.
 */

import { ai, googleAIPlugin } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant, tree, or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific botanical name.'),
  conservationStatus: z.string().describe('The conservation status of the plant relative to biodiversity (SDG 15).'),
  description: z.string().describe('A brief professional description of the plant or identification details.'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

export async function identifyPlantFromImage(input: { photoDataUri: string }): Promise<IdentifyPlantFromImageOutput> {
  try {
    const response = await ai.generate({
      model: googleAIPlugin.model('gemini-1.5-flash'),
      prompt: [
        {
          media: {
            url: input.photoDataUri,
            contentType: 'image/jpeg',
          },
        },
        {
          text: `You are an expert botanist and conservationist specializing in SDG 15 (Life on Land). Analyze the provided image.
          
          IDENTIFICATION RULES:
          1. Identify the species if it is a plant, tree, or flower.
          2. Provide the common name, scientific name, and its conservation status (e.g., Least Concern, Vulnerable, Endangered).
          3. If the image does not contain flora, set isPlant to false and explain why in the description.
          4. Focus on professional, scientific accuracy to support biodiversity tracking.`,
        },
      ],
      output: {
        schema: IdentifyPlantFromImageOutputSchema,
      },
      config: {
        safetySettings: [
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_ONLY_HIGH',
          },
          {
            category: 'HARM_CATEGORY_HARASSMENT',
            threshold: 'BLOCK_ONLY_HIGH',
          }
        ]
      }
    });

    const output = response.output;
    if (!output) {
      throw new Error("The AI could not identify this image. Please ensure the plant is clearly visible and try again.");
    }
    return output;
  } catch (error: any) {
    console.error("AI Generation Error:", error);
    throw new Error(error.message || "The identification service is temporarily unavailable.");
  }
}
