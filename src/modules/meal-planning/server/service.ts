import { TRPCError } from "@trpc/server";
import { generateObject } from "ai";
import { z } from "zod";
import { db } from "@/server/db";
import { createLogger } from "@/lib/logger";
import {
  createVelobaseGatewayChatModel,
  isVelobaseGatewayConfigured,
} from "@/server/ai/velobase-gateway";
import { createDemoRecipe, type PantryIngredient } from "../demo";
import type { z as zod } from "zod";
import type {
  generateRecipeInput,
  nutritionProfileInput,
  pantryItemInput,
} from "./schema";

const logger = createLogger("meal-planning");
const recipeSchema = z.object({
  title: z.string().min(1).max(100),
  prepMinutes: z.number().int().min(5).max(90),
  ingredients: z
    .array(
      z.object({
        name: z.string(),
        quantity: z.string(),
        available: z.boolean(),
      }),
    )
    .min(2)
    .max(12),
  steps: z
    .array(z.object({ title: z.string(), description: z.string() }))
    .min(3)
    .max(8),
  nutrition: z.object({
    calories: z.number().int(),
    protein: z.number().int(),
    fiber: z.number().int(),
  }),
});

export async function getKitchen(userId: string) {
  const [pantry, profile, recipes] = await Promise.all([
    db.pantryItem.findMany({
      where: { userId },
      orderBy: [{ expiresAt: "asc" }, { createdAt: "desc" }],
    }),
    db.nutritionProfile.findUnique({ where: { userId } }),
    db.mealRecipe.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { shoppingList: true },
    }),
  ]);
  return { pantry, profile, recipes };
}

export async function addPantryItem(
  userId: string,
  input: zod.infer<typeof pantryItemInput>,
) {
  return db.pantryItem.create({ data: { userId, ...input } });
}

export async function removePantryItem(userId: string, id: string) {
  const result = await db.pantryItem.deleteMany({ where: { id, userId } });
  if (!result.count) throw new TRPCError({ code: "NOT_FOUND" });
  return { ok: true };
}

export async function saveNutritionProfile(
  userId: string,
  input: zod.infer<typeof nutritionProfileInput>,
) {
  return db.nutritionProfile.upsert({
    where: { userId },
    create: { userId, ...input },
    update: input,
  });
}

export async function generateRecipe(
  userId: string,
  input: zod.infer<typeof generateRecipeInput>,
) {
  logger.info(
    { userId, pantryItemCount: input.pantryItemIds.length },
    "Generating meal recipe",
  );
  const pantry = await db.pantryItem.findMany({
    where: { id: { in: input.pantryItemIds }, userId },
  });
  if (pantry.length !== input.pantryItemIds.length)
    throw new TRPCError({ code: "FORBIDDEN" });
  const names = pantry.map((item) => item.name);
  const generated = isVelobaseGatewayConfigured()
    ? await generateAiRecipe(userId, names, input)
    : createFallbackRecipe(names, input);
  const missing = generated.ingredients
    .filter((item) => !item.available)
    .map((item) => ({
      name: item.name,
      quantity: item.quantity,
      checked: false,
    }));
  const recipe = await db.mealRecipe.create({
    data: {
      userId,
      title: generated.title,
      prepMinutes: generated.prepMinutes,
      ingredients: generated.ingredients,
      steps: generated.steps,
      nutrition: generated.nutrition,
      generationSource: isVelobaseGatewayConfigured() ? "AI" : "DEMO",
    },
  });
  await db.shoppingList.create({
    data: { userId, recipeId: recipe.id, items: missing },
  });
  return db.mealRecipe.findUniqueOrThrow({
    where: { id: recipe.id },
    include: { shoppingList: true },
  });
}

export async function recognizeIngredients(userId: string, imageUrl: string) {
  logger.info({ userId }, "Recognizing pantry ingredients");
  if (!isVelobaseGatewayConfigured())
    return { ingredients: [], mode: "manual" as const };
  const { object } = await generateObject({
    model: createVelobaseGatewayChatModel("gpt-4o-mini", {
      customerId: userId,
    }),
    schema: z.object({
      ingredients: z.array(z.string().min(1).max(80)).max(15),
    }),
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Identify visible edible ingredients in this kitchen photo. Return only ingredient names.",
          },
          { type: "image", image: new URL(imageUrl) },
        ],
      },
    ],
  });
  return { ingredients: object.ingredients, mode: "ai" as const };
}

async function generateAiRecipe(
  userId: string,
  pantry: string[],
  input: zod.infer<typeof generateRecipeInput>,
) {
  const { object } = await generateObject({
    model: createVelobaseGatewayChatModel("gpt-4o-mini", {
      customerId: userId,
    }),
    schema: recipeSchema,
    prompt: `Create one practical single-serving light meal. Pantry: ${pantry.join(", ")}. Target ${input.dailyCalories} kcal and ${input.proteinGrams}g protein. Preferences: ${input.dietaryPreferences.join(", ") || "none"}. Mark each listed ingredient as available only if it is in the pantry.`,
  });
  return object;
}

function createFallbackRecipe(
  names: string[],
  input: zod.infer<typeof generateRecipeInput>,
) {
  const mapped = names
    .filter((name): name is PantryIngredient =>
      [
        "salmon",
        "avocado",
        "spinach",
        "egg",
        "quinoa",
        "tomato",
        "yogurt",
      ].includes(name.toLowerCase() as PantryIngredient),
    )
    .map((name) => name.toLowerCase() as PantryIngredient);
  const recipe = createDemoRecipe(
    mapped,
    input.dailyCalories,
    input.proteinGrams,
  );
  return {
    title: "Protein-forward pantry bowl",
    prepMinutes: recipe.prepMinutes,
    ingredients: [
      ...recipe.ingredientKeys.map((name) => ({
        name,
        quantity: "1 serving",
        available: true,
      })),
      ...recipe.missingKeys.map((name) => ({
        name,
        quantity: "1 serving",
        available: false,
      })),
    ],
    steps: [
      { title: "Prepare", description: "Wash and portion the ingredients." },
      { title: "Cook", description: "Cook the protein until just done." },
      {
        title: "Assemble",
        description: "Combine ingredients and season to taste.",
      },
    ],
    nutrition: { calories: recipe.calories, protein: recipe.protein, fiber: 8 },
  };
}
