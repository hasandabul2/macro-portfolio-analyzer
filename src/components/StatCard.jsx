import { DollarSign, TrendingUp, TrendingDown, Percent, Landmark } from 'lucide-react';

const iconMap = {
  dollar: DollarSign,
  inflation: TrendingUp,
  interest: Landmark,
};

export default function StatCard({ title, value, unit, change, changeLabel, type, icon }) {
  const Icon = iconMap[icon] || DollarSign;
  const isPositiveChange = change > 0;
  const colorClass = type || 'blue';

  const iconBg = {
    blue: 'bg-blue-500/10 text-blue-400',
    amber: 'bg-amber-500/10 text-amber-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
  };

  return (
    <div className={`glass-card stat-card ${colorClass} p-6 fade-in-up shimmer`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl ${iconBg[colorClass]}`}>
          <Icon className="w-5 h-5" strokeWidth={2} />
        </div>
        {change !== undefined && (
          <div
            className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
              isPositiveChange
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-rose-500/10 text-rose-400'
            }`}
          >
            {isPositiveChange ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {isPositiveChange ? '+' : ''}
            {change}%
          </div>
        )}
      </div>

      <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-1.5">{title}</p>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-white tracking-tight count-up">
          {unit === '$' && '$'}
          {value}
        </span>
        {unit === '%' && <span className="text-lg text-slate-400 font-medium">%</span>}
      </div>
      {changeLabel && (
        <p className="text-xs text-slate-500 mt-2 font-medium">{changeLabel}</p>
      )}
    </div>
  );
}
