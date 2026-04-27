import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization.
 * Uses the googleAI plugin for Gemini model access.
 */
export const ai = genkit({
  plugins: [
    googleAI()
  ],
});
