// =====================================================
// Mock Portfolio & Macro-Economic Data
// =====================================================

export const PORTFOLIO_HOLDINGS = [
  {
    ticker: 'AAPL',
    name: 'Apple Inc.',
    shares: 50,
    price: 150,
    category: 'Teknoloji Hisseleri',
    color: '#3b82f6',
  },
  {
    ticker: 'GLD',
    name: 'Altın Fonu (ETF)',
    shares: 20,
    price: 180,
    category: 'Emtia',
    color: '#f59e0b',
  },
  {
    ticker: 'TLT',
    name: 'Hazine Tahvilleri',
    shares: 30,
    price: 100,
    category: 'Tahviller',
    color: '#10b981',
  },
];

export const MACRO_DATA_BASELINE = [
  { month: 'Oca', portfolioValue: 14000, aaplPrice: 150, gldPrice: 180, tltPrice: 100, inflation: 3.1, interestRate: 5.2 },
  { month: 'Şub', portfolioValue: 14200, aaplPrice: 155, gldPrice: 178, tltPrice: 98, inflation: 3.2, interestRate: 5.2 },
  { month: 'Mar', portfolioValue: 13800, aaplPrice: 148, gldPrice: 175, tltPrice: 97, inflation: 3.5, interestRate: 5.5 },
  { month: 'Nis', portfolioValue: 13500, aaplPrice: 142, gldPrice: 182, tltPrice: 95, inflation: 3.8, interestRate: 5.5 },
  { month: 'May', portfolioValue: 14100, aaplPrice: 152, gldPrice: 185, tltPrice: 102, inflation: 3.6, interestRate: 5.2 },
];

// Rate hike simulation: decrease portfolio values & bump interest rate
export const MACRO_DATA_RATE_HIKE = [
  { month: 'Oca', portfolioValue: 13650, inflation: 3.1, interestRate: 5.7 },
  { month: 'Şub', portfolioValue: 13400, inflation: 3.2, interestRate: 5.9 },
  { month: 'Mar', portfolioValue: 12900, inflation: 3.5, interestRate: 6.2 },
  { month: 'Nis', portfolioValue: 12500, inflation: 3.8, interestRate: 6.3 },
  { month: 'May', portfolioValue: 12800, inflation: 3.6, interestRate: 6.0 },
];

export const getTotalPortfolioValue = (holdings) =>
  holdings.reduce((sum, h) => sum + h.shares * h.price, 0);

export const getAllocationData = (holdings) => {
  const total = getTotalPortfolioValue(holdings);
  return holdings.map((h) => ({
    name: h.category,
    ticker: h.ticker,
    value: h.shares * h.price,
    percentage: ((h.shares * h.price) / total * 100).toFixed(1),
    color: h.color,
  }));
};
