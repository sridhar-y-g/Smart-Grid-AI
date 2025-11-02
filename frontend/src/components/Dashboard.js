import { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Wind, Zap, TrendingUp, AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const response = await axios.get(`${API}/dashboard/overview`);
        setOverview(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching overview:', error);
        setLoading(false);
      }
    };

    fetchOverview();
    const interval = setInterval(fetchOverview, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load dashboard data</p>
      </div>
    );
  }

  const { energy_data, renewable_sources, grid_nodes, metrics } = overview;

  // Prepare chart data
  const energyMixData = [
    { name: 'Renewable', value: energy_data.renewable_generation, color: '#10b981' },
    { name: 'Fossil', value: energy_data.fossil_generation, color: '#ef4444' }
  ];

  return (
    <div className="space-y-6" data-testid="dashboard-container">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Smart Grid Dashboard</h1>
        <p className="text-gray-400">Real-time energy management and optimization</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat-card" data-testid="metric-consumption">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Load</span>
            <Zap className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl font-bold text-white">{energy_data.total_consumption.toFixed(1)} MW</p>
          <p className="text-xs text-gray-500 mt-1">Current consumption</p>
        </div>

        <div className="stat-card" data-testid="metric-renewable">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Renewable Energy</span>
            <Wind className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{metrics.renewable_percentage.toFixed(1)}%</p>
          <p className="text-xs text-gray-500 mt-1">{energy_data.renewable_generation.toFixed(1)} MW generated</p>
        </div>

        <div className="stat-card" data-testid="metric-efficiency">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Grid Efficiency</span>
            <TrendingUp className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-blue-400">{metrics.grid_efficiency.toFixed(1)}%</p>
          <p className="text-xs text-gray-500 mt-1">System performance</p>
        </div>

        <div className="stat-card" data-testid="metric-carbon">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Carbon Saved Today</span>
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{metrics.carbon_saved_today.toFixed(1)} tons</p>
          <p className="text-xs text-gray-500 mt-1">CO2 emissions reduced</p>
        </div>
      </div>

      {/* Energy Mix and Grid Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Energy Mix Chart */}
        <div className="chart-container" data-testid="energy-mix-chart">
          <h3 className="text-xl font-semibold text-white mb-4">Energy Generation Mix</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={energyMixData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {energyMixData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px' }}
                labelStyle={{ color: '#fff' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-400 text-sm">Total Generation</p>
              <p className="text-white font-semibold">{energy_data.total_generation.toFixed(1)} MW</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">Carbon Intensity</p>
              <p className="text-white font-semibold">{energy_data.carbon_intensity.toFixed(0)} gCO2/kWh</p>
            </div>
          </div>
        </div>

        {/* Grid Nodes Status */}
        <div className="chart-container" data-testid="grid-nodes-status">
          <h3 className="text-xl font-semibold text-white mb-4">Grid Nodes Status</h3>
          <div className="space-y-4">
            {grid_nodes.map((node) => (
              <div key={node.id} className="bg-slate-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${
                      node.status === 'online' ? 'bg-green-400' :
                      node.status === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                    } animate-pulse`}></div>
                    <span className="text-white font-medium">{node.name}</span>
                  </div>
                  <span className="text-gray-400 text-sm capitalize">{node.type}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400">Health Score</p>
                    <p className={`font-semibold ${
                      node.health_score >= 85 ? 'text-green-400' :
                      node.health_score >= 70 ? 'text-yellow-400' : 'text-red-400'
                    }`}>{node.health_score.toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Current Load</p>
                    <p className="text-white font-semibold">{node.current_load.toFixed(1)} MW</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-700">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Total Nodes:</span>
              <span className="text-white font-semibold">{metrics.total_nodes}</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-400">Healthy Nodes:</span>
              <span className="text-green-400 font-semibold">{metrics.healthy_nodes}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Renewable Sources */}
      <div className="chart-container" data-testid="renewable-sources">
        <h3 className="text-xl font-semibold text-white mb-4">Renewable Energy Sources</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {renewable_sources.map((source) => (
            <div key={source.id} className="bg-slate-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  {source.type === 'solar' && <span className="text-2xl">☀️</span>}
                  {source.type === 'wind' && <span className="text-2xl">💨</span>}
                  {source.type === 'hydro' && <span className="text-2xl">💧</span>}
                  <span className="text-white font-medium">{source.name}</span>
                </div>
                <span className={`px-2 py-1 rounded text-xs ${
                  source.status === 'active' ? 'bg-green-500/20 text-green-400' :
                  source.status === 'idle' ? 'bg-gray-500/20 text-gray-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>{source.status}</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Output</span>
                  <span className="text-white font-semibold">{source.current_output.toFixed(1)} / {source.capacity.toFixed(1)} MW</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${(source.current_output / source.capacity * 100)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Efficiency</span>
                  <span className="text-green-400 font-semibold">{source.efficiency.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grid Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <h3 className="text-lg font-semibold text-white mb-4">Grid Parameters</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Frequency</span>
              <span className="text-white font-semibold">{energy_data.grid_frequency.toFixed(2)} Hz</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Voltage</span>
              <span className="text-white font-semibold">{energy_data.voltage.toFixed(1)} kV</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Power Factor</span>
              <span className="text-green-400 font-semibold">0.98</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <h3 className="text-lg font-semibold text-white mb-4">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Grid Stability</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-slate-600 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }}></div>
                </div>
                <span className="text-green-400 text-sm font-semibold">95%</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Load Balance</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-slate-600 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: '88%' }}></div>
                </div>
                <span className="text-blue-400 text-sm font-semibold">88%</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Renewable Integration</span>
              <div className="flex items-center space-x-2">
                <div className="w-24 bg-slate-600 rounded-full h-2">
                  <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${metrics.renewable_percentage}%` }}></div>
                </div>
                <span className="text-purple-400 text-sm font-semibold">{metrics.renewable_percentage.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;