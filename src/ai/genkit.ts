import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization.
 * Using a simple initialization pattern that works consistently across server and dev environments.
 */
export const ai = genkit({
  plugins: [
    googleAI()
  ],
});
