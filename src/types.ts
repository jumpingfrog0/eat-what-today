export type MealType = "breakfast" | "lunch" | "dinner";
export type MealMode = "auto" | MealType;
export type RecipeCategory = "staple" | "meat" | "vegetable" | "soup";
export type RecipeMealScope = "breakfast" | "regular";

export interface Recipe {
  name: string;
  ingredients?: string;
  categories: RecipeCategory[];
  mealScope: RecipeMealScope;
}

export interface DrawResult {
  id: string;
  createdAt: string;
  mealType: MealType;
  soupEnabled: boolean;
  staple?: Recipe;
  meat?: Recipe;
  vegetable?: Recipe;
  soup?: Recipe;
  notes: string[];
}
