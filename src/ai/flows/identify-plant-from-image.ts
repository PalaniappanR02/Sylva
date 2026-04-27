
'use server';
/**
 * @fileOverview A Genkit flow for identifying plants from an image.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IdentifyPlantFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type IdentifyPlantFromImageInput = z.infer<typeof IdentifyPlantFromImageInputSchema>;

const IdentifyPlantFromImageOutputSchema = z.object({
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific name of the identified plant.'),
  conservationStatus: z
    .string()
    .describe(
      'The conservation status of the identified plant, specifically referencing SDG 15 (Life on Land) if applicable.'
    ),
});
export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

export async function identifyPlantFromImage(
  input: IdentifyPlantFromImageInput
): Promise<IdentifyPlantFromImageOutput> {
  try {
    return await identifyPlantFromImageFlow(input);
  } catch (error: any) {
    console.error("Genkit Flow Error Details:", error);
    // Provide a more descriptive error back to the UI
    throw new Error(error.message || "Failed to identify plant. The image might be too large or the AI service is busy.");
  }
}

const identifyPlantFromImagePrompt = ai.definePrompt({
  name: 'identifyPlantFromImagePrompt',
  input: {schema: IdentifyPlantFromImageInputSchema},
  output: {schema: IdentifyPlantFromImageOutputSchema},
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
    ],
  },
  prompt: `You are an expert botanist. Identify the plant in this image. 
  Provide its common name, scientific name, and its conservation status relative to biodiversity conservation (SDG 15).
  
  Photo: {{media url=photoDataUri}}`,
});

const identifyPlantFromImageFlow = ai.defineFlow(
  {
    name: 'identifyPlantFromImageFlow',
    inputSchema: IdentifyPlantFromImageInputSchema,
    outputSchema: IdentifyPlantFromImageOutputSchema,
  },
  async input => {
    const {output} = await identifyPlantFromImagePrompt(input);
    if (!output) {
      throw new Error("The AI was unable to generate a identification result for this image.");
    }
    return output;
  }
);
