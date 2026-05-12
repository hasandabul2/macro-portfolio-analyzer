import { useMemo } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Brain,
  ChevronRight,
  TrendingDown,
  BarChart3,
  CheckCircle,
  ShieldCheck,
  PieChart,
  Cpu,
  Activity,
} from 'lucide-react';

import { predictRisk } from '../utils/mlRiskModel';

// ─────────────────────────────────────────────────────
// Pure logic function — easy to test & debug
// ─────────────────────────────────────────────────────
function generateDynamicAdvices({
  aaplPercent,
  gldPercent,
  tltPercent,
  currentInflation,
  fedRate,
  isRateHike,
}) {
  const advices = [];

  // ── Rate-hike simulation warnings (highest priority) ──
  if (isRateHike) {
    advices.push({
      severity: 'kritik',
      icon: ShieldAlert,
      title: 'Faiz Artışı Stres Testi Aktif',
      text: 'Simüle edilmiş +50-80 baz puanlık faiz artışı, portföyde belirgin düşüş gösteriyor. Tahvil ağırlıklı portföyler özellikle savunmasızdır. Kısa vadeli tahvilleri veya değişken faizli enstrümanları düşünün.',
    });
    advices.push({
      severity: 'uyarı',
      icon: TrendingDown,
      title: 'Teknoloji Sektörü Baskısı',
      text: 'Artan faizler, gelecekteki nakit akışlarının ıskonto oranını artırır ve AAPL gibi yüksek büyüme potansiyeline sahip teknoloji hisselerini orantısız şekilde etkiler.',
    });
  }

  // ── Rule 1: Technology Overexposure ──
  if (aaplPercent > 50) {
    advices.push({
      severity: 'uyarı',
      icon: AlertTriangle,
      title: 'Yüksek Teknoloji Yoğunlaşması',
      text: `Portföyünüzün %${aaplPercent.toFixed(1)}'i Teknoloji Hisselerinde (AAPL) yoğunlaşmış durumda. Tek bir sektöre %50'nin üzerinde maruz kalma, sektörel düzeltmelerde ciddi kayıp riski oluşturur. Diğer varlık sınıflarına dağıtım yapmayı düşünün.`,
    });
  }

  // ── Rule 2: Inflation Hedge ──
  if (currentInflation > 3.0 && gldPercent < 25) {
    advices.push({
      severity: 'bilgi',
      icon: BarChart3,
      title: 'Enflasyon Koruması Yetersiz',
      text: `Mevcut enflasyon oranı %${currentInflation} ile yüksek seyrediyor ancak altın (GLD) tahsisatınız yalnızca %${gldPercent.toFixed(1)}. Satın alma gücü kaybına karşı koruma sağlamak için GLD ağırlığını artırmayı düşünün.`,
    });
  }

  // ── Rule 3: Bond Opportunity ──
  if (fedRate > 3.5 && tltPercent < 20) {
    advices.push({
      severity: 'bilgi',
      icon: ShieldCheck,
      title: 'Tahvil Fırsatı',
      text: `Fed faiz oranı %${fedRate} ile yüksek seviyelerde. Tahvil (TLT) tahsisatınız %${tltPercent.toFixed(1)} ile düşük kalıyor. Yüksek faiz oranları, sabit getirili yatırımları cazip kılmaktadır — düzenli gelir için TLT ağırlığını artırmayı değerlendirin.`,
    });
  }

  // ── Rule 4: Balanced Portfolio ──
  const target = { AAPL: 40, GLD: 30, TLT: 30 };
  const isBalanced =
    Math.abs(aaplPercent - target.AAPL) <= 5 &&
    Math.abs(gldPercent - target.GLD) <= 5 &&
    Math.abs(tltPercent - target.TLT) <= 5;

  if (isBalanced) {
    advices.push({
      severity: 'başarılı',
      icon: CheckCircle,
      title: 'Dengeli Portföy',
      text: 'Portföyünüz Modern Portföy Teorisi\'ne göre iyi dengelenmiş durumda. Tüm varlık sınıfları hedef 40/30/30 dağılımının ±5% aralığında bulunuyor. Mevcut tahsisatınızı korumaya devam edin.',
    });
  }

  // ── Rule 5: Low Diversification ──
  const lowAssets = [];
  if (aaplPercent < 10) lowAssets.push(`AAPL (%${aaplPercent.toFixed(1)})`);
  if (gldPercent < 10) lowAssets.push(`GLD (%${gldPercent.toFixed(1)})`);
  if (tltPercent < 10) lowAssets.push(`TLT (%${tltPercent.toFixed(1)})`);

  if (lowAssets.length > 0) {
    advices.push({
      severity: 'uyarı',
      icon: PieChart,
      title: 'Düşük Çeşitlendirme Uyarısı',
      text: `Şu varlık sınıfları portföyün %10'unun altında kalmıştır: ${lowAssets.join(', ')}. Düşük çeşitlendirme, piyasa dalgalanmalarına karşı savunmasızlığı artırır.`,
    });
  }

  // If there are absolutely no insights, provide a neutral status
  if (advices.length === 0) {
    advices.push({
      severity: 'bilgi',
      icon: BarChart3,
      title: 'Portföy Stabil',
      text: 'Şu anki portföy yapınız belirgin bir risk sinyali üretmiyor. Makroekonomik koşulları düzenli olarak takip etmeye devam edin.',
    });
  }

  return advices;
}

// ─────────────────────────────────────────────────────
// ML Risk Prediction Badge Colors
// ─────────────────────────────────────────────────────
const ML_COLORS = {
  emerald: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    text: 'text-emerald-400',
    glow: 'shadow-emerald-500/10',
    bar: 'bg-emerald-500',
    barTrack: 'bg-emerald-500/15',
  },
  amber: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    text: 'text-amber-400',
    glow: 'shadow-amber-500/10',
    bar: 'bg-amber-500',
    barTrack: 'bg-amber-500/15',
  },
  rose: {
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/25',
    text: 'text-rose-400',
    glow: 'shadow-rose-500/10',
    bar: 'bg-rose-500',
    barTrack: 'bg-rose-500/15',
  },
};

// ─────────────────────────────────────────────────────
// UI Component
// ─────────────────────────────────────────────────────
export default function RiskInsight({ isRateHike, allocationData, latestData }) {
  // Extract percentages from the live allocation data
  const { aaplPercent, gldPercent, tltPercent } = useMemo(() => {
    let aapl = 0, gld = 0, tlt = 0;
    if (allocationData && allocationData.length > 0) {
      for (const item of allocationData) {
        if (item.ticker === 'AAPL') aapl = parseFloat(item.percentage) || 0;
        if (item.ticker === 'GLD') gld = parseFloat(item.percentage) || 0;
        if (item.ticker === 'TLT') tlt = parseFloat(item.percentage) || 0;
      }
    }
    return { aaplPercent: aapl, gldPercent: gld, tltPercent: tlt };
  }, [allocationData]);

  const currentInflation = latestData?.inflation ?? 0;
  const fedRate = latestData?.interestRate ?? 0;

  // ── ML Prediction ──
  const mlResult = useMemo(() => {
    return predictRisk(currentInflation, fedRate, aaplPercent);
  }, [currentInflation, fedRate, aaplPercent]);

  // ── Rule-based Insights ──
  const insights = useMemo(() => {
    return generateDynamicAdvices({
      aaplPercent,
      gldPercent,
      tltPercent,
      currentInflation,
      fedRate,
      isRateHike,
    });
  }, [aaplPercent, gldPercent, tltPercent, currentInflation, fedRate, isRateHike]);

  const severityStyles = {
    kritik: {
      bg: 'bg-rose-500/8',
      border: 'border-rose-500/20',
      icon: 'text-rose-400',
      badge: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
    },
    uyarı: {
      bg: 'bg-amber-500/8',
      border: 'border-amber-500/20',
      icon: 'text-amber-400',
      badge: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    },
    bilgi: {
      bg: 'bg-blue-500/8',
      border: 'border-blue-500/20',
      icon: 'text-blue-400',
      badge: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    },
    başarılı: {
      bg: 'bg-emerald-500/8',
      border: 'border-emerald-500/20',
      icon: 'text-emerald-400',
      badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    },
  };

  const mlColor = ML_COLORS[mlResult.color] || ML_COLORS.amber;

  return (
    <div className="risk-panel p-6 fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2.5 rounded-xl bg-violet-500/10">
          <Brain className="w-5 h-5 text-violet-400" strokeWidth={2} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Yapay Zeka Risk Analizleri</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            KNN Makine Ogrenimi + Kural Tabanli Analiz
          </p>
        </div>
      </div>

      {/* ══════ ML Prediction Card ══════ */}
      <div className={`relative overflow-hidden rounded-2xl ${mlColor.bg} border ${mlColor.border} p-5 mb-5 shadow-lg ${mlColor.glow}`}>
        {/* Decorative gradient */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-white/[0.03] to-transparent rounded-bl-full" />

        <div className="relative">
          {/* ML badge */}
          <div className="flex items-center gap-2 mb-3">
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${mlColor.bg} border ${mlColor.border}`}>
              <Cpu className={`w-3.5 h-3.5 ${mlColor.text}`} />
              <span className={`text-[10px] font-bold uppercase tracking-widest ${mlColor.text}`}>
                ML Tahmin
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium">K-Nearest Neighbors (k=5)</span>
          </div>

          {/* Main prediction */}
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">{mlResult.emoji}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xl font-extrabold ${mlColor.text}`}>
                  {mlResult.adviceTitle}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs text-slate-400">Guven Skoru:</span>
                <div className="flex items-center gap-2">
                  <div className={`w-24 h-1.5 rounded-full ${mlColor.barTrack}`}>
                    <div
                      className={`h-full rounded-full ${mlColor.bar} transition-all duration-700`}
                      style={{ width: `${mlResult.confidence}%` }}
                    />
                  </div>
                  <span className={`text-xs font-bold ${mlColor.text}`}>{mlResult.confidence}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Model inputs */}
          <div className="flex gap-3 mb-3">
            {[
              { label: 'Enflasyon', value: `%${currentInflation}` },
              { label: 'Faiz', value: `%${fedRate}` },
              { label: 'Tek. Agrl.', value: `%${aaplPercent.toFixed(0)}` },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/50 border border-slate-700/30">
                <Activity className="w-3 h-3 text-slate-500" />
                <span className="text-[10px] text-slate-500">{item.label}</span>
                <span className="text-[11px] font-semibold text-slate-300">{item.value}</span>
              </div>
            ))}
          </div>

          {/* Advice */}
          <p className="text-xs text-slate-400 leading-relaxed">
            {mlResult.advice}
          </p>
        </div>
      </div>

      {/* ══════ Rule-Based Insights ══════ */}
      <div className="space-y-3">
        {insights.map((insight, i) => {
          const style = severityStyles[insight.severity] || severityStyles.bilgi;
          const Icon = insight.icon;
          return (
            <div
              key={i}
              className={`p-4 rounded-xl ${style.bg} border ${style.border} transition-all hover:scale-[1.01]`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 ${style.icon}`}>
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm font-semibold text-white">{insight.title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${style.badge}`}
                    >
                      {insight.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{insight.text}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recommendation footer */}
      <div className="mt-5 pt-4 border-t border-slate-700/30">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ChevronRight className="w-3 h-3" />
          <span className="font-medium">
            Oneri: Makroekonomik duyarliligi azaltmak icin 40/30/30 (Teknoloji/Emtia/Tahvil) dagilimiyla yeniden dengeleyin.
          </span>
        </div>
      </div>
    </div>
  );
}
