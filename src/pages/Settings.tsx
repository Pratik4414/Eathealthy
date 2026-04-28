import { Bell, Goal, Palette, SlidersHorizontal, UserCircle2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isStagePrepDataValid } from '../lib/stagePrepValidation'

export default function Settings() {
  const { user, stagePrepData } = useAuth()
  const [isDarkMode, setIsDarkMode] = useState(false)

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'))
  }, [])

  const toggleTheme = () => {
    const next = !isDarkMode
    setIsDarkMode(next)

    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
  }

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <article className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2 text-primary">
          <UserCircle2 size={18} />
          <h2 className="text-lg font-bold text-white">Profile</h2>
        </div>
        <div className="grid gap-3">
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Name</p>
            <p className="text-sm font-semibold text-gray-300">{user?.displayName ?? 'EatHealthy Athlete'}</p>
          </div>
          <div className="rounded-2xl bg-[#111827] p-4">
            <p className="text-xs text-gray-300">Email</p>
            <p className="text-sm font-semibold text-gray-300">{user?.email ?? 'Not available'}</p>
          </div>
        </div>
      </article>

      {isStagePrepDataValid(stagePrepData) ? (
        <article className="glass-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-emerald-500">
            <Goal size={18} />
            <h2 className="text-lg font-bold text-white">Goals</h2>
          </div>
          <div className="space-y-3 text-sm text-gray-300">
            <p className="rounded-2xl bg-[#111827] p-4">Primary Goal: Stage-ready conditioning in 12 weeks</p>
            <p className="rounded-2xl bg-[#111827] p-4">Daily Calorie Target: 2800 kcal</p>
          </div>
        </article>
      ) : (
        <article className="glass-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-gray-400">
            <Goal size={18} />
            <h2 className="text-lg font-bold text-gray-400">Goals</h2>
          </div>
          <div className="space-y-3 text-sm text-gray-400">
            <p className="rounded-2xl bg-[#111827] p-4 italic">Complete Stage Prep to set personalized goals</p>
          </div>
        </article>
      )}

      <article className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2 text-orange-500">
          <SlidersHorizontal size={18} />
          <h2 className="text-lg font-bold text-white">Preferences</h2>
        </div>
        <div className="space-y-3 text-sm text-gray-300">
          <p className="rounded-2xl bg-[#111827] p-4">Diet Preference: Mixed (Veg + Non-Veg)</p>
          <p className="rounded-2xl bg-[#111827] p-4">Budget Mode: Enabled</p>
          <p className="rounded-2xl bg-[#111827] p-4">Units: Metric</p>
        </div>
      </article>

      <article className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2 text-sky-500">
          <Bell size={18} />
          <h2 className="text-lg font-bold text-white">Notifications</h2>
        </div>
        <div className="space-y-3 text-sm text-gray-300">
          <p className="rounded-2xl bg-[#111827] p-4">Meal reminders: On</p>
          <p className="rounded-2xl bg-[#111827] p-4">Weekly progress digest: On</p>
        </div>
      </article>

      <article className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2 text-primary">
          <Palette size={18} />
          <h2 className="text-lg font-bold text-white">Appearance</h2>
        </div>
        <div className="rounded-2xl bg-[#111827] p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-gray-300">Theme</p>
              <p className="mt-1 text-sm font-semibold text-gray-300">
                {isDarkMode ? 'Dark Mode' : 'Light Mode (default)'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`relative h-7 w-12 rounded-full transition-colors duration-300 ${
                isDarkMode ? 'bg-primary' : 'bg-gray-200'
              }`}
              aria-label="Toggle theme"
              aria-pressed={isDarkMode}
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-[#111827] shadow-soft transition-transform duration-300 ${
                  isDarkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-3 text-xs text-gray-300">
            <span className={!isDarkMode ? 'font-semibold text-gray-300' : ''}>Light Mode</span>
            <span className={isDarkMode ? 'font-semibold text-gray-300' : ''}>Dark Mode</span>
          </div>
        </div>
      </article>
    </section>
  )
}
