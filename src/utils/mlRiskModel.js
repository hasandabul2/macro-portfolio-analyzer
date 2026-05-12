// ─────────────────────────────────────────────────────
// ML Risk Model — K-Nearest Neighbors Classifier
// Lightweight, zero-dependency ML risk prediction
// ─────────────────────────────────────────────────────

// ── Training Dataset ──
// Each sample: [inflationRate, interestRate, techStockAllocation%] → riskLabel
const TRAINING_DATA = [
  // LOW RISK scenarios — balanced allocation, stable macro
  { input: [2.0, 2.0, 30], label: 'Low Risk' },
  { input: [1.5, 1.5, 25], label: 'Low Risk' },
  { input: [2.5, 2.5, 35], label: 'Low Risk' },
  { input: [1.8, 3.0, 20], label: 'Low Risk' },
  { input: [2.2, 2.8, 30], label: 'Low Risk' },

  // MEDIUM RISK scenarios — some imbalance
  { input: [3.5, 3.0, 45], label: 'Medium Risk' },
  { input: [3.0, 4.0, 40], label: 'Medium Risk' },
  { input: [4.0, 3.5, 35], label: 'Medium Risk' },
  { input: [2.8, 4.5, 50], label: 'Medium Risk' },
  { input: [3.2, 3.8, 42], label: 'Medium Risk' },

  // HIGH RISK scenarios — extreme macro + concentration
  { input: [5.0, 5.0, 70], label: 'High Risk' },
  { input: [6.0, 4.5, 60], label: 'High Risk' },
  { input: [4.5, 5.5, 65], label: 'High Risk' },
  { input: [7.0, 5.0, 55], label: 'High Risk' },
  { input: [5.5, 4.0, 75], label: 'High Risk' },
];

// ── Feature Normalization ──
// Normalize inputs to [0, 1] range for distance calculation
const FEATURE_RANGES = {
  inflation:  { min: 0, max: 10 },   // 0% – 10%
  interest:   { min: 0, max: 8 },    // 0% – 8%
  techAlloc:  { min: 0, max: 100 },  // 0% – 100%
};

function normalize(input) {
  return [
    (input[0] - FEATURE_RANGES.inflation.min) / (FEATURE_RANGES.inflation.max - FEATURE_RANGES.inflation.min),
    (input[1] - FEATURE_RANGES.interest.min) / (FEATURE_RANGES.interest.max - FEATURE_RANGES.interest.min),
    (input[2] - FEATURE_RANGES.techAlloc.min) / (FEATURE_RANGES.techAlloc.max - FEATURE_RANGES.techAlloc.min),
  ];
}

// ── Euclidean Distance ──
function euclideanDistance(a, b) {
  return Math.sqrt(
    a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0)
  );
}

// ── KNN Classifier ──
// k = number of nearest neighbors to consider
function knnClassify(input, k = 3) {
  const normalizedInput = normalize(input);

  // Calculate distances to all training samples
  const distances = TRAINING_DATA.map(sample => ({
    label: sample.label,
    distance: euclideanDistance(normalizedInput, normalize(sample.input)),
  }));

  // Sort by distance (ascending)
  distances.sort((a, b) => a.distance - b.distance);

  // Take the k nearest neighbors
  const kNearest = distances.slice(0, k);

  // Weighted voting — closer neighbors have more influence
  const votes = {};
  kNearest.forEach(neighbor => {
    const weight = 1 / (neighbor.distance + 0.0001); // avoid division by zero
    votes[neighbor.label] = (votes[neighbor.label] || 0) + weight;
  });

  // Find the label with the highest weighted vote
  let bestLabel = 'Medium Risk';
  let bestScore = -1;
  for (const [label, score] of Object.entries(votes)) {
    if (score > bestScore) {
      bestScore = score;
      bestLabel = label;
    }
  }

  // Calculate confidence as the proportion of the winning vote
  const totalWeight = Object.values(votes).reduce((s, v) => s + v, 0);
  const confidence = Math.round((bestScore / totalWeight) * 100);

  return {
    label: bestLabel,
    confidence,
    neighbors: kNearest,
  };
}

// ── Risk Level Metadata ──
const RISK_METADATA = {
  'Low Risk': {
    emoji: '🟢',
    color: 'emerald',
    adviceTR: 'Portfoyunuz makroekonomik kosullara gore dusuk risk altinda. Mevcut dagilimi koruyun ve periyodik yeniden dengeleme yapmayi ihmal etmeyin.',
    adviceTitle: 'Dusuk Risk',
    pdfLabel: 'LOW RISK',
    pdfAdvice: 'Your portfolio is under low risk given current macroeconomic conditions. Maintain your current allocation and do not neglect periodic rebalancing.',
  },
  'Medium Risk': {
    emoji: '🟡',
    color: 'amber',
    adviceTR: 'Orta duzeyde risk tespit edildi. Enflasyon ve faiz oranlari portfoyunuzu baski altina alabilir. Altin (GLD) oranini artirarak enflasyon korunmasi saglamayi dusunun.',
    adviceTitle: 'Orta Risk',
    pdfLabel: 'MEDIUM RISK',
    pdfAdvice: 'Moderate risk detected. Inflation and interest rates may put pressure on your portfolio. Consider increasing your gold (GLD) allocation to hedge against inflation erosion.',
  },
  'High Risk': {
    emoji: '🔴',
    color: 'rose',
    adviceTR: 'Yuksek risk! Makroekonomik gostergeler ve portfoy yogunlasmaniz tehlikeli seviyelerde. Acil olarak cesitlendirme yapin — teknoloji agirligini azaltip tahvil ve emtia payna artirin.',
    adviceTitle: 'Yuksek Risk',
    pdfLabel: 'HIGH RISK',
    pdfAdvice: 'High risk! Macroeconomic indicators and your portfolio concentration are at dangerous levels. Urgently diversify — reduce tech stock weight and increase bond and commodity allocation.',
  },
};

// ── Public API ──
export function predictRisk(inflationRate, interestRate, techAllocationPercent) {
  const result = knnClassify([inflationRate, interestRate, techAllocationPercent], 5);
  const meta = RISK_METADATA[result.label] || RISK_METADATA['Medium Risk'];

  return {
    level: result.label,
    confidence: result.confidence,
    emoji: meta.emoji,
    color: meta.color,
    advice: meta.adviceTR,
    adviceTitle: meta.adviceTitle,
    pdfLabel: meta.pdfLabel,
    pdfAdvice: meta.pdfAdvice,
  };
}

export { TRAINING_DATA, RISK_METADATA };
