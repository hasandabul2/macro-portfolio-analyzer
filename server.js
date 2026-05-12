import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3005;

const ALPHA_VANTAGE_KEY = process.env.ALPHA_VANTAGE_KEY;
const FRED_API_KEY = process.env.FRED_API_KEY;

// =====================================================
// In-memory cache (30 min TTL) — avoids burning API calls on page refreshes
// =====================================================
let cache = { data: null, timestamp: 0 };
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

// Month formatting helper (e.g., "2024-04" -> "Nis")
const monthMapping = {
  '01': 'Oca', '02': 'Şub', '03': 'Mar', '04': 'Nis',
  '05': 'May', '06': 'Haz', '07': 'Tem', '08': 'Ağu',
  '09': 'Eyl', '10': 'Eki', '11': 'Kas', '12': 'Ara'
};

// Helper: delay between API calls to respect Alpha Vantage's 5 calls/min limit
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

app.get('/api/macro-data', async (req, res) => {
  try {
    // Return cached data if still fresh
    if (cache.data && (Date.now() - cache.timestamp) < CACHE_TTL) {
      console.log('Serving cached data (age: ' + Math.round((Date.now() - cache.timestamp) / 1000) + 's)');
      return res.json(cache.data);
    }

    console.log('Fetching fresh data from APIs...');

    // 1. Fetch Alpha Vantage Data SEQUENTIALLY with delays (free tier = 5 calls/min)
    const symbols = ['AAPL', 'GLD', 'TLT'];
    const avResults = [];
    
    for (let i = 0; i < symbols.length; i++) {
      console.log(`  Fetching ${symbols[i]}...`);
      const response = await axios.get(
        `https://www.alphavantage.co/query?function=TIME_SERIES_MONTHLY&symbol=${symbols[i]}&apikey=${ALPHA_VANTAGE_KEY}`
      );
      avResults.push(response);
      
      // Wait 15 seconds between calls to stay well under 5/min limit
      if (i < symbols.length - 1) {
        console.log('  Waiting 15s before next call (rate limit protection)...');
        await delay(15000);
      }
    }

    // 2. Fetch FRED Data (no strict rate limit, can be parallel)
    console.log('  Fetching FRED data...');
    const fredResults = await Promise.all([
      axios.get(`https://api.stlouisfed.org/fred/series/observations?series_id=CPIAUCSL&api_key=${FRED_API_KEY}&file_type=json`),
      axios.get(`https://api.stlouisfed.org/fred/series/observations?series_id=FEDFUNDS&api_key=${FRED_API_KEY}&file_type=json`)
    ]);

    const aaplData = avResults[0].data['Monthly Time Series'];
    const gldData = avResults[1].data['Monthly Time Series'];
    const tltData = avResults[2].data['Monthly Time Series'];

    // Check for API limits/errors from Alpha Vantage
    if (!aaplData || !gldData || !tltData) {
      // Log the actual response for debugging
      for (let i = 0; i < avResults.length; i++) {
        const d = avResults[i].data;
        if (d['Information'] || d['Note'] || d['Error Message']) {
          console.error(`  ${symbols[i]} error:`, d['Information'] || d['Note'] || d['Error Message']);
        }
      }
      if (avResults.some(r => r.data['Information'] || r.data['Note'])) {
        return res.status(429).json({ error: 'Alpha Vantage API rate limit exceeded. Please try again in a few minutes.' });
      }
      return res.status(500).json({ error: 'Failed to fetch stock data from Alpha Vantage.' });
    }

    const cpiData = fredResults[0].data.observations;
    const fedFundsData = fredResults[1].data.observations;

    // Helper to get YYYY-MM key from FRED's YYYY-MM-DD
    const getFredKey = (dateStr) => dateStr.substring(0, 7);

    // Filter out invalid FRED values ("." means missing)
    const validCpi = cpiData.filter(d => d.value !== '.').reduce((acc, curr) => {
      acc[getFredKey(curr.date)] = parseFloat(curr.value);
      return acc;
    }, {});

    const validFed = fedFundsData.filter(d => d.value !== '.').reduce((acc, curr) => {
      acc[getFredKey(curr.date)] = parseFloat(curr.value);
      return acc;
    }, {});

    // Convert Alpha Vantage data into consolidated monthly records
    const monthsAvailable = Object.keys(aaplData).sort((a, b) => new Date(b) - new Date(a));
    
    // We want the last 6 months where we have ALL data (Alpha Vantage + FRED)
    const consolidatedData = [];
    
    for (let dateKey of monthsAvailable) {
      const yyyyMm = dateKey.substring(0, 7); // e.g., "2024-01"
      
      const aaplPrice = parseFloat(aaplData[dateKey]['4. close']);
      const gldPrice = parseFloat(gldData[dateKey] ? gldData[dateKey]['4. close'] : 0);
      const tltPrice = parseFloat(tltData[dateKey] ? tltData[dateKey]['4. close'] : 0);

      // Check if we also have FRED data for this month
      const cpi = validCpi[yyyyMm];
      const fedFund = validFed[yyyyMm];

      // If we have all pieces, add it
      if (aaplPrice && gldPrice && tltPrice && cpi && fedFund) {
        // Calculate portfolio value: (AAPL * 50) + (GLD * 20) + (TLT * 30)
        const portfolioValue = Math.round((aaplPrice * 50) + (gldPrice * 20) + (tltPrice * 30));
        
        // Calculate inflation: YoY % change in CPI
        const [yyyy, mm] = yyyyMm.split('-');
        const lastYearYyyyMm = `${parseInt(yyyy) - 1}-${mm}`;
        const lastYearCpi = validCpi[lastYearYyyyMm];
        
        let inflationRate = 0;
        if (lastYearCpi) {
          inflationRate = ((cpi - lastYearCpi) / lastYearCpi) * 100;
        }

        consolidatedData.push({
          yyyyMm,
          month: monthMapping[mm] || mm,
          portfolioValue,
          // Raw per-asset prices so frontend can recalculate with custom share counts
          aaplPrice: parseFloat(aaplPrice.toFixed(2)),
          gldPrice: parseFloat(gldPrice.toFixed(2)),
          tltPrice: parseFloat(tltPrice.toFixed(2)),
          inflation: parseFloat(inflationRate.toFixed(1)),
          interestRate: parseFloat(fedFund.toFixed(1))
        });
      }

      if (consolidatedData.length === 6) {
        break; // Stop after collecting 6 valid months
      }
    }

    // Since we collected from newest to oldest, reverse for chronological order
    consolidatedData.reverse();

    if (consolidatedData.length === 0) {
      return res.status(500).json({ error: 'Could not align the datasets between Alpha Vantage and FRED.' });
    }

    // Store in cache
    cache = { data: consolidatedData, timestamp: Date.now() };
    console.log(`Successfully fetched and cached ${consolidatedData.length} months of data.`);

    res.json(consolidatedData);
  } catch (error) {
    console.error('Proxy Error:', error.response ? error.response.data : error.message);
    res.status(500).json({ error: 'Failed to fetch or process macro data.' });
  }
});

// =====================================================
// Serve Production Frontend
// =====================================================
// Serve the static files from the React app's dist folder
app.use(express.static(path.join(__dirname, 'dist')));

// For any route that doesn't match the API, send back the React index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend Proxy Server running on http://localhost:${PORT}`);
  console.log(`Alpha Vantage Key: ${ALPHA_VANTAGE_KEY ? '✓ loaded' : '✗ MISSING'}`);
  console.log(`FRED API Key: ${FRED_API_KEY ? '✓ loaded' : '✗ MISSING'}`);
});
