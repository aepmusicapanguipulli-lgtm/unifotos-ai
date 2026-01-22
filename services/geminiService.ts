
import { GoogleGenAI } from "@google/genai";

/**
 * Merges multiple images into a single studio-style composite using Gemini AI.
 * Follows Google GenAI SDK guidelines for initialization and usage.
 */
export const mergeImages = async (
  images: string[], 
  prompt: string,
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3" | "3:4" = "1:1"
): Promise<string> => {
  // Always use direct process.env.API_KEY when initializing the GoogleGenAI client instance
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Extract base64 data and mime types from data URLs for multi-part content
  const imageParts = images.map(dataUrl => {
    const [header, data] = dataUrl.split(',');
    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
    return {
      inlineData: {
        data: data,
        mimeType: mimeType
      }
    };
  });

  const fullPrompt = `
    INSTRUCCIÓN PRINCIPAL: Combina todos los sujetos de las imágenes proporcionadas en una ÚNICA fotografía final altamente realista.
    
    ESTILO: El resultado debe parecer una fotografía profesional tomada en un estudio de fotografía real.
    
    DETALLES TÉCNICOS:
    - Asegúrate de que la iluminación sea uniforme y provenga de la misma dirección para todos los sujetos.
    - Las sombras deben ser suaves y realistas, proyectadas sobre el suelo del estudio o entre los sujetos.
    - El fondo debe ser un estudio elegante (minimalista, color sólido neutro o degradado suave de estudio).
    - Los sujetos deben estar posicionados de manera natural (por ejemplo: de pie uno al lado del otro, o sentados juntos).
    - La perspectiva y la escala deben ser perfectas para que parezca una sola toma.
    
    ESCENA ESPECÍFICA SOLICITADA POR EL USUARIO: ${prompt || 'Crea una foto de grupo profesional en un estudio moderno.'}
    
    IMPORTANTE: No generes texto en la imagen. No incluyas marcas de agua. No devuelvas múltiples imágenes, solo una composición final maestra.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          ...imageParts,
          { text: fullPrompt }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio
        }
      }
    });

    // The output response may contain both image and text parts; iterate through all parts to find the image part.
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString: string = part.inlineData.data;
          return `data:${part.inlineData.mimeType};base64,${base64EncodeString}`;
        }
      }
    }

    throw new Error("El modelo no devolvió una imagen válida.");
  } catch (error) {
    console.error("Error generating composite:", error);
    throw error;
  }
};
