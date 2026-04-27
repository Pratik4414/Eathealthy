import { Utensils } from 'lucide-react'
import { useMemo } from 'react'
import { useMeals } from '../hooks/useMeals'
import { analyzeMeal } from '../lib/mealAnalysis'

export default function Meals() {
  const { getMeals } = useMeals()
  const savedMeals = getMeals()

  const groupedSavedMeals = useMemo(() => {
    const groups = savedMeals.reduce<Record<string, typeof savedMeals>>((acc, meal) => {
      const mealDate = new Date(meal.timestamp)
      const isToday = new Date().toDateString() === mealDate.toDateString()
      const key = isToday ? 'Today' : mealDate.toLocaleDateString()

      if (!acc[key]) {
        acc[key] = []
      }
      acc[key].push(meal)
      return acc
    }, {})

    return Object.entries(groups)
  }, [savedMeals])

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <Utensils className="text-primary" /> Dynamic Meal Analysis
        </h2>
        <span className="rounded-full bg-green-100 text-green-700 bg-green-500/20 text-green-300 px-3 py-1 text-xs font-bold">
          {savedMeals.length} Meals Logged
        </span>
      </div>

      {savedMeals.length > 0 ? (
        <section className="glass-card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Added Meals</h3>
            <span className="text-xs text-gray-300">Real-time sync active</span>
          </div>

          <div className="space-y-3">
            {groupedSavedMeals.map(([groupLabel, items]) => (
              <div key={groupLabel} className="space-y-2">
                <p className="text-xs font-semibold text-gray-300">{groupLabel}</p>
                <div className="space-y-2">
                  {items.map((meal) => {
                    const analysis = analyzeMeal(meal)
                    const totalCalories = Math.round(meal.calories * meal.quantity)
                    const totalProtein = Math.round(meal.protein * meal.quantity)
                    const totalCarbs = Math.round(meal.carbs * meal.quantity)
                    const totalFats = Math.round(meal.fats * meal.quantity)

                    const badgeClass =
                      analysis.type === 'cutting'
                        ? 'bg-orange-100 text-orange-700 bg-orange-500/20 text-orange-300'
                        : analysis.type === 'bulking'
                          ? 'bg-green-100 text-green-700 bg-green-500/20 text-green-300'
                          : 'bg-[#1f2937] text-gray-300 bg-[#1f2937] text-gray-300'

                    return (
                      <article
                        key={meal.id}
                        className="rounded-xl bg-[#111827] border border-gray-700 shadow-sm p-3 text-xs text-gray-300"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-white">{meal.name}</p>
                            <p className="mt-0.5 text-[11px] text-gray-300">{analysis.mealTime}</p>
                          </div>
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                            {analysis.badge}
                          </span>
                        </div>

                        <p className="mt-2">Calories: {totalCalories} kcal</p>
                        <p className="text-[11px] text-gray-300">
                          Protein {totalProtein}g | Carbs {totalCarbs}g | Fats {totalFats}g
                        </p>

                        <div className="mt-2 rounded-lg bg-[#1f2937] border border-gray-700 px-2.5 py-2 text-[11px] text-gray-300">
                          <p className="font-semibold">This meal is good for: {analysis.badge}</p>
                          <p className="mt-1">{analysis.calorieRecommendation}</p>
                        </div>

                        <div className="mt-2 rounded-lg bg-[#1f2937] border border-gray-700 px-2.5 py-2 text-[11px] text-gray-300">
                          <p className="font-semibold">Per 100g:</p>
                          <p>
                            Calories: {analysis.per100g.calories} kcal | Protein: {analysis.per100g.protein}g | Carbs: {analysis.per100g.carbs}g | Fats: {analysis.per100g.fats}g
                          </p>
                        </div>

                        <div className="mt-2 space-y-1 text-[11px] text-gray-300">
                          {analysis.suggestion.map((tip) => (
                            <p key={tip}>{tip}</p>
                          ))}
                        </div>

                        <div className="mt-2 rounded-lg bg-[#1f2937] border border-gray-700 px-2.5 py-2 text-[11px] text-gray-300">
                          <p className="font-semibold">Time-based suggestions:</p>
                          <ul className="mt-1 space-y-0.5 pl-3">
                            {analysis.timeSuggestions.map((tip) => (
                              <li key={tip} className="list-disc">
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-2 rounded-lg bg-[#1f2937] border border-gray-700 px-2.5 py-2 text-[11px] text-gray-300">
                          <p className="font-semibold">To improve this meal, you can add:</p>
                          <ul className="mt-1 space-y-0.5 pl-3">
                            {analysis.comboSuggestions.map((combo) => (
                              <li key={`${combo.item}-${combo.impact}`} className="list-disc">
                                {combo.item} {'->'} {combo.impact}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="glass-card p-4 text-sm text-gray-300">
          Scan food and tap Add to Meal to build your dynamic meal analysis history.
        </section>
      )}
    </section>
  )
}