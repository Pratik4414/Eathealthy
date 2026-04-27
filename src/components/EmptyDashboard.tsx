type EmptyDashboardProps = {
  headline: string
  subtext: string
  coachLine?: string
}

export default function EmptyDashboard({ headline, subtext, coachLine }: EmptyDashboardProps) {
  return (
    <article className="space-y-1">
      <p className="text-lg font-bold text-white">{headline}</p>
      <p className="mt-1 text-sm text-gray-300">{subtext}</p>
      {coachLine ? <p className="mt-3 text-xs font-medium text-indigo-600">{coachLine}</p> : null}
    </article>
  )
}
