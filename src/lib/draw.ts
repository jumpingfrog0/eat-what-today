import { recipes } from "../data/recipes";
import type { DrawResult, MealMode, MealType, Recipe, RecipeCategory, RecipeMealScope } from "../types";

const mealLabelMap: Record<MealType, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
};

export function getMealLabel(mealType: MealType) {
  return mealLabelMap[mealType];
}

export function detectMealType(date = new Date()): MealType {
  const hour = date.getHours();

  if (hour >= 5 && hour < 11) {
    return "breakfast";
  }

  if (hour >= 11 && hour < 17) {
    return "lunch";
  }

  return "dinner";
}

export function resolveMealType(mode: MealMode, date = new Date()): MealType {
  return mode === "auto" ? detectMealType(date) : mode;
}

export function createDraw(mode: MealMode, soupEnabled: boolean): DrawResult {
  const mealType = resolveMealType(mode);
  const notes: string[] = [];
  const scope: RecipeMealScope = mealType === "breakfast" ? "breakfast" : "regular";

  const staple = pickOne(getCandidates("staple", scope));
  let meat: Recipe | undefined;
  let vegetable: Recipe | undefined;
  let soup: Recipe | undefined;

  if (mealType === "breakfast") {
    vegetable = pickOne(getCandidates("vegetable", "breakfast"));
    notes.push("早餐不强制要求肉菜齐全");
  } else {
    meat = pickOne(getCandidates("meat", "regular"));
    vegetable = pickOne(getCandidates("vegetable", "regular").filter((item) => item.name !== meat?.name));
  }

  if (soupEnabled) {
    soup = pickOne(getCandidates("soup", "regular"));
    if (mealType === "breakfast") {
      notes.push("早餐暂无专属汤品，已从正餐汤品中抽取");
    }
  }

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    mealType,
    soupEnabled,
    staple,
    meat,
    vegetable,
    soup,
    notes,
  };
}

export function getSlotPool(slot: RecipeCategory, mealType: MealType, soupEnabled: boolean) {
  if (slot === "soup" && !soupEnabled) {
    return ["不要汤", "跳过汤", "今天无汤"];
  }

  const scope: RecipeMealScope = mealType === "breakfast" ? "breakfast" : "regular";
  const candidates = getCandidates(slot, slot === "soup" ? "regular" : scope);

  if (candidates.length === 0) {
    return ["不强制", "可跳过", "暂无菜品"];
  }

  return candidates.map((recipe) => recipe.name);
}

function getCandidates(category: RecipeCategory, mealScope: RecipeMealScope) {
  return recipes.filter((recipe) => recipe.mealScope === mealScope && recipe.categories.includes(category));
}

function pickOne<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}
