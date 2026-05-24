import { describe, expect, it } from "vitest";
import {
  addMacros,
  calculateFallbackIngredient,
  divideMacros,
  estimateGrams,
  summarizeRecipe
} from "../lib/nutrition";

describe("nutrition math", () => {
  it("adds and divides macro totals", () => {
    const total = addMacros([
      { calories: 100, proteinG: 10, carbsG: 5, fatG: 2 },
      { calories: 55.55, proteinG: 4.44, carbsG: 9.99, fatG: 1.11 }
    ]);

    expect(total).toEqual({ calories: 155.6, proteinG: 14.4, carbsG: 15, fatG: 3.1 });
    expect(divideMacros(total, 2)).toEqual({
      calories: 77.8,
      proteinG: 7.2,
      carbsG: 7.5,
      fatG: 1.6
    });
  });

  it("normalizes common units to grams", () => {
    expect(estimateGrams(1, "kg")).toBe(1000);
    expect(Math.round(estimateGrams(1, "oz"))).toBe(28);
    expect(Math.round(estimateGrams(1, "lb"))).toBe(454);
    expect(estimateGrams(1, "cup")).toBe(240);
    expect(estimateGrams(1, "tbsp")).toBe(15);
    expect(estimateGrams(1, "tsp")).toBe(5);
    expect(estimateGrams(1, "serving")).toBe(100);
    expect(estimateGrams(1, "piece")).toBe(85);
  });

  it("calculates known fallback ingredients", () => {
    const result = calculateFallbackIngredient({
      id: "1",
      name: "chicken breast",
      amount: 100,
      unit: "g"
    });

    expect(result.confidence).toBe("medium");
    expect(result.macros.proteinG).toBe(31);
  });

  it("summarizes a recipe per serving", () => {
    const ingredient = calculateFallbackIngredient({
      id: "1",
      name: "rice",
      amount: 200,
      unit: "g"
    });

    expect(summarizeRecipe([ingredient], 4).perServingMacros.calories).toBe(65);
  });
});
