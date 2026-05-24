import type { IngredientInput, IngredientResult, MacroTotals, Unit } from "./types";

const ZERO: MacroTotals = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };

const FALLBACK_MACROS_PER_100G: Record<string, MacroTotals> = {
  chicken: { calories: 165, proteinG: 31, carbsG: 0, fatG: 3.6 },
  beef: { calories: 250, proteinG: 26, carbsG: 0, fatG: 15 },
  salmon: { calories: 208, proteinG: 20, carbsG: 0, fatG: 13 },
  egg: { calories: 143, proteinG: 12.6, carbsG: 0.7, fatG: 9.5 },
  rice: { calories: 130, proteinG: 2.7, carbsG: 28, fatG: 0.3 },
  pasta: { calories: 158, proteinG: 5.8, carbsG: 31, fatG: 0.9 },
  potato: { calories: 77, proteinG: 2, carbsG: 17, fatG: 0.1 },
  broccoli: { calories: 35, proteinG: 2.4, carbsG: 7.2, fatG: 0.4 },
  spinach: { calories: 23, proteinG: 2.9, carbsG: 3.6, fatG: 0.4 },
  avocado: { calories: 160, proteinG: 2, carbsG: 8.5, fatG: 14.7 },
  cheese: { calories: 402, proteinG: 25, carbsG: 1.3, fatG: 33 },
  milk: { calories: 61, proteinG: 3.2, carbsG: 4.8, fatG: 3.3 },
  butter: { calories: 717, proteinG: 0.9, carbsG: 0.1, fatG: 81 },
  oil: { calories: 884, proteinG: 0, carbsG: 0, fatG: 100 },
  beans: { calories: 132, proteinG: 8.9, carbsG: 23.7, fatG: 0.5 },
  lentils: { calories: 116, proteinG: 9, carbsG: 20, fatG: 0.4 },
  oats: { calories: 389, proteinG: 16.9, carbsG: 66.3, fatG: 6.9 },
  flour: { calories: 364, proteinG: 10, carbsG: 76, fatG: 1 },
  sugar: { calories: 387, proteinG: 0, carbsG: 100, fatG: 0 }
};

export function emptyMacros(): MacroTotals {
  return { ...ZERO };
}

export function roundMacro(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 10) / 10;
}

export function addMacros(items: MacroTotals[]): MacroTotals {
  return items.reduce(
    (sum, item) => ({
      calories: roundMacro(sum.calories + item.calories),
      proteinG: roundMacro(sum.proteinG + item.proteinG),
      carbsG: roundMacro(sum.carbsG + item.carbsG),
      fatG: roundMacro(sum.fatG + item.fatG)
    }),
    emptyMacros()
  );
}

export function divideMacros(macros: MacroTotals, divisor: number): MacroTotals {
  const safeDivisor = Math.max(1, divisor || 1);
  return {
    calories: roundMacro(macros.calories / safeDivisor),
    proteinG: roundMacro(macros.proteinG / safeDivisor),
    carbsG: roundMacro(macros.carbsG / safeDivisor),
    fatG: roundMacro(macros.fatG / safeDivisor)
  };
}

export function estimateGrams(amount: number, unit: Unit, ingredientName = ""): number {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const name = ingredientName.toLowerCase();
  const cupGrams = name.includes("oil") || name.includes("butter") ? 218 : 240;

  switch (unit) {
    case "g":
      return safeAmount;
    case "kg":
      return safeAmount * 1000;
    case "oz":
      return safeAmount * 28.3495;
    case "lb":
      return safeAmount * 453.592;
    case "ml":
      return safeAmount;
    case "l":
      return safeAmount * 1000;
    case "cup":
      return safeAmount * cupGrams;
    case "tbsp":
      return safeAmount * 15;
    case "tsp":
      return safeAmount * 5;
    case "serving":
      return safeAmount * 100;
    case "piece":
      return safeAmount * 85;
  }
}

export function scaleMacros(per100g: MacroTotals, grams: number): MacroTotals {
  const factor = grams / 100;
  return {
    calories: roundMacro(per100g.calories * factor),
    proteinG: roundMacro(per100g.proteinG * factor),
    carbsG: roundMacro(per100g.carbsG * factor),
    fatG: roundMacro(per100g.fatG * factor)
  };
}

export function fallbackMacroMatch(name: string): { key: string; macros: MacroTotals } | null {
  const normalized = name.toLowerCase();
  const key = Object.keys(FALLBACK_MACROS_PER_100G).find((candidate) =>
    normalized.includes(candidate)
  );
  return key ? { key, macros: FALLBACK_MACROS_PER_100G[key] } : null;
}

export function calculateFallbackIngredient(ingredient: IngredientInput): IngredientResult {
  const grams = estimateGrams(ingredient.amount, ingredient.unit, ingredient.name);

  if (ingredient.labelMacrosPerServing) {
    const servingGrams = ingredient.labelServingGrams || 100;
    const servings = grams / servingGrams;
    return {
      ...ingredient,
      grams: roundMacro(grams),
      source: "label",
      macros: {
        calories: roundMacro(ingredient.labelMacrosPerServing.calories * servings),
        proteinG: roundMacro(ingredient.labelMacrosPerServing.proteinG * servings),
        carbsG: roundMacro(ingredient.labelMacrosPerServing.carbsG * servings),
        fatG: roundMacro(ingredient.labelMacrosPerServing.fatG * servings)
      },
      confidence: "high",
      note: "Calculated from entered or parsed label nutrition."
    };
  }

  const fallback = fallbackMacroMatch(`${ingredient.brand ?? ""} ${ingredient.name}`);
  if (fallback) {
    return {
      ...ingredient,
      grams: roundMacro(grams),
      source: "estimated",
      macros: scaleMacros(fallback.macros, grams),
      confidence: "medium",
      note: `Estimated from a common ${fallback.key} nutrition profile.`
    };
  }

  return {
    ...ingredient,
    grams: roundMacro(grams),
    source: "estimated",
    macros: emptyMacros(),
    confidence: "low",
    note: "No nutrition match was found, so this item was counted as 0 until a better match is available."
  };
}

export function summarizeRecipe(ingredients: IngredientResult[], servings: number) {
  const totalMacros = addMacros(ingredients.map((ingredient) => ingredient.macros));
  return {
    totalMacros,
    perServingMacros: divideMacros(totalMacros, servings)
  };
}
