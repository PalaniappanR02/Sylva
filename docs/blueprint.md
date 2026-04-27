# **App Name**: Sylva

## Core Features:

- Image Input Module: Enable users to upload plant images from their device or capture photos directly via an integrated webcam interface.
- Gemini AI Plant Identifier: Utilize the Gemini API as a tool to analyze uploaded plant images, providing the common name, scientific name, and relevant conservation status linked to SDG 15.
- Identification Result Display: Present detailed information about the identified plant, including high-resolution imagery, common name, scientific name, and its conservation status.
- Scan History Persistence: Automatically save all successful plant identification results, along with the analyzed image and a timestamp, to Firestore for user history.
- Recent Scans Gallery: Display a dynamic and scrollable gallery at the bottom of the interface showcasing the user's most recent plant identifications retrieved from Firestore.

## Style Guidelines:

- The primary color, evocative of nature and growth, will be a deep forest green (#73AC39). This offers a sophisticated and grounding feel on a dark background.
- The background will be a very dark, desaturated green (#1A2E05), providing a rich and deep canvas for the glassmorphic elements and primary content.
- An accent color, a vibrant spring green (#47EB47), will be used for interactive elements and key highlights, providing energetic contrast.
- The font 'Inter' (sans-serif) will be used universally for both headlines and body text, ensuring a modern, legible, and objective aesthetic for scientific and factual information.
- Utilize a consistent set of minimalist line-art style icons for user actions such as image upload, camera capture, and gallery navigation, with nature-inspired motifs where appropriate.
- Implement a dark-mode glassmorphic user interface using Tailwind CSS, featuring semi-transparent, blurred elements that provide depth and a sleek, contemporary feel. The layout will be clean and modular, clearly separating input, results, and history sections.
- Incorporate subtle animations for visual feedback, such as smooth transitions when displaying identification results, image loading indicators, and hover effects on interactive UI components, enhancing user engagement without being distracting.