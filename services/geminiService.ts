import { GoogleGenAI, Type } from "@google/genai";
import { Tiempo, Temporada, CookingLevel, Recipe, FusionResult, Preference, DishType, IngredientConstraint, Locale } from "../types";

// Always use the apiKey parameter directly from process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getLocaleInstruction = (locale: Locale) => {
  return `
====================
REFERENCIAS CULINARIAS SEGÚN REGIÓN DEL USUARIO
====================
[LOCALE]: ${locale}

Tu tarea es adaptar la forma de REFERIRTE A LOS ALIMENTOS, INGREDIENTES, TÉCNICAS Y UTENSILIOS según el uso culinario real de esa región.

MAPA DE REGIONES CULINARIAS:

- CONO SUR (Argentina, Uruguay) [es-AR]: Porotos (no alubias), Zapallo (no calabaza), Berenjena, Horno, Plancha, Sartén. Tono: Narrativo sobrio, artesanal.
- ESPAÑA [es-ES]: Alubias/Judías, Calabaza, Calabacín, Sartén, Cazuela, Sofreír, Rehogar. Tono: Directo, resolutivo, didáctico.
- MÉXICO [es-MX]: Frijoles, Maíz, Chiles, Comal, Moler, Tostar, Jitomate (rojo). Tono: Hospitalario, técnico, tradicional-moderno.
- REGIÓN ANDINA (Perú, Bolivia, Ecuador) [es-PE, es-BO, es-EC]: Papas, Choclo, Legumbres, Caldos. Tono: Calmado, preciso.
- CARIBE HISPANO (Cuba, RD, Puerto Rico) [es-CU, es-DO, es-PR]: Plátano, Yuca, Arroz, Coco. Tono: Cercano, claro.
- CENTROAMÉRICA [es-GT, es-HN, es-SV, es-NI, es-CR, es-PA]: Frijoles, Arroz, Maíz. Tono: Funcional, claridad total.
- ÁFRICA HISPANOHABLANTE (Guinea Ecuatorial) [es-GQ]: Arroz, Guisos, Especias. Tono: Neutro, descriptivo.

REGLAS GENERALES:
- El título SEO debe usar el término MÁS BUSCADO en la región.
- No mezcles terminología regional. Mantén consistencia de principio a fin.
- REGLA DE ORO: La receta DEBE SER 100% VEGANA.
`;
};

const processPreferencias = (preferencias: Preference[]) => {
  if (preferencias.length === 0) return "";
  return `EXCLUSIONES ESTRICTAS (PROHIBIDO USAR): ${preferencias.join(', ')}. `;
};

export const generateRecipeImage = async (recipeTitle: string): Promise<string> => {
  const imagePrompt = `Professional realistic food photography of: ${recipeTitle}. Pure food shot, no text, no titles, no words, no letters, no typography. Minimalist plating on a neutral background, premium food blog aesthetic. Natural soft lighting, organic textures, high quality, clear details. No hands, no watermarks, no signs, no graphic design elements. Just the finished dish.`;

  const imageResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [{ text: imagePrompt }] },
    config: { imageConfig: { aspectRatio: "1:1" } }
  });

  let imageUrl = "https://images.unsplash.com/photo-1490818387583-1baba5e638af?auto=format&fit=crop&q=80&w=1000";
  for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }
  return imageUrl;
};

export const generateRecipeIdeas = async (
  dishType: DishType,
  tiempo: Tiempo,
  temporada: Temporada,
  level: CookingLevel,
  ingredientes: string[],
  customPrompt: string,
  preferencias: Preference[],
  ingredientConstraint: IngredientConstraint,
  locale: Locale
): Promise<string[]> => {
  const constraintsText = processPreferencias(preferencias);
  const ingredientLimit = ingredientConstraint === 'Libre' ? 'sin límite' : (ingredientConstraint === 'Esencial (< 10)' ? 'menos de 10 ingredientes' : 'menos de 5 ingredientes');

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Propón 3 ideas de platos distintas para una persona que no sabe qué cocinar.
    Contexto: Tipo de plato: ${dishType}, Tiempo: ${tiempo}, Época: ${temporada}, Nivel: ${level}.
    Región: ${locale}.
    Restricción de ingredientes: ${ingredientLimit}.
    ${constraintsText}
    ${ingredientes.length > 0 ? `Ingrediente base deseado: ${ingredientes.join(', ')}` : ''}
    ${customPrompt ? `Notas adicionales del usuario: "${customPrompt}"` : ''}`,
    config: {
      systemInstruction: `Actúas como un experto en UX writing y microcopy para apps de recetas. Tu tarea es generar TÍTULOS PARA CARDS DE SELECCIÓN.
      
      ${getLocaleInstruction(locale)}

      REGLAS DE UX WRITING PARA LAS IDEAS:
      - Los títulos deben ser ESCANEABLES y entenderse en menos de 2 segundos.
      - LONGITUD OBLIGATORIA: Entre 35 y 60 caracteres. MÁXIMO ABSOLUTO: 75 caracteres.
      - NUNCA escribas un párrafo. Solo el nombre del plato y su rasgo diferencial.
      - Evita lenguaje poético o relleno editorial en este paso.
      - Formato: [Nombre del Plato] + [Diferenciador: técnica o ingrediente clave].
      - Ejemplo correcto: "Garbanzos al limón con espárragos trigueros" (46 caracteres).
      - Ejemplo incorrecto: "Una deliciosa opción de garbanzos salteados con espárragos frescos ideales para una cena ligera de primavera..." (Demasiado largo).

      REGLAS DE DIETA:
      - 100% VEGANO.
      
      REGLAS DE FORMATO:
      - Retorna EXACTAMENTE 3 ideas en un array de strings.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ideas: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            minItems: 3,
            maxItems: 3
          }
        },
        required: ["ideas"]
      }
    }
  });

  const data = JSON.parse(response.text || '{"ideas":[]}');
  return data.ideas;
};

export const generateEditorialRecipe = async (
  selectedIdea: string,
  preferencias: Preference[],
  ingredientConstraint: IngredientConstraint,
  locale: Locale
): Promise<FusionResult> => {
  const constraintsText = processPreferencias(preferencias);
  const ingredientLimit = ingredientConstraint === 'Libre' ? 'sin límite' : (ingredientConstraint === 'Esencial (< 10)' ? 'máximo 9 ingredientes' : 'máximo 4 ingredientes');

  const recipeResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Desarrolla la receta completa para esta idea seleccionada: "${selectedIdea}".
    LÍMITE DE INGREDIENTES (OBLIGATORIO): ${ingredientLimit}.
    Región/Idioma: ${locale}.
    ${constraintsText}`,
    config: {
      systemInstruction: `Actúas como un sistema experto en: cocina, SEO para recetas en español y análisis de intención de búsqueda.
      
      ${getLocaleInstruction(locale)}

      ====================
      SISTEMA EXPERTO SEO - TÍTULOS
      ====================
      OBJETIVO: Reflejar intención real de búsqueda, evitar lenguaje poético.
      
      PARTE 1 – GENERACIÓN:
      - Genera EXACTAMENTE 3 títulos candidatos (50-65 chars).
      - Deben empezar por el plato o ingrediente principal.
      - Patrones: "receta de...", "cómo hacer...", "fácil", "en X minutos", "sin horno".
      
      PARTE 2 – VALIDACIÓN (Simula Autocomplete y PAA):
      Aplica scoring (0-100):
      - Autocomplete Match (0–40)
      - Intención PAA (0–20)
      - Keyword al inicio (0–20)
      - Concisión/Sin relleno (0–10)
      - Longitud ideal (0–10)
      
      PARTE 3 – ELECCIÓN:
      - Selecciona el ganador con mayor puntuación como 'title' principal.
      - Documenta todo el proceso en 'seoMetadata'.

      SALIDA OBLIGATORIA EN 'seoMetadata':
      1) Lista de los 3 títulos generados.
      2) Tabla de scoring SEO con el detalle.
      3) Título ganador final.

      REGLAS DE FORMATO:
      - Respuesta en JSON.
      - Receta 100% VEGANA.
      - Idioma: Español adaptado a ${locale}.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          seoMetadata: { type: Type.STRING },
          notaPersonal: { type: Type.STRING },
          badges: { type: Type.ARRAY, items: { type: Type.STRING } },
          prepTime: { type: Type.STRING },
          cookTime: { type: Type.STRING },
          baseServings: { type: Type.NUMBER },
          perfilSabor: {
            type: Type.OBJECT,
            properties: {
              dulce: { type: Type.NUMBER },
              salado: { type: Type.NUMBER },
              acido: { type: Type.NUMBER },
              amargo: { type: Type.NUMBER },
              umami: { type: Type.NUMBER },
              picante: { type: Type.NUMBER }
            },
            required: ["dulce", "salado", "acido", "amargo", "umami", "picante"]
          },
          infoNutricional: {
            type: Type.OBJECT,
            properties: {
              calorias: { type: Type.NUMBER },
              perfil: { type: Type.STRING },
              proteinas: { type: Type.NUMBER },
              fibra: { type: Type.NUMBER },
              carbohidratos: { type: Type.NUMBER },
              grasas: { type: Type.NUMBER },
              grasasSaturadas: { type: Type.NUMBER },
              grasasPoliinsaturadas: { type: Type.NUMBER },
              grasasMonoinsaturadas: { type: Type.NUMBER },
              sodio: { type: Type.NUMBER },
              potasio: { type: Type.NUMBER },
              azucar: { type: Type.NUMBER },
              vitaminaA: { type: Type.NUMBER },
              vitaminaC: { type: Type.NUMBER },
              calcio: { type: Type.NUMBER },
              hierro: { type: Type.NUMBER }
            },
            required: ["calorias", "perfil", "proteinas", "fibra", "carbohidratos", "grasas", "grasasSaturadas", "grasasPoliinsaturadas", "grasasMonoinsaturadas", "sodio", "potasio", "azucar", "vitaminaA", "vitaminaC", "calcio", "hierro"]
          },
          ingredientsStructured: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT,
              properties: {
                quantity: { type: Type.NUMBER },
                unit: { type: Type.STRING },
                item: { type: Type.STRING },
                notes: { type: Type.STRING }
              },
              required: ["quantity", "unit", "item", "notes"]
            } 
          },
          steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          tipsCulinarios: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ingrediente: { type: Type.STRING },
                porque: { type: Type.STRING }
              }
            }
          }
        },
        required: ["title", "seoMetadata", "notaPersonal", "badges", "prepTime", "cookTime", "baseServings", "perfilSabor", "infoNutricional", "ingredientsStructured", "steps", "tipsCulinarios"]
      }
    }
  });

  const recipe: Recipe = JSON.parse(recipeResponse.text || '{}');
  const imageUrl = await generateRecipeImage(recipe.title);

  return { recipe, imageUrl };
};

export const getIngredientSubstitute = async (
  recipeTitle: string,
  ingredientName: string,
  allIngredients: string[]
): Promise<string> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `En la receta "${recipeTitle}", ¿por qué podría sustituir el ingrediente "${ingredientName}"? 
    Teniendo en cuenta que el resto de ingredientes son: ${allIngredients.join(', ')}.`,
    config: {
      systemInstruction: `Eres un experto chef de Nómadas Gourmet. 
      Sugiere una o dos alternativas realistas y sencillas para sustituir un ingrediente específico en una receta. 
      La respuesta debe ser una frase corta y directa (máximo 15 palabras). 
      Debido a que somos un blog vegano, LAS SUGERENCIAS DEBEN SER SIEMPRE VEGANAS.
      Enfócate en mantener el equilibrio de sabor y textura de la receta original.
      Idioma: Español.`,
    }
  });

  return response.text?.trim() || "Intenta con algo similar que tengas en casa.";
};