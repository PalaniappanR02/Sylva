
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization.
 * The googleAI() plugin is initialized once here.
 */
export const ai = genkit({
  plugins: [
    googleAI()
  ],
});
