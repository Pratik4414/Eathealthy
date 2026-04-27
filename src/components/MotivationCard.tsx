type MotivationCardProps = {
  message: string
  subtext: string
  hint?: string
  align?: 'left' | 'center'
}

export default function MotivationCard({ message, subtext, hint, align = 'left' }: MotivationCardProps) {
  const rootClass = align === 'center' ? 'text-center' : ''

  return (
    <div className={rootClass}>
      <p className="text-sm font-semibold text-gray-300">{message}</p>
      <p className="mt-1 text-xs text-gray-300">{subtext}</p>
      {hint ? <p className="mt-2 text-xs text-indigo-600/90">{hint}</p> : null}
    </div>
  )
}
