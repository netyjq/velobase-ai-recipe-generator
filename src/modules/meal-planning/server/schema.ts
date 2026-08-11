import { z } from "zod";

export const pantryItemInput = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.number().positive().max(999).default(1),
  unit: z.string().trim().min(1).max(20).default("serving"),
  expiresAt: z.coerce.date().optional(),
});

export const nutritionProfileInput = z.object({
  dailyCalories: z.number().int().min(250).max(2000),
  proteinGrams: z.number().int().min(10).max(200),
  dietaryPreferences: z
    .array(z.string().trim().min(1).max(40))
    .max(10)
    .default([]),
  allergies: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
});

export const generateRecipeInput = z.object({
  pantryItemIds: z.array(z.string().cuid()).min(1).max(20),
  dailyCalories: z.number().int().min(250).max(2000),
  proteinGrams: z.number().int().min(10).max(200),
  dietaryPreferences: z
    .array(z.string().trim().min(1).max(40))
    .max(10)
    .default([]),
});

export const recognizeIngredientsInput = z.object({
  imageUrl: z.string().url().max(2048),
});
