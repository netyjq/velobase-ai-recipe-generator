"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CirclePlus,
  Clock3,
  Flame,
  Leaf,
  Mic,
  Pause,
  Play,
  Plus,
  ShoppingBasket,
  Sparkles,
  Target,
  TimerReset,
  UtensilsCrossed,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { cn } from "@/lib/utils";
import { createDemoRecipe, type PantryIngredient } from "../demo";

const starterPantry: PantryIngredient[] = [
  "salmon",
  "avocado",
  "spinach",
  "egg",
  "tomato",
];
const availableIngredients: PantryIngredient[] = [
  "salmon",
  "avocado",
  "spinach",
  "egg",
  "quinoa",
  "tomato",
  "yogurt",
];

export function KitchenPage() {
  const t = useTranslations("product");
  const { data: session } = useSession();
  const [pantry, setPantry] = useState<PantryIngredient[]>(starterPantry);
  const [calories, setCalories] = useState(460);
  const [protein, setProtein] = useState(32);
  const [isGenerated, setIsGenerated] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [isCooking, setIsCooking] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const kitchenQuery = api.mealPlanning.kitchen.useQuery(undefined, {
    enabled: Boolean(session?.user?.id),
  });
  const utils = api.useUtils();
  const addPantryItem = api.mealPlanning.addPantryItem.useMutation();
  const removePantryItem = api.mealPlanning.removePantryItem.useMutation();
  const saveProfile = api.mealPlanning.saveNutritionProfile.useMutation();
  const generateRecipe = api.mealPlanning.generateRecipe.useMutation();
  const getUploadUrl = api.storage.getPresignedUploadUrl.useMutation();
  const recognizeIngredients =
    api.mealPlanning.recognizeIngredients.useMutation();

  const recipe = useMemo(
    () => createDemoRecipe(pantry, calories, protein),
    [pantry, calories, protein],
  );
  const savedRecipe = kitchenQuery.data?.recipes[0];
  const savedNutrition = savedRecipe?.nutrition as
    | { calories?: number; protein?: number; fiber?: number }
    | undefined;
  const displayCalories = savedNutrition?.calories ?? recipe.calories;
  const displayProtein = savedNutrition?.protein ?? recipe.protein;

  useEffect(() => {
    if (!kitchenQuery.data) return;
    const stored = kitchenQuery.data.pantry
      .map((item) => item.name.toLowerCase())
      .filter((item): item is PantryIngredient =>
        availableIngredients.includes(item as PantryIngredient),
      );
    if (stored.length) setPantry(stored);
    if (kitchenQuery.data.profile) {
      setCalories(kitchenQuery.data.profile.dailyCalories);
      setProtein(kitchenQuery.data.profile.proteinGrams);
    }
  }, [kitchenQuery.data]);

  function toggleIngredient(ingredient: PantryIngredient) {
    const stored = kitchenQuery.data?.pantry.find(
      (item) => item.name.toLowerCase() === ingredient,
    );
    if (session?.user?.id) {
      if (stored)
        removePantryItem.mutate(
          { id: stored.id },
          { onSuccess: () => void utils.mealPlanning.kitchen.invalidate() },
        );
      else
        addPantryItem.mutate(
          { name: ingredient, quantity: 1, unit: "serving" },
          { onSuccess: () => void utils.mealPlanning.kitchen.invalidate() },
        );
    }
    setPantry((current) =>
      current.includes(ingredient)
        ? current.filter((item) => item !== ingredient)
        : [...current, ingredient],
    );
    setIsGenerated(false);
  }

  function persistProfile() {
    if (session?.user?.id)
      saveProfile.mutate({
        dailyCalories: calories,
        proteinGrams: protein,
        dietaryPreferences: [],
        allergies: [],
      });
  }

  function requestRecipe() {
    setIsGenerated(true);
    setActiveStep(0);
    const ids =
      kitchenQuery.data?.pantry
        .filter((item) =>
          pantry.includes(item.name.toLowerCase() as PantryIngredient),
        )
        .map((item) => item.id) ?? [];
    if (session?.user?.id && ids.length)
      generateRecipe.mutate(
        {
          pantryItemIds: ids,
          dailyCalories: calories,
          proteinGrams: protein,
          dietaryPreferences: [],
        },
        { onSuccess: () => void utils.mealPlanning.kitchen.invalidate() },
      );
  }

  async function handleIngredientPhoto(file: File | undefined) {
    if (!file || !session?.user?.id || !file.type.startsWith("image/")) return;
    const upload = await getUploadUrl.mutateAsync({
      filename: file.name,
      contentType: file.type,
      maxSizeBytes: 8 * 1024 * 1024,
    });
    await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    const recognized = await recognizeIngredients.mutateAsync({
      imageUrl: upload.publicUrl,
    });
    await Promise.all(
      recognized.ingredients.map((name) =>
        addPantryItem.mutateAsync({ name, quantity: 1, unit: "serving" }),
      ),
    );
    await utils.mealPlanning.kitchen.invalidate();
  }

  async function copyShoppingList() {
    const items = savedRecipe?.shoppingList
      ? (
          savedRecipe.shoppingList.items as Array<{
            name: string;
            quantity: string;
          }>
        ).map((item) => `${item.name} ${item.quantity}`)
      : recipe.missingKeys.map((ingredient) => t(`ingredients.${ingredient}`));
    await navigator.clipboard.writeText(items.join("\n"));
  }

  function speakCurrentStep() {
    const text = t(`recipe.${recipe.stepKeys[activeStep]}.description`);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }

  return (
    <div className="min-h-screen bg-[#f6f6f0] text-[#19352c] selection:bg-[#d6f2a6]">
      <header className="sticky top-0 z-30 border-b border-[#19352c]/10 bg-[#f6f6f0]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="font-poppins flex items-center gap-2.5 text-xl font-semibold tracking-normal text-[#173c30]"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-[#1e4b3a] text-[#d9f28a]">
              <Leaf className="size-5" />
            </span>
            Verdant
          </Link>
          <div className="flex items-center gap-2 text-sm text-[#476056]">
            <span className="hidden sm:inline">{t("kitchen.today")}</span>
            <span className="rounded-full border border-[#1e4b3a]/15 bg-white px-3 py-1.5 font-medium text-[#1e4b3a]">
              {t("kitchen.plan")}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-[#668176]">
              <Sparkles className="size-4 text-[#d8863c]" />
              {t("kitchen.eyebrow")}
            </p>
            <h1 className="font-poppins text-3xl leading-tight font-semibold sm:text-4xl">
              {t("kitchen.title")}
            </h1>
            <p className="mt-2 max-w-2xl text-[#587066]">
              {t("kitchen.subtitle")}
            </p>
            {session?.user?.id ? (
              <p className="mt-3 text-sm font-medium text-[#397143]">
                {t("kitchen.savedRecipes", {
                  count: kitchenQuery.data?.recipes.length ?? 0,
                })}
              </p>
            ) : null}
          </div>
          <Button
            onClick={requestRecipe}
            disabled={generateRecipe.isPending}
            className="h-11 rounded-lg bg-[#d86d3f] px-5 text-white shadow-none hover:bg-[#c65c32]"
          >
            <Sparkles className="size-4" />
            {t("kitchen.generate")}
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <section className="border border-[#19352c]/10 bg-white p-5 shadow-[0_12px_34px_rgba(31,66,51,0.06)]">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-poppins text-lg font-semibold">
                  {t("kitchen.pantryTitle")}
                </h2>
                <span className="text-sm text-[#668176]">
                  {t("kitchen.itemCount", { count: pantry.length })}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableIngredients.map((ingredient) => {
                  const selected = pantry.includes(ingredient);
                  return (
                    <button
                      key={ingredient}
                      onClick={() => toggleIngredient(ingredient)}
                      className={cn(
                        "flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                        selected
                          ? "border-[#1e4b3a] bg-[#e7f3d2] text-[#1e4b3a]"
                          : "border-[#d9ded8] bg-white text-[#718177] hover:border-[#71966e]",
                      )}
                    >
                      {selected ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                      {t(`ingredients.${ingredient}`)}
                    </button>
                  );
                })}
              </div>
              <input
                ref={imageInputRef}
                className="sr-only"
                type="file"
                accept="image/*"
                onChange={(event) =>
                  void handleIngredientPhoto(event.target.files?.[0])
                }
              />
              <button
                onClick={() => imageInputRef.current?.click()}
                disabled={
                  !session?.user?.id ||
                  getUploadUrl.isPending ||
                  recognizeIngredients.isPending
                }
                className="mt-5 flex items-center gap-2 text-sm font-medium text-[#d86d3f] disabled:opacity-40"
              >
                <CirclePlus className="size-4" />
                {session?.user?.id
                  ? t("kitchen.scanIngredients")
                  : t("kitchen.addIngredient")}
              </button>
            </section>

            <section className="border border-[#19352c]/10 bg-[#1e4b3a] p-5 text-white">
              <div className="mb-5 flex items-center gap-2">
                <Target className="size-5 text-[#d9f28a]" />
                <h2 className="font-poppins text-lg font-semibold">
                  {t("kitchen.goalTitle")}
                </h2>
              </div>
              <label className="mb-3 block text-sm text-[#d3dfd8]">
                {t("kitchen.calories", { value: calories })}
              </label>
              <input
                aria-label={t("kitchen.calories", { value: calories })}
                className="verdant-range mb-6 w-full"
                type="range"
                min="350"
                max="650"
                step="10"
                value={calories}
                onChange={(event) => {
                  setCalories(Number(event.target.value));
                  setIsGenerated(false);
                }}
                onMouseUp={persistProfile}
                onTouchEnd={persistProfile}
              />
              <label className="mb-3 block text-sm text-[#d3dfd8]">
                {t("kitchen.protein", { value: protein })}
              </label>
              <input
                aria-label={t("kitchen.protein", { value: protein })}
                className="verdant-range w-full"
                type="range"
                min="20"
                max="50"
                step="1"
                value={protein}
                onChange={(event) => {
                  setProtein(Number(event.target.value));
                  setIsGenerated(false);
                }}
                onMouseUp={persistProfile}
                onTouchEnd={persistProfile}
              />
              <p className="mt-5 border-t border-white/15 pt-4 text-xs leading-relaxed text-[#bfd0c6]">
                {t("kitchen.goalHint")}
              </p>
            </section>
          </aside>

          <section className="min-w-0 border border-[#19352c]/10 bg-white shadow-[0_12px_34px_rgba(31,66,51,0.06)]">
            {isGenerated ? (
              <>
                <div className="grid border-b border-[#19352c]/10 lg:grid-cols-[minmax(0,1fr)_290px]">
                  <div className="p-5 sm:p-7">
                    <div className="mb-6 flex flex-wrap items-center gap-2 text-sm font-medium text-[#668176]">
                      <span className="rounded-full bg-[#e7f3d2] px-3 py-1 text-[#397143]">
                        {t("kitchen.match", { value: recipe.nutritionScore })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock3 className="size-4" />
                        {t("kitchen.minutes", { count: recipe.prepMinutes })}
                      </span>
                      <span className="flex items-center gap-1">
                        <UtensilsCrossed className="size-4" />
                        {t("kitchen.oneServing")}
                      </span>
                    </div>
                    <h2 className="font-poppins text-2xl font-semibold sm:text-3xl">
                      {savedRecipe?.title ?? t("recipe.title")}
                    </h2>
                    <p className="mt-3 max-w-xl leading-relaxed text-[#587066]">
                      {t("recipe.description")}
                    </p>
                    <div className="mt-6 grid grid-cols-3 gap-3">
                      <Metric
                        icon={Flame}
                        label={t("recipe.calories")}
                        value={`${displayCalories}`}
                        unit="kcal"
                        color="text-[#d86d3f]"
                      />
                      <Metric
                        icon={Target}
                        label={t("recipe.protein")}
                        value={`${displayProtein}`}
                        unit="g"
                        color="text-[#3f7b5c]"
                      />
                      <Metric
                        icon={Leaf}
                        label={t("recipe.fiber")}
                        value="9"
                        unit="g"
                        color="text-[#80933a]"
                      />
                    </div>
                  </div>
                  <div className="relative min-h-64 overflow-hidden bg-[#dce8ce] lg:min-h-full">
                    <Image
                      src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85"
                      alt={t("recipe.imageAlt")}
                      fill
                      sizes="(max-width: 1024px) 100vw, 290px"
                      className="object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#173c30]/75 to-transparent p-5 text-sm text-white">
                      {t("recipe.imageCaption")}
                    </div>
                  </div>
                </div>

                <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_290px]">
                  <div className="p-5 sm:p-7">
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="font-poppins text-lg font-semibold">
                        {t("kitchen.stepsTitle")}
                      </h3>
                      <span className="text-sm text-[#668176]">
                        {t("kitchen.stepProgress", {
                          current: activeStep + 1,
                          total: recipe.stepKeys.length,
                        })}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {recipe.stepKeys.map((step, index) => (
                        <button
                          key={step}
                          onClick={() => setActiveStep(index)}
                          className={cn(
                            "flex w-full items-start gap-4 border p-4 text-left transition-colors",
                            activeStep === index
                              ? "border-[#1e4b3a] bg-[#eef6e5]"
                              : "border-transparent bg-[#f6f6f0] hover:border-[#ced8cf]",
                          )}
                        >
                          <span
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold",
                              activeStep === index
                                ? "bg-[#1e4b3a] text-white"
                                : "bg-white text-[#668176]",
                            )}
                          >
                            {index + 1}
                          </span>
                          <span>
                            <span className="block font-medium text-[#19352c]">
                              {t(`recipe.${step}.title`)}
                            </span>
                            <span className="mt-1 block text-sm leading-relaxed text-[#587066]">
                              {t(`recipe.${step}.description`)}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setActiveStep(Math.max(0, activeStep - 1))
                        }
                        disabled={activeStep === 0}
                        className="rounded-lg border-[#b9c9bb] bg-white"
                      >
                        <ArrowLeft />
                        {t("kitchen.previous")}
                      </Button>
                      <Button
                        onClick={() =>
                          setActiveStep(
                            Math.min(
                              recipe.stepKeys.length - 1,
                              activeStep + 1,
                            ),
                          )
                        }
                        disabled={activeStep === recipe.stepKeys.length - 1}
                        className="rounded-lg bg-[#1e4b3a] text-white hover:bg-[#163b2d]"
                      >
                        {t("kitchen.next")}
                        <ArrowRight />
                      </Button>
                    </div>
                  </div>
                  <aside className="border-t border-[#19352c]/10 bg-[#fbfcf7] p-5 sm:p-7 lg:border-t-0 lg:border-l">
                    <div className="mb-5 flex items-center gap-2">
                      <ShoppingBasket className="size-5 text-[#d86d3f]" />
                      <h3 className="font-poppins text-lg font-semibold">
                        {t("kitchen.shoppingTitle")}
                      </h3>
                    </div>
                    {savedRecipe?.shoppingList || recipe.missingKeys.length ? (
                      <ul className="space-y-3">
                        {(savedRecipe?.shoppingList
                          ? (
                              savedRecipe.shoppingList.items as Array<{
                                name: string;
                                quantity: string;
                              }>
                            ).map((item) => ({
                              key: item.name,
                              label: item.name,
                              quantity: item.quantity,
                            }))
                          : recipe.missingKeys.map((ingredient) => ({
                              key: ingredient,
                              label: t(`ingredients.${ingredient}`),
                              quantity: ingredient === "quinoa" ? "60g" : "1",
                            }))
                        ).map((ingredient) => (
                          <li
                            className="flex items-center justify-between border-b border-[#19352c]/10 pb-3 text-sm"
                            key={ingredient.key}
                          >
                            <span>{ingredient.label}</span>
                            <span className="text-[#668176]">
                              {t("kitchen.quantity", {
                                value: ingredient.quantity,
                              })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-lg bg-[#e7f3d2] p-3 text-sm leading-relaxed text-[#397143]">
                        {t("kitchen.noMissing")}
                      </p>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => void copyShoppingList()}
                      className="mt-5 w-full rounded-lg border-[#b9c9bb] bg-white"
                    >
                      <ShoppingBasket />
                      {t("kitchen.copyList")}
                    </Button>
                    <div className="mt-7 border-t border-[#19352c]/10 pt-5">
                      <p className="mb-3 text-xs font-medium text-[#668176] uppercase">
                        {t("kitchen.cookMode")}
                      </p>
                      <Button
                        onClick={() => setIsCooking((current) => !current)}
                        className="w-full rounded-lg bg-[#d86d3f] text-white hover:bg-[#c65c32]"
                      >
                        {isCooking ? <Pause /> : <Play />}
                        {isCooking
                          ? t("kitchen.pause")
                          : t("kitchen.startCooking")}
                      </Button>
                      <button
                        onClick={speakCurrentStep}
                        className="mt-3 flex items-center gap-2 text-sm font-medium text-[#397143]"
                      >
                        <Mic className="size-4" />
                        {t("kitchen.voice")}
                      </button>
                    </div>
                  </aside>
                </div>
              </>
            ) : (
              <div className="grid min-h-[580px] place-items-center p-8 text-center">
                <div>
                  <span className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-[#e7f3d2] text-[#397143]">
                    <TimerReset className="size-7" />
                  </span>
                  <h2 className="font-poppins text-2xl font-semibold">
                    {t("kitchen.readyTitle")}
                  </h2>
                  <p className="mx-auto mt-3 max-w-sm text-[#587066]">
                    {t("kitchen.readyDescription")}
                  </p>
                  <Button
                    onClick={requestRecipe}
                    className="mt-6 rounded-lg bg-[#d86d3f] text-white hover:bg-[#c65c32]"
                  >
                    <Sparkles />
                    {t("kitchen.generate")}
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  unit,
  color,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  return (
    <div className="border-l border-[#19352c]/10 pl-3 first:border-l-0 first:pl-0">
      <Icon className={cn("mb-1 size-4", color)} />
      <p className="text-xs text-[#668176]">{label}</p>
      <p className="font-poppins text-xl font-semibold">
        {value}
        <span className="ml-1 text-sm font-medium text-[#668176]">{unit}</span>
      </p>
    </div>
  );
}
