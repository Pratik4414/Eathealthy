import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { mealPlanner } from '../data/dashboard'
import { useAuth } from './AuthContext'

export type MealSlot = 'morning' | 'afternoon' | 'evening' | 'night'

export type NutritionPayload = {
  calories: number
  protein: number
  carbs: number
  fats: number
  fiber: number
  estimatedWeight: number
}

export type SavedMeal = {
  id: string
  meal: MealSlot
  mealType: string
  name: string
  calories: number
  protein: number
  carbs: number
  fats: number
  quantity: number
  estimatedWeight?: number
  analysisType: 'cutting' | 'bulking' | 'balanced'
  timestamp: string
}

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

type MealAddition = Record<MealSlot, NutritionPayload>
type MealTargets = Record<MealSlot, number>
type MealBaseNutrition = Record<MealSlot, NutritionPayload>

type PhaseStrategy = {
  phase: 'Bulking' | 'Cutting' | 'Maintenance'
  lockedAt: string
}

type ScanHistoryItem = {
  id: string
  meal: MealSlot
  foodName: string
  nutrition: NutritionPayload
  addedAt: string
}

type MealPlannerContextValue = {
  mealAdditions: MealAddition
  mealTargets: MealTargets
  phaseStrategy: PhaseStrategy | null
  scanHistory: ScanHistoryItem[]
  addMeal: (meal: AddMealInput) => SavedMeal
  clearTodayMeals: () => void
  getMeals: () => SavedMeal[]
  addScanToMeal: (meal: MealSlot, foodName: string, nutrition: NutritionPayload) => void
  getMealTarget: (meal: MealSlot) => number
  getBaseMealNutrition: (meal: MealSlot) => NutritionPayload
  applyStagePrepPlan: (payload: {
    phase: 'Bulking' | 'Cutting' | 'Maintenance'
    mealTargets: MealTargets
    mealBaseNutrition: MealBaseNutrition
  }) => void
}

const emptyPayload: NutritionPayload = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
  fiber: 0,
  estimatedWeight: 0,
}

const initialAdditions: MealAddition = {
  morning: emptyPayload,
  afternoon: emptyPayload,
  evening: emptyPayload,
  night: emptyPayload,
}

const defaultTargets: MealTargets = {
  morning: mealPlanner.morning.target,
  afternoon: mealPlanner.afternoon.target,
  evening: mealPlanner.evening.target,
  night: mealPlanner.night.target,
}

const defaultBaseNutrition: MealBaseNutrition = {
  morning: {
    calories: mealPlanner.morning.calories,
    protein: mealPlanner.morning.macros.protein,
    carbs: mealPlanner.morning.macros.carbs,
    fats: mealPlanner.morning.macros.fats,
    fiber: 0,
    estimatedWeight: 0,
  },
  afternoon: {
    calories: mealPlanner.afternoon.calories,
    protein: mealPlanner.afternoon.macros.protein,
    carbs: mealPlanner.afternoon.macros.carbs,
    fats: mealPlanner.afternoon.macros.fats,
    fiber: 0,
    estimatedWeight: 0,
  },
  evening: {
    calories: mealPlanner.evening.calories,
    protein: mealPlanner.evening.macros.protein,
    carbs: mealPlanner.evening.macros.carbs,
    fats: mealPlanner.evening.macros.fats,
    fiber: 0,
    estimatedWeight: 0,
  },
  night: {
    calories: mealPlanner.night.calories,
    protein: mealPlanner.night.macros.protein,
    carbs: mealPlanner.night.macros.carbs,
    fats: mealPlanner.night.macros.fats,
    fiber: 0,
    estimatedWeight: 0,
  },
}

const MealPlannerContext = createContext<MealPlannerContextValue | undefined>(undefined)

function getMealsStorageKey(uid: string) {
  return `eathealthy.savedMeals.${uid}`
}

function getMealSlotFromHour(hour: number): MealSlot {
  if (hour >= 5 && hour <= 11) return 'morning'
  if (hour >= 12 && hour <= 16) return 'afternoon'
  if (hour >= 17 && hour <= 20) return 'evening'
  return 'night'
}

function getMealTypeLabel(hour: number) {
  if (hour >= 5 && hour <= 11) return 'Morning Meal ☀️'
  if (hour >= 12 && hour <= 16) return 'Afternoon Meal 🌤️'
  if (hour >= 17 && hour <= 20) return 'Evening Snack 🌇'
  return 'Night Meal 🌙'
}

function classifyMealByNutrition(calories: number, protein: number, carbs: number): 'cutting' | 'bulking' | 'balanced' {
  if (calories <= 220 && protein >= 10) return 'cutting'
  if (calories >= 260 && carbs >= 25 && protein >= 8) return 'bulking'
  return 'balanced'
}

function addNutrition(base: NutritionPayload, next: NutritionPayload): NutritionPayload {
  return {
    calories: base.calories + next.calories,
    protein: base.protein + next.protein,
    carbs: base.carbs + next.carbs,
    fats: base.fats + next.fats,
    fiber: base.fiber + next.fiber,
    estimatedWeight: base.estimatedWeight + next.estimatedWeight,
  }
}

function isSameDayTimestamp(isoTimestamp: string, referenceDate: Date): boolean {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return false
  return date.toDateString() === referenceDate.toDateString()
}

export function MealPlannerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [mealAdditions, setMealAdditions] = useState<MealAddition>(initialAdditions)
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([])
  const [savedMeals, setSavedMeals] = useState<SavedMeal[]>([])
  const [isMealsHydrated, setIsMealsHydrated] = useState(false)
  const [hydratedUid, setHydratedUid] = useState<string | null>(null)
  const [mealTargets, setMealTargets] = useState<MealTargets>(defaultTargets)
  const [mealBaseNutrition, setMealBaseNutrition] = useState<MealBaseNutrition>(defaultBaseNutrition)
  const [phaseStrategy, setPhaseStrategy] = useState<PhaseStrategy | null>(null)

  const todaysMeals = useMemo(() => {
    const today = new Date()
    return savedMeals.filter((meal) => isSameDayTimestamp(meal.timestamp, today))
  }, [savedMeals])

  const derivedTodaysAdditions = useMemo(
    () =>
      todaysMeals.reduce<MealAddition>(
        (acc, meal) => {
          const multiplier = meal.quantity > 0 ? meal.quantity : 1
          acc[meal.meal] = addNutrition(acc[meal.meal], {
            calories: meal.calories * multiplier,
            protein: meal.protein * multiplier,
            carbs: meal.carbs * multiplier,
            fats: meal.fats * multiplier,
            fiber: 0,
            estimatedWeight: 0,
          })
          return acc
        },
        {
          morning: { ...emptyPayload },
          afternoon: { ...emptyPayload },
          evening: { ...emptyPayload },
          night: { ...emptyPayload },
        },
      ),
    [todaysMeals],
  )

  const derivedTodaysScanHistory = useMemo(
    () =>
      todaysMeals.map((meal) => ({
        id: meal.id,
        meal: meal.meal,
        foodName: meal.name,
        nutrition: {
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fats: meal.fats,
          fiber: 0,
          estimatedWeight: 0,
        },
        addedAt: meal.timestamp,
      })),
    [todaysMeals],
  )

  useEffect(() => {
    setIsMealsHydrated(false)
    setHydratedUid(null)
    setMealAdditions(initialAdditions)
    setScanHistory([])
    setSavedMeals([])
    setMealTargets(defaultTargets)
    setMealBaseNutrition(defaultBaseNutrition)
    setPhaseStrategy(null)

    const uid = user?.uid
    if (!uid) {
      setIsMealsHydrated(true)
      return
    }

    const mealsStorageKey = getMealsStorageKey(uid)
    const rawMeals = localStorage.getItem(mealsStorageKey)
    if (!rawMeals) {
      setIsMealsHydrated(true)
      return
    }

    try {
      const parsed = JSON.parse(rawMeals) as SavedMeal[]
      if (!Array.isArray(parsed)) {
        setIsMealsHydrated(true)
        return
      }

      const normalizedMeals = parsed.map((meal) => {
        const mealHour = new Date(meal.timestamp).getHours()
        const fallbackSlot = getMealSlotFromHour(mealHour)
        const fallbackType = getMealTypeLabel(mealHour)
        const fallbackAnalysis = classifyMealByNutrition(meal.calories, meal.protein, meal.carbs)

        return {
          ...meal,
          meal: meal.meal ?? fallbackSlot,
          mealType: meal.mealType ?? fallbackType,
          analysisType: meal.analysisType ?? fallbackAnalysis,
        }
      })

      setSavedMeals(normalizedMeals)
    } catch {
      localStorage.removeItem(mealsStorageKey)
    } finally {
      setHydratedUid(uid)
      setIsMealsHydrated(true)
    }
  }, [user?.uid])

  useEffect(() => {
    if (!isMealsHydrated || !user?.uid || hydratedUid !== user.uid) return
    localStorage.setItem(getMealsStorageKey(user.uid), JSON.stringify(savedMeals))
  }, [savedMeals, isMealsHydrated, hydratedUid, user?.uid])

  useEffect(() => {
    setMealAdditions(derivedTodaysAdditions)
    setScanHistory(derivedTodaysScanHistory)
  }, [derivedTodaysAdditions, derivedTodaysScanHistory])

  const addMeal = (meal: AddMealInput) => {
    const quantity = meal.quantity && meal.quantity > 0 ? meal.quantity : 1
    const timestampIso =
      meal.timestamp instanceof Date
        ? meal.timestamp.toISOString()
        : meal.timestamp
          ? new Date(meal.timestamp).toISOString()
          : new Date().toISOString()

    const mealHour = new Date(timestampIso).getHours()
    const autoDetectedSlot = getMealSlotFromHour(mealHour)
    const resolvedSlot = meal.meal ?? autoDetectedSlot
    const mealType = getMealTypeLabel(mealHour)
    const analysisType = classifyMealByNutrition(meal.calories, meal.protein, meal.carbs)

    const savedMeal: SavedMeal = {
      id: crypto.randomUUID(),
      meal: resolvedSlot,
      mealType,
      name: meal.name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fats: meal.fats,
      quantity,
      estimatedWeight: meal.estimatedWeight,
      analysisType,
      timestamp: timestampIso,
    }

    setSavedMeals((prev) => [savedMeal, ...prev])

    return savedMeal
  }

  const clearTodayMeals = () => {
    const today = new Date()
    setSavedMeals((prev) => prev.filter((meal) => !isSameDayTimestamp(meal.timestamp, today)))
  }

  const getMeals = () => todaysMeals

  const addScanToMeal = (meal: MealSlot, foodName: string, nutrition: NutritionPayload) => {
    addMeal({
      meal,
      name: foodName,
      calories: nutrition.calories,
      protein: nutrition.protein,
      carbs: nutrition.carbs,
      fats: nutrition.fats,
      quantity: 1,
    })
  }

  const getMealTarget = (meal: MealSlot) => mealTargets[meal]
  const getBaseMealNutrition = (meal: MealSlot) => mealBaseNutrition[meal]

  const applyStagePrepPlan = (payload: {
    phase: 'Bulking' | 'Cutting' | 'Maintenance'
    mealTargets: MealTargets
    mealBaseNutrition: MealBaseNutrition
  }) => {
    setMealTargets(payload.mealTargets)
    setMealBaseNutrition(payload.mealBaseNutrition)
    setPhaseStrategy({
      phase: payload.phase,
      lockedAt: new Date().toISOString(),
    })
  }

  const value = useMemo(
    () => ({
      mealAdditions,
      mealTargets,
      phaseStrategy,
      scanHistory,
      addMeal,
      clearTodayMeals,
      getMeals,
      addScanToMeal,
      getMealTarget,
      getBaseMealNutrition,
      applyStagePrepPlan,
    }),
    [mealAdditions, mealTargets, phaseStrategy, scanHistory, todaysMeals],
  )

  return <MealPlannerContext.Provider value={value}>{children}</MealPlannerContext.Provider>
}

export function useMealPlanner() {
  const context = useContext(MealPlannerContext)
  if (!context) {
    throw new Error('useMealPlanner must be used within MealPlannerProvider')
  }
  return context
}
