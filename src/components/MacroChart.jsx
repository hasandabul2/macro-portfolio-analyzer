import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
  ReferenceLine,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <p className="text-sm font-semibold text-white mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 mb-1 last:mb-0">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: entry.color }}
          />
          <span className="text-xs text-slate-400">{entry.name}:</span>
          <span className="text-xs font-semibold text-slate-200">
            {entry.name === 'Portföy Değeri' ? `$${entry.value.toLocaleString()}` : `${entry.value}%`}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function MacroChart({ data, isRateHike }) {
  return (
    <div className="glass-card p-6 fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Portföy ve Enflasyon Korelasyonu</h2>
          <p className="text-xs text-slate-400 mt-1">
            Portföy değeri ve enflasyon oranı arasındaki ters ilişkiyi gösteren çift eksenli görünüm
          </p>
        </div>
        {isRateHike && (
          <span className="inline-flex items-center text-xs font-semibold text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-2 animate-pulse" />
            Faiz Artışı Simüle Edildi
          </span>
        )}
      </div>

      {/* Chart */}
      <div className="w-full h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="inflationGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.06)"
              vertical={false}
            />

            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b', fontWeight: 500 }}
              dy={8}
            />

            {/* Left Y-axis: Portfolio Value */}
            <YAxis
              yAxisId="left"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`}
              domain={['dataMin - 500', 'dataMax + 500']}
              width={60}
            />

            {/* Right Y-axis: Inflation Rate */}
            <YAxis
              yAxisId="right"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickFormatter={(v) => `${v}%`}
              domain={[2.5, 4.5]}
              width={50}
            />

            <Tooltip content={<CustomTooltip />} />

            <Legend
              verticalAlign="top"
              align="right"
              height={36}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, color: '#94a3b8' }}
            />

            {/* Area fill + Line for Portfolio */}
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="portfolioValue"
              name="Portföy Değeri"
              stroke="transparent"
              fill="url(#portfolioGrad)"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="portfolioValue"
              name="Portföy Değeri"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ r: 5, fill: '#0f172a', stroke: '#3b82f6', strokeWidth: 2 }}
              activeDot={{ r: 7, fill: '#3b82f6', stroke: '#0f172a', strokeWidth: 3 }}
            />

            {/* Area fill + Line for Inflation */}
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="inflation"
              name="Enflasyon Oranı"
              stroke="transparent"
              fill="url(#inflationGrad)"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="inflation"
              name="Enflasyon Oranı"
              stroke="#f43f5e"
              strokeWidth={3}
              strokeDasharray="6 3"
              dot={{ r: 5, fill: '#0f172a', stroke: '#f43f5e', strokeWidth: 2 }}
              activeDot={{ r: 7, fill: '#f43f5e', stroke: '#0f172a', strokeWidth: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend Annotation */}
      <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-slate-700/40">
        <div className="flex items-center gap-2">
          <span className="w-8 h-0.5 bg-blue-500 rounded-full" />
          <span className="text-xs text-slate-400">Portföy Değeri (Sol Eksen)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-8 h-0.5 border-t-2 border-dashed border-rose-500" />
          <span className="text-xs text-slate-400">Enflasyon Oranı (Sağ Eksen)</span>
        </div>
      </div>
    </div>
  );
}
