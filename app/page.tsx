"use client";

import { useEffect, useMemo, useState } from "react";
import type { IngredientInput, RecipeSummary, Unit } from "../lib/types";

const units: Unit[] = ["g", "kg", "oz", "lb", "ml", "l", "cup", "tbsp", "tsp", "serving", "piece"];

const starterIngredient = (): IngredientInput => ({
  id: crypto.randomUUID(),
  name: "",
  brand: "",
  amount: 1,
  unit: "g",
  source: "manual"
});

function formatMacro(value: number, suffix = "") {
  return `${Math.round(value * 10) / 10}${suffix}`;
}

function buildCopyText(summary: RecipeSummary) {
  const lines = [
    summary.dishName,
    `${summary.servings} serving${summary.servings === 1 ? "" : "s"}`,
    "",
    "Per serving",
    `Calories: ${formatMacro(summary.perServingMacros.calories)}`,
    `Protein: ${formatMacro(summary.perServingMacros.proteinG, "g")}`,
    `Carbs: ${formatMacro(summary.perServingMacros.carbsG, "g")}`,
    `Fat: ${formatMacro(summary.perServingMacros.fatG, "g")}`,
    "",
    "Whole recipe",
    `Calories: ${formatMacro(summary.totalMacros.calories)}`,
    `Protein: ${formatMacro(summary.totalMacros.proteinG, "g")}`,
    `Carbs: ${formatMacro(summary.totalMacros.carbsG, "g")}`,
    `Fat: ${formatMacro(summary.totalMacros.fatG, "g")}`,
    "",
    "Ingredients",
    ...summary.ingredients.map(
      (item) =>
        `- ${item.amount} ${item.unit} ${item.brand ? `${item.brand} ` : ""}${item.name}: ${formatMacro(
          item.macros.calories
        )} cal, ${formatMacro(item.macros.proteinG, "g")} protein`
    )
  ];

  return lines.join("\n");
}

export default function Home() {
  const [dishName, setDishName] = useState("");
  const [description, setDescription] = useState("");
  const [servings, setServings] = useState(4);
  const [ingredients, setIngredients] = useState<IngredientInput[]>([starterIngredient()]);
  const [finishedPhotoName, setFinishedPhotoName] = useState<string>();
  const [ingredientPhotoUrls, setIngredientPhotoUrls] = useState<Record<string, string>>({});
  const [finishedPhotoUrl, setFinishedPhotoUrl] = useState<string>();
  const [summary, setSummary] = useState<RecipeSummary | null>(null);
  const [history, setHistory] = useState<RecipeSummary[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("macro-summary-history");
    if (saved) {
      setHistory(JSON.parse(saved) as RecipeSummary[]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("macro-summary-history", JSON.stringify(history.slice(0, 10)));
  }, [history]);

  const canCalculate = useMemo(
    () => dishName.trim() && ingredients.some((item) => item.name.trim() && item.amount > 0),
    [dishName, ingredients]
  );

  function updateIngredient(id: string, patch: Partial<IngredientInput>) {
    setIngredients((current) =>
      current.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, ...patch } : ingredient
      )
    );
  }

  async function calculate() {
    setLoading(true);
    setStatus("Calculating macros...");

    try {
      const response = await fetch("/api/macros/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dishName,
          description,
          servings,
          ingredients,
          finishedPhotoName
        })
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Unable to calculate macros.");
      }

      const nextSummary = (await response.json()) as RecipeSummary;
      setSummary(nextSummary);
      setHistory((current) => [nextSummary, ...current.filter((item) => item.id !== nextSummary.id)]);
      setStatus("Summary ready.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to calculate macros.");
    } finally {
      setLoading(false);
    }
  }

  async function copySummary() {
    if (!summary) return;
    await navigator.clipboard.writeText(buildCopyText(summary));
    setStatus("Summary copied.");
  }

  async function exportPdf() {
    if (!summary) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const lines = doc.splitTextToSize(buildCopyText(summary), 180);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Macro Summary", 14, 18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(lines, 14, 32);
    doc.save(`${summary.dishName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-macros.pdf`);
    setStatus("PDF exported.");
  }

  function loadHistory(item: RecipeSummary) {
    setSummary(item);
    setDishName(item.dishName);
    setDescription(item.description ?? "");
    setServings(item.servings);
    setIngredients(item.ingredients);
    setFinishedPhotoName(item.finishedPhotoName);
    setStatus("Loaded saved summary.");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Recipe macro estimator</p>
          <h1>Turn a cooked meal into per-serving macros.</h1>
          <p className="lede">
            Enter ingredients, servings, and optional label photos. The app estimates calories,
            protein, carbs, and fat with USDA data or clear fallback estimates.
          </p>
        </div>
      </header>

      <div className="workspace">
        <div>
          <section className="panel">
            <div className="section-head">
              <h2>Dish</h2>
              <p className="section-note">Servings are required for per-serving totals.</p>
            </div>
            <div className="form-grid">
              <label>
                Dish name
                <input value={dishName} onChange={(event) => setDishName(event.target.value)} />
              </label>
              <label>
                Servings
                <input
                  type="number"
                  min="1"
                  value={servings}
                  onChange={(event) => setServings(Number(event.target.value))}
                />
              </label>
            </div>
            <label style={{ marginTop: 14 }}>
              Finished result notes
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Example: grilled chicken rice bowls with avocado crema"
              />
            </label>
            <label style={{ marginTop: 14 }}>
              Finished dish photo
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setFinishedPhotoName(file.name);
                  setFinishedPhotoUrl(URL.createObjectURL(file));
                }}
              />
            </label>
            {finishedPhotoUrl ? (
              <div className="photo-preview">
                <img src={finishedPhotoUrl} alt="Finished dish preview" />
              </div>
            ) : null}
          </section>

          <section className="panel">
            <div className="section-head">
              <h2>Ingredients</h2>
              <button className="btn" type="button" onClick={() => setIngredients((items) => [...items, starterIngredient()])}>
                Add ingredient
              </button>
            </div>

            <div className="ingredient-list">
              {ingredients.map((ingredient) => (
                <div className="ingredient-row" key={ingredient.id}>
                  <label>
                    Name
                    <input
                      value={ingredient.name}
                      placeholder="Chicken breast"
                      onChange={(event) => updateIngredient(ingredient.id, { name: event.target.value })}
                    />
                  </label>
                  <label>
                    Brand
                    <input
                      value={ingredient.brand ?? ""}
                      placeholder="Optional"
                      onChange={(event) => updateIngredient(ingredient.id, { brand: event.target.value })}
                    />
                  </label>
                  <label>
                    Amount
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={ingredient.amount}
                      onChange={(event) =>
                        updateIngredient(ingredient.id, { amount: Number(event.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Unit
                    <select
                      value={ingredient.unit}
                      onChange={(event) => updateIngredient(ingredient.id, { unit: event.target.value as Unit })}
                    >
                      {units.map((unit) => (
                        <option key={unit}>{unit}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="btn icon"
                    title="Remove ingredient"
                    type="button"
                    onClick={() => setIngredients((items) => items.filter((item) => item.id !== ingredient.id))}
                  >
                    ×
                  </button>
                  <label style={{ gridColumn: "1 / -1" }}>
                    Ingredient or label photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        updateIngredient(ingredient.id, { photoName: file.name });
                        setIngredientPhotoUrls((current) => ({
                          ...current,
                          [ingredient.id]: URL.createObjectURL(file)
                        }));
                      }}
                    />
                  </label>
                  {ingredientPhotoUrls[ingredient.id] ? (
                    <div className="photo-preview" style={{ gridColumn: "1 / -1" }}>
                      <img src={ingredientPhotoUrls[ingredient.id]} alt={`${ingredient.name || "Ingredient"} preview`} />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="btn-row">
              <button className="btn primary" disabled={!canCalculate || loading} type="button" onClick={calculate}>
                {loading ? "Calculating..." : "Create macro summary"}
              </button>
              {status ? <p className="section-note" role="status">{status}</p> : null}
            </div>
          </section>
        </div>

        <aside>
          <section className="result-panel">
            {summary ? (
              <>
                <p className="eyebrow">Per serving</p>
                <h2>{summary.dishName}</h2>
                <div className="macro-grid">
                  <div className="macro-tile">
                    <strong>{formatMacro(summary.perServingMacros.calories)}</strong>
                    <span>Calories</span>
                  </div>
                  <div className="macro-tile">
                    <strong>{formatMacro(summary.perServingMacros.proteinG, "g")}</strong>
                    <span>Protein</span>
                  </div>
                  <div className="macro-tile">
                    <strong>{formatMacro(summary.perServingMacros.carbsG, "g")}</strong>
                    <span>Carbs</span>
                  </div>
                  <div className="macro-tile">
                    <strong>{formatMacro(summary.perServingMacros.fatG, "g")}</strong>
                    <span>Fat</span>
                  </div>
                </div>
                <h3>Whole recipe</h3>
                <ul className="total-list">
                  <li><span>Calories</span><strong>{formatMacro(summary.totalMacros.calories)}</strong></li>
                  <li><span>Protein</span><strong>{formatMacro(summary.totalMacros.proteinG, "g")}</strong></li>
                  <li><span>Carbs</span><strong>{formatMacro(summary.totalMacros.carbsG, "g")}</strong></li>
                  <li><span>Fat</span><strong>{formatMacro(summary.totalMacros.fatG, "g")}</strong></li>
                </ul>
                <p className="source-note">
                  {summary.ingredients.some((item) => item.confidence === "low")
                    ? "Some ingredients could not be matched and need better nutrition data for accuracy."
                    : "Values are estimates based on available label, USDA, or fallback nutrition data."}
                </p>
                <div className="btn-row">
                  <button className="btn" type="button" onClick={copySummary}>Copy Summary</button>
                  <button className="btn primary" type="button" onClick={exportPdf}>Export PDF</button>
                </div>
              </>
            ) : (
              <div className="result-empty">
                <div>
                  <h2>Your macro summary will appear here.</h2>
                  <p>Calories, protein, carbs, and fat are shown per serving and for the full recipe.</p>
                </div>
              </div>
            )}
          </section>

          <section className="history-panel">
            <div className="section-head">
              <h2>Recent recipes</h2>
            </div>
            {history.length ? (
              <div className="history-list">
                {history.map((item) => (
                  <button className="history-item" type="button" key={item.id} onClick={() => loadHistory(item)}>
                    <span>{item.dishName}</span>
                    <strong>{formatMacro(item.perServingMacros.proteinG, "g")} protein</strong>
                  </button>
                ))}
              </div>
            ) : (
              <p className="section-note">Saved locally after the first summary.</p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
