import { NextResponse } from "next/server";
import type { IngredientInput, RecipeSummary } from "../../../..//lib/types";
import { summarizeRecipe } from "../../../../lib/nutrition";
import { calculateIngredientWithUsda } from "../../../../lib/usda";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    dishName?: string;
    description?: string;
    servings?: number;
    ingredients?: IngredientInput[];
    finishedPhotoName?: string;
  };

  const servings = Math.max(1, Number(body.servings) || 1);
  const ingredients = (body.ingredients ?? []).filter(
    (ingredient) => ingredient.name.trim() && Number(ingredient.amount) > 0
  );

  if (!body.dishName?.trim()) {
    return NextResponse.json({ error: "Dish name is required" }, { status: 400 });
  }

  if (ingredients.length === 0) {
    return NextResponse.json({ error: "At least one ingredient is required" }, { status: 400 });
  }

  const ingredientResults = await Promise.all(ingredients.map(calculateIngredientWithUsda));
  const { totalMacros, perServingMacros } = summarizeRecipe(ingredientResults, servings);

  const summary: RecipeSummary = {
    id: crypto.randomUUID(),
    dishName: body.dishName.trim(),
    description: body.description?.trim(),
    servings,
    ingredients: ingredientResults,
    totalMacros,
    perServingMacros,
    createdAt: new Date().toISOString(),
    finishedPhotoName: body.finishedPhotoName
  };

  return NextResponse.json(summary);
}
