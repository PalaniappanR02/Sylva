
'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 */

import { ai } from '@/ai/genkit';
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
        text: `You are an expert botanist and conservationist. Analyze the provided image.
        
        IDENTIFICATION RULES:
        1. If it contains flora, identify common/scientific name, SDG 15 status, and set isPlant to true.
        2. Otherwise, set isPlant to false and explain why.`,
      },
    ],
    output: {
      schema: IdentifyPlantFromImageOutputSchema,
    },
  });

  const output = response.output;
  if (!output) throw new Error("AI returned empty response.");
  return output;
}
