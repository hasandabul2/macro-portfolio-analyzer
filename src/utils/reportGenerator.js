// ─────────────────────────────────────────────────────
// Professional PDF Report Generator
// Macro-Economic Portfolio Risk Report
// ─────────────────────────────────────────────────────
import jsPDF from 'jspdf';
import { predictRisk } from './mlRiskModel';

// ── Color Palette (RGB) ──
const C = {
  bg:        [15, 23, 42],     // slate-950
  cardBg:    [30, 41, 59],     // slate-800
  accent:    [59, 130, 246],   // blue-500
  accentDim: [37, 99, 235],    // blue-600
  white:     [255, 255, 255],
  gray100:   [241, 245, 249],  // slate-100
  gray300:   [203, 213, 225],  // slate-300
  gray400:   [148, 163, 184],  // slate-400
  gray500:   [100, 116, 139],  // slate-500
  gray700:   [51, 65, 85],     // slate-700
  green:     [16, 185, 129],   // emerald-500
  amber:     [245, 158, 11],   // amber-500
  rose:      [244, 63, 94],    // rose-500
  violet:    [139, 92, 246],   // violet-500
};

const RISK_COLORS = {
  'Low Risk':    C.green,
  'Medium Risk': C.amber,
  'High Risk':   C.rose,
};

// ── Helpers ──
function setColor(pdf, color, type = 'text') {
  if (type === 'text') pdf.setTextColor(...color);
  else if (type === 'fill') pdf.setFillColor(...color);
  else if (type === 'draw') pdf.setDrawColor(...color);
}

function newPage(pdf) {
  pdf.addPage();
  setColor(pdf, C.bg, 'fill');
  pdf.rect(0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight(), 'F');
  return 16; // reset yOffset
}

function checkPageBreak(pdf, yOffset, neededHeight) {
  const pageHeight = pdf.internal.pageSize.getHeight();
  if (yOffset + neededHeight > pageHeight - 15) {
    return newPage(pdf);
  }
  return yOffset;
}

function drawSectionTitle(pdf, title, yOffset, pageWidth, margin) {
  yOffset = checkPageBreak(pdf, yOffset, 18);

  // Accent bar
  setColor(pdf, C.accent, 'fill');
  pdf.rect(margin, yOffset, 3, 8, 'F');

  // Title text
  setColor(pdf, C.white, 'text');
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.text(title, margin + 7, yOffset + 6);

  // Subtle underline
  setColor(pdf, C.gray700, 'draw');
  pdf.setLineWidth(0.3);
  pdf.line(margin, yOffset + 11, pageWidth - margin, yOffset + 11);

  return yOffset + 16;
}

function drawCard(pdf, x, y, w, h) {
  setColor(pdf, C.cardBg, 'fill');
  pdf.roundedRect(x, y, w, h, 2, 2, 'F');
  setColor(pdf, C.gray700, 'draw');
  pdf.setLineWidth(0.2);
  pdf.roundedRect(x, y, w, h, 2, 2, 'S');
}

function wrapText(pdf, text, maxWidth) {
  // Clean markdown symbols
  const cleaned = text
    .replace(/[*#_~`]/g, '')
    .replace(/\n+/g, ' ')
    .trim();
  return pdf.splitTextToSize(cleaned, maxWidth);
}

function drawFooter(pdf) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const pageCount = pdf.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);

    // Divider line
    setColor(pdf, C.gray700, 'draw');
    pdf.setLineWidth(0.2);
    pdf.line(12, pageHeight - 12, pageWidth - 12, pageHeight - 12);

    // Footer text
    setColor(pdf, C.gray500, 'text');
    pdf.setFontSize(6.5);
    pdf.setFont('helvetica', 'normal');
    pdf.text('This report is for informational purposes only. Not investment advice.', 12, pageHeight - 8);
    pdf.text(`Page ${i} / ${pageCount}`, pageWidth - 12, pageHeight - 8, { align: 'right' });
  }
}

// ─────────────────────────────────────────────────────
// Main Report Generator
// ─────────────────────────────────────────────────────
export async function generateReport({
  latestData,
  prevData,
  allocationData,
  macroData,
  shares,
  isRateHike,
  chartImageDataUrl,  // optional: captured chart image
}) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  // ════════════════════════════════════════════════════
  // COVER / HEADER
  // ════════════════════════════════════════════════════
  setColor(pdf, C.bg, 'fill');
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top accent strip
  setColor(pdf, C.accent, 'fill');
  pdf.rect(0, 0, pageWidth, 3, 'F');

  // Title block
  y = 22;
  setColor(pdf, C.white, 'text');
  pdf.setFontSize(22);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Macro-Economic Portfolio', margin, y);
  y += 9;
  pdf.text('Risk Report', margin, y);

  // Date & time
  y += 10;
  setColor(pdf, C.gray400, 'text');
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  const now = new Date();
  pdf.text(`Generated: ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`, margin, y);
  y += 5;
  pdf.text(`Time: ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}  |  Data Source: Alpha Vantage & FRED API`, margin, y);

  // Divider
  y += 6;
  setColor(pdf, C.gray700, 'draw');
  pdf.setLineWidth(0.5);
  pdf.line(margin, y, pageWidth - margin, y);

  // ── Quick Stats Row ──
  y += 8;
  const portfolioValue = latestData?.portfolioValue || 0;
  const inflation = latestData?.inflation || 0;
  const interestRate = latestData?.interestRate || 0;
  const valueChange = prevData
    ? (((portfolioValue - prevData.portfolioValue) / prevData.portfolioValue) * 100).toFixed(1)
    : '0.0';

  const statCards = [
    { label: 'Portfolio Value',   value: `$${portfolioValue.toLocaleString()}`, change: `${valueChange}%`, color: C.accent },
    { label: 'Inflation Rate',    value: `${inflation}%`, change: '', color: C.amber },
    { label: 'Fed Interest Rate', value: `${interestRate}%`, change: '', color: C.green },
  ];

  const cardW = (contentWidth - 6) / 3;
  const cardH = 22;

  statCards.forEach((stat, i) => {
    const cx = margin + i * (cardW + 3);
    drawCard(pdf, cx, y, cardW, cardH);

    // Colored top accent on card
    setColor(pdf, stat.color, 'fill');
    pdf.rect(cx, y, cardW, 1.5, 'F');

    // Label
    setColor(pdf, C.gray400, 'text');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');
    pdf.text(stat.label, cx + 4, y + 7);

    // Value
    setColor(pdf, C.white, 'text');
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text(stat.value, cx + 4, y + 15);

    // Change badge
    if (stat.change) {
      const changeNum = parseFloat(stat.change);
      setColor(pdf, changeNum >= 0 ? C.green : C.rose, 'text');
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${changeNum >= 0 ? '+' : ''}${stat.change}`, cx + cardW - 4, y + 7, { align: 'right' });
    }
  });

  y += cardH + 10;

  // ════════════════════════════════════════════════════
  // SECTION 1: EXECUTIVE SUMMARY — AI Risk Analysis
  // ════════════════════════════════════════════════════
  y = drawSectionTitle(pdf, 'Section 1: Executive Summary — AI Risk Analysis', y, pageWidth, margin);

  // Get ML prediction
  let aaplPct = 0;
  if (allocationData) {
    for (const item of allocationData) {
      if (item.ticker === 'AAPL') aaplPct = parseFloat(item.percentage) || 0;
    }
  }
  const mlResult = predictRisk(inflation, interestRate, aaplPct);
  const riskColor = RISK_COLORS[mlResult.level] || C.amber;

  // Risk prediction card
  y = checkPageBreak(pdf, y, 40);
  drawCard(pdf, margin, y, contentWidth, 36);

  // Risk color accent bar
  setColor(pdf, riskColor, 'fill');
  pdf.rect(margin, y, 3, 36, 'F');

  // ML badge
  setColor(pdf, C.violet, 'text');
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'bold');
  pdf.text('KNN MACHINE LEARNING MODEL', margin + 8, y + 6);

  // Risk level — draw colored circle instead of emoji
  setColor(pdf, riskColor, 'fill');
  pdf.circle(margin + 12, y + 13, 3, 'F');
  setColor(pdf, riskColor, 'text');
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text(mlResult.pdfLabel || mlResult.level.toUpperCase(), margin + 18, y + 16);

  // Confidence bar
  setColor(pdf, C.gray400, 'text');
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Confidence: ${mlResult.confidence}%`, margin + 8, y + 22);

  // Draw confidence bar
  const barX = margin + 40;
  const barW = 50;
  setColor(pdf, C.gray700, 'fill');
  pdf.roundedRect(barX, y + 19, barW, 3, 1.5, 1.5, 'F');
  setColor(pdf, riskColor, 'fill');
  pdf.roundedRect(barX, y + 19, barW * (mlResult.confidence / 100), 3, 1.5, 1.5, 'F');

  // Model inputs
  setColor(pdf, C.gray500, 'text');
  pdf.setFontSize(6.5);
  pdf.text(`Model Inputs: Inflation=${inflation}%  |  Interest Rate=${interestRate}%  |  Tech Allocation=${aaplPct.toFixed(1)}%`, margin + 8, y + 28);

  const adviceText = mlResult.pdfAdvice || mlResult.advice || '';
  const adviceLines = wrapText(pdf, adviceText, contentWidth - 16);
  setColor(pdf, C.gray300, 'text');
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  y += 40;

  y = checkPageBreak(pdf, y, adviceLines.length * 4 + 4);
  setColor(pdf, C.gray400, 'text');
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'bold');
  pdf.text('AI RECOMMENDATION:', margin, y);
  y += 5;
  setColor(pdf, C.gray300, 'text');
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  adviceLines.forEach(line => {
    y = checkPageBreak(pdf, y, 5);
    pdf.text(`  ${line}`, margin, y);
    y += 4;
  });

  y += 6;

  // ════════════════════════════════════════════════════
  // SECTION 2: CURRENT PORTFOLIO ALLOCATION
  // ════════════════════════════════════════════════════
  y = checkPageBreak(pdf, y, 60);
  y = drawSectionTitle(pdf, 'Section 2: Current Portfolio Allocation', y, pageWidth, margin);

  // Table header
  y = checkPageBreak(pdf, y, 50);
  const colWidths = [35, 35, 25, 30, 30, 27];
  const headers = ['Asset', 'Category', 'Shares', 'Price', 'Value', 'Weight'];
  const colX = [margin];
  for (let i = 1; i < colWidths.length; i++) {
    colX.push(colX[i - 1] + colWidths[i - 1]);
  }

  // Header row background
  setColor(pdf, C.accent, 'fill');
  pdf.roundedRect(margin, y, contentWidth, 8, 1, 1, 'F');

  setColor(pdf, C.white, 'text');
  pdf.setFontSize(7.5);
  pdf.setFont('helvetica', 'bold');
  headers.forEach((h, i) => {
    pdf.text(h, colX[i] + 3, y + 5.5);
  });
  y += 10;

  // Table rows
  if (allocationData && allocationData.length > 0) {
    let totalValue = 0;
    allocationData.forEach(item => { totalValue += item.value || 0; });

    allocationData.forEach((item, idx) => {
      y = checkPageBreak(pdf, y, 10);

      // Alternate row background
      if (idx % 2 === 0) {
        setColor(pdf, [20, 30, 48], 'fill');
        pdf.rect(margin, y - 1, contentWidth, 8, 'F');
      }

      pdf.setFontSize(7.5);
      pdf.setFont('helvetica', 'normal');

      // Ticker with color dot
      setColor(pdf, C.white, 'text');
      pdf.setFont('helvetica', 'bold');
      pdf.text(item.ticker || '-', colX[0] + 3, y + 4);

      pdf.setFont('helvetica', 'normal');
      setColor(pdf, C.gray400, 'text');
      pdf.text(item.category || '-', colX[1] + 3, y + 4);

      setColor(pdf, C.gray300, 'text');
      pdf.text(String(item.shares || '-'), colX[2] + 3, y + 4);

      pdf.text(`$${(item.price || 0).toFixed(2)}`, colX[3] + 3, y + 4);

      setColor(pdf, C.white, 'text');
      pdf.setFont('helvetica', 'bold');
      pdf.text(`$${(item.value || 0).toLocaleString()}`, colX[4] + 3, y + 4);

      // Percentage with mini bar
      const pct = parseFloat(item.percentage) || 0;
      setColor(pdf, C.gray300, 'text');
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${pct.toFixed(1)}%`, colX[5] + 3, y + 4);

      y += 8;
    });

    // Total row
    y += 2;
    setColor(pdf, C.gray700, 'draw');
    pdf.setLineWidth(0.3);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 5;

    setColor(pdf, C.white, 'text');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text('TOTAL', colX[0] + 3, y);
    pdf.text(`$${totalValue.toLocaleString()}`, colX[4] + 3, y);
    pdf.text('100%', colX[5] + 3, y);

    // Holdings breakdown
    y += 10;
    setColor(pdf, C.gray400, 'text');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');
    pdf.text(
      `Holdings: AAPL x${shares.aaplShares}  |  GLD x${shares.gldShares}  |  TLT x${shares.tltShares}`,
      margin, y
    );
  }

  y += 10;

  // ════════════════════════════════════════════════════
  // SECTION 3: MACRO-ECONOMIC CONTEXT
  // ════════════════════════════════════════════════════
  y = checkPageBreak(pdf, y, 70);
  y = drawSectionTitle(pdf, 'Section 3: Macro-Economic Context', y, pageWidth, margin);

  // Macro indicators cards
  const halfW = (contentWidth - 4) / 2;
  const macroCards = [
    {
      title: 'Inflation Rate (CPI)',
      value: `${inflation}%`,
      change: prevData ? `${(inflation - prevData.inflation).toFixed(1)}% MoM` : '',
      color: C.amber,
      bullets: [
        `Current: ${inflation}% annual rate`,
        inflation > 3 ? 'Above the 2% target - purchasing power erosion' : 'Within acceptable range',
        inflation > 4 ? 'Consider increasing commodity exposure (GLD)' : 'Portfolio hedge adequate',
      ],
    },
    {
      title: 'Federal Funds Rate',
      value: `${interestRate}%`,
      change: prevData ? `${(interestRate - prevData.interestRate).toFixed(1)}% change` : '',
      color: C.green,
      bullets: [
        `Current: ${interestRate}% benchmark rate`,
        interestRate > 4 ? 'Elevated — pressure on growth stocks' : 'Moderate monetary policy',
        interestRate > 3.5 ? 'Bond yields attractive for fixed income' : 'Low yield environment',
      ],
    },
  ];

  macroCards.forEach((card, i) => {
    const cx = margin + i * (halfW + 4);
    y = checkPageBreak(pdf, y, 45);
    const cardY = i === 0 ? y : y; // same row
    drawCard(pdf, cx, cardY, halfW, 42);

    // Color accent
    setColor(pdf, card.color, 'fill');
    pdf.rect(cx, cardY, halfW, 1.5, 'F');

    // Title
    setColor(pdf, C.gray400, 'text');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.text(card.title, cx + 5, cardY + 7);

    // Value
    setColor(pdf, C.white, 'text');
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text(card.value, cx + 5, cardY + 17);

    // Bullet points
    setColor(pdf, C.gray400, 'text');
    pdf.setFontSize(6.5);
    pdf.setFont('helvetica', 'normal');
    card.bullets.forEach((bullet, bi) => {
      pdf.text('- ' + bullet, cx + 5, cardY + 24 + bi * 5);
    });
  });

  y += 48;

  // Rate hike simulation note
  if (isRateHike) {
    y = checkPageBreak(pdf, y, 18);
    setColor(pdf, [50, 20, 20], 'fill');
    pdf.roundedRect(margin, y, contentWidth, 14, 2, 2, 'F');
    setColor(pdf, C.rose, 'draw');
    pdf.setLineWidth(0.3);
    pdf.roundedRect(margin, y, contentWidth, 14, 2, 2, 'S');

    setColor(pdf, C.rose, 'text');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.text('STRESS TEST ACTIVE', margin + 5, y + 5);
    setColor(pdf, C.gray300, 'text');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Rate Hike Simulation: +80bps applied. Portfolio values reflect stressed scenario.', margin + 5, y + 10);
    y += 18;
  }

  // ════════════════════════════════════════════════════
  // CHART IMAGE (if provided)
  // ════════════════════════════════════════════════════
  if (chartImageDataUrl) {
    y = checkPageBreak(pdf, y, 10);
    y = drawSectionTitle(pdf, 'Appendix: Dashboard Snapshot', y, pageWidth, margin);

    const chartImg = new Image();
    await new Promise((resolve, reject) => {
      chartImg.onload = resolve;
      chartImg.onerror = reject;
      chartImg.src = chartImageDataUrl;
    });

    const imgW = contentWidth;
    const imgH = (chartImg.height / chartImg.width) * imgW;

    // Split across pages if needed
    let remainingH = imgH;
    let srcY = 0;

    while (remainingH > 0) {
      const available = pdf.internal.pageSize.getHeight() - y - 15;
      if (available < 20) {
        y = newPage(pdf);
      }

      const sliceH = Math.min(remainingH, pdf.internal.pageSize.getHeight() - y - 15);
      const srcYPx = (srcY / imgH) * chartImg.height;
      const slicePx = (sliceH / imgH) * chartImg.height;

      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = chartImg.width;
      sliceCanvas.height = slicePx;
      const ctx = sliceCanvas.getContext('2d');
      ctx.drawImage(chartImg, 0, srcYPx, chartImg.width, slicePx, 0, 0, chartImg.width, slicePx);

      pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', margin, y, imgW, sliceH);

      srcY += sliceH;
      remainingH -= sliceH;
      y += sliceH + 4;

      if (remainingH > 0) {
        y = newPage(pdf);
      }
    }
  }

  // ════════════════════════════════════════════════════
  // FOOTER ON ALL PAGES
  // ════════════════════════════════════════════════════
  drawFooter(pdf);

  pdf.save('Portfolio_Risk_Report.pdf');
}
