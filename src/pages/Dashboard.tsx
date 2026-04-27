import {
  BrainCircuit,
  ScanLine,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react'
import { useEffect } from 'react'
import EmptyDashboard from '../components/EmptyDashboard'
import { useAuth } from '../context/AuthContext'
import { useMealPlanner } from '../context/MealPlannerContext'
import { useUserData } from '../hooks/useUserData'

type MacroCardProps = {
  label: string
  value: number | null
  target: number | null
  color: string
  hasData: boolean
}

const getGreeting = () => {
  const hour = new Date().getHours()

  if (hour >= 5 && hour < 12) {
    return {
      emoji: '🌅',
      text: 'Good Morning',
      subtext: 'Fuel smart. Recover harder. Perform better.',
    }
  } else if (hour >= 12 && hour < 17) {
    return {
      emoji: '☀',
      text: 'Good Afternoon',
      subtext: 'Stay consistent. Your goals are loading.',
    }
  } else if (hour >= 17 && hour < 21) {
    return {
      emoji: '🌇',
      text: 'Good Evening',
      subtext: 'Finish strong. Discipline wins.',
    }
  } else {
    return {
      emoji: '🌙',
      text: 'Rest & Recover',
      subtext: 'Muscles grow while you sleep.',
    }
  }
}

function CircularProgress({ percent, hasData }: { percent: number | null; hasData: boolean }) {
  const value = hasData && typeof percent === 'number' ? Math.max(0, Math.min(100, percent)) : 0
  const trackColor = hasData ? 'var(--accent)' : 'var(--border)'

  return (
    <div
      className="relative h-44 w-44 rounded-full p-3 shadow-soft transition-transform duration-300 hover:scale-[1.02]"
      style={{
        background: `conic-gradient(${trackColor} ${value}%, rgba(255,255,255,0.2) ${value}% 100%)`,
        opacity: hasData ? 1 : 0.9,
      }}
    >
      <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#111827] ">
        {hasData ? (
          <>
            <p className="text-3xl font-bold text-white">{Math.round(value)}%</p>
            <p className="text-xs font-medium text-gray-300">Goal Hit</p>
          </>
        ) : (
          <>
            <p className="text-base font-semibold text-gray-300">Your transformation starts today 🚀</p>
            <p className="text-xs font-medium text-gray-300">Track your first meal to unlock insights 🍽️</p>
          </>
        )}
      </div>
    </div>
  )
}

function MacroDonut({ label, value, target, color, hasData }: MacroCardProps) {
  const canRender = hasData && typeof value === 'number' && typeof target === 'number' && target > 0
  const percent = canRender ? Math.min((value / target) * 100, 100) : 0
  const ringPercent = canRender && percent > 0 ? Math.max(percent, 6) : 0

  return (
    <article className="glass-card space-y-3 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300">{label}</h3>
        {canRender ? <span className="text-xs font-semibold text-gray-300">{Math.round(percent)}%</span> : null}
      </div>
      <div
        className="mx-auto h-28 w-28 rounded-full p-2 transition-all duration-500"
        style={{
          background: canRender
            ? `conic-gradient(${color} ${ringPercent}%, rgba(203,213,225,0.9) ${ringPercent}% 100%)`
            : 'conic-gradient(rgba(148,163,184,0.45) 100%, rgba(226,232,240,0.7) 100%)',
          opacity: canRender ? 1 : 0.9,
          filter: canRender ? 'none' : 'saturate(0.8)',
        }}
      >
        <div className="flex h-full w-full items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white">
          {canRender ? `${value}g` : 'Start tracking 🍽️'}
        </div>
      </div>
      {canRender ? (
        <p className="text-center text-xs text-gray-300">
          {value}g / {target}g
        </p>
      ) : (
        <p className="text-center text-xs text-gray-300">Macros will appear after your first meal.</p>
      )}
    </article>
  )
}

export default function Dashboard() {
  const { userName } = useAuth()
  const { clearTodayMeals } = useMealPlanner()
  const {
    nutritionData,
    hasData,
    hasStagePrepData,
    stagePrepGoal,
    caloriePercent,
    hydrationGoalLiters,
    hydrationStreak,
    hydrationGoalLabel,
    hydrationMessage,
    protein,
    carbs,
    fats,
    proteinTarget,
    carbsTarget,
    fatsTarget,
    proteinPercent,
    recoveryScore,
    energyBalance,
    todaysMeals,
  } = useUserData()

  useEffect(() => {
    document.title = 'EatHealthy Dashboard'
  }, [])

  const greeting = getGreeting()

  const metrics = [
    {
      label: 'Protein Intake',
      value: hasStagePrepData ? `${protein}g` : null,
      percent: proteinPercent,
      emptyMessage: 'Start tracking your meals 🍽️',
      icon: Utensils,
      iconStyle: 'bg-indigo-100 text-indigo-500',
      fillStyle: 'from-indigo-400 to-blue-500',
    },
    {
      label: 'Energy Balance',
      value: hasStagePrepData ? `${energyBalance ?? 0}%` : null,
      percent: energyBalance,
      emptyMessage: 'Small steps daily = Big results',
      icon: Zap,
      iconStyle: 'bg-amber-100 text-amber-500',
      fillStyle: 'from-amber-400 to-orange-500',
    },
    {
      label: 'Recovery Score',
      value: hasStagePrepData ? `${recoveryScore ?? 0}%` : null,
      percent: recoveryScore,
      emptyMessage: 'AI Coach is ready when you are',
      icon: BrainCircuit,
      iconStyle: 'bg-emerald-100 text-emerald-500',
      fillStyle: 'from-emerald-400 to-teal-500',
    },
  ]

  return (
    <section className="space-y-8">
      <section className="glass-card relative overflow-hidden p-8 shadow-glass transition-all duration-500">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-white/20 to-emerald-100/20" />
        <div className={`relative z-10 grid gap-8 ${hasStagePrepData ? 'lg:grid-cols-[1.3fr,auto] lg:items-center' : ''}`}>
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {hasStagePrepData ? <span className="label-pill">Performance Overview</span> : null}
              <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                <Sparkles size={12} /> AI Active
              </span>
              {hasStagePrepData ? (
                <span className="flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 shadow-[0_0_14px_rgba(34,197,94,0.4)]">
                  <TrendingUp size={12} /> On Track
                </span>
              ) : null}
              <button
                type="button"
                className="button-ghost"
                onClick={clearTodayMeals}
                disabled={!hasData}
              >
                Clear All Foods
              </button>
            </div>

            <div>
              <h2 className="text-4xl font-bold text-white">
                {greeting.emoji} {greeting.text}, {userName}
              </h2>
              <p className="mt-1 text-sm text-gray-300">{greeting.subtext}</p>
            </div>

            {hasStagePrepData ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl lg:grid-cols-3">
                  <div className="rounded-2xl bg-[#111827] p-3 ">
                    <p className="text-xs text-gray-300">Today&apos;s Goal</p>
                    <p className="text-xl font-bold text-white">{nutritionData.dailyGoal} kcal</p>
                  </div>
                  <div className="rounded-2xl bg-[#111827] p-3 ">
                    <p className="text-xs text-gray-300">Consumed</p>
                    <p className="text-xl font-bold text-primary">{nutritionData.consumedCalories} kcal</p>
                  </div>
                  <div className="rounded-2xl bg-[#111827] p-3 ">
                    <p className="text-xs text-gray-300">Remaining</p>
                    <p className="text-xl font-bold text-emerald-600">{nutritionData.remainingCalories} kcal</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-2xl bg-[#1f2937] px-4 py-2 text-sm text-gray-300 border border-gray-700">
                  <span className="font-semibold">{hydrationStreak ?? 0} Day Streak</span>
                  <span className="text-xs text-gray-300">Goal: {stagePrepGoal}</span>
                  <span className="text-xs text-gray-300">
                    {hydrationGoalLabel}: {hydrationGoalLiters ?? 3}L
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-sm text-gray-300">
                <p>Fill Stage Prep to unlock personalized goals and tracking.</p>
                <p className="mt-1 text-xs text-gray-300">{hydrationMessage}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button className="button-primary shadow-lg shadow-primary/25" type="button">
                <ScanLine size={17} />
                Scan Meal
              </button>
              <button className="button-ghost" type="button">
                View Full Analysis
              </button>
            </div>
          </div>

          {hasStagePrepData ? (
            <div className="mx-auto">
              <CircularProgress hasData={hasStagePrepData} percent={caloriePercent} />
            </div>
          ) : null}
        </div>
      </section>

      {hasStagePrepData ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon
            return (
              <article
                key={metric.label}
                className="glass-card space-y-4 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.iconStyle}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-300">{metric.label}</p>
                  <p className="text-2xl font-bold text-white">{metric.value}</p>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1f2937]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${metric.fillStyle} transition-all duration-700`}
                    style={{ width: `${Math.min(metric.percent ?? 0, 100)}%` }}
                  />
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="glass-card p-6 text-sm text-gray-300">
          Food scan mode is active. Scan meals to build your nutrition history.
        </section>
      )}

      {hasStagePrepData ? (
        <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Macro Balance Today</h3>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">AI Monitored</span>
        </div>
        {hasStagePrepData ? (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { label: 'Protein', value: protein, target: proteinTarget, color: '#22c55e' },
                { label: 'Carbs', value: carbs, target: carbsTarget, color: '#eab308' },
                { label: 'Fats', value: fats, target: fatsTarget, color: '#f97316' },
              ].map((macro) => (
                <MacroDonut
                  key={macro.label}
                  label={macro.label}
                  value={macro.value}
                  target={macro.target}
                  color={macro.color}
                  hasData={hasStagePrepData}
                />
              ))}
            </div>
            <p className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-gray-300">
              AI Coach: Keep protein steady to support better recovery and body composition.
            </p>
          </>
        ) : (
          <div className="glass-card p-6">
            <EmptyDashboard
              headline="No meals logged yet 🍽️"
              subtext="Start tracking to see protein, carbs, and fats intelligence."
              coachLine="AI Coach: We will analyze your nutrition once you start tracking."
            />
          </div>
        )}
        </section>
      ) : null}

      <section className="glass-card p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Today&apos;s Meals</h3>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {todaysMeals.length} Logged
          </span>
        </div>
        {todaysMeals.length > 0 ? (
          <ul className="space-y-2">
            {todaysMeals.map((meal) => (
              <li key={meal.id} className="rounded-xl bg-[#111827] px-4 py-3 text-sm text-gray-300">
                <p className="font-semibold text-white">
                  {new Date(meal.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} - {meal.name}
                </p>
                <p className="text-xs text-gray-300">
                  {meal.calories} kcal, {meal.protein}g protein, {meal.carbs}g carbs, {meal.fats}g fats
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-300">No meals scanned today. Start with Food Scan to build meal history.</p>
        )}
      </section>

      {hasStagePrepData ? (
        <>
          <section className="glass-card p-5">
            <h3 className="mb-4 text-base font-bold text-white">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              {['Scan Food', 'Add Manual Meal', 'Update Weight'].map((action) => (
                <button
                  key={action}
                  type="button"
                  className="rounded-full border border-gray-700 bg-[#111827] px-4 py-2 text-sm font-medium text-gray-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
                >
                  {action}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-3xl bg-[#111827] px-6 py-4 text-white shadow-soft bg-[#111827] text-white">
            <p className="text-sm font-medium text-gray-300">Discipline beats motivation. Stay consistent.</p>
            <p className="mt-1 text-xs text-cyan-600 text-cyan-300">Great momentum. Keep scanning meals to sharpen your weekly trend.</p>
          </section>
        </>
      ) : null}
    </section>
  )
}
