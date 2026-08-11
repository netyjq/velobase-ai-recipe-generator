CREATE TYPE "PantryItemSource" AS ENUM ('MANUAL', 'PHOTO_RECOGNITION');
CREATE TYPE "RecipeGenerationSource" AS ENUM ('DEMO', 'AI');
CREATE TYPE "ShoppingListStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED');

CREATE TABLE "pantry_items" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "quantity" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "unit" TEXT NOT NULL DEFAULT 'serving',
  "expires_at" TIMESTAMP(3),
  "source" "PantryItemSource" NOT NULL DEFAULT 'MANUAL',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "pantry_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "nutrition_profiles" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "daily_calories" INTEGER NOT NULL DEFAULT 450,
  "protein_grams" INTEGER NOT NULL DEFAULT 30,
  "dietary_preferences" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "nutrition_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "meal_recipes" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "servings" INTEGER NOT NULL DEFAULT 1,
  "prep_minutes" INTEGER NOT NULL,
  "ingredients" JSONB NOT NULL,
  "steps" JSONB NOT NULL,
  "nutrition" JSONB NOT NULL,
  "generation_source" "RecipeGenerationSource" NOT NULL DEFAULT 'DEMO',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "meal_recipes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_lists" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "recipe_id" TEXT NOT NULL,
  "items" JSONB NOT NULL,
  "status" "ShoppingListStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shopping_lists_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "nutrition_profiles_user_id_key" ON "nutrition_profiles"("user_id");
CREATE UNIQUE INDEX "shopping_lists_recipe_id_key" ON "shopping_lists"("recipe_id");
CREATE INDEX "pantry_items_user_id_expires_at_idx" ON "pantry_items"("user_id", "expires_at");
CREATE INDEX "meal_recipes_user_id_created_at_idx" ON "meal_recipes"("user_id", "created_at");
CREATE INDEX "shopping_lists_user_id_status_idx" ON "shopping_lists"("user_id", "status");

ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "nutrition_profiles" ADD CONSTRAINT "nutrition_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "meal_recipes" ADD CONSTRAINT "meal_recipes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "meal_recipes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
