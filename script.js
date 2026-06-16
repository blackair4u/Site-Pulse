/**
 * ==========================================================================
 * SITEPULSE - VANILLA JAVASCRIPT ANALYTICS ENGINE
 * Clean, modern, maintainable pure JS architecture without any frameworks.
 * ==========================================================================
 */

// Colors for Traffic Channels
const CHANNEL_COLORS = {
  Direct: '#2563eb',   // Blue
  Search: '#10b981',   // Emerald
  Social: '#8b5cf6',   // Purple
  Referral: '#f59e0b', // Amber
  Email: '#ef4444',    // Red
  Display: '#6366f1'   // Indigo
};

/**
 * Helper: Number Formatting (e.g., 1,500,000 -> "1.5M")
 */
function formatNumber(num) {
  if (num >= 1e9) return (num / 1e9).toFixed(1) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
  return num.toLocaleString();
}

/**
 * Helper: String Hashing Function to create consistent, reproducible data
 */
function hashDomain(domain) {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = (hash << 5) - hash + domain.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

/**
 * Helper: Pseudo-random generator based on a seed
 */
function seededRandom(seed) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

/**
 * Algorithm: Generates highly believable domain analytics based on domain name
 */
function generateDomainAnalytics(domain) {
  // Normalize domain name
  const cleanDomain = domain.toLowerCase().trim()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');

  if (!cleanDomain || !cleanDomain.includes('.')) {
    throw new Error('Please enter a valid domain name (e.g., github.com).');
  }

  const seed = hashDomain(cleanDomain);

  // Scale visits from 10,000 to 1,500,000,000 based on hash
  const magnitude = Math.floor(seededRandom(seed) * 5) + 4; // 10^4 to 10^8
  const baseVisits = Math.floor(seededRandom(seed + 1) * Math.pow(10, magnitude));
  const monthlyVisits = Math.max(3500, baseVisits);

  // Engagement Metrics
  const bounceRate = 28 + seededRandom(seed + 2) * 45; // 28% to 73%
  const pagesPerVisit = 1.5 + seededRandom(seed + 3) * 6.2; // 1.5 to 7.7
  
  // Visit duration (40s to 540s)
  const durationSeconds = Math.floor(40 + seededRandom(seed + 4) * 500);
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  const avgVisitDuration = `00:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // Traffic Channels Breakdown
  const rawChannels = [
    { name: 'Direct', value: seededRandom(seed + 5), color: CHANNEL_COLORS.Direct },
    { name: 'Search', value: seededRandom(seed + 6) * 1.5, color: CHANNEL_COLORS.Search },
    { name: 'Social', value: seededRandom(seed + 7) * 1.1, color: CHANNEL_COLORS.Social },
    { name: 'Referral', value: seededRandom(seed + 8) * 0.6, color: CHANNEL_COLORS.Referral },
    { name: 'Email', value: seededRandom(seed + 9) * 0.4, color: CHANNEL_COLORS.Email },
    { name: 'Display', value: seededRandom(seed + 10) * 0.2, color: CHANNEL_COLORS.Display },
  ];

  const totalRaw = rawChannels.reduce((sum, item) => sum + item.value, 0);
  let trafficSources = rawChannels.map(item => ({
    ...item,
    percentage: Math.round((item.value / totalRaw) * 100)
  })).sort((a, b) => b.percentage - a.percentage);

  // Fix slight rounding discrepancies so they sum to exactly 100%
  const currentSum = trafficSources.reduce((sum, item) => sum + item.percentage, 0);
  const diff = 100 - currentSum;
  if (trafficSources.length > 0) {
    trafficSources[0].percentage += diff;
  }

  // Historical Visitor Trends (Last 6 Months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonthIdx = new Date().getMonth();
  const visitorTrends = [];

  let trendVal = monthlyVisits;
  for (let i = 5; i >= 0; i--) {
    let mIdx = currentMonthIdx - i;
    if (mIdx < 0) mIdx += 12;

    // Backward month variance between -20% and +25%
    const variance = 1 + (seededRandom(seed + 20 + i) * 0.45 - 0.2);
    trendVal = Math.floor(trendVal / variance);

    visitorTrends.push({
      month: monthNames[mIdx],
      visits: Math.round(trendVal)
    });
  }

  // Top Geographical Countries
  const possibleCountries = [
    'United States', 'United Kingdom', 'Germany', 'India', 'Canada', 
    'France', 'Brazil', 'Australia', 'Japan', 'Spain', 'Netherlands', 'Singapore'
  ];
  
  const topCountries = [];
  const selectedIndices = new Set();
  let remainingPct = 100;

  for (let i = 0; i < 5; i++) {
    let cIdx = Math.floor(seededRandom(seed + 30 + i) * possibleCountries.length);
    while (selectedIndices.has(cIdx)) {
      cIdx = (cIdx + 1) % possibleCountries.length;
    }
    selectedIndices.add(cIdx);

    const countryName = possibleCountries[cIdx];
    let pct = 0;
    if (i === 4) {
      pct = remainingPct;
    } else {
      pct = Math.round(remainingPct * (0.15 + seededRandom(seed + 40 + i) * 0.45));
      if (pct < 1) pct = 1;
    }
    remainingPct -= pct;

    topCountries.push({ country: countryName, percentage: pct });
  }

  topCountries.sort((a, b) => b.percentage - a.percentage);

  return {
    domain: cleanDomain,
    monthlyVisits,
    bounceRate,
    pagesPerVisit,
    avgVisitDuration,
    trafficSources,
    visitorTrends,
    topCountries
  };
}

/**
 * ==========================================================================
 * DOM INTERACTION & VIEW CONTROLLER
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // Theme Management
  initTheme();
  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

  // Footer Year
  document.getElementById('current-year').textContent = new Date().getFullYear();

  // Navigation Logo click resets to Landing view
  document.getElementById('nav-logo').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('hero');
  });

  // Forms Search Event Handlers
  const heroForm = document.getElementById('hero-search-form');
  const navForm = document.getElementById('nav-search-form');
  
  const handleSearchSubmit = (e, inputEl) => {
    e.preventDefault();
    const query = inputEl.value.trim();
    if (!query) return;

    // Sync the inputs
    document.getElementById('hero-search-input').value = query;
    document.getElementById('nav-search-input').value = query;

    // Start Analysis workflow
    analyzeDomain(query);
  };

  heroForm.addEventListener('submit', (e) => handleSearchSubmit(e, document.getElementById('hero-search-input')));
  navForm.addEventListener('submit', (e) => handleSearchSubmit(e, document.getElementById('nav-search-input')));

  // Error Try Again click
  document.getElementById('error-back-btn').addEventListener('click', () => {
    switchView('hero');
    document.getElementById('hero-search-input').focus();
  });
});

/**
 * Controller: Manages DOM View states
 */
function switchView(targetView) {
  const views = ['hero', 'loading', 'error', 'dashboard'];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) {
      el.hidden = (v !== targetView);
    }
  });

  // Manage Compact Navbar Search Bar visibility
  const navSearchWrapper = document.getElementById('nav-search-wrapper');
  if (targetView === 'dashboard') {
    navSearchWrapper.classList.remove('fade-hidden');
  } else {
    navSearchWrapper.classList.add('fade-hidden');
  }
}

/**
 * Workflow: Runs Domain Analysis & Updates DOM
 */
function analyzeDomain(domainQuery) {
  // Switch to Loading View
  switchView('loading');
  document.getElementById('loader-domain-text').textContent = `Gathering live metrics for ${domainQuery}...`;

  // Simulate Network API latency (1.2s)
  setTimeout(() => {
    try {
      const analytics = generateDomainAnalytics(domainQuery);
      populateDashboard(analytics);
      switchView('dashboard');
    } catch (err) {
      document.getElementById('error-message').textContent = err.message || 'Unable to analyze the requested domain. Please try a different website.';
      switchView('error');
    }
  }, 1200);
}

/**
 * Populates all DOM UI Metrics upon successful analysis
 */
function populateDashboard(data) {
  // Header Info
  document.getElementById('domain-avatar').textContent = data.domain.charAt(0).toUpperCase();
  document.getElementById('domain-title').textContent = data.domain;
  document.getElementById('domain-external-link').href = `https://${data.domain}`;

  // 4 Core Metric Cards
  document.getElementById('stat-visits').textContent = formatNumber(data.monthlyVisits);
  document.getElementById('stat-bounce').textContent = `${data.bounceRate.toFixed(1)}%`;
  document.getElementById('stat-pages').textContent = data.pagesPerVisit.toFixed(1);
  document.getElementById('stat-duration').textContent = data.avgVisitDuration;

  // Render Visual Analytics
  renderTrendAreaChart(data.visitorTrends);
  renderDonutChart(data.trafficSources);
  renderCountriesList(data.topCountries);
}

/**
 * ==========================================================================
 * CUSTOM SVG INTERACTIVE CHART RENDERERS
 * ==========================================================================
 */

/**
 * Renders the 6-Month Traffic Trend Area SVG Chart
 */
function renderTrendAreaChart(trendsData) {
  const container = document.getElementById('trend-chart-container');
  container.innerHTML = ''; // Clean previous chart

  const width = container.clientWidth || 600;
  const height = 320;
  const padding = { top: 20, right: 20, bottom: 40, left: 60 };

  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  // Determine Min and Max for beautiful data scaling
  const maxVisits = Math.max(...trendsData.map(d => d.visits)) * 1.15; // 15% head room
  const minVisits = 0; // Fixed at 0 for solid visual reference

  // Create SVG Element
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');

  // Defs & Linear Gradient for smooth Area Fill
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
  gradient.setAttribute('id', 'area-gradient');
  gradient.setAttribute('x1', '0');
  gradient.setAttribute('y1', '0');
  gradient.setAttribute('x2', '0');
  gradient.setAttribute('y2', '1');

  const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', 'var(--chart-line)');
  stop1.setAttribute('stop-opacity', '0.35');

  const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop2.setAttribute('offset', '100%');
  stop2.setAttribute('stop-color', 'var(--chart-line)');
  stop2.setAttribute('stop-opacity', '0.01');

  gradient.appendChild(stop1);
  gradient.appendChild(stop2);
  defs.appendChild(gradient);
  svg.appendChild(defs);

  // Horizontal Grid Lines & Y-Axis Labels
  const gridSteps = 4;
  for (let i = 0; i <= gridSteps; i++) {
    const yVal = minVisits + (maxVisits - minVisits) * (i / gridSteps);
    const yPos = height - padding.bottom - (chartH * (i / gridSteps));

    // Grid line
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', padding.left);
    line.setAttribute('y1', yPos);
    line.setAttribute('x2', width - padding.right);
    line.setAttribute('y2', yPos);
    line.setAttribute('class', 'chart-grid-line');
    svg.appendChild(line);

    // Y Axis text label
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', padding.left - 10);
    text.setAttribute('y', yPos + 4);
    text.setAttribute('text-anchor', 'end');
    text.setAttribute('class', 'chart-axis-text');
    text.textContent = formatNumber(Math.round(yVal));
    svg.appendChild(text);
  }

  // Calculate coordinates for all 6 months
  const points = trendsData.map((d, idx) => {
    const x = padding.left + (chartW * (idx / (trendsData.length - 1)));
    const y = height - padding.bottom - (chartH * (d.visits / maxVisits));
    return { x, y, month: d.month, visits: d.visits };
  });

  // Construct Path data for Area Fill
  const areaPathCoords = [
    `M ${points[0].x} ${height - padding.bottom}`,
    ...points.map(p => `L ${p.x} ${p.y}`),
    `L ${points[points.length - 1].x} ${height - padding.bottom}`,
    'Z'
  ].join(' ');

  const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  areaPath.setAttribute('d', areaPathCoords);
  areaPath.setAttribute('class', 'chart-area-path');
  svg.appendChild(areaPath);

  // Construct Path data for main Vibrant Line
  const linePathCoords = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  linePath.setAttribute('d', linePathCoords);
  linePath.setAttribute('class', 'chart-line-path');
  svg.appendChild(linePath);

  // Crosshair vertical guide line (Interactive)
  const crosshair = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  crosshair.setAttribute('y1', padding.top);
  crosshair.setAttribute('y2', height - padding.bottom);
  crosshair.setAttribute('class', 'chart-crosshair');
  crosshair.setAttribute('opacity', '0');
  svg.appendChild(crosshair);

  // Data Interactive Point Circles
  const circleElements = points.map(p => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', p.x);
    circle.setAttribute('cy', p.y);
    circle.setAttribute('r', 6);
    circle.setAttribute('class', 'chart-point-circle');
    svg.appendChild(circle);
    return circle;
  });

  // Construct Tooltip DOM Element
  const tooltip = document.createElement('div');
  tooltip.className = 'chart-tooltip';
  tooltip.style.opacity = '0';
  container.appendChild(tooltip);

  // Interactive Hover logic
  const handlePointHover = (p, circleEl) => {
    // Crosshair
    crosshair.setAttribute('x1', p.x);
    crosshair.setAttribute('x2', p.x);
    crosshair.setAttribute('opacity', '1');

    // Tooltip
    tooltip.innerHTML = `${p.month} Traffic <span class="tooltip-val">${formatNumber(p.visits)} visits</span>`;
    tooltip.style.left = `${p.x}px`;
    tooltip.style.top = `${p.y - 12}px`;
    tooltip.style.opacity = '1';

    // Highlight active point
    circleElements.forEach(c => c.classList.remove('hover-active'));
    if (circleEl) circleEl.classList.add('hover-active');
  };

  // Attach SVG Container mouse tracking
  svg.addEventListener('mousemove', (e) => {
    const rect = svg.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    // Find closest data point
    let closestPt = points[0];
    let minDist = Math.abs(mouseX - points[0].x);
    let closestIdx = 0;

    points.forEach((pt, idx) => {
      const dist = Math.abs(mouseX - pt.x);
      if (dist < minDist) {
        minDist = dist;
        closestPt = pt;
        closestIdx = idx;
      }
    });

    if (minDist < chartW / 4) {
      handlePointHover(closestPt, circleElements[closestIdx]);
    }
  });

  svg.addEventListener('mouseleave', () => {
    crosshair.setAttribute('opacity', '0');
    tooltip.style.opacity = '0';
    circleElements.forEach(c => c.classList.remove('hover-active'));
  });

  // X Axis Month Labels
  points.forEach(p => {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', p.x);
    text.setAttribute('y', height - padding.bottom + 20);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('class', 'chart-axis-text');
    text.textContent = p.month;
    svg.appendChild(text);
  });

  container.appendChild(svg);
}

/**
 * Renders the Interactive Donut SVG Chart & Channel Legend
 */
function renderDonutChart(sourcesData) {
  const wrapper = document.getElementById('donut-chart-wrapper');
  const legendBox = document.getElementById('sources-legend');
  
  wrapper.innerHTML = '';
  legendBox.innerHTML = '';

  const centerLabelEl = document.getElementById('donut-hover-label');
  const centerValueEl = document.getElementById('donut-hover-value');

  // SVG Geometry
  const width = 240;
  const height = 240;
  const centerX = width / 2;
  const centerY = height / 2;
  const outerRadius = 110;
  const innerRadius = 75;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  let currentAngle = 0;
  const slicePaths = [];
  const legendItems = [];

  // Function to calculate SVG Donut Slices
  const getSlicePathD = (startDeg, endDeg) => {
    if (endDeg - startDeg >= 360) endDeg = startDeg + 359.99;
    
    const polarToCart = (r, deg) => {
      const rad = (deg - 90) * (Math.PI / 180);
      return { x: centerX + r * Math.cos(rad), y: centerY + r * Math.sin(rad) };
    };

    const startOut = polarToCart(outerRadius, endDeg);
    const endOut = polarToCart(outerRadius, startDeg);
    const startIn = polarToCart(innerRadius, endDeg);
    const endIn = polarToCart(innerRadius, startDeg);

    const largeArc = endDeg - startDeg <= 180 ? '0' : '1';

    return [
      'M', startOut.x, startOut.y,
      'A', outerRadius, outerRadius, 0, largeArc, 0, endOut.x, endOut.y,
      'L', endIn.x, endIn.y,
      'A', innerRadius, innerRadius, 0, largeArc, 1, startIn.x, startIn.y,
      'Z'
    ].join(' ');
  };

  // Helper to activate a channel slice
  const activateSlice = (source, itemEl, pathEl) => {
    centerLabelEl.textContent = source.name;
    centerValueEl.textContent = `${source.percentage}%`;

    slicePaths.forEach(p => p.classList.remove('slice-active'));
    legendItems.forEach(l => l.classList.remove('legend-active'));

    if (pathEl) pathEl.classList.add('slice-active');
    if (itemEl) itemEl.classList.add('legend-active');
  };

  // Render Slices & Legend
  sourcesData.forEach((source, idx) => {
    const sliceAngle = (source.percentage / 100) * 360;
    const endAngle = currentAngle + sliceAngle;

    // Build SVG Path
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', getSlicePathD(currentAngle, endAngle));
    path.setAttribute('fill', source.color);
    path.setAttribute('class', 'donut-slice');
    svg.appendChild(path);
    slicePaths.push(path);

    // Build Legend Item
    const legendItem = document.createElement('div');
    legendItem.className = 'legend-item';
    
    const colorDot = document.createElement('span');
    colorDot.className = 'legend-color-dot';
    colorDot.style.backgroundColor = source.color;

    const labelSpan = document.createElement('span');
    labelSpan.textContent = `${source.name} (${source.percentage}%)`;

    legendItem.appendChild(colorDot);
    legendItem.appendChild(labelSpan);
    legendBox.appendChild(legendItem);
    legendItems.push(legendItem);

    // Attach Interactive Events
    const handleTrigger = () => activateSlice(source, legendItem, path);
    path.addEventListener('mouseenter', handleTrigger);
    legendItem.addEventListener('mouseenter', handleTrigger);

    currentAngle = endAngle;
  });

  wrapper.appendChild(svg);

  // Initialize Center Info with top channel
  if (sourcesData.length > 0) {
    activateSlice(sourcesData[0], legendItems[0], slicePaths[0]);
  }
}

/**
 * Renders Top Audience Countries with fluid animated progress bars
 */
function renderCountriesList(countriesData) {
  const container = document.getElementById('countries-list');
  container.innerHTML = '';

  countriesData.forEach(item => {
    const row = document.createElement('div');
    row.className = 'country-row';

    // Header info
    const header = document.createElement('div');
    header.className = 'country-header';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'country-name';
    nameSpan.textContent = item.country;

    const pctSpan = document.createElement('span');
    pctSpan.className = 'country-pct';
    pctSpan.textContent = `${item.percentage}%`;

    header.appendChild(nameSpan);
    header.appendChild(pctSpan);
    row.appendChild(header);

    // Animated Bar
    const track = document.createElement('div');
    track.className = 'country-bar-track';

    const fill = document.createElement('div');
    fill.className = 'country-bar-fill';
    track.appendChild(fill);
    row.appendChild(track);

    container.appendChild(row);

    // Trigger animation with subtle delay
    setTimeout(() => {
      fill.style.width = `${item.percentage}%`;
    }, 150);
  });
}

/**
 * ==========================================================================
 * THEMING ENGINE (LIGHT / DARK)
 * ==========================================================================
 */

function initTheme() {
  const savedTheme = localStorage.getItem('sitepulse-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  const theme = savedTheme ? savedTheme : (prefersDark ? 'dark' : 'light');
  applyTheme(theme);
}

function applyTheme(themeName) {
  document.documentElement.setAttribute('data-theme', themeName);
  if (themeName === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  applyTheme(targetTheme);
  localStorage.setItem('sitepulse-theme', targetTheme);
}
