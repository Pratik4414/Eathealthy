import type { MealSlot, SavedMeal } from '../context/MealPlannerContext'

export type GoalType = 'fat_loss' | 'muscle_gain' | 'maintenance'

type MealTargetMap = Record<MealSlot, number>

type StagePrepSnapshot = {
  form?: {
    phase?: 'Bulking' | 'Cutting' | 'Peak Week'
    trainingFrequency?: number
    cardioFrequency?: number
  }
}

export type InsightInput = {
  nightCalories: number
  nightTarget: number
  totalCalories: number
  dailyGoal: number
  proteinIntake: number
  proteinTarget: number
}

export type MealBreakdown = {
  meal: MealSlot
  calories: number
  target: number
  status: 'Good' | 'Over' | 'Low'
  percentage: number
}

export type DailyTrendPoint = {
  key: string
  label: string
  intake: number
  goal: number
  metGoal: boolean
}

const STAGE_PREP_STORAGE_KEY = 'nutrivision_stage_prep_engine_v1'
const GOAL_TOLERANCE_KCAL = 100

function safeParseJson<T>(value: string | null): T | null {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function getNumericField(candidate: unknown): number | null {
  if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate
  if (typeof candidate === 'string') {
    const parsed = Number(candidate)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function extractCaloriesFromObject(source: Record<string, unknown>): number | null {
  const keys = ['burnedCalories', 'caloriesBurned', 'kcalBurned', 'burnedKcal']
  for (const key of keys) {
    const value = getNumericField(source[key])
    if (value !== null) return Math.max(0, Math.round(value))
  }
  return null
}

function isSameDayIso(dateValue: string, now: Date): boolean {
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return false
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

function readStagePrepSnapshot(storage: Storage): StagePrepSnapshot | null {
  return safeParseJson<StagePrepSnapshot>(storage.getItem(STAGE_PREP_STORAGE_KEY))
}

export function resolveGoalType(storage: Storage): GoalType {
  const storageKeys = ['eathealthy.goalType', 'goalType', 'nutrivision_goal_type']

  for (const key of storageKeys) {
    const raw = storage.getItem(key)
    if (raw === 'fat_loss' || raw === 'muscle_gain' || raw === 'maintenance') {
      return raw
    }
  }

  const snapshot = readStagePrepSnapshot(storage)
  const phase = snapshot?.form?.phase

  if (phase === 'Cutting') return 'fat_loss'
  if (phase === 'Bulking') return 'muscle_gain'
  return 'maintenance'
}

export function getAdjustedGoal(dailyGoal: number, goalType: GoalType): number {
  if (goalType === 'fat_loss') return Math.max(0, dailyGoal - 300)
  if (goalType === 'muscle_gain') return dailyGoal + 300
  return dailyGoal
}

export function calculateRemainingCalories(
  dailyGoal: number,
  consumedCalories: number,
  burnedCalories: number,
): number {
  return dailyGoal - consumedCalories + burnedCalories
}

export function getInsights(data: InsightInput): string[] {
  const insights: string[] = []

  if (data.nightCalories > data.nightTarget) {
    insights.push('You are overeating at night. Try shifting calories earlier.')
  }

  if (data.totalCalories < data.dailyGoal) {
    insights.push('You are under-eating today.')
  } else if (data.totalCalories > data.dailyGoal) {
    insights.push('You exceeded your daily calorie goal.')
  }

  if (data.proteinIntake < data.proteinTarget) {
    insights.push('Increase protein intake for better recovery.')
  }

  if (insights.length === 0) {
    insights.push('Great job! Your diet is well balanced.')
  }

  return insights
}

export function buildMealBreakdown(meals: SavedMeal[], mealTargets: MealTargetMap): MealBreakdown[] {
  const totalsByMeal: Record<MealSlot, number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
  }

  for (const meal of meals) {
    totalsByMeal[meal.meal] += meal.calories * meal.quantity
  }

  const totalCalories = Object.values(totalsByMeal).reduce((sum, value) => sum + value, 0)

  return (Object.keys(totalsByMeal) as MealSlot[]).map((slot) => {
    const calories = Math.round(totalsByMeal[slot])
    const target = mealTargets[slot]
    const lowerBound = target * 0.95
    const upperBound = target * 1.05

    let status: 'Good' | 'Over' | 'Low' = 'Good'
    if (target > 0) {
      if (calories < lowerBound) status = 'Low'
      else if (calories > upperBound) status = 'Over'
    }

    const percentage = totalCalories > 0 ? (calories / totalCalories) * 100 : 0

    return {
      meal: slot,
      calories,
      target,
      status,
      percentage,
    }
  })
}

function aggregateCaloriesByDate(meals: SavedMeal[]): Map<string, number> {
  const map = new Map<string, number>()

  for (const meal of meals) {
    const date = new Date(meal.timestamp)
    if (Number.isNaN(date.getTime())) continue

    const dayKey = date.toISOString().slice(0, 10)
    const calories = meal.calories * meal.quantity
    map.set(dayKey, (map.get(dayKey) ?? 0) + calories)
  }

  return map
}

export function buildWeeklyTrend(meals: SavedMeal[], dailyGoal: number, now = new Date()): DailyTrendPoint[] {
  const byDate = aggregateCaloriesByDate(meals)
  const points: DailyTrendPoint[] = []

  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now)
    day.setHours(0, 0, 0, 0)
    day.setDate(now.getDate() - i)

    const key = day.toISOString().slice(0, 10)
    const intake = Math.round(byDate.get(key) ?? 0)
    const label = day.toLocaleDateString('en-US', { weekday: 'short' })

    points.push({
      key,
      label,
      intake,
      goal: dailyGoal,
      metGoal: isGoalMet(intake, dailyGoal),
    })
  }

  return points
}

export function calculateStreak(meals: SavedMeal[], dailyGoal: number, now = new Date()): number {
  if (dailyGoal <= 0) return 0

  const byDate = aggregateCaloriesByDate(meals)
  let streak = 0

  for (let i = 0; i < 365; i += 1) {
    const day = new Date(now)
    day.setHours(0, 0, 0, 0)
    day.setDate(now.getDate() - i)

    const key = day.toISOString().slice(0, 10)
    const intake = Math.round(byDate.get(key) ?? 0)

    if (!isGoalMet(intake, dailyGoal)) break
    streak += 1
  }

  return streak
}

function isGoalMet(intake: number, goal: number): boolean {
  return Math.abs(intake - goal) <= GOAL_TOLERANCE_KCAL
}

function extractFromCandidate(raw: string, now: Date): number | null {
  const parsed = safeParseJson<unknown>(raw)
  if (!parsed) return null

  if (typeof parsed === 'number' && Number.isFinite(parsed)) {
    return Math.max(0, Math.round(parsed))
  }

  if (Array.isArray(parsed)) {
    const total = parsed.reduce((sum, entry) => {
      if (!entry || typeof entry !== 'object') return sum
      const item = entry as Record<string, unknown>
      const calories = extractCaloriesFromObject(item)
      const dateValue = item.date ?? item.day ?? item.timestamp

      if (calories === null) return sum
      if (typeof dateValue === 'string' && isSameDayIso(dateValue, now)) {
        return sum + calories
      }
      return sum
    }, 0)

    return total > 0 ? Math.round(total) : null
  }

  if (typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>

    const direct = extractCaloriesFromObject(record)
    if (direct !== null) return direct

    if (Array.isArray(record.sessions)) {
      const total = record.sessions.reduce((sum, entry) => {
        if (!entry || typeof entry !== 'object') return sum
        const calories = extractCaloriesFromObject(entry as Record<string, unknown>)
        return sum + (calories ?? 0)
      }, 0)
      if (total > 0) return Math.round(total)
    }
  }

  return null
}

function estimateFromStagePrep(snapshot: StagePrepSnapshot): number {
  const training = Math.max(0, snapshot.form?.trainingFrequency ?? 0)
  const cardio = Math.max(0, snapshot.form?.cardioFrequency ?? 0)

  if (training === 0 && cardio === 0) return 0

  const weeklyBurn = training * 300 + cardio * 250
  return Math.round(weeklyBurn / 7)
}

export function resolveBurnedCalories(storage: Storage, now = new Date()): number {
  const candidateKeys = [
    'eathealthy.workoutBurnedCalories',
    'workoutBurnedCalories',
    'workoutData',
    'workoutSessions',
  ]

  for (const key of candidateKeys) {
    const raw = storage.getItem(key)
    if (!raw) continue

    const parsed = extractFromCandidate(raw, now)
    if (parsed !== null && parsed > 0) {
      return parsed
    }
  }

  const stagePrepSnapshot = readStagePrepSnapshot(storage)
  if (stagePrepSnapshot) {
    return estimateFromStagePrep(stagePrepSnapshot)
  }

  return 0
}
