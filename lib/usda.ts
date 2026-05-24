import type { IngredientInput, IngredientResult, MacroTotals } from "./types";
import { calculateFallbackIngredient, estimateGrams, roundMacro, scaleMacros } from "./nutrition";

type UsdaFood = {
  description?: string;
  brandName?: string;
  foodNutrients?: Array<{
    nutrientName?: string;
    nutrientNumber?: string;
    value?: number;
  }>;
};

function nutrientValue(food: UsdaFood, names: string[], numbers: string[]): number {
  const nutrient = food.foodNutrients?.find((item) => {
    const name = item.nutrientName?.toLowerCase() ?? "";
    const number = item.nutrientNumber ?? "";
    return numbers.includes(number) || names.some((candidate) => name.includes(candidate));
  });
  return nutrient?.value ?? 0;
}

export function macrosFromUsdaFood(food: UsdaFood): MacroTotals {
  return {
    calories: nutrientValue(food, ["energy"], ["208"]),
    proteinG: nutrientValue(food, ["protein"], ["203"]),
    carbsG: nutrientValue(food, ["carbohydrate"], ["205"]),
    fatG: nutrientValue(food, ["total lipid", "fat"], ["204"])
  };
}

export async function searchUsdaFood(query: string): Promise<UsdaFood | null> {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey || !query.trim()) return null;

  const params = new URLSearchParams({
    api_key: apiKey,
    query,
    pageSize: "1"
  });

  const response = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?${params}`, {
    next: { revalidate: 60 * 60 * 24 }
  });

  if (!response.ok) return null;
  const data = (await response.json()) as { foods?: UsdaFood[] };
  return data.foods?.[0] ?? null;
}

export async function calculateIngredientWithUsda(
  ingredient: IngredientInput
): Promise<IngredientResult> {
  if (ingredient.labelMacrosPerServing) {
    return calculateFallbackIngredient(ingredient);
  }

  const food = await searchUsdaFood(`${ingredient.brand ?? ""} ${ingredient.name}`.trim());
  if (!food) return calculateFallbackIngredient(ingredient);

  const grams = estimateGrams(ingredient.amount, ingredient.unit, ingredient.name);
  return {
    ...ingredient,
    grams: roundMacro(grams),
    source: "usda",
    macros: scaleMacros(macrosFromUsdaFood(food), grams),
    confidence: "high",
    note: `Matched USDA item: ${food.brandName ? `${food.brandName} ` : ""}${food.description ?? ingredient.name}.`
  };
}
