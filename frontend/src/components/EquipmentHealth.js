import { useState, useEffect } from 'react';
import axios from 'axios';
import { Wrench, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EquipmentHealth = () => {
  const [equipmentData, setEquipmentData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${API}/equipment-health`);
        setEquipmentData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching equipment health:', error);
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

  if (!equipmentData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load equipment health data</p>
      </div>
    );
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'good':
        return <CheckCircle className="w-5 h-5 text-blue-400" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      default:
        return <AlertCircle className="w-5 h-5 text-red-400" />;
    }
  };

  const getHealthColor = (score) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#3b82f6';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const chartData = equipmentData.equipment.map(eq => ({
    name: eq.equipment_name.split(' ')[0],
    health: eq.health_score,
    failure: eq.failure_probability
  }));

  return (
    <div className="space-y-6" data-testid="equipment-health-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Equipment Health Monitoring</h1>
        <p className="text-gray-400">Predictive maintenance and equipment analytics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stat-card" data-testid="total-equipment-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Equipment</span>
            <Wrench className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white">{equipmentData.summary.total_equipment}</p>
          <p className="text-xs text-gray-500 mt-1">Active monitoring</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Critical Items</span>
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-red-400">{equipmentData.summary.critical_items}</p>
          <p className="text-xs text-gray-500 mt-1">Requires attention</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Avg Health Score</span>
            <CheckCircle className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{equipmentData.summary.average_health.toFixed(1)}%</p>
          <p className="text-xs text-gray-500 mt-1">System average</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Maintenance Alerts</span>
            <AlertCircle className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl font-bold text-yellow-400">{equipmentData.summary.maintenance_alerts}</p>
          <p className="text-xs text-gray-500 mt-1">Pending actions</p>
        </div>
      </div>

      {/* Health Score Chart */}
      <div className="chart-container" data-testid="health-chart">
        <h3 className="text-xl font-semibold text-white mb-4">Equipment Health & Failure Risk</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="name" 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
            />
            <YAxis 
              stroke="#94a3b8"
              tick={{ fontSize: 12 }}
              label={{ value: 'Score (%)', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8' } }}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px' }}
              labelStyle={{ color: '#fff' }}
            />
            <Legend />
            <Bar dataKey="health" name="Health Score" radius={[8, 8, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getHealthColor(entry.health)} />
              ))}
            </Bar>
            <Bar dataKey="failure" name="Failure Risk" fill="#ef4444" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Equipment Details */}
      <div className="grid grid-cols-1 gap-6">
        {equipmentData.equipment.map((equipment) => (
          <div 
            key={equipment.id} 
            className={`chart-container ${
              equipment.status === 'warning' ? 'border-yellow-500/40' : ''
            }`}
            data-testid={`equipment-${equipment.id}`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                {getStatusIcon(equipment.status)}
                <div>
                  <h3 className="text-lg font-semibold text-white">{equipment.equipment_name}</h3>
                  <p className="text-sm text-gray-400 capitalize">{equipment.equipment_type.replace('_', ' ')}</p>
                </div>
              </div>
              <div className="mt-3 md:mt-0">
                <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                  equipment.status === 'healthy' ? 'bg-green-500/20 text-green-400' :
                  equipment.status === 'good' ? 'bg-blue-500/20 text-blue-400' :
                  equipment.status === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-red-500/20 text-red-400'
                }`}>{equipment.status.toUpperCase()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <p className="text-gray-400 text-sm mb-1">Health Score</p>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-slate-600 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{ 
                        width: `${equipment.health_score}%`,
                        backgroundColor: getHealthColor(equipment.health_score)
                      }}
                    ></div>
                  </div>
                  <span 
                    className="text-sm font-semibold"
                    style={{ color: getHealthColor(equipment.health_score) }}
                  >
                    {equipment.health_score.toFixed(0)}%
                  </span>
                </div>
              </div>

              <div>
                <p className="text-gray-400 text-sm mb-1">Temperature</p>
                <p className={`text-lg font-semibold ${
                  equipment.temperature > 80 ? 'text-red-400' :
                  equipment.temperature > 70 ? 'text-yellow-400' : 'text-green-400'
                }`}>{equipment.temperature.toFixed(1)}°C</p>
              </div>

              <div>
                <p className="text-gray-400 text-sm mb-1">Vibration</p>
                <p className={`text-lg font-semibold ${
                  equipment.vibration_level > 3.5 ? 'text-red-400' :
                  equipment.vibration_level > 2.5 ? 'text-yellow-400' : 'text-green-400'
                }`}>{equipment.vibration_level.toFixed(1)} mm/s</p>
              </div>

              <div>
                <p className="text-gray-400 text-sm mb-1">Failure Risk</p>
                <p className={`text-lg font-semibold ${
                  equipment.failure_probability > 20 ? 'text-red-400' :
                  equipment.failure_probability > 10 ? 'text-yellow-400' : 'text-green-400'
                }`}>{equipment.failure_probability.toFixed(0)}%</p>
              </div>

              <div>
                <p className="text-gray-400 text-sm mb-1">Status</p>
                <div className="flex items-center space-x-1">
                  <div className={`w-2 h-2 rounded-full ${
                    equipment.status === 'healthy' ? 'bg-green-400' :
                    equipment.status === 'good' ? 'bg-blue-400' :
                    equipment.status === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                  } animate-pulse`}></div>
                  <span className="text-sm text-white capitalize">{equipment.status}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700">
              <p className="text-sm font-medium text-gray-400 mb-2">Maintenance Recommendation</p>
              <p className="text-white">{equipment.maintenance_recommendation}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Predictive Insights */}
      <div className="stat-card bg-purple-900/20 border-purple-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">AI-Powered Maintenance Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-2">Immediate Actions</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              {equipmentData.equipment
                .filter(eq => eq.status === 'warning')
                .map(eq => (
                  <li key={eq.id} className="flex items-start space-x-2">
                    <span className="text-yellow-400 mt-1">⚠️</span>
                    <span>{eq.equipment_name}: {eq.maintenance_recommendation}</span>
                  </li>
                ))}
              {equipmentData.equipment.filter(eq => eq.status === 'warning').length === 0 && (
                <li className="text-green-400">No immediate maintenance required</li>
              )}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-2">Optimization Tips</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Schedule preventive maintenance during low-demand hours (2-5 AM)</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Implement predictive oil analysis for transformers to extend lifespan</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Upgrade cooling systems on high-temperature equipment to improve efficiency</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EquipmentHealth;