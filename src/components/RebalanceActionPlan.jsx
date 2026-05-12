import { Target, ArrowRight } from 'lucide-react';

function calculateRebalance(currentValues) {
  const total = (currentValues.AAPL || 0) + (currentValues.GLD || 0) + (currentValues.TLT || 0);
  if (total === 0) return [];

  const targetPercents = { AAPL: 0.40, GLD: 0.30, TLT: 0.30 };
  const actionPlan = [];

  for (const asset in targetPercents) {
    const currentValue = currentValues[asset] || 0;
    const targetValue = total * targetPercents[asset];
    const difference = targetValue - currentValue;
    
    // Threshold to avoid tiny fractional adjustments
    if (Math.abs(difference) < 1) {
      actionPlan.push({ asset, action: 'HOLD', amount: 0, targetValue });
    } else {
      actionPlan.push({
        asset,
        action: difference > 0 ? 'BUY' : 'SELL',
        amount: Math.abs(difference),
        targetValue
      });
    }
  }

  return actionPlan;
}

export default function RebalanceActionPlan({ latestPrices, shares }) {
  if (!latestPrices) return null;

  const currentValues = {
    AAPL: (shares.aaplShares || 0) * (latestPrices.aaplPrice || 0),
    GLD: (shares.gldShares || 0) * (latestPrices.gldPrice || 0),
    TLT: (shares.tltShares || 0) * (latestPrices.tltPrice || 0),
  };

  const actions = calculateRebalance(currentValues);

  return (
    <div className="glass-card p-5 fade-in-up">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="p-2 rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
          <Target className="w-4 h-4 text-blue-400" strokeWidth={2} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Akıllı Yeniden Dengeleme (40/30/30)</h3>
          <p className="text-[11px] text-slate-500">Hedef dağılıma ulaşmak için yapılması gerekenler</p>
        </div>
      </div>

      <div className="space-y-3">
        {actions.map((item) => (
          <div key={item.asset} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/50 border border-slate-800">
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold ${
                item.action === 'BUY' ? 'text-emerald-400' : 
                item.action === 'SELL' ? 'text-rose-400' : 'text-slate-400'
              }`}>
                {item.action}
              </span>
              <span className="text-sm font-medium text-white">{item.asset}</span>
            </div>
            
            {item.action !== 'HOLD' ? (
              <div className="flex items-center gap-2 text-sm font-mono">
                <span className="text-slate-400">${currentValues[item.asset].toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                <ArrowRight className="w-3 h-3 text-slate-500" />
                <span className="text-white">${item.targetValue.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                <span className={`ml-2 px-2 py-0.5 rounded-md text-[10px] ${
                  item.action === 'BUY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  {item.action === 'BUY' ? '+' : '-'}${item.amount.toLocaleString(undefined, {maximumFractionDigits: 0})}
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-500">Hedefte</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
