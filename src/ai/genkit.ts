import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Standard Genkit 1.x initialization.
 * We export the plugin instance to ensure reliable model resolution.
 */
export const googleAIPlugin = googleAI();

export const ai = genkit({
  plugins: [
    googleAIPlugin
  ],
});
