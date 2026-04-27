import { useEffect, useMemo, useState } from "react"

import { AlertTriangle, Flame, Sparkles } from 'lucide-react'
import { useMealPlanner } from '../context/MealPlannerContext'
import type { SavedMeal } from '../context/MealPlannerContext'
import { useUserData } from '../hooks/useUserData'
import {
  buildMealBreakdown,
  buildWeeklyTrend,
  calculateStreak,
  getInsights,
  resolveBurnedCalories,
} from '../lib/calorieIntelligence'

export default function Calories() {
  const { getMealTarget, getMeals } = useMealPlanner()
  const { nutritionData, hasStagePrepData } = useUserData()
  const [burnedCalories, setBurnedCalories] = useState(0)

  const mealTargets = useMemo(
    () => ({
      morning: getMealTarget('morning'),
      afternoon: getMealTarget('afternoon'),
      evening: getMealTarget('evening'),
      night: getMealTarget('night'),
    }),
    [getMealTarget],
  )

  // Prefer local planner data for real-time UI updates; fallback to DB for older synced history.
  const meals = useMemo(() => (getMeals() ?? []) as SavedMeal[], [getMeals])

  const hasTrackedMeals = meals.length > 0

  const dailyGoal = nutritionData.dailyGoal
  const consumedCalories = nutritionData.consumedCalories
  const proteinIntake = nutritionData.protein
  const remaining = nutritionData.remainingCalories

  const proteinTarget = useMemo(() => Math.round((dailyGoal * 0.3) / 4), [dailyGoal])

  const consumedPercent = dailyGoal > 0 ? Math.min((consumedCalories / dailyGoal) * 100, 100) : 0

  const mealBreakdown = useMemo(
    () => (hasTrackedMeals ? buildMealBreakdown(meals, mealTargets) : []),
    [meals, mealTargets, hasTrackedMeals],
  )

  const nightMeal = mealBreakdown.find((meal) => meal.meal === 'night')

  const insights = useMemo(
    () =>
      hasTrackedMeals
        ? getInsights({
            nightCalories: nightMeal?.calories ?? 0,
            nightTarget: nightMeal?.target ?? mealTargets.night,
            totalCalories: consumedCalories,
            dailyGoal,
            proteinIntake,
            proteinTarget,
          })
        : [],
    [hasTrackedMeals, nightMeal, mealTargets.night, consumedCalories, dailyGoal, proteinIntake, proteinTarget],
  )

  const weeklyTrend = useMemo(
    () => (hasTrackedMeals ? buildWeeklyTrend(meals, dailyGoal) : []),
    [meals, dailyGoal, hasTrackedMeals],
  )

  const weeklyAverage = useMemo(() => {
    if (weeklyTrend.length === 0) return 0
    const total = weeklyTrend.reduce((sum, point) => sum + point.intake, 0)
    return Math.round(total / weeklyTrend.length)
  }, [weeklyTrend])

  const weeklyDelta = weeklyAverage - dailyGoal

  const streak = useMemo(() => (hasTrackedMeals ? calculateStreak(meals, dailyGoal) : 0), [meals, dailyGoal, hasTrackedMeals])

  const trendMax = useMemo(() => {
    const maximum = Math.max(...weeklyTrend.map((point) => point.intake), dailyGoal, 1)
    return maximum
  }, [weeklyTrend, dailyGoal])

  const trendPolyline = useMemo(() => {
    if (weeklyTrend.length === 0) return ''

    return weeklyTrend
      .map((point, index) => {
        const x = (index / Math.max(weeklyTrend.length - 1, 1)) * 100
        const y = 100 - (point.intake / trendMax) * 100
        return `${x},${Math.max(0, Math.min(100, y))}`
      })
      .join(' ')
  }, [weeklyTrend, trendMax])

  useEffect(() => {
    const syncFromStorage = () => {
      setBurnedCalories(resolveBurnedCalories(localStorage))
    }

    syncFromStorage()
    window.addEventListener('storage', syncFromStorage)

    return () => {
      window.removeEventListener('storage', syncFromStorage)
    }
  }, [])

  useEffect(() => {
    setBurnedCalories(resolveBurnedCalories(localStorage))
  }, [meals.length])

  return (
    <section className="space-y-6">
      <article className="glass-card space-y-5 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-500">
              <Flame size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Calorie Intelligence</h2>
              <p className="text-xs text-gray-300">Goal vs consumed with meal-level analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-600">
              <Flame size={12} /> {streak} Day Streak
            </span>
            {remaining < 0 && (
              <span className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-600">
                <AlertTriangle size={12} /> Overeating Warning
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Daily Goal</p>
            <p className="text-xl font-bold text-white">{nutritionData.dailyGoal} kcal</p>
          </div>
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Consumed</p>
            <p className="text-xl font-bold text-primary">{nutritionData.consumedCalories} kcal</p>
          </div>
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Remaining</p>
            <p className={`text-xl font-bold ${remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {nutritionData.remainingCalories} kcal
            </p>
            {burnedCalories > 0 && <p className="mt-1 text-xs text-emerald-500">+{burnedCalories} kcal earned from workout</p>}
          </div>
        </div>

        {!hasStagePrepData ? (
          <p className="text-xs text-gray-300">
            Fill Stage Prep to unlock personalized daily calorie goal.
          </p>
        ) : null}

        <div className="space-y-3">
          <div className="relative h-3 w-full overflow-hidden rounded-full bg-[#1f2937]">
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-orange-500 to-red-500"
              style={{ width: `${consumedPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-300">{Math.round(consumedPercent)}% of daily target consumed</p>
        </div>
      </article>

      <article className="glass-card p-6">
        <h3 className="text-base font-bold text-white">Meal-wise Breakdown</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {mealBreakdown.map((stats) => (
            <div key={stats.meal} className="rounded-2xl bg-[#111827] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-300">{stats.meal}</p>
              <p className="mt-1 text-lg font-bold text-white">{stats.calories} kcal</p>
              <p className="text-xs text-gray-300">Target: {stats.target} kcal</p>
              <p className="text-xs text-gray-300">Status: {stats.status}</p>
              <p className="text-xs text-gray-300">{Math.round(stats.percentage)}% of total</p>
            </div>
          ))}
        </div>
      </article>

      <article className="glass-card rounded-3xl bg-[#111827] p-6 text-white">
        <div className="mb-3 flex items-center gap-2 text-emerald-600 text-emerald-300">
          <Sparkles size={16} />
          <p className="text-xs font-semibold uppercase">AI Optimization Tips</p>
        </div>
        <ul className="space-y-2 text-sm text-gray-300">
          {insights.map((insight) => (
            <li key={insight}>{insight}</li>
          ))}
        </ul>
      </article>

      <article className="glass-card p-6">
        <h3 className="text-base font-bold text-white">Weekly Trends</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">7-Day Average</p>
            <p className="text-xl font-bold text-white">{weeklyAverage} kcal</p>
          </div>
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Current Goal</p>
            <p className="text-xl font-bold text-primary">{nutritionData.dailyGoal} kcal</p>
          </div>
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Goal Difference</p>
            <p className={`text-xl font-bold ${weeklyDelta <= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {weeklyDelta > 0 ? '+' : ''}
              {weeklyDelta} kcal
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-[#111827] p-4">
          <svg viewBox="0 0 100 100" className="h-24 w-full" preserveAspectRatio="none" role="img" aria-label="Weekly calorie intake trend">
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={trendPolyline}
            />
          </svg>
          <div className="mt-2 flex items-center justify-between text-[10px] uppercase text-gray-300">
            {weeklyTrend.map((point) => (
              <span key={point.key}>{point.label}</span>
            ))}
          </div>
        </div>
      </article>
    </section>
  )
}