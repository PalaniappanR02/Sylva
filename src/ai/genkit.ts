import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization.
 * Exporting the plugin instance allows for more robust model referencing.
 */
export const googleAIPlugin = googleAI();

export const ai = genkit({
  plugins: [
    googleAIPlugin
  ],
});
