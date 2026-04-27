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
  isPlant: z.boolean().describe('Whether or not the image contains a plant, tree, or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific botanical name.'),
  conservationStatus: z.string().describe('The conservation status of the plant relative to biodiversity (SDG 15).'),
  description: z.string().describe('A brief professional description of the plant or identification details.'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

/**
 * Server Action for plant identification.
 * Uses ai.generate directly for maximum reliability and avoids complex initialization issues.
 */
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
        text: `You are an expert botanist and conservationist specializing in global flora identification (SDG 15).
        
        Analyze the provided image carefully.
        
        IDENTIFICATION RULES:
        1. If the image clearly contains a plant, tree, bush, flower, or succulent:
           - Identify it precisely.
           - Provide its common name and scientific name.
           - Describe its conservation status (e.g., 'Least Concern', 'Endangered', 'Vulnerable') relative to SDG 15.
           - Set isPlant to true.
        
        2. If the image is blurred, does not contain a plant, or is purely abstract:
           - Set isPlant to false.
           - Explain briefly why identification is not possible.
        
        Be accurate and professional. Identification of common flowers like Roses, Lilies, or Sunflowers should always succeed if the image is clear.`,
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
    throw new Error("The AI model returned an empty response. Please ensure the photo is clear and contains a plant.");
  }

  return output;
}
