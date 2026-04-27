type HydrationUserInputs = {
  weightKg: number | null
  activityLevel: 'low' | 'moderate' | 'high'
  temperatureC: number
}

type HydrationInsightInput = {
  value: number
  goal: number
  streak: number
  dailySlots: number[]
}

type HydrationTrendGraphProps = {
  dayData: number[]
  weekData: number[]
}

export function getOptionalUserHydrationInputs(): HydrationUserInputs {
  return {
    weightKg: null,
    activityLevel: 'moderate',
    temperatureC: 30,
  }
}

export function calculateSuggestedHydrationGoal(baseGoal: number, inputs: HydrationUserInputs): number {
  const weightBonus = inputs.weightKg ? Math.max(0, (inputs.weightKg - 60) * 0.01) : 0
  const activityBonus = inputs.activityLevel === 'high' ? 0.45 : inputs.activityLevel === 'moderate' ? 0.2 : 0
  const temperatureBonus = Math.max(0, (inputs.temperatureC - 28) * 0.03)
  return Number((baseGoal + weightBonus + activityBonus + temperatureBonus).toFixed(1))
}

export function calculateHydrationScore(value: number, goal: number, streak: number): number {
  const goalRatio = Math.min(value / Math.max(goal, 0.1), 1)
  const streakBoost = Math.min(streak, 14) / 14
  const score = goalRatio * 80 + streakBoost * 20
  return Math.round(Math.max(0, Math.min(100, score)))
}

export function generateHydrationInsights(input: HydrationInsightInput): string[] {
  const insights: string[] = []

  if (input.value < input.goal) {
    insights.push(`You are ${Number((input.goal - input.value).toFixed(1))}L short of your goal. Add one extra refill today.`)
  } else {
    insights.push('Great consistency. You are meeting your hydration target today.')
  }

  if (input.streak >= 7) {
    insights.push(`Strong ${input.streak}-day streak. Keep this rhythm for better recovery.`)
  }

  if (input.dailySlots.length > 0) {
    const lastSlot = input.dailySlots[input.dailySlots.length - 1]
    if (lastSlot < 0.4) {
      insights.push('Evening intake is low. Add 300-400ml in your final slot.')
    }
  }

  return insights
}

export function HydrationTrendGraph({ dayData, weekData }: HydrationTrendGraphProps) {
  const maxDay = Math.max(...dayData, 0.1)
  const maxWeek = Math.max(...weekData, 0.1)

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-xl bg-[#1f2937] p-3">
        <p className="text-xs text-gray-300">Daily Trend</p>
        <div className="mt-2 flex h-20 items-end gap-1.5">
          {dayData.map((value, index) => (
            <div
              key={`day-${index}`}
              className="flex-1 rounded-t bg-sky-500/70"
              style={{ height: `${Math.max((value / maxDay) * 100, 10)}%` }}
              title={`${value}L`}
            />
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-[#1f2937] p-3">
        <p className="text-xs text-gray-300">Weekly Trend</p>
        <div className="mt-2 flex h-20 items-end gap-1.5">
          {weekData.map((value, index) => (
            <div
              key={`week-${index}`}
              className="flex-1 rounded-t bg-cyan-400/70"
              style={{ height: `${Math.max((value / maxWeek) * 100, 10)}%` }}
              title={`${value}L`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
