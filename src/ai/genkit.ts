import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Export the plugin instance so it can be used for type-safe model references.
 */
export const googleAIPlugin = googleAI();

export const ai = genkit({
  plugins: [
    googleAIPlugin
  ],
});
