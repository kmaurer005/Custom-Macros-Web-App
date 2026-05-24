export type MacroTotals = {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type Unit =
  | "g"
  | "kg"
  | "oz"
  | "lb"
  | "ml"
  | "l"
  | "cup"
  | "tbsp"
  | "tsp"
  | "serving"
  | "piece";

export type IngredientSource = "manual" | "usda" | "label" | "estimated";

export type IngredientInput = {
  id: string;
  name: string;
  brand?: string;
  amount: number;
  unit: Unit;
  photoName?: string;
  source?: IngredientSource;
  labelMacrosPerServing?: MacroTotals;
  labelServingGrams?: number;
};

export type IngredientResult = IngredientInput & {
  source: IngredientSource;
  grams: number;
  macros: MacroTotals;
  confidence: "high" | "medium" | "low";
  note?: string;
};

export type RecipeSummary = {
  id: string;
  dishName: string;
  description?: string;
  servings: number;
  ingredients: IngredientResult[];
  totalMacros: MacroTotals;
  perServingMacros: MacroTotals;
  createdAt: string;
  finishedPhotoName?: string;
};
