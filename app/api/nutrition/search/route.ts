import { NextResponse } from "next/server";
import { fallbackMacroMatch } from "../../../../lib/nutrition";
import { macrosFromUsdaFood, searchUsdaFood } from "../../../../lib/usda";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query") ?? "";

  if (!query.trim()) {
    return NextResponse.json({ error: "Missing query" }, { status: 400 });
  }

  const food = await searchUsdaFood(query);
  if (food) {
    return NextResponse.json({
      source: "usda",
      description: food.description,
      brandName: food.brandName,
      macrosPer100g: macrosFromUsdaFood(food)
    });
  }

  const fallback = fallbackMacroMatch(query);
  return NextResponse.json({
    source: "estimated",
    description: fallback?.key ?? query,
    macrosPer100g: fallback?.macros ?? null
  });
}
