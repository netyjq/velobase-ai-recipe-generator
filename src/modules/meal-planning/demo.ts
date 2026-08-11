export type PantryIngredient =
  | "salmon"
  | "avocado"
  | "spinach"
  | "egg"
  | "quinoa"
  | "tomato"
  | "yogurt";

export type RecipePlan = {
  ingredientKeys: PantryIngredient[];
  missingKeys: PantryIngredient[];
  calories: number;
  protein: number;
  prepMinutes: number;
  nutritionScore: number;
  stepKeys: readonly string[];
};

const pantryNutrition: Record<
  PantryIngredient,
  { calories: number; protein: number }
> = {
  salmon: { calories: 208, protein: 22 },
  avocado: { calories: 160, protein: 2 },
  spinach: { calories: 23, protein: 3 },
  egg: { calories: 78, protein: 6 },
  quinoa: { calories: 120, protein: 4 },
  tomato: { calories: 18, protein: 1 },
  yogurt: { calories: 100, protein: 9 },
};

export function createDemoRecipe(
  pantry: PantryIngredient[],
  calorieTarget: number,
  proteinTarget: number,
): RecipePlan {
  const preferred = (
    [
      "salmon",
      "quinoa",
      "avocado",
      "spinach",
      "egg",
      "tomato",
    ] as PantryIngredient[]
  ).filter((ingredient) => pantry.includes(ingredient));
  const defaultIngredients: PantryIngredient[] = [
    "salmon",
    "quinoa",
    "avocado",
    "spinach",
  ];
  const ingredientKeys: PantryIngredient[] =
    preferred.length >= 3 ? preferred.slice(0, 5) : defaultIngredients;
  const missingKeys = (
    ["salmon", "quinoa", "avocado", "spinach"] as PantryIngredient[]
  ).filter((ingredient) => !pantry.includes(ingredient));
  const base = ingredientKeys.reduce(
    (total, ingredient) => ({
      calories: total.calories + pantryNutrition[ingredient].calories,
      protein: total.protein + pantryNutrition[ingredient].protein,
    }),
    { calories: 0, protein: 0 },
  );
  const calories = Math.max(
    320,
    Math.min(calorieTarget, Math.round(base.calories * 0.82)),
  );
  const protein = Math.max(
    24,
    Math.min(proteinTarget, Math.round(base.protein * 0.92)),
  );

  return {
    ingredientKeys,
    missingKeys,
    calories,
    protein,
    prepMinutes: 22,
    nutritionScore: Math.min(98, 76 + Math.round(protein / 4)),
    stepKeys: ["stepOne", "stepTwo", "stepThree", "stepFour"],
  };
}
