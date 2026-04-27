
'use server';
/**
 * @fileOverview A Genkit flow for identifying plants from an image.
 * 
 * - identifyPlantFromImage - A function that identifies a plant from a photo URI.
 * - IdentifyPlantFromImageInput - Input schema for the identification.
 * - IdentifyPlantFromImageOutput - Output schema for the identification.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type IdentifyPlantFromImageInput = z.infer<typeof IdentifyPlantFromImageInputSchema>;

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
 * Prompt definition for plant identification.
 * Moving the model definition here for better stability in Genkit 1.x.
 */
const identifyPlantPrompt = ai.definePrompt({
  name: 'identifyPlantPrompt',
  model: 'googleai/gemini-1.5-flash',
  input: { schema: IdentifyPlantFromImageInputSchema },
  output: { schema: IdentifyPlantFromImageOutputSchema },
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
    ],
  },
  prompt: `You are an expert botanist specializing in plant identification and biodiversity conservation (SDG 15).

Analyze the provided image.

1. If the image contains a plant or flower:
   - Identify its common name and scientific name.
   - Describe its conservation status relative to SDG 15 (Life on Land).
   - Provide a brief, professional description of the species.
   - Set isPlant to true.

2. If the image DOES NOT contain a plant or flower:
   - Set isPlant to false.
   - Provide a brief, helpful explanation in the description field about why the identification failed (e.g., "The photo appears to show a household object, not a plant").

Photo: {{media url=photoDataUri}}`,
});

/**
 * Flow definition for plant identification.
 */
const identifyPlantFlow = ai.defineFlow(
  {
    name: 'identifyPlantFlow',
    inputSchema: IdentifyPlantFromImageInputSchema,
    outputSchema: IdentifyPlantFromImageOutputSchema,
  },
  async (input) => {
    // Calling the prompt which already has the model configured.
    const { output } = await identifyPlantPrompt(input);

    if (!output) {
      throw new Error("The AI was unable to generate an identification result.");
    }

    return output;
  }
);

/**
 * Wrapper function to call the identification flow.
 */
export async function identifyPlantFromImage(
  input: IdentifyPlantFromImageInput
): Promise<IdentifyPlantFromImageOutput> {
  try {
    return await identifyPlantFlow(input);
  } catch (error: any) {
    console.error("AI Identification Flow Error:", error);
    // Re-throw a clean error message for the Next.js Server Action boundary
    throw new Error(error.message || "Failed to analyze plant image. Please try a clearer photo.");
  }
}
