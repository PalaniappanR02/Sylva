
'use server';
/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses Gemini 1.5 Flash for high-speed botanical analysis.
 * 
 * - identifyPlantFromImage - The primary server action for identifying plants.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageInputSchema = z.object({
  photoDataUri: z.string().describe("The plant photo as a Base64 data URI.")
});
export type IdentifyPlantFromImageInput = z.infer<typeof IdentifyPlantFromImageInputSchema>;

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific name of the identified plant.'),
  conservationStatus: z.string().describe('The conservation status of the plant relative to biodiversity (SDG 15).'),
  description: z.string().describe('A brief description of the plant or identification details.'),
});
export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

/**
 * Prompt definition for plant identification.
 */
const identifyPlantPrompt = ai.definePrompt({
  name: 'identifyPlantPrompt',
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
   - Provide a brief, helpful explanation in the description field.

Photo: {{media url=photoDataUri}}`,
});

/**
 * Genkit Flow for plant identification.
 */
const identifyPlantFlow = ai.defineFlow(
  {
    name: 'identifyPlantFlow',
    inputSchema: IdentifyPlantFromImageInputSchema,
    outputSchema: IdentifyPlantFromImageOutputSchema,
  },
  async (input) => {
    // Standardized model identifier for Genkit 1.x
    const { output } = await identifyPlantPrompt(input, {
      model: 'googleai/gemini-1.5-flash',
    });
    
    if (!output) {
      throw new Error("Unable to identify plant. Please try a clearer photo.");
    }
    
    return output;
  }
);

/**
 * Server Action wrapper for the plant identification flow.
 */
export async function identifyPlantFromImage(input: IdentifyPlantFromImageInput): Promise<IdentifyPlantFromImageOutput> {
  return identifyPlantFlow(input);
}
