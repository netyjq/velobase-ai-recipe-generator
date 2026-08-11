import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import {
  addPantryItem,
  generateRecipe,
  getKitchen,
  recognizeIngredients,
  removePantryItem,
  saveNutritionProfile,
} from "./service";
import {
  generateRecipeInput,
  nutritionProfileInput,
  pantryItemInput,
  recognizeIngredientsInput,
} from "./schema";

export const mealPlanningRouter = createTRPCRouter({
  kitchen: protectedProcedure.query(({ ctx }) =>
    getKitchen(ctx.session.user.id),
  ),
  addPantryItem: protectedProcedure
    .input(pantryItemInput)
    .mutation(({ ctx, input }) => addPantryItem(ctx.session.user.id, input)),
  removePantryItem: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(({ ctx, input }) =>
      removePantryItem(ctx.session.user.id, input.id),
    ),
  saveNutritionProfile: protectedProcedure
    .input(nutritionProfileInput)
    .mutation(({ ctx, input }) =>
      saveNutritionProfile(ctx.session.user.id, input),
    ),
  generateRecipe: protectedProcedure
    .input(generateRecipeInput)
    .mutation(({ ctx, input }) => generateRecipe(ctx.session.user.id, input)),
  recognizeIngredients: protectedProcedure
    .input(recognizeIngredientsInput)
    .mutation(({ ctx, input }) =>
      recognizeIngredients(ctx.session.user.id, input.imageUrl),
    ),
});
