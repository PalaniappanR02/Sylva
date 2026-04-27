'use server';
/**
 * @fileOverview A Genkit flow for identifying plants from an image.
 *
 * - identifyPlantFromImage - A function that handles the plant identification process.
 * - IdentifyPlantFromImageInput - The input type for the identifyPlantFromImage function.
 * - IdentifyPlantFromImageOutput - The return type for the identifyPlantFromImage function.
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
  return identifyPlantFromImageFlow(input);
}

const identifyPlantFromImagePrompt = ai.definePrompt({
  name: 'identifyPlantFromImagePrompt',
  input: {schema: IdentifyPlantFromImageInputSchema},
  output: {schema: IdentifyPlantFromImageOutputSchema},
  prompt: `You are an expert botanist and environmental conservationist. Your task is to identify plants from images and provide their common name, scientific name, and conservation status.

Use the provided image to accurately identify the plant. Based on your knowledge, determine its common name, scientific name, and its conservation status, specifically linking it to SDG 15 (Life on Land) if relevant.

Photo: {{media url=photoDataUri}}

Provide the output as a JSON object with the following structure:
{
  "commonName": "string",
  "scientificName": "string",
  "conservationStatus": "string"
}`,
});

const identifyPlantFromImageFlow = ai.defineFlow(
  {
    name: 'identifyPlantFromImageFlow',
    inputSchema: IdentifyPlantFromImageInputSchema,
    outputSchema: IdentifyPlantFromImageOutputSchema,
  },
  async input => {
    const {output} = await identifyPlantFromImagePrompt(input);
    return output!;
  }
);
