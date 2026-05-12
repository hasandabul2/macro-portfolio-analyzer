import { useState } from 'react';
import { AlertTriangle, TrendingDown, RefreshCcw } from 'lucide-react';

function calculateStressTest(currentValues, scenario) {
  const total = (currentValues.AAPL || 0) + (currentValues.GLD || 0) + (currentValues.TLT || 0);
  if (total === 0) return { newTotal: 0, changePercent: 0 };

  const multipliers = {
    '2008_CRISIS': { AAPL: -0.45, GLD: 0.15, TLT: 0.10 }, // 2008: Stocks crash, gold up, bonds up
    'COVID_CRASH': { AAPL: -0.30, GLD: -0.05, TLT: 0.15 }, // Covid: Fast crash, gold liquidity drop, bonds spike
    'INFLATION_SURGE': { AAPL: -0.15, GLD: 0.25, TLT: -0.20 } // Inflation: Stocks hit, gold shines, bonds suffer
  };

  const scenarioMults = multipliers[scenario];
  if (!scenarioMults) return { newTotal: total, changePercent: 0 };

  const newValues = {
    AAPL: currentValues.AAPL * (1 + scenarioMults.AAPL),
    GLD: currentValues.GLD * (1 + scenarioMults.GLD),
    TLT: currentValues.TLT * (1 + scenarioMults.TLT),
  };

  const newTotal = newValues.AAPL + newValues.GLD + newValues.TLT;
  const changePercent = ((newTotal - total) / total) * 100;

  return { newTotal, changePercent };
}

export default function EconomicStressTest({ latestPrices, shares }) {
  const [activeScenario, setActiveScenario] = useState(null);

  const currentValues = {
    AAPL: (shares.aaplShares || 0) * (latestPrices?.aaplPrice || 0),
    GLD: (shares.gldShares || 0) * (latestPrices?.gldPrice || 0),
    TLT: (shares.tltShares || 0) * (latestPrices?.tltPrice || 0),
  };
  
  let result = null;
  if (activeScenario) {
    result = calculateStressTest(currentValues, activeScenario);
  }

  return (
    <div className="glass-card p-5 fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-rose-500/10 ring-1 ring-rose-500/20">
            <AlertTriangle className="w-4 h-4 text-rose-400" strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Ekonomik Stres Testi</h3>
            <p className="text-[11px] text-slate-500">What-if Senaryoları</p>
          </div>
        </div>
        
        {activeScenario && (
          <button 
            onClick={() => setActiveScenario(null)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            title="Sıfırla"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
        <button
          onClick={() => setActiveScenario('2008_CRISIS')}
          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all duration-200 ${
            activeScenario === '2008_CRISIS' 
              ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
              : 'bg-slate-900/50 text-slate-300 border-slate-800 hover:bg-slate-800'
          }`}
        >
          2008 Finansal Krizi
        </button>
        <button
          onClick={() => setActiveScenario('COVID_CRASH')}
          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all duration-200 ${
            activeScenario === 'COVID_CRASH' 
              ? 'bg-orange-500/20 text-orange-400 border-orange-500/30' 
              : 'bg-slate-900/50 text-slate-300 border-slate-800 hover:bg-slate-800'
          }`}
        >
          COVID-19 Çöküşü
        </button>
        <button
          onClick={() => setActiveScenario('INFLATION_SURGE')}
          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all duration-200 ${
            activeScenario === 'INFLATION_SURGE' 
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' 
              : 'bg-slate-900/50 text-slate-300 border-slate-800 hover:bg-slate-800'
          }`}
        >
          Yüksek Enflasyon
        </button>
      </div>

      {activeScenario && result && (
        <div className="mt-4 p-4 rounded-xl bg-slate-900 border border-slate-700">
          <p className="text-xs text-slate-400 mb-1">Tahmini Portföy Değeri</p>
          <div className="flex items-end gap-3">
            <span className="text-2xl font-bold font-mono text-white">
              ${result.newTotal.toLocaleString(undefined, {maximumFractionDigits: 0})}
            </span>
            <div className={`flex items-center gap-1 mb-1 text-sm font-medium ${
              result.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              <TrendingDown className={`w-4 h-4 ${result.changePercent >= 0 ? 'rotate-180' : ''}`} />
              {Math.abs(result.changePercent).toFixed(1)}%
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">
            *Mevcut varlık miktarlarına ve son fiyatlara göre simüle edilmiştir. Gerçek portföyünüz değişmez.
          </p>
        </div>
      )}
      
      {!activeScenario && (
        <div className="p-4 rounded-xl border border-dashed border-slate-700/50 flex items-center justify-center text-center">
          <span className="text-xs text-slate-500">Simülasyonu görmek için bir senaryo seçin</span>
        </div>
      )}
    </div>
  );
}
