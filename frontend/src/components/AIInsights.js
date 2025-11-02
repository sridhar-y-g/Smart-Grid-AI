import { useState, useEffect } from 'react';
import axios from 'axios';
import { Lightbulb, TrendingUp, AlertTriangle, Info, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AIInsights = () => {
  const [insightsData, setInsightsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${API}/ai-insights`);
        setInsightsData(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching AI insights:', error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 20000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!insightsData) {
    return (
      <div className="text-center text-gray-400 py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-4" />
        <p>Unable to load AI insights</p>
      </div>
    );
  }

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'optimization':
        return <TrendingUp className="w-6 h-6 text-blue-400" />;
      case 'forecast':
        return <Info className="w-6 h-6 text-purple-400" />;
      case 'alert':
        return <AlertTriangle className="w-6 h-6 text-yellow-400" />;
      case 'recommendation':
        return <Lightbulb className="w-6 h-6 text-green-400" />;
      default:
        return <Info className="w-6 h-6 text-gray-400" />;
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'optimization': return 'blue';
      case 'forecast': return 'purple';
      case 'alert': return 'yellow';
      case 'recommendation': return 'green';
      default: return 'gray';
    }
  };

  const getImpactBadge = (impact) => {
    const colors = {
      high: 'bg-red-500/20 text-red-400 border-red-500/30',
      medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      low: 'bg-green-500/20 text-green-400 border-green-500/30'
    };
    return colors[impact] || colors.low;
  };

  return (
    <div className="space-y-6" data-testid="ai-insights-container">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">AI-Powered Insights</h1>
        <p className="text-gray-400">Smart recommendations and predictive analytics</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card" data-testid="total-insights-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Insights</span>
            <Lightbulb className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-white">{insightsData.summary.total_insights}</p>
          <p className="text-xs text-gray-500 mt-1">Generated insights</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">High Impact</span>
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-red-400">{insightsData.summary.high_impact}</p>
          <p className="text-xs text-gray-500 mt-1">Requires attention</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">AI Confidence</span>
            <TrendingUp className="w-5 h-5 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">
            {(insightsData.insights.reduce((sum, i) => sum + i.confidence, 0) / insightsData.insights.length).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-500 mt-1">Average confidence</p>
        </div>
      </div>

      {/* Insights List */}
      <div className="space-y-4">
        {insightsData.insights.map((insight) => {
          const categoryColor = getCategoryColor(insight.category);
          return (
            <div 
              key={insight.id} 
              className="chart-container hover:border-blue-500/40 transition-all"
              data-testid={`insight-${insight.id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-3 flex-1">
                  {getCategoryIcon(insight.category)}
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{insight.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border bg-${categoryColor}-500/20 text-${categoryColor}-400 border-${categoryColor}-500/30`}>
                        {insight.category.toUpperCase()}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getImpactBadge(insight.impact)}`}>
                        {insight.impact.toUpperCase()} IMPACT
                      </span>
                    </div>
                    <p className="text-gray-300 leading-relaxed">{insight.description}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-700">
                <div>
                  <p className="text-gray-400 text-sm mb-1">Confidence Score</p>
                  <div className="flex items-center space-x-3">
                    <div className="flex-1 bg-slate-600 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full bg-${categoryColor}-500 transition-all`}
                        style={{ width: `${insight.confidence}%` }}
                      ></div>
                    </div>
                    <span className={`text-sm font-semibold text-${categoryColor}-400`}>
                      {insight.confidence.toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Generated</p>
                  <p className="text-white text-sm">
                    {new Date(insight.timestamp).toLocaleString('en-US', { 
                      month: 'short', 
                      day: 'numeric', 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI System Info */}
      <div className="stat-card bg-purple-900/20 border-purple-500/30">
        <h3 className="text-lg font-semibold text-white mb-3">AI System Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-3">Analysis Capabilities</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong>Load Forecasting:</strong> 24-hour demand predictions with 92% accuracy</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong>Pattern Recognition:</strong> Identifies consumption anomalies and optimization opportunities</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong>Predictive Maintenance:</strong> Equipment failure prediction up to 30 days in advance</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-400 mt-1">✓</span>
                <span><strong>Renewable Integration:</strong> Real-time optimization of renewable energy sources</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-medium text-purple-400 mb-3">Real-Time Processing</h4>
            <div className="space-y-3">
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-400 text-sm">Data Points Analyzed</span>
                  <span className="text-white font-semibold">1.2M / hour</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-2">
                  <div className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-400 text-sm">Model Accuracy</span>
                  <span className="text-green-400 font-semibold">94.2%</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '94.2%' }}></div>
                </div>
              </div>
              <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-400 text-sm">Response Time</span>
                  <span className="text-blue-400 font-semibold">&lt; 2 seconds</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: '98%' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIInsights;