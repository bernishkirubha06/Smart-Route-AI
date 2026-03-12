from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import torch
from model.hstkl import HSTKL
from model.optimizer import kernel_genetic_algorithm
import math

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class Stop(BaseModel):
    id: Optional[str] = None
    lat: float
    lng: float
    priority: Optional[str] = "normal"

    model_config = {
        "extra": "allow"
    }

class OptimizeRequest(BaseModel):
    stops: List[Stop]

def haversine_dist(lat1, lng1, lat2, lng2):
    R = 6371.0 # km
    dLat = math.radians(lat2 - lat1)
    dLng = math.radians(lng2 - lng1)
    a = math.sin(dLat/2)**2 + math.cos(math.radians(lat1))*math.cos(math.radians(lat2)) * math.sin(dLng/2)**2
    c = 2 * math.asin(math.sqrt(a))
    return R * c

@app.post("/optimize")
def optimize_route(req: OptimizeRequest):
    stops = req.stops
    num_stops = len(stops)
    if num_stops <= 1:
        return {"ordered_indices": [0] if num_stops == 1 else []}

    coords = torch.zeros(num_stops, 2)
    urgencies = torch.zeros(num_stops, 1)
    priority_map = {"urgent": 1.0, "high": 0.75, "normal": 0.5, "low": 0.25}
    
    for i, s in enumerate(stops):
        coords[i, 0] = s.lat
        coords[i, 1] = s.lng
        p = s.priority or "normal"
        urgencies[i, 0] = priority_map.get(p.lower(), 0.5)

    torch.manual_seed(42)
    times = torch.rand(num_stops, 1) * 24
    node_features = torch.rand(num_stops, 4)
    
    distances = torch.zeros(num_stops, num_stops)
    for i in range(num_stops):
        for j in range(num_stops):
            distances[i, j] = haversine_dist(stops[i].lat, stops[i].lng, stops[j].lat, stops[j].lng)
            
    adjacency = (distances < 30.0).float() - torch.eye(num_stops)
    
    model = HSTKL(gnn_in_dim=4, gnn_hidden_dim=16, gnn_out_dim=16)
    with torch.no_grad():
        lat0 = coords[0,0].item()
        lng0 = coords[0,1].item()
        proj_coords = torch.zeros(num_stops, 2)
        proj_coords[:, 0] = (coords[:, 0] - lat0) * 111.0
        proj_coords[:, 1] = (coords[:, 1] - lng0) * 111.0 * math.cos(math.radians(lat0))
        
        kernel_matrix = model(proj_coords, times, urgencies, node_features, adjacency)

    def fuel_fn(i, j):
        return distances[i, j] * 0.1

    print(f"Running GA to optimize {num_stops} stops...")
    best_route = kernel_genetic_algorithm(
        kernel_matrix,
        population_size=min(50, max(20, num_stops*2)),
        num_generations=50,
        alpha=0.5,
        fuel_fn=fuel_fn,
        stop_count=num_stops
    )
    
    return {"ordered_indices": best_route}
