/**
 * Spectral Analysis Engine - Client-Side Implementation
 * Pure JavaScript FFT, Wavelet, and Decomposition
 */

// ============================================
// FFT Implementation (Cooley-Tukey algorithm)
// ============================================

class FFT {
    static compute(signal) {
        const n = signal.length;
        
        // Pad to power of 2
        const paddedLength = Math.pow(2, Math.ceil(Math.log2(n)));
        const padded = new Array(paddedLength).fill(0);
        for (let i = 0; i < n; i++) {
            padded[i] = signal[i];
        }
        
        // Bit-reversal permutation
        const real = [...padded];
        const imag = new Array(paddedLength).fill(0);
        
        let j = 0;
        for (let i = 0; i < paddedLength - 1; i++) {
            if (i < j) {
                [real[i], real[j]] = [real[j], real[i]];
            }
            let k = paddedLength >> 1;
            while (k <= j) {
                j -= k;
                k >>= 1;
            }
            j += k;
        }
        
        // Cooley-Tukey FFT
        for (let len = 2; len <= paddedLength; len *= 2) {
            const halfLen = len / 2;
            const angle = -2 * Math.PI / len;
            const wReal = Math.cos(angle);
            const wImag = Math.sin(angle);
            
            for (let i = 0; i < paddedLength; i += len) {
                let wpReal = 1;
                let wpImag = 0;
                
                for (let k = 0; k < halfLen; k++) {
                    const idx1 = i + k;
                    const idx2 = i + k + halfLen;
                    
                    const tReal = wpReal * real[idx2] - wpImag * imag[idx2];
                    const tImag = wpReal * imag[idx2] + wpImag * real[idx2];
                    
                    real[idx2] = real[idx1] - tReal;
                    imag[idx2] = imag[idx1] - tImag;
                    real[idx1] += tReal;
                    imag[idx1] += tImag;
                    
                    const tempReal = wpReal * wReal - wpImag * wImag;
                    wpImag = wpReal * wImag + wpImag * wReal;
                    wpReal = tempReal;
                }
            }
        }
        
        return { real, imag, length: paddedLength };
    }
    
    static magnitude(fftResult) {
        const mag = [];
        for (let i = 0; i < fftResult.length / 2; i++) {
            mag.push(Math.sqrt(
                fftResult.real[i] * fftResult.real[i] + 
                fftResult.imag[i] * fftResult.imag[i]
            ));
        }
        return mag;
    }
    
    static powerSpectrum(signal) {
        const fft = this.compute(signal);
        const mag = this.magnitude(fft);
        const n = signal.length;
        
        // Normalize and compute power
        const power = mag.map(m => (2 * m * m) / (n * n));
        
        // Generate frequencies
        const frequencies = [];
        for (let i = 0; i < power.length; i++) {
            frequencies.push(i / n);
        }
        
        return { frequencies, power };
    }
}

// ============================================
// Wavelet Transform (Morlet-like)
// ============================================

class Wavelet {
    static morlet(t, scale, freq = 6) {
        const x = t / scale;
        const envelope = Math.exp(-0.5 * x * x);
        const oscillation = Math.cos(freq * x);
        return envelope * oscillation;
    }
    
    static cwt(signal, scales) {
        const n = signal.length;
        const coefficients = [];
        
        for (const scale of scales) {
            const row = [];
            for (let t = 0; t < n; t++) {
                let sum = 0;
                const windowSize = Math.min(Math.floor(scale * 6), n);
                
                for (let tau = -windowSize; tau <= windowSize; tau++) {
                    const idx = t + tau;
                    if (idx >= 0 && idx < n) {
                        sum += signal[idx] * this.morlet(tau, scale);
                    }
                }
                row.push(Math.abs(sum) / Math.sqrt(scale));
            }
            coefficients.push(row);
        }
        
        return coefficients;
    }
    
    static computeScalogram(signal, numScales = 32) {
        const scales = [];
        for (let i = 1; i <= numScales; i++) {
            scales.push(i * 2);
        }
        
        const cwt = this.cwt(signal, scales);
        
        // Normalize
        let max = 0;
        for (const row of cwt) {
            for (const val of row) {
                if (val > max) max = val;
            }
        }
        
        if (max > 0) {
            for (let i = 0; i < cwt.length; i++) {
                for (let j = 0; j < cwt[i].length; j++) {
                    cwt[i][j] /= max;
                }
            }
        }
        
        // Downsample for performance
        const step = Math.max(1, Math.floor(signal.length / 150));
        const downsampled = cwt.map(row => {
            const newRow = [];
            for (let i = 0; i < row.length; i += step) {
                newRow.push(row[i]);
            }
            return newRow;
        });
        
        return { scalogram: downsampled, scales };
    }
}

// ============================================
// Trend/Cycle/Noise Decomposition
// ============================================

class Decomposition {
    // Simple moving average for trend
    static movingAverage(data, window) {
        const result = [];
        const halfWindow = Math.floor(window / 2);
        
        for (let i = 0; i < data.length; i++) {
            let sum = 0;
            let count = 0;
            
            for (let j = Math.max(0, i - halfWindow); j <= Math.min(data.length - 1, i + halfWindow); j++) {
                sum += data[j];
                count++;
            }
            
            result.push(sum / count);
        }
        
        return result;
    }
    
    // Hodrick-Prescott filter for trend extraction
    static hpFilter(data, lambda = 1600) {
        const n = data.length;
        if (n < 4) return { trend: [...data], cycle: new Array(n).fill(0) };
        
        // Simplified HP filter using iterative smoothing
        let trend = [...data];
        
        for (let iter = 0; iter < 100; iter++) {
            const newTrend = [...trend];
            
            for (let i = 2; i < n - 2; i++) {
                const smooth = (trend[i-2] + 4*trend[i-1] + 6*trend[i] + 4*trend[i+1] + trend[i+2]) / 16;
                newTrend[i] = 0.9 * smooth + 0.1 * data[i];
            }
            
            trend = newTrend;
        }
        
        const cycle = data.map((d, i) => d - trend[i]);
        
        return { trend, cycle };
    }
    
    // Full decomposition: Trend + Seasonal/Cycle + Residual
    static decompose(data, period = null) {
        const n = data.length;
        
        // Auto-detect period if not provided
        if (!period) {
            period = Math.max(7, Math.min(Math.floor(n / 4), 50));
        }
        
        // Extract trend using moving average
        const trend = this.movingAverage(data, period);
        
        // Detrend
        const detrended = data.map((d, i) => d - trend[i]);
        
        // Extract seasonal/cyclical component
        const seasonal = new Array(n).fill(0);
        const seasonalAvg = new Array(period).fill(0);
        const seasonalCount = new Array(period).fill(0);
        
        for (let i = 0; i < n; i++) {
            const idx = i % period;
            seasonalAvg[idx] += detrended[i];
            seasonalCount[idx]++;
        }
        
        for (let i = 0; i < period; i++) {
            seasonalAvg[i] /= seasonalCount[i] || 1;
        }
        
        // Center the seasonal component
        const seasonalMean = seasonalAvg.reduce((a, b) => a + b, 0) / period;
        for (let i = 0; i < period; i++) {
            seasonalAvg[i] -= seasonalMean;
        }
        
        for (let i = 0; i < n; i++) {
            seasonal[i] = seasonalAvg[i % period];
        }
        
        // Residual
        const residual = data.map((d, i) => d - trend[i] - seasonal[i]);
        
        return {
            original: data,
            trend,
            seasonal,
            residual,
            period
        };
    }
}

// ============================================
// Cycle Detection
// ============================================

class CycleDetector {
    static findPeaks(data, threshold = 0.1) {
        const peaks = [];
        const maxVal = Math.max(...data);
        
        for (let i = 1; i < data.length - 1; i++) {
            if (data[i] > data[i-1] && data[i] > data[i+1]) {
                if (data[i] / maxVal > threshold) {
                    peaks.push({
                        index: i,
                        value: data[i],
                        normalized: data[i] / maxVal
                    });
                }
            }
        }
        
        return peaks.sort((a, b) => b.value - a.value);
    }
    
    static detectCycles(signal) {
        // Detrend
        const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
        const detrended = signal.map(s => s - mean);
        
        // Remove linear trend
        const n = detrended.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        for (let i = 0; i < n; i++) {
            sumX += i;
            sumY += detrended[i];
            sumXY += i * detrended[i];
            sumX2 += i * i;
        }
        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;
        
        const fullyDetrended = detrended.map((d, i) => d - (slope * i + intercept));
        
        // FFT
        const { frequencies, power } = FFT.powerSpectrum(fullyDetrended);
        
        // Find peaks
        const peaks = this.findPeaks(power, 0.05);
        
        // Convert to periods
        const cycles = peaks.slice(0, 10).map(peak => {
            const period = peak.index > 0 ? 1 / frequencies[peak.index] : Infinity;
            return {
                period: period,
                frequency: frequencies[peak.index],
                power: peak.normalized
            };
        }).filter(c => c.period > 2 && c.period < n / 2);
        
        return cycles;
    }
}

// ============================================
// Alert System
// ============================================

class AlertSystem {
    constructor() {
        this.alerts = [];
        this.previousCycles = {};
    }
    
    checkCycleChange(asset, cycles) {
        if (!this.previousCycles[asset]) {
            this.previousCycles[asset] = cycles;
            return null;
        }
        
        const prev = this.previousCycles[asset];
        this.previousCycles[asset] = cycles;
        
        if (!prev[0] || !cycles[0]) return null;
        
        const prevPeriod = prev[0].period;
        const currPeriod = cycles[0].period;
        
        const changePct = Math.abs(currPeriod - prevPeriod) / prevPeriod;
        
        if (changePct > 0.3) {
            return {
                type: 'CYCLE_SHIFT',
                asset,
                severity: changePct > 0.5 ? 'high' : 'medium',
                message: `Dominant cycle shifted from ${prevPeriod.toFixed(1)} to ${currPeriod.toFixed(1)} bars`,
                timestamp: new Date().toISOString()
            };
        }
        
        return null;
    }
    
    checkTrendReversal(asset, decomposition) {
        const trend = decomposition.trend;
        if (trend.length < 20) return null;
        
        const recentSlope = (trend[trend.length - 1] - trend[trend.length - 10]) / 10;
        const olderSlope = (trend[trend.length - 10] - trend[trend.length - 20]) / 10;
        
        if ((recentSlope > 0 && olderSlope < 0) || (recentSlope < 0 && olderSlope > 0)) {
            const direction = recentSlope > 0 ? 'bullish' : 'bearish';
            return {
                type: 'TREND_REVERSAL',
                asset,
                severity: 'high',
                message: `Potential ${direction} trend reversal detected`,
                timestamp: new Date().toISOString()
            };
        }
        
        return null;
    }
    
    processAnalysis(asset, cycles, decomposition) {
        const newAlerts = [];
        
        const cycleAlert = this.checkCycleChange(asset, cycles);
        if (cycleAlert) {
            newAlerts.push(cycleAlert);
            this.alerts.unshift(cycleAlert);
        }
        
        const trendAlert = this.checkTrendReversal(asset, decomposition);
        if (trendAlert) {
            newAlerts.push(trendAlert);
            this.alerts.unshift(trendAlert);
        }
        
        // Keep only last 50 alerts
        this.alerts = this.alerts.slice(0, 50);
        
        return newAlerts;
    }
    
    getAlerts() {
        return this.alerts;
    }
    
    clear() {
        this.alerts = [];
    }
}

// Global instance
const alertSystem = new AlertSystem();

// Export for use
window.SpectralAnalysis = {
    FFT,
    Wavelet,
    Decomposition,
    CycleDetector,
    AlertSystem,
    alertSystem
};
