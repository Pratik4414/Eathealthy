import { useMemo } from 'react'
import type { SavedMeal } from '../context/MealPlannerContext'
import { useMealPlanner } from '../context/MealPlannerContext'
import { useAuth } from '../context/AuthContext'
import { isStagePrepDataValid } from '../lib/stagePrepValidation'

type UserDashboardData = {
  nutritionData: {
    dailyGoal: number
    consumedCalories: number
    remainingCalories: number
    protein: number
    carbs: number
    fats: number
  }
  hasData: boolean
  hasStagePrepData: boolean
  stagePrepGoal: 'Bulking' | 'Cutting' | 'Maintenance' | null
  calorieGoal: number
  consumedCalories: number
  remainingCalories: number
  caloriePercent: number | null
  hydrationPercent: number | null
  hydrationGoalLiters: number | null
  hydrationLiters: number | null
  hydrationStreak: number | null
  protein: number
  carbs: number
  fats: number
  proteinTarget: number
  carbsTarget: number
  fatsTarget: number
  proteinPercent: number | null
  carbsPercent: number | null
  fatsPercent: number | null
  recoveryScore: number | null
  energyBalance: number | null
  todaysMeals: SavedMeal[]
}

export function useUserData(): UserDashboardData {
  const { getMeals } = useMealPlanner()
  const { stagePrepData } = useAuth()

  return useMemo(() => {
    const userMeals = ((getMeals() ?? []) as SavedMeal[]).slice().sort((a, b) => {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    })
    const hasTrackedMeals = userMeals.length > 0

    const consumedCalories = Math.round(
      userMeals.reduce((sum, meal) => sum + (meal?.calories ?? 0) * (meal?.quantity ?? 1), 0),
    )
    const protein = Math.round(userMeals.reduce((sum, meal) => sum + (meal?.protein ?? 0) * (meal?.quantity ?? 1), 0))
    const carbs = Math.round(userMeals.reduce((sum, meal) => sum + (meal?.carbs ?? 0) * (meal?.quantity ?? 1), 0))
    const fats = Math.round(userMeals.reduce((sum, meal) => sum + (meal?.fats ?? 0) * (meal?.quantity ?? 1), 0))

    const hasValidStagePrepData = isStagePrepDataValid(stagePrepData)
    const calorieGoal = hasValidStagePrepData ? Math.round(Number(stagePrepData?.calories ?? 0)) : 0

    const hasData = hasTrackedMeals

    const remainingCalories = Math.max(0, calorieGoal - consumedCalories)
    const caloriePercent = calorieGoal > 0 ? Math.min((consumedCalories / calorieGoal) * 100, 100) : null

    const proteinTarget = hasValidStagePrepData
      ? Math.round(Number(stagePrepData?.protein ?? 0))
      : 0
    const carbsTarget = hasValidStagePrepData
      ? Math.round(Number(stagePrepData?.carbs ?? 0))
      : 0
    const fatsTarget = hasValidStagePrepData
      ? Math.round(Number(stagePrepData?.fats ?? 0))
      : 0

    const proteinPercent = proteinTarget > 0 ? Math.min((protein / proteinTarget) * 100, 100) : null
    const carbsPercent = carbsTarget > 0 ? Math.min((carbs / carbsTarget) * 100, 100) : null
    const fatsPercent = fatsTarget > 0 ? Math.min((fats / fatsTarget) * 100, 100) : null

    const macroSignals = [proteinPercent, carbsPercent, fatsPercent].filter(
      (value): value is number => typeof value === 'number',
    )

    const recoveryScore =
      macroSignals.length > 0
        ? Math.round(macroSignals.reduce((sum, value) => sum + value, 0) / macroSignals.length)
        : null

    const energyBalance =
      calorieGoal > 0
        ? Math.max(0, Math.min(100, Math.round((1 - Math.abs(calorieGoal - consumedCalories) / calorieGoal) * 100)))
        : null

    return {
      nutritionData: {
        dailyGoal: calorieGoal,
        consumedCalories,
        remainingCalories,
        protein,
        carbs,
        fats,
      },
      hasData,
      hasStagePrepData: hasValidStagePrepData,
      stagePrepGoal: hasValidStagePrepData ? (stagePrepData?.goal ?? 'Cutting') : null,
      calorieGoal,
      consumedCalories,
      remainingCalories,
      caloriePercent,
      hydrationPercent: null,
      hydrationGoalLiters: null,
      hydrationLiters: null,
      hydrationStreak: null,
      protein,
      carbs,
      fats,
      proteinTarget,
      carbsTarget,
      fatsTarget,
      proteinPercent,
      carbsPercent,
      fatsPercent,
      recoveryScore,
      energyBalance,
      todaysMeals: userMeals,
    }
  }, [getMeals, stagePrepData])
}
