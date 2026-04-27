'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses Gemini 1.5 Flash for high-speed botanical analysis.
 * 
 * - identifyPlantFromImage - The primary server action for identifying plants.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific botanical name.'),
  conservationStatus: z.string().describe('The conservation status of the plant relative to biodiversity (SDG 15).'),
  description: z.string().describe('A brief description of the plant or identification details.'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

/**
 * Server Action for plant identification.
 * Standardized for Genkit 1.x using the most robust model reference.
 */
export async function identifyPlantFromImage(input: { photoDataUri: string }): Promise<IdentifyPlantFromImageOutput> {
  // Use ai.generate directly for maximum reliability in Server Actions
  const response = await ai.generate({
    model: 'googleai/gemini-1.5-flash',
    prompt: [
      {
        media: {
          url: input.photoDataUri,
          contentType: 'image/jpeg',
        },
      },
      {
        text: `You are an expert botanist specializing in plant identification and biodiversity conservation (SDG 15).
        Analyze the provided image.
        
        1. If the image contains a plant, tree, or flower:
           - Identify its common name and scientific name.
           - Describe its conservation status relative to SDG 15 (Life on Land).
           - Provide a professional description.
           - Set isPlant to true.
        
        2. If the image DOES NOT contain a plant or flower:
           - Set isPlant to false.
           - Provide a helpful explanation why identification wasn't possible.`,
      },
    ],
    output: {
      schema: IdentifyPlantFromImageOutputSchema,
    },
    config: {
      safetySettings: [
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
      ],
    },
  });

  const output = response.output;
  
  if (!output) {
    throw new Error("Unable to identify plant. Please ensure the photo is clear and contains a plant or flower.");
  }

  return output;
}
