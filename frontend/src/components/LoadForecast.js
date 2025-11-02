import { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LoadForecast = () => {
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        const response = await axios.get(`${API}/load-forecast`);
        setForecastData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching forecast:', error);
        setLoading(false);
      }
    };

    fetchForecast();
    const interval = setInterval(fetchForecast, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!forecastData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load forecast data</p>
      </div>
    );
  }

  // Combine historical and forecast data
  const combinedData = [
    ...forecastData.historical.map(d => ({
      time: new Date(d.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      load: d.actual_load,
      type: 'historical'
    })),
    ...forecastData.forecast.map(d => ({
      time: new Date(d.forecast_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      load: d.predicted_load,
      lower: d.confidence_interval_lower,
      upper: d.confidence_interval_upper,
      type: 'forecast'
    }))
  ];

  // Peak prediction
  const peakLoad = Math.max(...forecastData.forecast.map(d => d.predicted_load));
  const peakTime = forecastData.forecast.find(d => d.predicted_load === peakLoad);

  return (
    <div className="space-y-6" data-testid="load-forecast-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Load Forecasting</h1>
        <p className="text-gray-400">AI-powered 24-hour energy demand predictions</p>
      </div>

      {/* Key Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card" data-testid="peak-load-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Predicted Peak Load</span>
            <TrendingUp className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-white">{peakLoad.toFixed(1)} MW</p>
          <p className="text-xs text-gray-500 mt-1">
            Expected at {new Date(peakTime.forecast_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Avg Forecast Load</span>
            <TrendingUp className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white">
            {(forecastData.forecast.reduce((sum, d) => sum + d.predicted_load, 0) / forecastData.forecast.length).toFixed(1)} MW
          </p>
          <p className="text-xs text-gray-500 mt-1">Next 24 hours average</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Forecast Confidence</span>
            <TrendingUp className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">92%</p>
          <p className="text-xs text-gray-500 mt-1">Model accuracy</p>
        </div>
      </div>

      {/* Main Forecast Chart */}
      <div className="chart-container" data-testid="forecast-chart">
        <h3 className="text-xl font-semibold text-white mb-4">24-Hour Load Forecast</h3>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={combinedData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="time" 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
            />
            <YAxis 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
              label={{ value: 'Load (MW)', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8' } }}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px' }}
              labelStyle={{ color: '#fff' }}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="upper"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.1}
              name="Upper Confidence"
            />
            <Area
              type="monotone"
              dataKey="load"
              stroke="#10b981"
              fill="#10b981"
              fillOpacity={0.6}
              name="Load"
            />
            <Area
              type="monotone"
              dataKey="lower"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.1}
              name="Lower Confidence"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Hourly Breakdown */}
      <div className="chart-container">
        <h3 className="text-xl font-semibold text-white mb-4">Hourly Forecast Details</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left text-gray-400 font-medium py-3 px-4">Time</th>
                <th className="text-right text-gray-400 font-medium py-3 px-4">Predicted Load</th>
                <th className="text-right text-gray-400 font-medium py-3 px-4">Confidence Range</th>
                <th className="text-right text-gray-400 font-medium py-3 px-4">Change</th>
              </tr>
            </thead>
            <tbody>
              {forecastData.forecast.slice(0, 12).map((item, index) => {
                const prevLoad = index > 0 ? forecastData.forecast[index - 1].predicted_load : item.predicted_load;
                const change = ((item.predicted_load - prevLoad) / prevLoad * 100);
                return (
                  <tr key={index} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="py-3 px-4 text-white">
                      {new Date(item.forecast_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 text-white text-right font-semibold">
                      {item.predicted_load.toFixed(1)} MW
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-right">
                      {item.confidence_interval_lower.toFixed(1)} - {item.confidence_interval_upper.toFixed(1)} MW
                    </td>
                    <td className={`py-3 px-4 text-right font-semibold ${
                      change > 0 ? 'text-red-400' : change < 0 ? 'text-green-400' : 'text-gray-400'
                    }`}>
                      {change > 0 ? '+' : ''}{change.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommendations */}
      <div className="stat-card bg-blue-900/20 border-blue-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">AI Recommendations</h3>
        <ul className="space-y-2 text-gray-300">
          <li className="flex items-start space-x-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>Peak load expected at {new Date(peakTime.forecast_time).toLocaleTimeString()}. Consider pre-cooling strategies for commercial buildings.</span>
          </li>
          <li className="flex items-start space-x-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>Schedule non-essential loads during off-peak hours (11 PM - 6 AM) to reduce strain.</span>
          </li>
          <li className="flex items-start space-x-2">
            <span className="text-blue-400 mt-1">•</span>
            <span>Activate demand response programs 2 hours before peak to smooth load curve.</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default LoadForecast;