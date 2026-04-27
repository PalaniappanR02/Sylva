'use server';
/**
 * @fileOverview A Genkit flow for identifying plants from an image.
 */

import { ai, googleAIPlugin } from '@/ai/genkit';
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

export async function identifyPlantFromImage(
  input: IdentifyPlantFromImageInput
): Promise<IdentifyPlantFromImageOutput> {
  try {
    return await identifyPlantFromImageFlow(input);
  } catch (error: any) {
    console.error("Genkit Flow Error Details:", error);
    throw new Error(error.message || "Failed to identify plant. The image might be too complex or the AI service is busy.");
  }
}

const identifyPlantFromImagePrompt = ai.definePrompt({
  name: 'identifyPlantFromImagePrompt',
  // Use the plugin's model reference instead of a string to avoid 404 resolution issues
  model: googleAIPlugin.model('gemini-1.5-flash'),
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
  prompt: `You are an expert botanist. Your task is to identify the plant or flower in the provided photo. 
  
  Instructions:
  1. Determine if the image actually contains a plant.
  2. If it is a plant, provide its common name, scientific name, and its conservation status relative to SDG 15 (Life on Land).
  3. If it is NOT a plant, set isPlant to false and provide a brief explanation.
  4. Be accurate and professional.

  Photo: {{media url=photoDataUri}}`,
});

const identifyPlantFromImageFlow = ai.defineFlow(
  {
    name: 'identifyPlantFromImageFlow',
    inputSchema: IdentifyPlantFromImageInputSchema,
    outputSchema: IdentifyPlantFromImageOutputSchema,
  },
  async input => {
    const { output } = await identifyPlantFromImagePrompt(input);
    if (!output) {
      throw new Error("The AI was unable to generate an identification result for this image.");
    }
    return output;
  }
);
