import { useState, useEffect } from 'react';
import axios from 'axios';
import { Wind, Sun, Droplets, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RenewableEnergy = () => {
  const [renewableData, setRenewableData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${API}/renewable-energy`);
        setRenewableData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching renewable energy data:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!renewableData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load renewable energy data</p>
      </div>
    );
  }

  const getSourceIcon = (type) => {
    switch (type) {
      case 'solar': return <Sun className="w-6 h-6 text-yellow-400" />;
      case 'wind': return <Wind className="w-6 h-6 text-blue-400" />;
      case 'hydro': return <Droplets className="w-6 h-6 text-cyan-400" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6" data-testid="renewable-energy-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Renewable Energy Sources</h1>
        <p className="text-gray-400">Real-time monitoring and 24-hour forecasts</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card" data-testid="total-output-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Output</span>
            <Wind className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-white">{renewableData.summary.total_output.toFixed(1)} MW</p>
          <p className="text-xs text-gray-500 mt-1">Current generation</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Capacity</span>
            <Wind className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white">{renewableData.summary.total_capacity.toFixed(1)} MW</p>
          <p className="text-xs text-gray-500 mt-1">Installed capacity</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Capacity Utilization</span>
            <Wind className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{renewableData.summary.capacity_utilization.toFixed(1)}%</p>
          <p className="text-xs text-gray-500 mt-1">System efficiency</p>
        </div>
      </div>

      {/* Source Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {renewableData.sources.map((source) => (
          <div key={source.id} className="chart-container" data-testid={`source-${source.type}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                {getSourceIcon(source.type)}
                <div>
                  <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                  <p className="text-sm text-gray-400">{source.location}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                source.status === 'active' ? 'bg-green-500/20 text-green-400' :
                source.status === 'idle' ? 'bg-gray-500/20 text-gray-400' :
                'bg-yellow-500/20 text-yellow-400'
              }`}>{source.status}</span>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Current Output</span>
                  <span className="text-white font-semibold">{source.current_output.toFixed(1)} MW</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all"
                    style={{ width: `${(source.current_output / source.capacity * 100)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs mt-1 text-gray-500">
                  <span>0 MW</span>
                  <span>{source.capacity.toFixed(1)} MW</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Efficiency</p>
                  <p className="text-white font-semibold">{source.efficiency.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Weather</p>
                  <p className="text-white font-semibold text-sm">{source.weather_condition}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700">
                <h4 className="text-sm font-medium text-gray-400 mb-3">24-Hour Forecast</h4>
                <ResponsiveContainer width="100%" height={150}>
                  <LineChart data={source.forecast_24h.map((value, index) => ({ hour: index, output: value }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis 
                      dataKey="hour" 
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                      label={{ value: 'Hours', position: 'insideBottom', offset: -5, style: { fill: '#94a3b8', fontSize: 10 } }}
                    />
                    <YAxis 
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                      width={40}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px', fontSize: '12px' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="output" 
                      stroke={source.type === 'solar' ? '#facc15' : source.type === 'wind' ? '#3b82f6' : '#06b6d4'}
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Optimization Insights */}
      <div className="stat-card bg-green-900/20 border-green-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">Integration Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-green-400 mb-2">Current Status</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>All renewable sources operating within normal parameters</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Grid frequency stable at 50Hz with renewable integration</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Reactive power compensation active for wind farms</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-green-400 mb-2">Recommendations</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Solar output will peak in 3 hours - reduce fossil backup generation</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Wind forecast shows 15% increase tonight - prepare for increased capacity</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Hydro plant at optimal flow - maintain current output levels</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RenewableEnergy;