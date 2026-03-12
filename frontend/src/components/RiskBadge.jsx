export default function RiskBadge({ level }) {
  const cls = level === 'Safe' ? 'risk-safe' : level === 'Medium Risk' ? 'risk-medium' : 'risk-high'
  const dot = level === 'Safe' ? 'bg-green-500' : level === 'Medium Risk' ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {level}
    </span>
  )
}
