
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Initialize the Google AI plugin instance to allow for reliable model referencing.
 */
export const googleAIPlugin = googleAI();

/**
 * Standard Genkit 1.x initialization.
 */
export const ai = genkit({
  plugins: [
    googleAIPlugin
  ],
});
