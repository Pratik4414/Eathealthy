type EmptyStateProps = {
  title: string
  description: string
  hint?: string
  align?: 'left' | 'center'
}

export default function EmptyState({ title, description, hint, align = 'left' }: EmptyStateProps) {
  const isCenter = align === 'center'

  return (
    <div className={isCenter ? 'text-center' : ''}>
      <p className="text-sm font-semibold text-gray-300">{title}</p>
      <p className="mt-1 text-xs text-gray-300">{description}</p>
      {hint ? <p className="mt-2 text-xs text-indigo-600/90">{hint}</p> : null}
    </div>
  )
}
