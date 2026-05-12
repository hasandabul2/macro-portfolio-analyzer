import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  Zap,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  Info,
  Download
} from 'lucide-react';
import { domToPng } from 'modern-screenshot';
import { generateReport } from './utils/reportGenerator';

import StatCard from './components/StatCard';
import MacroChart from './components/MacroChart';
import AllocationChart from './components/AllocationChart';
import RiskInsight from './components/RiskInsight';
import PortfolioSettings from './components/PortfolioSettings';
import RebalanceActionPlan from './components/RebalanceActionPlan';
import EconomicStressTest from './components/EconomicStressTest';

import {
  PORTFOLIO_HOLDINGS,
  MACRO_DATA_BASELINE,
  getAllocationData,
} from './data/mockData';

function App() {
  const [isRateHike, setIsRateHike] = useState(false);
  const [apiData, setApiData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [usingMockData, setUsingMockData] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Single ref for the entire dashboard content area
  const dashboardRef = useRef(null);

  // Dynamic share counts — user can adjust these
  const [shares, setShares] = useState({
    aaplShares: 50,
    gldShares: 20,
    tltShares: 30,
  });

  const handleShareChange = useCallback((key, value) => {
    setShares(prev => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    fetch('/api/macro-data')
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { throw new Error(err.error || 'Failed to fetch data'); });
        }
        return res.json();
      })
      .then(data => {
        if (data.length < 2) {
          throw new Error('Insufficient data');
        }
        setApiData(data);
        setIsLoading(false);
      })
      .catch(() => {
        // Fallback to mock data so the dashboard always works
        setApiData(MACRO_DATA_BASELINE);
        setUsingMockData(true);
        setIsLoading(false);
      });
  }, []);

  const toggleRateHike = useCallback(() => {
    setIsRateHike((prev) => !prev);
  }, []);

  // Recalculate portfolio values based on dynamic share counts
  const macroData = useMemo(() => {
    const recalculated = apiData.map(d => {
      // Use raw prices if available, else keep original portfolioValue
      const hasRawPrices = d.aaplPrice !== undefined;
      const portfolioValue = hasRawPrices
        ? Math.round(
            (d.aaplPrice * shares.aaplShares) +
            (d.gldPrice * shares.gldShares) +
            (d.tltPrice * shares.tltShares)
          )
        : d.portfolioValue;

      return { ...d, portfolioValue };
    });

    if (isRateHike) {
      return recalculated.map(d => ({
        ...d,
        portfolioValue: Math.round(d.portfolioValue * 0.95),
        interestRate: parseFloat((d.interestRate + 0.8).toFixed(1))
      }));
    }

    return recalculated;
  }, [apiData, shares, isRateHike]);

  // Build dynamic holdings for AllocationChart based on user's share counts + latest prices
  const allocationData = useMemo(() => {
    const latest = apiData[apiData.length - 1];
    if (!latest || latest.aaplPrice === undefined) {
      // Fallback: use mock holdings with user share counts
      const dynamicHoldings = PORTFOLIO_HOLDINGS.map(h => {
        const shareKey = h.ticker === 'AAPL' ? 'aaplShares' : h.ticker === 'GLD' ? 'gldShares' : 'tltShares';
        return { ...h, shares: shares[shareKey] };
      });
      return getAllocationData(dynamicHoldings);
    }

    const holdings = [
      { ticker: 'AAPL', category: 'Teknoloji Hisseleri', shares: shares.aaplShares, price: latest.aaplPrice, color: '#3b82f6' },
      { ticker: 'GLD', category: 'Emtia', shares: shares.gldShares, price: latest.gldPrice, color: '#f59e0b' },
      { ticker: 'TLT', category: 'Tahviller', shares: shares.tltShares, price: latest.tltPrice, color: '#10b981' },
    ];
    return getAllocationData(holdings);
  }, [apiData, shares]);

  // Latest prices for the PortfolioSettings panel
  const latestPrices = useMemo(() => {
    const latest = apiData[apiData.length - 1];
    if (!latest) return null;
    return {
      aaplPrice: latest.aaplPrice || 0,
      gldPrice: latest.gldPrice || 0,
      tltPrice: latest.tltPrice || 0,
    };
  }, [apiData]);

  // ===== PDF Download Handler =====
  const downloadPDF = useCallback(async () => {
    if (!dashboardRef.current) return;
    setIsGeneratingPDF(true);

    // Small delay to let the loading state render
    await new Promise(resolve => setTimeout(resolve, 200));

    try {
      // Optionally capture the dashboard as an appendix image
      let chartImageDataUrl = null;
      try {
        chartImageDataUrl = await domToPng(dashboardRef.current, {
          scale: 1.5,
          backgroundColor: '#0f172a',
          quality: 0.9,
        });
      } catch {
        // Chart capture is optional — continue without it
        console.warn('Dashboard snapshot skipped');
      }

      // Generate the professional structured PDF report
      const latestD = macroData[macroData.length - 1];
      const prevD = macroData.length >= 2 ? macroData[macroData.length - 2] : null;

      await generateReport({
        latestData: latestD,
        prevData: prevD,
        allocationData,
        macroData,
        shares,
        isRateHike,
        chartImageDataUrl,
      });
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('PDF could not be generated: ' + err.message);
    } finally {
      setIsGeneratingPDF(false);
    }
  }, [macroData, allocationData, shares, isRateHike]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-4">
        <RefreshCw className="w-10 h-10 animate-spin text-blue-500" />
        <p className="text-sm font-medium animate-pulse">GERÇEK ZAMANLI VERİLER GETİRİLİYOR...</p>
        <p className="text-xs text-slate-500">Alpha Vantage & FRED API</p>
      </div>
    );
  }

  const latestData = macroData[macroData.length - 1];
  const prevData = macroData[macroData.length - 2];

  // Calculate changes
  const valueChange = (
    ((latestData.portfolioValue - prevData.portfolioValue) / prevData.portfolioValue) *
    100
  ).toFixed(1);

  const inflationChange = (latestData.inflation - prevData.inflation).toFixed(1);
  const rateChange = (latestData.interestRate - prevData.interestRate).toFixed(1);

  return (
    <div className="min-h-screen px-4 sm:px-6 lg:px-8 py-8 max-w-[1440px] mx-auto">
      {/* ===== Header ===== */}
      <header className="mb-8 fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
              <Activity className="w-6 h-6 text-blue-400" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                Makroekonomik Portföy Analizörü
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">
                Modern Portföy Teorisi · Gerçek Zamanlı Makro Korelasyon Motoru
              </p>
            </div>
          </div>

          {/* Right side: Live badge + simulation controls + PDF download */}
          <div className="flex items-center gap-3">
            <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border ${
              usingMockData 
                ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' 
                : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${usingMockData ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
              {usingMockData ? 'Demo Verisi' : 'Canlı API Verisi'}
            </span>

            {isRateHike && (
              <button onClick={toggleRateHike} className="btn-reset flex items-center gap-2 text-sm">
                <RotateCcw className="w-4 h-4" />
                Sıfırla
              </button>
            )}

            <button
              onClick={toggleRateHike}
              className={`btn-simulate flex items-center gap-2 text-sm ${isRateHike ? 'active' : ''}`}
            >
              <Zap className="w-4 h-4" />
              {isRateHike ? 'Faiz Artışı Aktif' : 'Faiz Artışını Simüle Et'}
            </button>

            <button
              onClick={downloadPDF}
              disabled={isGeneratingPDF}
              className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-violet-500/20 hover:shadow-violet-500/30"
            >
              {isGeneratingPDF ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  PDF Oluşturuluyor...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Rapor İndir
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ===== Mock Data Banner ===== */}
      {usingMockData && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 fade-in-up">
          <Info className="w-5 h-5 shrink-0" />
          <p className="text-sm">
            <span className="font-semibold">API limiti aşıldı.</span>{' '}
            Gösterge verisi (mock data) kullanılıyor. Canlı veri için daha sonra tekrar deneyin.
          </p>
          <button 
            onClick={() => window.location.reload()} 
            className="ml-auto text-xs px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 rounded-lg transition-colors whitespace-nowrap"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* ===== Dashboard content for PDF capture ===== */}
      <div ref={dashboardRef}>
      {/* ===== Portfolio Settings + Stat Cards ===== */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-5 mb-8">
        {/* Portfolio Settings Panel */}
        <div className="lg:col-span-1">
          <PortfolioSettings
            shares={shares}
            onShareChange={handleShareChange}
            latestPrices={latestPrices}
          />
        </div>

        {/* Stat Cards */}
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StatCard
            title="Toplam Portföy Değeri"
            value={latestData.portfolioValue.toLocaleString()}
            unit="$"
            change={parseFloat(valueChange)}
            changeLabel={`Kapanışlara Göre Hesaplanan: $${latestData.portfolioValue.toLocaleString()}`}
            type="blue"
            icon="dollar"
          />
          <StatCard
            title="Mevcut Enflasyon Oranı"
            value={latestData.inflation}
            unit="%"
            change={parseFloat(inflationChange)}
            changeLabel="Aydan aya değişim"
            type="amber"
            icon="inflation"
          />
          <StatCard
            title="Faiz Oranı (Fed)"
            value={latestData.interestRate}
            unit="%"
            change={parseFloat(rateChange)}
            changeLabel="Federal Rezerv gösterge faiz oranı"
            type="emerald"
            icon="interest"
          />
        </div>
      </section>

      {/* ===== Macro Chart (Core Feature) ===== */}
      <section className="mb-8">
        <MacroChart data={macroData} isRateHike={isRateHike} />
      </section>

      {/* ===== Bottom: Allocation + Risk ===== */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AllocationChart data={allocationData} />
        <RiskInsight isRateHike={isRateHike} allocationData={allocationData} latestData={latestData} />
      </section>

      {/* ===== Smart Rebalancing + Stress Test ===== */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
        <RebalanceActionPlan latestPrices={latestPrices} shares={shares} />
        <EconomicStressTest latestPrices={latestPrices} shares={shares} />
      </section>
      </div> {/* End dashboardRef */}

      {/* ===== Footer ===== */}
      <footer className="mt-10 pt-6 border-t border-slate-800/50 text-center">
        <p className="text-xs text-slate-600">
          Makroekonomik Portföy Analizörü · React, Recharts & Modern Portföy Teorisi ile oluşturulmuştur
        </p>
        <p className="text-xs text-slate-700 mt-1">
          Veriler Alpha Vantage ve FRED API'leri kullanılarak gerçek zamanlı getirilmektedir. Finansal tavsiye değildir.
        </p>
      </footer>
    </div>
  );
}

export default App;
