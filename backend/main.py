from fastapi import FastAPI
from optimizer import optimize_route

app = FastAPI()

@app.get("/")
def home():
    return {"message": "Route Optimization API running"}

@app.post("/optimize-route")
def optimize(data: dict):
    route = optimize_route(data["locations"])
    return {"optimized_route": route}