# 📊 Spectral Decomposition Engine

A client-side market analysis tool using spectral decomposition techniques to identify cycles, trends, and patterns in financial markets.

**[🔗 Live Demo](https://YOUR_USERNAME.github.io/spectral-engine-web/)**

![Screenshot](screenshot.png)

## ✨ Features

### Assets Supported
- **Crypto**: BTC, ETH
- **Commodities**: XAUUSD (Gold), XAGUSD (Silver), USOIL (Crude Oil)
- **Forex**: EURUSD, USDJPY, GBPUSD, GBPJPY
- **Indices**: US100 (Nasdaq 100)

### Analysis Methods
- **FFT (Fast Fourier Transform)**: Identify dominant frequencies/cycles in price data
- **Wavelet Transform**: Time-frequency analysis with scalogram visualization
- **Trend/Cycle/Noise Decomposition**: Separate price into components
- **Cycle Detection**: Comprehensive cycle identification
- **Alert System**: Cycle shifts and trend reversal detection

### Timeframes
- 1 Minute, 5 Minutes, 15 Minutes, 30 Minutes
- 1 Hour, 1 Day, 1 Week

## 🚀 Deploy to GitHub Pages

### Option 1: Quick Deploy

1. Fork this repository
2. Go to **Settings** → **Pages**
3. Under **Source**, select **main** branch
4. Click **Save**
5. Your site will be live at `https://YOUR_USERNAME.github.io/spectral-engine-web/`

### Option 2: Manual Setup

1. Create a new repository on GitHub
2. Clone it locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/spectral-engine-web.git
   cd spectral-engine-web
   ```
3. Copy all files to the repository
4. Push to GitHub:
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```
5. Enable GitHub Pages in repository settings

## 📁 Project Structure

```
spectral-engine-web/
├── index.html      # Main HTML file
├── style.css       # Styles
├── app.js          # Main application logic
├── analysis.js     # Spectral analysis algorithms
└── README.md       # This file
```

## 🔧 How It Works

### FFT Analysis
The Fast Fourier Transform converts price data from time domain to frequency domain, revealing hidden cyclical patterns.

### Wavelet Transform
Provides time-frequency analysis showing how different cycles appear and disappear over time.

### Decomposition
Separates price into:
- **Trend**: Long-term direction
- **Cycles**: Repeating patterns
- **Noise**: Random fluctuations

### Alert System
- Detects significant changes in dominant cycles
- Identifies potential trend reversals

## 📈 Usage Tips

1. **Timeframe Selection**: Use 1D or 1W for longer-term cycle analysis; 1m-1H for intraday patterns
2. **FFT Chart**: Look for peaks indicating dominant cycles (period in bars)
3. **Wavelet Scalogram**: Bright colors indicate strong cyclical activity
4. **Decomposition**: The trend line shows underlying direction; cycles show repeating patterns

## 🛠️ Technologies

- **Frontend**: Pure HTML, CSS, JavaScript
- **Charts**: Plotly.js
- **Analysis**: Custom FFT, Wavelet, and decomposition algorithms

## ⚠️ Disclaimer

This tool uses simulated market data for demonstration purposes. It is for educational and research purposes only. Do not use it as the sole basis for trading decisions.

## 📄 License

MIT License - feel free to use and modify!

---

Built with 🦖 by Kaiju AI
