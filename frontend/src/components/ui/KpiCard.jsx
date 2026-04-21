export default function KpiCard({ title, value, subtitle, icon: Icon, color = '#4f8ef7', trend }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#8b92a5' }}>{title}</p>
        {Icon && (
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
            <Icon size={16} style={{ color }} />
          </div>
        )}
      </div>
      <p className="text-2xl font-bold mb-1" style={{ color: '#e8eaf0' }}>{value}</p>
      {subtitle && <p className="text-xs" style={{ color: '#8b92a5' }}>{subtitle}</p>}
      {trend !== undefined && (
        <p className="text-xs mt-1" style={{ color: trend >= 0 ? '#e05a5a' : '#4caf7d' }}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)}% vs last month
        </p>
      )}
    </div>
  )
}
