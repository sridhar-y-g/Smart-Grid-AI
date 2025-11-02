from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import random
import numpy as np
from sklearn.linear_model import LinearRegression
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# LLM Integration Setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== DATA MODELS ====================

class GridNode(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # "substation", "transformer", "distribution"
    location: str
    status: str  # "online", "offline", "warning"
    capacity: float  # in MW
    current_load: float  # in MW
    health_score: float  # 0-100
    last_maintenance: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class EnergyData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_consumption: float  # in MW
    total_generation: float  # in MW
    renewable_generation: float  # in MW
    fossil_generation: float  # in MW
    grid_frequency: float  # in Hz
    voltage: float  # in kV
    carbon_intensity: float  # in gCO2/kWh


class RenewableSource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # "solar", "wind", "hydro"
    capacity: float  # in MW
    current_output: float  # in MW
    efficiency: float  # percentage
    location: str
    status: str  # "active", "idle", "maintenance"
    weather_condition: Optional[str] = None
    forecast_24h: Optional[List[float]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class EquipmentHealth(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    equipment_id: str
    equipment_name: str
    equipment_type: str
    health_score: float  # 0-100
    temperature: float  # in Celsius
    vibration_level: float
    failure_probability: float  # 0-100
    maintenance_recommendation: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DemandResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    device_id: str
    device_name: str
    device_type: str  # "hvac", "ev_charger", "water_heater"
    status: str  # "active", "delayed", "reduced"
    power_consumption: float  # in kW
    potential_savings: float  # in kW
    control_action: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AIInsight(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str  # "forecast", "optimization", "alert", "recommendation"
    title: str
    description: str
    confidence: float  # 0-100
    impact: str  # "high", "medium", "low"
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LoadForecast(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    forecast_time: datetime
    predicted_load: float  # in MW
    confidence_interval_lower: float
    confidence_interval_upper: float
    actual_load: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ==================== HELPER FUNCTIONS ====================

def generate_realistic_energy_data() -> Dict[str, Any]:
    """Generate realistic simulated energy data"""
    hour = datetime.now().hour
    
    # Base load varies by time of day
    base_consumption = 150 + 50 * np.sin((hour - 6) * np.pi / 12)  # Peak at 6 PM
    total_consumption = base_consumption + random.uniform(-10, 10)
    
    # Renewable generation (solar peaks at noon, wind is variable)
    solar_output = 40 * max(0, np.sin((hour - 6) * np.pi / 12)) if 6 <= hour <= 18 else 0
    wind_output = 30 + random.uniform(-10, 10)
    renewable_generation = solar_output + wind_output
    
    fossil_generation = max(0, total_consumption - renewable_generation)
    total_generation = renewable_generation + fossil_generation
    
    # Carbon intensity (lower when more renewables)
    renewable_ratio = renewable_generation / total_generation if total_generation > 0 else 0
    carbon_intensity = 800 * (1 - renewable_ratio) + 50 * renewable_ratio
    
    return {
        "total_consumption": round(total_consumption, 2),
        "total_generation": round(total_generation, 2),
        "renewable_generation": round(renewable_generation, 2),
        "fossil_generation": round(fossil_generation, 2),
        "grid_frequency": round(50.0 + random.uniform(-0.1, 0.1), 2),
        "voltage": round(230.0 + random.uniform(-5, 5), 2),
        "carbon_intensity": round(carbon_intensity, 2)
    }


def predict_load(hours_ahead: int = 24) -> List[Dict[str, Any]]:
    """Predict energy load for the next N hours using simple regression"""
    current_time = datetime.now(timezone.utc)
    predictions = []
    
    for h in range(hours_ahead):
        forecast_time = current_time + timedelta(hours=h)
        hour = forecast_time.hour
        
        # Simple pattern-based prediction
        base_load = 150 + 50 * np.sin((hour - 6) * np.pi / 12)
        predicted = base_load + random.uniform(-5, 5)
        
        predictions.append({
            "forecast_time": forecast_time.isoformat(),
            "predicted_load": round(predicted, 2),
            "confidence_interval_lower": round(predicted - 10, 2),
            "confidence_interval_upper": round(predicted + 10, 2)
        })
    
    return predictions


async def generate_ai_insight(category: str, context: Dict[str, Any]) -> str:
    """Generate AI-powered insights using LLM"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"smart-grid-{uuid.uuid4()}",
            system_message="You are an expert AI system for smart grid optimization and energy management. Provide concise, actionable insights."
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"""
        Analyze this smart grid data and provide a brief insight:
        
        Category: {category}
        Context: {context}
        
        Provide a single paragraph insight focusing on optimization opportunities and recommendations.
        """
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        return response
    except Exception as e:
        logger.error(f"Error generating AI insight: {e}")
        return "AI insight generation temporarily unavailable. Using fallback recommendations."


# ==================== API ENDPOINTS ====================

@api_router.get("/")
async def root():
    return {
        "message": "Smart Grid AI Optimization System API",
        "version": "1.0.0",
        "status": "operational"
    }


@api_router.get("/dashboard/overview")
async def get_dashboard_overview():
    """Get comprehensive dashboard overview"""
    try:
        # Generate current data
        energy_data = generate_realistic_energy_data()
        
        # Get renewable sources status
        hour = datetime.now().hour
        solar_output = 40 * max(0, np.sin((hour - 6) * np.pi / 12)) if 6 <= hour <= 18 else 0
        
        renewable_sources = [
            {
                "id": "solar-1",
                "name": "Solar Farm Alpha",
                "type": "solar",
                "capacity": 50.0,
                "current_output": round(solar_output, 2),
                "efficiency": round(80 + random.uniform(-5, 5), 2),
                "status": "active" if solar_output > 0 else "idle"
            },
            {
                "id": "wind-1",
                "name": "Wind Farm Beta",
                "type": "wind",
                "capacity": 45.0,
                "current_output": round(30 + random.uniform(-10, 10), 2),
                "efficiency": round(75 + random.uniform(-5, 5), 2),
                "status": "active"
            },
            {
                "id": "hydro-1",
                "name": "Hydro Plant Gamma",
                "type": "hydro",
                "capacity": 35.0,
                "current_output": round(25 + random.uniform(-3, 3), 2),
                "efficiency": round(90 + random.uniform(-2, 2), 2),
                "status": "active"
            }
        ]
        
        # Grid health
        grid_nodes = [
            {
                "id": "node-1",
                "name": "Central Substation",
                "type": "substation",
                "status": "online",
                "health_score": round(95 + random.uniform(-5, 5), 2),
                "current_load": energy_data["total_consumption"] * 0.4
            },
            {
                "id": "node-2",
                "name": "East Distribution Center",
                "type": "distribution",
                "status": "online",
                "health_score": round(88 + random.uniform(-5, 5), 2),
                "current_load": energy_data["total_consumption"] * 0.35
            },
            {
                "id": "node-3",
                "name": "West Transformer",
                "type": "transformer",
                "status": "warning",
                "health_score": round(72 + random.uniform(-5, 5), 2),
                "current_load": energy_data["total_consumption"] * 0.25
            }
        ]
        
        # Calculate metrics
        renewable_percentage = (energy_data["renewable_generation"] / energy_data["total_generation"] * 100) if energy_data["total_generation"] > 0 else 0
        efficiency = (energy_data["total_generation"] / energy_data["total_consumption"] * 100) if energy_data["total_consumption"] > 0 else 100
        
        overview = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "energy_data": energy_data,
            "renewable_sources": renewable_sources,
            "grid_nodes": grid_nodes,
            "metrics": {
                "renewable_percentage": round(renewable_percentage, 2),
                "grid_efficiency": round(min(efficiency, 100), 2),
                "carbon_saved_today": round(random.uniform(50, 150), 2),  # tons
                "total_nodes": len(grid_nodes),
                "healthy_nodes": sum(1 for node in grid_nodes if node["status"] == "online")
            }
        }
        
        return overview
    except Exception as e:
        logger.error(f"Error getting dashboard overview: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/load-forecast")
async def get_load_forecast():
    """Get load forecast for next 24 hours"""
    try:
        predictions = predict_load(24)
        
        # Get historical data (simulated)
        historical = []
        current_time = datetime.now(timezone.utc)
        for h in range(-6, 0):
            past_time = current_time + timedelta(hours=h)
            hour = past_time.hour
            load = 150 + 50 * np.sin((hour - 6) * np.pi / 12) + random.uniform(-10, 10)
            historical.append({
                "timestamp": past_time.isoformat(),
                "actual_load": round(load, 2)
            })
        
        return {
            "forecast": predictions,
            "historical": historical,
            "generated_at": current_time.isoformat()
        }
    except Exception as e:
        logger.error(f"Error getting load forecast: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/renewable-energy")
async def get_renewable_energy():
    """Get detailed renewable energy status"""
    try:
        hour = datetime.now().hour
        
        # Solar forecast
        solar_forecast = []
        for h in range(24):
            future_hour = (hour + h) % 24
            solar_output = 40 * max(0, np.sin((future_hour - 6) * np.pi / 12)) if 6 <= future_hour <= 18 else 0
            solar_forecast.append(round(solar_output + random.uniform(-2, 2), 2))
        
        # Wind forecast (more variable)
        wind_forecast = [round(30 + random.uniform(-10, 10), 2) for _ in range(24)]
        
        sources = [
            {
                "id": "solar-1",
                "name": "Solar Farm Alpha",
                "type": "solar",
                "capacity": 50.0,
                "current_output": round(40 * max(0, np.sin((hour - 6) * np.pi / 12)) if 6 <= hour <= 18 else 0, 2),
                "efficiency": round(80 + random.uniform(-5, 5), 2),
                "location": "Desert Region North",
                "status": "active",
                "weather_condition": "Clear" if 6 <= hour <= 18 else "Night",
                "forecast_24h": solar_forecast
            },
            {
                "id": "wind-1",
                "name": "Wind Farm Beta",
                "type": "wind",
                "capacity": 45.0,
                "current_output": round(30 + random.uniform(-10, 10), 2),
                "efficiency": round(75 + random.uniform(-5, 5), 2),
                "location": "Coastal Area",
                "status": "active",
                "weather_condition": "Moderate Wind",
                "forecast_24h": wind_forecast
            },
            {
                "id": "hydro-1",
                "name": "Hydro Plant Gamma",
                "type": "hydro",
                "capacity": 35.0,
                "current_output": round(25 + random.uniform(-3, 3), 2),
                "efficiency": round(90 + random.uniform(-2, 2), 2),
                "location": "Mountain River",
                "status": "active",
                "weather_condition": "Normal Flow",
                "forecast_24h": [round(25 + random.uniform(-2, 2), 2) for _ in range(24)]
            }
        ]
        
        total_renewable = sum(s["current_output"] for s in sources)
        total_capacity = sum(s["capacity"] for s in sources)
        
        return {
            "sources": sources,
            "summary": {
                "total_output": round(total_renewable, 2),
                "total_capacity": total_capacity,
                "capacity_utilization": round((total_renewable / total_capacity * 100) if total_capacity > 0 else 0, 2),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error getting renewable energy data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/equipment-health")
async def get_equipment_health():
    """Get equipment health and maintenance predictions"""
    try:
        equipment_list = [
            {
                "id": "eq-1",
                "equipment_name": "Transformer T1-Alpha",
                "equipment_type": "transformer",
                "health_score": round(95 + random.uniform(-5, 5), 2),
                "temperature": round(65 + random.uniform(-10, 10), 2),
                "vibration_level": round(2.5 + random.uniform(-0.5, 0.5), 2),
                "failure_probability": round(5 + random.uniform(-2, 2), 2),
                "maintenance_recommendation": "Normal operation - next service in 90 days",
                "status": "healthy"
            },
            {
                "id": "eq-2",
                "equipment_name": "Circuit Breaker CB-12",
                "equipment_type": "circuit_breaker",
                "health_score": round(88 + random.uniform(-5, 5), 2),
                "temperature": round(55 + random.uniform(-5, 5), 2),
                "vibration_level": round(1.8 + random.uniform(-0.3, 0.3), 2),
                "failure_probability": round(12 + random.uniform(-3, 3), 2),
                "maintenance_recommendation": "Schedule inspection within 60 days",
                "status": "good"
            },
            {
                "id": "eq-3",
                "equipment_name": "Generator G2-Beta",
                "equipment_type": "generator",
                "health_score": round(72 + random.uniform(-5, 5), 2),
                "temperature": round(85 + random.uniform(-10, 10), 2),
                "vibration_level": round(4.2 + random.uniform(-0.5, 0.5), 2),
                "failure_probability": round(28 + random.uniform(-5, 5), 2),
                "maintenance_recommendation": "High priority - maintenance required within 30 days",
                "status": "warning"
            },
            {
                "id": "eq-4",
                "equipment_name": "Cooling System CS-5",
                "equipment_type": "cooling_system",
                "health_score": round(91 + random.uniform(-3, 3), 2),
                "temperature": round(45 + random.uniform(-5, 5), 2),
                "vibration_level": round(1.5 + random.uniform(-0.2, 0.2), 2),
                "failure_probability": round(8 + random.uniform(-2, 2), 2),
                "maintenance_recommendation": "Optimal performance - routine check in 120 days",
                "status": "healthy"
            }
        ]
        
        critical_count = sum(1 for eq in equipment_list if eq["health_score"] < 75)
        avg_health = sum(eq["health_score"] for eq in equipment_list) / len(equipment_list)
        
        return {
            "equipment": equipment_list,
            "summary": {
                "total_equipment": len(equipment_list),
                "critical_items": critical_count,
                "average_health": round(avg_health, 2),
                "maintenance_alerts": critical_count,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error getting equipment health: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/demand-management")
async def get_demand_management():
    """Get demand-side management and smart device status"""
    try:
        devices = [
            {
                "id": "dev-1",
                "device_name": "Commercial HVAC Zone-A",
                "device_type": "hvac",
                "status": "active",
                "power_consumption": round(45.5 + random.uniform(-5, 5), 2),
                "potential_savings": round(12.3 + random.uniform(-2, 2), 2),
                "control_action": "Temperature adjusted to 24°C during peak hours"
            },
            {
                "id": "dev-2",
                "device_name": "EV Charging Station 1",
                "device_type": "ev_charger",
                "status": "delayed",
                "power_consumption": round(22.0 + random.uniform(-3, 3), 2),
                "potential_savings": round(22.0, 2),
                "control_action": "Charging delayed to off-peak hours (11 PM - 6 AM)"
            },
            {
                "id": "dev-3",
                "device_name": "Industrial Water Heater",
                "device_type": "water_heater",
                "status": "reduced",
                "power_consumption": round(15.8 + random.uniform(-2, 2), 2),
                "potential_savings": round(8.5 + random.uniform(-1, 1), 2),
                "control_action": "Power reduced by 35% during peak demand"
            },
            {
                "id": "dev-4",
                "device_name": "Office HVAC Zone-B",
                "device_type": "hvac",
                "status": "active",
                "power_consumption": round(38.2 + random.uniform(-4, 4), 2),
                "potential_savings": round(10.5 + random.uniform(-1.5, 1.5), 2),
                "control_action": "Smart scheduling based on occupancy"
            },
            {
                "id": "dev-5",
                "device_name": "EV Charging Station 2",
                "device_type": "ev_charger",
                "status": "active",
                "power_consumption": round(20.5 + random.uniform(-3, 3), 2),
                "potential_savings": round(5.2 + random.uniform(-1, 1), 2),
                "control_action": "Charging at reduced rate"
            }
        ]
        
        total_consumption = sum(d["power_consumption"] for d in devices)
        total_savings = sum(d["potential_savings"] for d in devices)
        
        return {
            "devices": devices,
            "summary": {
                "total_devices": len(devices),
                "active_controls": sum(1 for d in devices if d["status"] in ["delayed", "reduced"]),
                "total_consumption": round(total_consumption, 2),
                "potential_savings": round(total_savings, 2),
                "savings_percentage": round((total_savings / (total_consumption + total_savings) * 100), 2),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error getting demand management data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/demand-management/control")
async def control_device(device_id: str, action: str):
    """Control a smart device"""
    try:
        return {
            "success": True,
            "device_id": device_id,
            "action": action,
            "message": f"Device {device_id} control action '{action}' executed successfully",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logger.error(f"Error controlling device: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/ai-insights")
async def get_ai_insights():
    """Get AI-generated insights and recommendations"""
    try:
        # Generate context from current data
        energy_data = generate_realistic_energy_data()
        
        context = {
            "renewable_percentage": round((energy_data["renewable_generation"] / energy_data["total_generation"] * 100), 2),
            "total_load": energy_data["total_consumption"],
            "carbon_intensity": energy_data["carbon_intensity"]
        }
        
        # Generate AI insight
        ai_description = await generate_ai_insight("optimization", context)
        
        insights = [
            {
                "id": str(uuid.uuid4()),
                "category": "optimization",
                "title": "Grid Optimization Opportunity",
                "description": ai_description,
                "confidence": round(85 + random.uniform(-5, 5), 2),
                "impact": "high",
                "timestamp": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "category": "forecast",
                "title": "Peak Load Prediction",
                "description": f"Peak demand expected at 6 PM today with {round(energy_data['total_consumption'] * 1.3, 2)} MW. Consider pre-cooling strategies.",
                "confidence": round(78 + random.uniform(-5, 5), 2),
                "impact": "medium",
                "timestamp": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "category": "alert",
                "title": "Equipment Maintenance Alert",
                "description": "Generator G2-Beta showing increased vibration levels. Recommend inspection within 30 days to prevent failure.",
                "confidence": round(92 + random.uniform(-3, 3), 2),
                "impact": "high",
                "timestamp": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "category": "recommendation",
                "title": "Renewable Energy Utilization",
                "description": f"Current renewable energy at {context['renewable_percentage']}%. Weather forecast suggests 15% increase in solar output tomorrow - consider adjusting demand response programs.",
                "confidence": round(81 + random.uniform(-5, 5), 2),
                "impact": "medium",
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        ]
        
        return {
            "insights": insights,
            "summary": {
                "total_insights": len(insights),
                "high_impact": sum(1 for i in insights if i["impact"] == "high"),
                "generated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    except Exception as e:
        logger.error(f"Error getting AI insights: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/carbon-footprint")
async def get_carbon_footprint():
    """Get carbon footprint metrics and trends"""
    try:
        # Historical carbon data (last 30 days)
        historical = []
        for day in range(30, 0, -1):
            past_date = datetime.now(timezone.utc) - timedelta(days=day)
            daily_carbon = 500 + random.uniform(-100, 100)
            renewable_used = 40 + random.uniform(-10, 10)
            historical.append({
                "date": past_date.strftime("%Y-%m-%d"),
                "total_emissions": round(daily_carbon, 2),
                "renewable_percentage": round(renewable_used, 2),
                "carbon_saved": round(daily_carbon * renewable_used / 100, 2)
            })
        
        # Today's data
        energy_data = generate_realistic_energy_data()
        renewable_percentage = (energy_data["renewable_generation"] / energy_data["total_generation"] * 100) if energy_data["total_generation"] > 0 else 0
        
        # Calculate metrics
        total_emissions_month = sum(d["total_emissions"] for d in historical)
        total_saved_month = sum(d["carbon_saved"] for d in historical)
        avg_renewable = sum(d["renewable_percentage"] for d in historical) / len(historical)
        
        return {
            "current": {
                "carbon_intensity": energy_data["carbon_intensity"],
                "renewable_percentage": round(renewable_percentage, 2),
                "emissions_today": round(energy_data["carbon_intensity"] * energy_data["total_consumption"] / 1000, 2),
                "timestamp": datetime.now(timezone.utc).isoformat()
            },
            "monthly": {
                "total_emissions": round(total_emissions_month, 2),
                "carbon_saved": round(total_saved_month, 2),
                "average_renewable_percentage": round(avg_renewable, 2),
                "emissions_reduction": round((total_saved_month / total_emissions_month * 100), 2)
            },
            "historical": historical[-14:]  # Last 14 days
        }
    except Exception as e:
        logger.error(f"Error getting carbon footprint: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/analytics/historical")
async def get_historical_analytics():
    """Get historical analytics data"""
    try:
        # Generate 7 days of hourly data
        data_points = []
        current_time = datetime.now(timezone.utc)
        
        for hours_ago in range(168, 0, -1):  # 7 days = 168 hours
            timestamp = current_time - timedelta(hours=hours_ago)
            hour = timestamp.hour
            
            load = 150 + 50 * np.sin((hour - 6) * np.pi / 12) + random.uniform(-10, 10)
            solar = 40 * max(0, np.sin((hour - 6) * np.pi / 12)) if 6 <= hour <= 18 else 0
            wind = 30 + random.uniform(-10, 10)
            renewable = solar + wind
            
            data_points.append({
                "timestamp": timestamp.isoformat(),
                "load": round(load, 2),
                "renewable_generation": round(renewable, 2),
                "carbon_intensity": round(800 * (1 - renewable / load) + 50 * renewable / load if load > 0 else 400, 2)
            })
        
        return {
            "data": data_points,
            "period": "7_days",
            "total_points": len(data_points)
        }
    except Exception as e:
        logger.error(f"Error getting historical analytics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
