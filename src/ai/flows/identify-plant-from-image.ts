'use server';

/**
 * @fileOverview A robust Genkit flow for identifying plants from an image.
 * Uses explicit model references via the googleAIPlugin for maximum reliability.
 */

import { ai, googleAIPlugin } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyPlantFromImageOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the image contains a plant, tree, or flower.'),
  commonName: z.string().describe('The common name of the identified plant.'),
  scientificName: z.string().describe('The scientific botanical name.'),
  conservationStatus: z.string().describe('The conservation status of the plant (e.g., Least Concern, Vulnerable).'),
  description: z.string().describe('A professional botanical description focused on SDG 15 (Life on Land).'),
});

export type IdentifyPlantFromImageOutput = z.infer<typeof IdentifyPlantFromImageOutputSchema>;

export async function identifyPlantFromImage(input: { photoDataUri: string }): Promise<IdentifyPlantFromImageOutput> {
  try {
    const response = await ai.generate({
      // Using the plugin instance to resolve the model is more reliable than a raw string in some environments
      model: googleAIPlugin.model('gemini-1.5-flash'),
      prompt: [
        {
          media: {
            url: input.photoDataUri,
          },
        },
        {
          text: `You are an expert botanist and conservationist specializing in SDG 15 (Life on Land). 
          Analyze the image and provide a highly accurate species identification.
          
          If the image is not a plant, tree, or flower, set isPlant to false and provide a reason.
          Focus on scientific accuracy to support global biodiversity monitoring.`,
        },
      ],
      output: {
        schema: IdentifyPlantFromImageOutputSchema,
      },
    });

    const output = response.output;
    if (!output) {
      throw new Error("The AI could not identify this image. Please ensure the plant is clearly visible.");
    }
    return output;
  } catch (error: any) {
    console.error("AI Generation Error:", error);
    // Return a user-friendly error message
    const message = error.message?.includes('API_KEY') 
      ? "API Key Configuration Error: Please check your environment variables."
      : (error.message || "Botanical identification is temporarily unavailable.");
    throw new Error(message);
  }
}
