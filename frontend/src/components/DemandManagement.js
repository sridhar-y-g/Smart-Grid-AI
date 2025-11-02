import { useState, useEffect } from 'react';
import axios from 'axios';
import { Zap, Clock, TrendingDown, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DemandManagement = () => {
  const [demandData, setDemandData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${API}/demand-management`);
        setDemandData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching demand management data:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleDeviceControl = async (deviceId, action) => {
    try {
      await axios.post(`${API}/demand-management/control?device_id=${deviceId}&action=${action}`);
      toast.success(`Device control action '${action}' executed successfully`);
    } catch (error) {
      console.error('Error controlling device:', error);
      toast.error('Failed to control device');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!demandData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load demand management data</p>
      </div>
    );
  }

  const getDeviceIcon = (type) => {
    switch (type) {
      case 'hvac': return '🌡️';
      case 'ev_charger': return '🔌';
      case 'water_heater': return '💧';
      default: return '⚡';
    }
  };

  return (
    <div className="space-y-6" data-testid="demand-management-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Demand-Side Management</h1>
        <p className="text-gray-400">Smart device control and energy optimization</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stat-card" data-testid="total-devices-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Devices</span>
            <Zap className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white">{demandData.summary.total_devices}</p>
          <p className="text-xs text-gray-500 mt-1">Under management</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Active Controls</span>
            <Clock className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{demandData.summary.active_controls}</p>
          <p className="text-xs text-gray-500 mt-1">Currently controlled</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Current Consumption</span>
            <Zap className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-3xl font-bold text-white">{demandData.summary.total_consumption.toFixed(1)} kW</p>
          <p className="text-xs text-gray-500 mt-1">Total load</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Potential Savings</span>
            <TrendingDown className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{demandData.summary.potential_savings.toFixed(1)} kW</p>
          <p className="text-xs text-gray-500 mt-1">{demandData.summary.savings_percentage.toFixed(1)}% reduction</p>
        </div>
      </div>

      {/* Devices List */}
      <div className="space-y-4">
        {demandData.devices.map((device) => (
          <div 
            key={device.id} 
            className={`chart-container ${
              device.status === 'delayed' ? 'border-yellow-500/40' :
              device.status === 'reduced' ? 'border-blue-500/40' : ''
            }`}
            data-testid={`device-${device.id}`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between">
              <div className="flex items-center space-x-4 mb-4 md:mb-0">
                <div className="text-4xl">{getDeviceIcon(device.device_type)}</div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{device.device_name}</h3>
                  <p className="text-sm text-gray-400 capitalize">{device.device_type.replace('_', ' ')}</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div>
                  <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                    device.status === 'active' ? 'bg-green-500/20 text-green-400' :
                    device.status === 'delayed' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>{device.status.toUpperCase()}</span>
                </div>
                
                <div className="flex space-x-2">
                  {device.status === 'active' && (
                    <>
                      <button
                        onClick={() => handleDeviceControl(device.id, 'delay')}
                        className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-md text-sm font-medium transition-colors"
                        data-testid={`delay-btn-${device.id}`}
                      >
                        Delay
                      </button>
                      <button
                        onClick={() => handleDeviceControl(device.id, 'reduce')}
                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
                        data-testid={`reduce-btn-${device.id}`}
                      >
                        Reduce
                      </button>
                    </>
                  )}
                  {device.status !== 'active' && (
                    <button
                      onClick={() => handleDeviceControl(device.id, 'restore')}
                      className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
                      data-testid={`restore-btn-${device.id}`}
                    >
                      Restore
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Power Consumption</p>
                <p className="text-2xl font-bold text-white">{device.power_consumption.toFixed(1)} kW</p>
                <p className="text-xs text-gray-500 mt-1">Current draw</p>
              </div>

              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Potential Savings</p>
                <p className="text-2xl font-bold text-green-400">{device.potential_savings.toFixed(1)} kW</p>
                <p className="text-xs text-gray-500 mt-1">If controlled</p>
              </div>

              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Savings Ratio</p>
                <p className="text-2xl font-bold text-blue-400">
                  {((device.potential_savings / device.power_consumption) * 100).toFixed(0)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Reduction potential</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700">
              <p className="text-sm font-medium text-gray-400 mb-1">Control Action</p>
              <p className="text-white">{device.control_action}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Optimization Strategy */}
      <div className="stat-card bg-blue-900/20 border-blue-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">Demand Response Strategy</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-blue-400 mb-2">Peak Shaving</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>EV charging automatically delayed to off-peak hours (11 PM - 6 AM)</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>HVAC systems pre-cooled buildings before peak demand</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Water heaters scheduled during low-cost periods</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-blue-400 mb-2">Real-Time Optimization</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Monitoring grid frequency for demand response triggers</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Balancing renewable generation with flexible loads</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Coordinating device schedules for maximum efficiency</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-blue-700">
          <h4 className="text-sm font-medium text-blue-400 mb-2">Energy Savings Impact</h4>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-green-400">{demandData.summary.potential_savings.toFixed(0)} kW</p>
              <p className="text-xs text-gray-400 mt-1">Immediate Savings</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-400">
                ${(demandData.summary.potential_savings * 0.15 * 24).toFixed(0)}
              </p>
              <p className="text-xs text-gray-400 mt-1">Daily Cost Savings</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-400">
                {(demandData.summary.potential_savings * 0.5).toFixed(0)} kg
              </p>
              <p className="text-xs text-gray-400 mt-1">CO2 Reduction/hour</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemandManagement;