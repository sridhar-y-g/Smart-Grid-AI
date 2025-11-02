import { useState, useEffect } from 'react';
import axios from 'axios';
import { Leaf, TrendingDown, Award, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CarbonFootprint = () => {
  const [carbonData, setCarbonData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${API}/carbon-footprint`);
        setCarbonData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching carbon footprint:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!carbonData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load carbon footprint data</p>
      </div>
    );
  }

  const chartData = carbonData.historical.map(d => ({
    date: d.date.split('-').slice(1).join('/'),
    emissions: d.total_emissions,
    renewable: d.renewable_percentage,
    saved: d.carbon_saved
  }));

  return (
    <div className="space-y-6" data-testid="carbon-footprint-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Carbon Footprint Tracking</h1>
        <p className="text-gray-400">Environmental impact and sustainability metrics</p>
      </div>

      {/* Current Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stat-card" data-testid="carbon-intensity-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Carbon Intensity</span>
            <Leaf className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-white">{carbonData.current.carbon_intensity.toFixed(0)}</p>
          <p className="text-xs text-gray-500 mt-1">gCO2/kWh</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Renewable Energy</span>
            <TrendingDown className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{carbonData.current.renewable_percentage.toFixed(1)}%</p>
          <p className="text-xs text-gray-500 mt-1">Current usage</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Emissions Today</span>
            <Leaf className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl font-bold text-white">{carbonData.current.emissions_today.toFixed(1)}</p>
          <p className="text-xs text-gray-500 mt-1">tons CO2</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Carbon Saved (Month)</span>
            <Award className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{carbonData.monthly.carbon_saved.toFixed(1)}</p>
          <p className="text-xs text-gray-500 mt-1">tons CO2</p>
        </div>
      </div>

      {/* Monthly Summary */}
      <div className="chart-container bg-gradient-to-br from-green-900/20 to-blue-900/20 border-green-500/30">
        <h3 className="text-xl font-semibold text-white mb-4">Monthly Environmental Impact</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-2">Total Emissions</p>
            <p className="text-3xl font-bold text-white">{carbonData.monthly.total_emissions.toFixed(0)}</p>
            <p className="text-xs text-gray-500 mt-1">tons CO2</p>
          </div>
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-2">Carbon Saved</p>
            <p className="text-3xl font-bold text-green-400">{carbonData.monthly.carbon_saved.toFixed(0)}</p>
            <p className="text-xs text-gray-500 mt-1">tons CO2</p>
          </div>
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-2">Avg Renewable</p>
            <p className="text-3xl font-bold text-blue-400">{carbonData.monthly.average_renewable_percentage.toFixed(1)}%</p>
            <p className="text-xs text-gray-500 mt-1">This month</p>
          </div>
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-2">Emissions Reduction</p>
            <p className="text-3xl font-bold text-purple-400">{carbonData.monthly.emissions_reduction.toFixed(1)}%</p>
            <p className="text-xs text-gray-500 mt-1">Improvement</p>
          </div>
        </div>
      </div>

      {/* Emissions Trend Chart */}
      <div className="chart-container" data-testid="emissions-chart">
        <h3 className="text-xl font-semibold text-white mb-4">Emissions Trend (Last 14 Days)</h3>
        <ResponsiveContainer width="100%" height={350}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorEmissions" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="date" 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
            />
            <YAxis 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
              label={{ value: 'Tons CO2', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8' } }}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px' }}
              labelStyle={{ color: '#fff' }}
            />
            <Legend />
            <Area 
              type="monotone" 
              dataKey="emissions" 
              stroke="#ef4444" 
              fillOpacity={1} 
              fill="url(#colorEmissions)" 
              name="Total Emissions"
            />
            <Area 
              type="monotone" 
              dataKey="saved" 
              stroke="#10b981" 
              fillOpacity={1} 
              fill="url(#colorSaved)" 
              name="Carbon Saved"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Renewable Percentage Trend */}
      <div className="chart-container" data-testid="renewable-trend-chart">
        <h3 className="text-xl font-semibold text-white mb-4">Renewable Energy Usage Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="date" 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
            />
            <YAxis 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
              label={{ value: 'Renewable %', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8' } }}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px' }}
              labelStyle={{ color: '#fff' }}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="renewable" 
              stroke="#10b981" 
              strokeWidth={3}
              dot={{ fill: '#10b981', r: 4 }}
              name="Renewable Energy %"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Environmental Impact */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="stat-card bg-green-900/20 border-green-500/30">
          <h3 className="text-lg font-semibold text-white mb-3">Carbon Savings Equivalents</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🌳</span>
                <span className="text-gray-300">Trees Planted</span>
              </div>
              <span className="text-white font-semibold">{(carbonData.monthly.carbon_saved * 45).toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🚗</span>
                <span className="text-gray-300">Miles Not Driven</span>
              </div>
              <span className="text-white font-semibold">{(carbonData.monthly.carbon_saved * 2500).toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">💡</span>
                <span className="text-gray-300">Homes Powered (1 day)</span>
              </div>
              <span className="text-white font-semibold">{(carbonData.monthly.carbon_saved / 0.5).toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">📱</span>
                <span className="text-gray-300">Smartphones Charged</span>
              </div>
              <span className="text-white font-semibold">{(carbonData.monthly.carbon_saved * 121500).toFixed(0)}</span>
            </div>
          </div>
        </div>

        <div className="stat-card bg-blue-900/20 border-blue-500/30">
          <h3 className="text-lg font-semibold text-white mb-3">Sustainability Goals</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300 text-sm">50% Renewable Energy</span>
                <span className="text-green-400 font-semibold">{carbonData.monthly.average_renewable_percentage.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-slate-600 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(carbonData.monthly.average_renewable_percentage * 2, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 50% by 2025</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300 text-sm">30% Emissions Reduction</span>
                <span className="text-blue-400 font-semibold">{carbonData.monthly.emissions_reduction.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-slate-600 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all"
                  style={{ width: `${Math.min(carbonData.monthly.emissions_reduction / 30 * 100, 100)}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 30% by 2026</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300 text-sm">Carbon Neutral Operations</span>
                <span className="text-purple-400 font-semibold">In Progress</span>
              </div>
              <div className="w-full bg-slate-600 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all"
                  style={{ width: '45%' }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 100% by 2030</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="stat-card bg-purple-900/20 border-purple-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">Carbon Reduction Strategies</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-2">Active Measures</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Increased renewable energy integration to {carbonData.current.renewable_percentage.toFixed(0)}%</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Peak load shifting reducing fossil fuel backup generation</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Demand response programs optimizing energy consumption patterns</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-2">Future Opportunities</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Add 50 MW solar capacity to achieve 60% renewable energy</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Implement battery storage for better renewable integration</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Expand EV charging infrastructure for transportation electrification</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarbonFootprint;
