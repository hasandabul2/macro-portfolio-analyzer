import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const RADIAN = Math.PI / 180;

function renderCustomLabel({ cx, cy, midAngle, innerRadius, outerRadius, percentage }) {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={700}
    >
      {percentage}%
    </text>
  );
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="custom-tooltip">
      <p className="text-sm font-semibold text-white mb-1">{d.name}</p>
      <p className="text-xs text-slate-400">
        {d.ticker} · ${d.value.toLocaleString()}
      </p>
      <p className="text-xs font-semibold text-slate-300 mt-1">Portföyün %{d.percentage}'si</p>
    </div>
  );
}

function CustomLegend({ payload }) {
  return (
    <div className="flex flex-col gap-3 mt-2">
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: entry.color }}
            />
            <span className="text-sm text-slate-300 font-medium">{entry.value}</span>
          </div>
          <span className="text-sm text-slate-400 font-semibold">
            {entry.payload.percentage}%
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AllocationChart({ data }) {
  return (
    <div className="glass-card p-6 fade-in-up">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-white">Varlık Dağılımı</h2>
        <p className="text-xs text-slate-400 mt-1">
          Modern Portföy Teorisi'ne dayalı portföy çeşitlendirmesi
        </p>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-6">
        {/* Pie */}
        <div className="w-full lg:w-1/2 h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={110}
                paddingAngle={4}
                dataKey="value"
                labelLine={false}
                label={renderCustomLabel}
                stroke="rgba(15,23,42,0.8)"
                strokeWidth={2}
              >
                {data.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend / Breakdown */}
        <div className="w-full lg:w-1/2 space-y-3">
          {data.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 border border-slate-700/30 hover:border-slate-600/40 transition-all"
            >
              <div className="flex items-center gap-3">
                <span
                  className="w-3 h-3 rounded-full ring-2 ring-offset-2 ring-offset-slate-900"
                  style={{ background: item.color, ringColor: item.color }}
                />
                <div>
                  <p className="text-sm font-semibold text-slate-200">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.ticker}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-white">${item.value.toLocaleString()}</p>
                <p className="text-xs text-slate-400">{item.percentage}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
