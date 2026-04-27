import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI()
  ],
  // Use the string identifier - this is the most compatible way
  model: 'googleai/gemini-1.5-flash', 
});