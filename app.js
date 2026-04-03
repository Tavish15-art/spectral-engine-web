/**
 * Spectral Decomposition Engine - Main Application
 * Client-side market analysis for GitHub Pages
 */

// ============================================
// Configuration
// ============================================

const ASSETS = {
    BTC: { name: 'Bitcoin', base: 67500, volatility: 0.025 },
    ETH: { name: 'Ethereum', base: 3450, volatility: 0.03 },
    XAUUSD: { name: 'Gold', base: 2350, volatility: 0.008 },
    XAGUSD: { name: 'Silver', base: 28.5, volatility: 0.015 },
    EURUSD: { name: 'EUR/USD', base: 1.085, volatility: 0.005 },
    USDJPY: { name: 'USD/JPY', base: 154.5, volatility: 0.006 },
    GBPUSD: { name: 'GBP/USD', base: 1.268, volatility: 0.006 },
    GBPJPY: { name: 'GBP/JPY', base: 195.8, volatility: 0.008 },
    USOIL: { name: 'Crude Oil', base: 78.5, volatility: 0.02 },
    US100: { name: 'Nasdaq 100', base: 18250, volatility: 0.012 }
};

const TIMEFRAMES = {
    '1m': { points: 300, label: '1 Minute' },
    '5m': { points: 288, label: '5 Minutes' },
    '15m': { points: 384, label: '15 Minutes' },
    '30m': { points: 336, label: '30 Minutes' },
    '1H': { points: 500, label: '1 Hour' },
    '1D': { points: 365, label: '1 Day' },
    '1W': { points: 104, label: '1 Week' }
};

// ============================================
// State
// ============================================

let currentAsset = 'BTC';
let currentTimeframe = '1D';
let showTrend = true;
let priceData = null;
let analysisResult = null;

// Plotly dark theme
const darkLayout = {
    paper_bgcolor: '#161b22',
    plot_bgcolor: '#161b22',
    font: { color: '#e6edf3', size: 11 },
    margin: { l: 50, r: 20, t: 30, b: 40 },
    xaxis: { gridcolor: '#30363d', linecolor: '#30363d', zerolinecolor: '#30363d' },
    yaxis: { gridcolor: '#30363d', linecolor: '#30363d', zerolinecolor: '#30363d' },
    showlegend: true,
    legend: { x: 0, y: 1.1, orientation: 'h' }
};

const plotConfig = { responsive: true, displayModeBar: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] };

// ============================================
// Data Generation (Simulated Market Data)
// ============================================

function generateMarketData(asset, timeframe) {
    const config = ASSETS[asset];
    const tf = TIMEFRAMES[timeframe];
    const n = tf.points;
    
    // Use deterministic seed based on asset + timeframe for consistency
    const seed = hashCode(asset + timeframe + new Date().toDateString());
    const rng = seededRandom(seed);
    
    const data = {
        datetime: [],
        open: [],
        high: [],
        low: [],
        close: [],
        volume: []
    };
    
    // Generate time series
    const now = new Date();
    let price = config.base;
    
    // Multiple cycle components for realistic patterns
    const cycles = [
        { period: 20 + rng() * 10, amplitude: 0.015 },
        { period: 50 + rng() * 20, amplitude: 0.025 },
        { period: 100 + rng() * 50, amplitude: 0.02 }
    ];
    
    for (let i = 0; i < n; i++) {
        // Time
        const date = new Date(now);
        date.setMinutes(date.getMinutes() - (n - i) * getMinutesPerBar(timeframe));
        data.datetime.push(date.toISOString());
        
        // Price components
        let cycleComponent = 0;
        for (const cycle of cycles) {
            cycleComponent += Math.sin(2 * Math.PI * i / cycle.period) * config.base * cycle.amplitude;
        }
        
        // Trend
        const trend = config.base * (1 + 0.0001 * i * (rng() - 0.5));
        
        // Random walk
        const randomWalk = (rng() - 0.5) * config.base * config.volatility;
        
        // Combine
        const close = trend + cycleComponent + randomWalk;
        const range = close * config.volatility * 0.5;
        
        data.close.push(close);
        data.open.push(i > 0 ? data.close[i-1] : close);
        data.high.push(close + Math.abs(rng()) * range);
        data.low.push(close - Math.abs(rng()) * range);
        data.volume.push(1000000 + rng() * 5000000);
    }
    
    return data;
}

function getMinutesPerBar(tf) {
    const map = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1H': 60, '1D': 1440, '1W': 10080 };
    return map[tf] || 1440;
}

function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}

function seededRandom(seed) {
    return function() {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
}

// ============================================
// Analysis Functions
// ============================================

function runAnalysis(data) {
    const prices = data.close;
    const { FFT, Wavelet, Decomposition, CycleDetector, alertSystem } = window.SpectralAnalysis;
    
    // FFT Analysis
    const { frequencies, power } = FFT.powerSpectrum(prices);
    
    // Normalize power
    const maxPower = Math.max(...power);
    const normalizedPower = power.map(p => p / maxPower);
    
    // Wavelet Analysis
    const { scalogram, scales } = Wavelet.computeScalogram(prices, 32);
    
    // Decomposition
    const decomposition = Decomposition.decompose(prices);
    
    // Cycle Detection
    const cycles = CycleDetector.detectCycles(prices);
    
    // Generate alerts
    const newAlerts = alertSystem.processAnalysis(currentAsset, cycles, decomposition);
    
    return {
        fft: { frequencies, power: normalizedPower },
        wavelet: { scalogram, scales },
        decomposition,
        cycles,
        newAlerts
    };
}

// ============================================
// UI Updates
// ============================================

function showLoading(show) {
    document.getElementById('loading-overlay').classList.toggle('hidden', !show);
}

function updateLastUpdate() {
    document.getElementById('last-update').textContent = `Last update: ${new Date().toLocaleTimeString()}`;
}

function updatePriceDisplay() {
    const priceValue = document.querySelector('.price-value');
    const priceChange = document.querySelector('.price-change');
    
    if (!priceData || priceData.close.length === 0) {
        priceValue.textContent = '--';
        priceChange.textContent = '--';
        return;
    }
    
    const current = priceData.close[priceData.close.length - 1];
    const previous = priceData.close[priceData.close.length - 2] || current;
    const change = current - previous;
    const changePct = (change / previous) * 100;
    
    priceValue.textContent = formatPrice(current);
    priceChange.textContent = `${change >= 0 ? '+' : ''}${change.toFixed(4)} (${changePct.toFixed(2)}%)`;
    priceChange.className = `price-change ${change >= 0 ? 'positive' : 'negative'}`;
}

function formatPrice(price) {
    if (price > 1000) return price.toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (price > 1) return price.toFixed(4);
    return price.toFixed(6);
}

function updateCyclesList() {
    const container = document.getElementById('cycles-list');
    
    if (!analysisResult || !analysisResult.cycles || analysisResult.cycles.length === 0) {
        container.innerHTML = '<p class="no-data">No dominant cycles detected</p>';
        return;
    }
    
    container.innerHTML = analysisResult.cycles.slice(0, 5).map(cycle => `
        <div class="cycle-item">
            <span class="cycle-period">${cycle.period.toFixed(1)} bars</span>
            <span class="cycle-power">${(cycle.power * 100).toFixed(1)}%</span>
        </div>
    `).join('');
}

function updateAlerts(newAlerts) {
    const container = document.getElementById('alerts-list');
    
    if (newAlerts && newAlerts.length > 0) {
        const alertsHtml = newAlerts.map(alert => `
            <div class="alert-item ${alert.severity}">
                <div class="alert-type">${alert.type}</div>
                <div class="alert-message">${alert.message}</div>
                <div class="alert-meta">
                    <span>${alert.asset}</span>
                    <span>${new Date(alert.timestamp).toLocaleTimeString()}</span>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = alertsHtml + container.innerHTML;
    }
    
    const existingAlerts = container.querySelectorAll('.alert-item');
    if (existingAlerts.length === 0) {
        container.innerHTML = '<p class="no-data">No alerts yet</p>';
    }
}

// ============================================
// Charts
// ============================================

function updatePriceChart() {
    if (!priceData) return;
    
    const traces = [{
        x: priceData.datetime,
        y: priceData.close,
        type: 'scatter',
        mode: 'lines',
        name: 'Price',
        line: { color: '#58a6ff', width: 1.5 }
    }];
    
    if (showTrend && analysisResult && analysisResult.decomposition) {
        const step = Math.max(1, Math.floor(priceData.datetime.length / analysisResult.decomposition.trend.length));
        const trendDates = analysisResult.decomposition.trend.map((_, i) => 
            priceData.datetime[Math.min(i * step, priceData.datetime.length - 1)]
        );
        
        traces.push({
            x: trendDates,
            y: analysisResult.decomposition.trend,
            type: 'scatter',
            mode: 'lines',
            name: 'Trend',
            line: { color: '#f85149', width: 2 }
        });
    }
    
    Plotly.newPlot('price-chart', traces, {
        ...darkLayout,
        title: `${currentAsset} - ${TIMEFRAMES[currentTimeframe].label}`
    }, plotConfig);
}

function updateFFTChart() {
    if (!analysisResult || !analysisResult.fft) return;
    
    const { frequencies, power } = analysisResult.fft;
    
    // Convert to periods
    const data = [];
    for (let i = 1; i < frequencies.length; i++) {
        if (frequencies[i] > 0) {
            const period = 1 / frequencies[i];
            if (period > 2 && period < 150) {
                data.push({ period, power: power[i] });
            }
        }
    }
    
    Plotly.newPlot('fft-chart', [{
        x: data.map(d => d.period),
        y: data.map(d => d.power),
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        line: { color: '#a371f7' },
        fillcolor: 'rgba(163, 113, 247, 0.3)'
    }], {
        ...darkLayout,
        showlegend: false,
        xaxis: { ...darkLayout.xaxis, title: 'Period (bars)', type: 'log' },
        yaxis: { ...darkLayout.yaxis, title: 'Power' }
    }, plotConfig);
}

function updatePSDChart() {
    if (!analysisResult || !analysisResult.fft) return;
    
    const { frequencies, power } = analysisResult.fft;
    
    Plotly.newPlot('psd-chart', [{
        x: frequencies.slice(1, frequencies.length / 4),
        y: power.slice(1, power.length / 4),
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        line: { color: '#3fb950' },
        fillcolor: 'rgba(63, 185, 80, 0.3)'
    }], {
        ...darkLayout,
        showlegend: false,
        xaxis: { ...darkLayout.xaxis, title: 'Frequency' },
        yaxis: { ...darkLayout.yaxis, title: 'Power' }
    }, plotConfig);
}

function updateWaveletChart() {
    if (!analysisResult || !analysisResult.wavelet) return;
    
    Plotly.newPlot('wavelet-chart', [{
        z: analysisResult.wavelet.scalogram,
        type: 'heatmap',
        colorscale: [
            [0, '#0d1117'],
            [0.25, '#161b22'],
            [0.5, '#58a6ff'],
            [0.75, '#a371f7'],
            [1, '#f85149']
        ],
        showscale: true,
        colorbar: { title: 'Power', titleside: 'right', tickfont: { color: '#8b949e' } }
    }], {
        ...darkLayout,
        xaxis: { ...darkLayout.xaxis, title: 'Time' },
        yaxis: { ...darkLayout.yaxis, title: 'Scale (Period)' }
    }, plotConfig);
}

function updateSTLChart() {
    if (!analysisResult || !analysisResult.decomposition) return;
    
    const { original, trend, seasonal, residual } = analysisResult.decomposition;
    const n = original.length;
    const x = Array.from({ length: n }, (_, i) => i);
    
    Plotly.newPlot('stl-chart', [
        { x, y: original, type: 'scatter', mode: 'lines', name: 'Original', line: { color: '#58a6ff', width: 1 }, xaxis: 'x', yaxis: 'y' },
        { x, y: trend, type: 'scatter', mode: 'lines', name: 'Trend', line: { color: '#f85149', width: 2 }, xaxis: 'x2', yaxis: 'y2' },
        { x, y: seasonal, type: 'scatter', mode: 'lines', name: 'Cycles', line: { color: '#3fb950', width: 1 }, xaxis: 'x3', yaxis: 'y3' },
        { x, y: residual, type: 'scatter', mode: 'lines', name: 'Noise', line: { color: '#d29922', width: 1 }, xaxis: 'x4', yaxis: 'y4' }
    ], {
        ...darkLayout,
        height: 350,
        grid: { rows: 4, columns: 1, pattern: 'independent' },
        xaxis: { ...darkLayout.xaxis, showticklabels: false },
        yaxis: { ...darkLayout.yaxis, title: 'Price' },
        xaxis2: { ...darkLayout.xaxis, showticklabels: false },
        yaxis2: { ...darkLayout.yaxis, title: 'Trend' },
        xaxis3: { ...darkLayout.xaxis, showticklabels: false },
        yaxis3: { ...darkLayout.yaxis, title: 'Cycles' },
        xaxis4: { ...darkLayout.xaxis, title: 'Time' },
        yaxis4: { ...darkLayout.yaxis, title: 'Noise' },
        showlegend: false
    }, plotConfig);
}

// ============================================
// Main Functions
// ============================================

function loadAnalysis() {
    showLoading(true);
    
    // Small delay to show loading state
    setTimeout(() => {
        try {
            // Generate market data
            priceData = generateMarketData(currentAsset, currentTimeframe);
            
            // Run analysis
            analysisResult = runAnalysis(priceData);
            
            // Update all UI
            updatePriceDisplay();
            updateCyclesList();
            updatePriceChart();
            updateFFTChart();
            updatePSDChart();
            updateWaveletChart();
            updateSTLChart();
            updateAlerts(analysisResult.newAlerts);
            updateLastUpdate();
            
        } catch (error) {
            console.error('Analysis error:', error);
        } finally {
            showLoading(false);
        }
    }, 100);
}

function selectAsset(asset) {
    currentAsset = asset;
    document.querySelectorAll('.asset-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.asset === asset);
    });
    loadAnalysis();
}

function selectTimeframe(tf) {
    currentTimeframe = tf;
    document.querySelectorAll('.tf-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tf === tf);
    });
    loadAnalysis();
}

function toggleTrend() {
    showTrend = !showTrend;
    updatePriceChart();
}

function clearAlerts() {
    window.SpectralAnalysis.alertSystem.clear();
    document.getElementById('alerts-list').innerHTML = '<p class="no-data">No alerts yet</p>';
}

// ============================================
// Initialize
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Asset buttons
    document.querySelectorAll('.asset-btn').forEach(btn => {
        btn.addEventListener('click', () => selectAsset(btn.dataset.asset));
    });
    
    // Timeframe buttons
    document.querySelectorAll('.tf-btn').forEach(btn => {
        btn.addEventListener('click', () => selectTimeframe(btn.dataset.tf));
    });
    
    // Initial load
    selectAsset('BTC');
});

// Auto-refresh every 5 minutes
setInterval(() => {
    if (currentAsset) {
        loadAnalysis();
    }
}, 5 * 60 * 1000);
