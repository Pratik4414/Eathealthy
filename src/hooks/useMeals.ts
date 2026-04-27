import type { MealSlot, SavedMeal } from '../context/MealPlannerContext'
import { useMealPlanner } from '../context/MealPlannerContext'

type AddMealInput = {
  meal?: MealSlot
  name: string
  calories: number
  protein: number
  carbs: number
  fats: number
  quantity?: number
  estimatedWeight?: number
  timestamp?: string | Date
}

export function useMeals() {
  const { addMeal, getMeals } = useMealPlanner()

  return {
    addMeal: (meal: AddMealInput) => addMeal(meal),
    getMeals: (): SavedMeal[] => getMeals(),
  }
}
