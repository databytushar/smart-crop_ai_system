export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-forest-200 bg-forest-50/40 px-6 py-12">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-forest-200 text-forest-700 shadow-sm">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="font-display text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
