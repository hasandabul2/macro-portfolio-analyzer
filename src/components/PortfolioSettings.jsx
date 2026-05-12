import { Briefcase, TrendingUp } from 'lucide-react';

const ASSET_CONFIG = [
  {
    key: 'aaplShares',
    ticker: 'AAPL',
    name: 'Apple Inc.',
    category: 'Teknoloji Hisseleri',
    gradient: 'from-blue-500 to-cyan-400',
    border: 'border-blue-500/20',
    iconBg: 'bg-blue-500/10 text-blue-400',
    inputRing: 'focus:ring-blue-500/40 focus:border-blue-500/50',
    dot: 'bg-blue-400',
  },
  {
    key: 'gldShares',
    ticker: 'GLD',
    name: 'Altın Fonu (ETF)',
    category: 'Emtia',
    gradient: 'from-amber-500 to-orange-400',
    border: 'border-amber-500/20',
    iconBg: 'bg-amber-500/10 text-amber-400',
    inputRing: 'focus:ring-amber-500/40 focus:border-amber-500/50',
    dot: 'bg-amber-400',
  },
  {
    key: 'tltShares',
    ticker: 'TLT',
    name: 'Hazine Tahvilleri',
    category: 'Tahviller',
    gradient: 'from-emerald-500 to-teal-400',
    border: 'border-emerald-500/20',
    iconBg: 'bg-emerald-500/10 text-emerald-400',
    inputRing: 'focus:ring-emerald-500/40 focus:border-emerald-500/50',
    dot: 'bg-emerald-400',
  },
];

export default function PortfolioSettings({ shares, onShareChange, latestPrices }) {
  return (
    <div className="glass-card p-5 fade-in-up portfolio-settings">
      {/* Header */}
      <div className="flex items-center gap-2.5 mb-4">
        <div className="p-2 rounded-lg bg-violet-500/10 ring-1 ring-violet-500/20">
          <Briefcase className="w-4 h-4 text-violet-400" strokeWidth={2} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Portföy Ayarları</h3>
          <p className="text-[11px] text-slate-500">Hisse miktarlarını değiştir</p>
        </div>
      </div>

      {/* Asset Inputs */}
      <div className="space-y-3">
        {ASSET_CONFIG.map((asset) => {
          const price = latestPrices?.[asset.key.replace('Shares', 'Price')] ?? 0;
          const shareCount = shares[asset.key] || 0;
          const assetValue = shareCount * price;

          return (
            <div
              key={asset.key}
              className={`relative rounded-xl border ${asset.border} bg-slate-900/50 p-3 transition-all duration-200 hover:bg-slate-900/80`}
            >
              <div className="flex items-center justify-between gap-3">
                {/* Left: Asset info */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2 h-2 rounded-full ${asset.dot} shrink-0`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{asset.ticker}</span>
                      <span className="text-[10px] text-slate-500 truncate">{asset.category}</span>
                    </div>
                    {price > 0 && (
                      <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <TrendingUp className="w-2.5 h-2.5" />
                        ${price.toFixed(2)} /hisse
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Input + Value */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="relative">
                    <input
                      id={`input-${asset.key}`}
                      type="number"
                      min="0"
                      max="99999"
                      value={shares[asset.key]}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value) || 0);
                        onShareChange(asset.key, val);
                      }}
                      className={`w-[72px] bg-slate-800/80 text-white text-sm font-semibold text-center 
                        py-1.5 px-2 rounded-lg border border-slate-700/50 
                        outline-none ring-0 transition-all duration-200
                        ${asset.inputRing}
                        placeholder:text-slate-600
                        [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                    />
                    <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 text-[9px] text-slate-600 whitespace-nowrap">
                      adet
                    </span>
                  </div>
                  {price > 0 && (
                    <span className="text-[11px] font-mono font-medium text-slate-400 min-w-[60px] text-right">
                      ${assetValue.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Total */}
      {latestPrices && (
        <div className="mt-5 pt-3 border-t border-slate-700/30">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Toplam Değer</span>
            <span className="text-sm font-bold text-white font-mono">
              ${(
                (shares.aaplShares * (latestPrices.aaplPrice || 0)) +
                (shares.gldShares * (latestPrices.gldPrice || 0)) +
                (shares.tltShares * (latestPrices.tltPrice || 0))
              ).toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
