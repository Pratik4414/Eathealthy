export type StagePrepData = {
  weight: number
  goal: 'Bulking' | 'Cutting' | 'Maintenance'
  calories: number
  protein: number
  carbs: number
  fats: number
  updatedAt?: Date | string
}

function toPositiveNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed) && parsed > 0) return parsed
  }
  return 0
}

function toGoal(value: unknown): StagePrepData['goal'] | '' {
  if (value === 'Bulking' || value === 'Cutting' || value === 'Maintenance') return value
  if (value === 'bulking') return 'Bulking'
  if (value === 'cutting') return 'Cutting'
  if (value === 'maintenance') return 'Maintenance'
  return ''
}

export function normalizeStagePrepData(data: unknown): StagePrepData | null {
  if (!data || typeof data !== 'object') return null

  const raw = data as Record<string, unknown>
  const normalized: StagePrepData = {
    weight: toPositiveNumber(raw.weight ?? raw.currentWeightKg),
    goal: toGoal(raw.goal ?? raw.phase),
    calories: toPositiveNumber(raw.calories ?? raw.calorieGoal),
    protein: toPositiveNumber(raw.protein ?? raw.proteinTarget),
    carbs: toPositiveNumber(raw.carbs ?? raw.carbsTarget),
    fats: toPositiveNumber(raw.fats ?? raw.fatsTarget),
    updatedAt: (raw.updatedAt as Date | string | undefined) ?? new Date(),
  }

  return normalized
}

export function isStagePrepDataValid(data: unknown): boolean {
  const normalized = normalizeStagePrepData(data)

  return Boolean(
    normalized &&
      normalized.weight &&
      normalized.goal &&
      normalized.calories &&
      normalized.protein &&
      normalized.carbs &&
      normalized.fats,
  )
}
