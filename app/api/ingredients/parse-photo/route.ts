import { NextResponse } from "next/server";

function numberAfter(label: string, text: string): number | undefined {
  const regex = new RegExp(`${label}[^0-9]*(\\d+(?:\\.\\d+)?)`, "i");
  const value = text.match(regex)?.[1];
  return value ? Number(value) : undefined;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("photo");
  const labelText = String(formData.get("labelText") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Ingredient photo is required" }, { status: 400 });
  }

  const calories = numberAfter("calories", labelText);
  const proteinG = numberAfter("protein", labelText);
  const carbsG = numberAfter("carb", labelText);
  const fatG = numberAfter("fat", labelText);
  const servingGrams = numberAfter("serving size", labelText) ?? numberAfter("serving", labelText);

  return NextResponse.json({
    fileName: file.name,
    parsed: Boolean(labelText.trim()),
    productName: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
    labelServingGrams: servingGrams,
    labelMacrosPerServing:
      calories || proteinG || carbsG || fatG
        ? {
            calories: calories ?? 0,
            proteinG: proteinG ?? 0,
            carbsG: carbsG ?? 0,
            fatG: fatG ?? 0
          }
        : undefined,
    note: labelText.trim()
      ? "Parsed nutrition values from supplied label text."
      : "Photo was attached. Add visible label text or a vision provider integration for automatic OCR."
  });
}
