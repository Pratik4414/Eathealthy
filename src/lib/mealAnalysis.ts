import type { SavedMeal } from '../context/MealPlannerContext'

type MealAnalysisType = 'cutting' | 'bulking' | 'balanced'

type MacroSet = {
  calories: number
  protein: number
  carbs: number
  fats: number
}

type ComboSuggestion = {
  item: string
  impact: string
}

export type MealAnalysis = {
  type: MealAnalysisType
  badge: string
  suggestion: string[]
  per100g: MacroSet
  mealTime: string
  calorieRecommendation: string
  timeSuggestions: string[]
  comboSuggestions: ComboSuggestion[]
}

function round1(value: number) {
  return Number(value.toFixed(1))
}

function getMealTimeFromHour(hour: number) {
  if (hour >= 5 && hour <= 11) return 'This is your Morning Meal ☀️'
  if (hour >= 12 && hour <= 16) return 'This is your Afternoon Meal 🌤️'
  if (hour >= 17 && hour <= 20) return 'This is your Evening Snack 🌇'
  return 'This is your Night Meal 🌙'
}

function getTimeSuggestions(hour: number) {
  if (hour >= 5 && hour <= 11) {
    return ['Start with a protein plus carbs combo for steady morning energy.']
  }
  if (hour >= 12 && hour <= 16) {
    return [
      'Add dal, rice, and paneer for balanced daytime energy.',
      'Include a protein source for better muscle recovery.',
    ]
  }
  if (hour >= 17 && hour <= 20) {
    return ['Keep it light and protein-focused.', 'Avoid heavy carbs in this snack window.']
  }
  return ['Low carbs and high protein is recommended for night meals.']
}

function buildPer100g(meal: SavedMeal): MacroSet {
  const quantity = meal.quantity > 0 ? meal.quantity : 1
  const fallbackWeight = 100 * quantity
  const totalWeight = meal.estimatedWeight && meal.estimatedWeight > 0 ? meal.estimatedWeight * quantity : fallbackWeight
  const ratio = totalWeight > 0 ? 100 / totalWeight : 1

  return {
    calories: round1(meal.calories * quantity * ratio),
    protein: round1(meal.protein * quantity * ratio),
    carbs: round1(meal.carbs * quantity * ratio),
    fats: round1(meal.fats * quantity * ratio),
  }
}

function classifyMeal(per100g: MacroSet): MealAnalysisType {
  const isCutting = per100g.calories <= 180 && per100g.protein >= 10 && per100g.carbs <= 20
  const isBulking = per100g.calories >= 220 && per100g.carbs >= 25 && per100g.protein >= 8

  if (isCutting) return 'cutting'
  if (isBulking) return 'bulking'
  return 'balanced'
}

function badgeFromType(type: MealAnalysisType) {
  if (type === 'cutting') return 'Cutting 🔥'
  if (type === 'bulking') return 'Bulking 💪'
  return 'Balanced ⚖️'
}

function calorieRecommendation(type: MealAnalysisType) {
  if (type === 'cutting') return 'For cutting, aim for ~400-600 kcal in this meal.'
  if (type === 'bulking') return 'For bulking, aim for ~600-900 kcal in this meal.'
  return 'Maintain ~500-700 kcal per meal.'
}

function buildSuggestions(type: MealAnalysisType, per100g: MacroSet) {
  if (type === 'cutting') {
    const proteinTip = per100g.protein < 18
      ? 'Increase lean protein to protect muscle while staying in a calorie deficit.'
      : 'Protein density is solid for fat-loss phases.'
    const carbTip = per100g.carbs > 25
      ? 'Keep carbs controlled to maintain a better cutting profile.'
      : 'Carb level is controlled for steady fat loss.'
    return [proteinTip, carbTip]
  }

  if (type === 'bulking') {
    const energyTip = per100g.calories < 260
      ? 'Increase portion size to create a stronger calorie surplus for bulking.'
      : 'Calorie density supports a productive bulking phase.'
    const carbTip = per100g.carbs < 35
      ? 'Add more carb sources for better training fuel and recovery.'
      : 'Carb density is strong for performance-focused bulking.'
    return [energyTip, carbTip]
  }

  const proteinTip = per100g.protein < 12
    ? 'Add a lean protein source to improve muscle recovery.'
    : 'Macro balance is steady for everyday health goals.'
  const carbTip = per100g.carbs > 35
    ? 'Consider pairing with fiber-rich vegetables for better satiety.'
    : 'Carb profile is moderate and manageable for daily routines.'
  return [proteinTip, carbTip]
}

function buildComboSuggestions(type: MealAnalysisType, per100g: MacroSet): ComboSuggestion[] {
  if (type === 'cutting') {
    const suggestions: ComboSuggestion[] = []
    if (per100g.protein < 20) suggestions.push({ item: '2 boiled eggs', impact: '+12g protein' })
    if (per100g.protein < 20) suggestions.push({ item: '100g paneer', impact: '+18g protein' })
    if (per100g.carbs > 28) suggestions.push({ item: 'Swap to 1 roti portion', impact: '-10g carbs' })
    return suggestions.length > 0 ? suggestions : [{ item: 'Cucumber salad bowl', impact: '+fiber with low calories' }]
  }

  if (type === 'bulking') {
    const suggestions: ComboSuggestion[] = []
    if (per100g.calories < 300) suggestions.push({ item: '1 banana + peanut butter', impact: '+180 kcal' })
    if (per100g.protein < 16) suggestions.push({ item: '100g paneer/chicken', impact: '+18g to +31g protein' })
    if (per100g.carbs < 35) suggestions.push({ item: '1 roti or extra rice', impact: '+15g to +28g carbs' })
    return suggestions.length > 0 ? suggestions : [{ item: 'One extra serving', impact: '+20-30% calories' }]
  }

  return [
    { item: '2 boiled eggs', impact: '+12g protein' },
    { item: '100g paneer', impact: '+18g protein' },
    { item: '1 roti', impact: '+15g carbs' },
  ]
}

export function analyzeMeal(meal: SavedMeal): MealAnalysis {
  const per100g = buildPer100g(meal)
  const type = classifyMeal(per100g)
  const badge = badgeFromType(type)
  const suggestion = buildSuggestions(type, per100g)
  const hour = new Date(meal.timestamp).getHours()
  const mealTime = getMealTimeFromHour(hour)
  const timeSuggestions = getTimeSuggestions(hour)
  const comboSuggestions = buildComboSuggestions(type, per100g)

  return {
    type,
    badge,
    suggestion,
    per100g,
    mealTime,
    calorieRecommendation: calorieRecommendation(type),
    timeSuggestions,
    comboSuggestions,
  }
}
