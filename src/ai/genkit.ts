import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization for Google AI.
 */
export const ai = genkit({
  plugins: [
    googleAI()
  ],
});
