import { useState, useEffect } from 'react';
import '@/App.css';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import axios from 'axios';
import Dashboard from './components/Dashboard';
import LoadForecast from './components/LoadForecast';
import RenewableEnergy from './components/RenewableEnergy';
import EquipmentHealth from './components/EquipmentHealth';
import DemandManagement from './components/DemandManagement';
import AIInsights from './components/AIInsights';
import CarbonFootprint from './components/CarbonFootprint';
import { Zap, Activity, Wind, Wrench, Gauge, Lightbulb, Leaf } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Layout = ({ children }) => {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        await axios.get(`${API}/`);
        setIsOnline(true);
      } catch (e) {
        setIsOnline(false);
      }
    };
    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <nav className="bg-slate-900/80 backdrop-blur-md border-b border-blue-500/20 sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <Zap className="w-8 h-8 text-blue-400" />
              <span className="text-xl font-bold text-white">Smart Grid AI</span>
            </div>
            
            <div className="flex items-center space-x-1">
              <NavLink
                to="/"
                data-testid="nav-dashboard"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Activity className="w-4 h-4 inline mr-1" />
                Dashboard
              </NavLink>
              <NavLink
                to="/forecast"
                data-testid="nav-forecast"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Gauge className="w-4 h-4 inline mr-1" />
                Forecast
              </NavLink>
              <NavLink
                to="/renewable"
                data-testid="nav-renewable"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Wind className="w-4 h-4 inline mr-1" />
                Renewable
              </NavLink>
              <NavLink
                to="/equipment"
                data-testid="nav-equipment"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Wrench className="w-4 h-4 inline mr-1" />
                Equipment
              </NavLink>
              <NavLink
                to="/demand"
                data-testid="nav-demand"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Zap className="w-4 h-4 inline mr-1" />
                Demand
              </NavLink>
              <NavLink
                to="/insights"
                data-testid="nav-insights"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Lightbulb className="w-4 h-4 inline mr-1" />
                AI Insights
              </NavLink>
              <NavLink
                to="/carbon"
                data-testid="nav-carbon"
                className={({ isActive }) =>
                  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Leaf className="w-4 h-4 inline mr-1" />
                Carbon
              </NavLink>
            </div>

            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
              <span className="text-sm text-gray-400">{isOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="bg-slate-900/50 backdrop-blur-md border-t border-blue-500/20 mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-gray-400 text-sm">
          <p>Smart Grid AI Optimization System - Powered by Sustainable AI</p>
        </div>
      </footer>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/forecast" element={<LoadForecast />} />
            <Route path="/renewable" element={<RenewableEnergy />} />
            <Route path="/equipment" element={<EquipmentHealth />} />
            <Route path="/demand" element={<DemandManagement />} />
            <Route path="/insights" element={<AIInsights />} />
            <Route path="/carbon" element={<CarbonFootprint />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </div>
  );
}

export default App;