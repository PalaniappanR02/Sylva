'use server';
/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses Gemini 1.5 Flash for high-speed botanical analysis.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant or flower.'),
  commonName: z.string().describe('The common name of the identified plant, or "Unknown" if not a plant.'),
  scientificName: z.string().describe('The scientific name of the identified plant, or "N/A" if not a plant.'),
  conservationStatus: z
    .string()
    .describe(
      'The conservation status of the plant relative to biodiversity (SDG 15). Use "N/A" if not a plant or status unknown.'
    ),
  description: z.string().describe('A brief description of the plant or why it could not be identified.'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

/**
 * Direct identification function using Gemini 1.5 Flash.
 * This approach is more reliable in server actions than registered prompt objects.
 */
export async function identifyPlantFromImage(input: { photoDataUri: string }): Promise<IdentifyPlantFromImageOutput> {
  try {
    const response = await ai.generate({
      model: 'googleai/gemini-1.5-flash',
      prompt: [
        {
          text: `You are an expert botanist specializing in plant identification and biodiversity conservation (SDG 15).
Analyze the provided image.

1. If the image contains a plant or flower:
   - Identify its common name and scientific name.
   - Describe its conservation status relative to SDG 15 (Life on Land).
   - Provide a brief, professional description of the species.
   - Set isPlant to true.

2. If the image DOES NOT contain a plant or flower:
   - Set isPlant to false.
   - Provide a brief, helpful explanation in the description field.`,
        },
        {
          media: {
            url: input.photoDataUri,
          },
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

    if (!response.output) {
      throw new Error("No structured output received from AI.");
    }

    return response.output;
  } catch (error: any) {
    console.error("Gemini Identification Error:", error);
    // Return a structured error response that the UI can handle without crashing
    throw new Error(error.message || "Failed to analyze plant. Please ensure the photo is clear.");
  }
}
