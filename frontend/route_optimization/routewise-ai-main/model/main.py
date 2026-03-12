import torch
from hstkl import HSTKL
from optimizer import kernel_genetic_algorithm

def demo_hstkl():
    torch.manual_seed(42)
    num_stops = 10
    
    # Mock data initialization 
    coords = torch.rand(num_stops, 2) * 100 # X, Y in km
    times = torch.rand(num_stops, 1) * 24 # Arrival hours (0-24)
    urgencies = torch.rand(num_stops, 1) # Urgency factors (0-1)
    
    # Node features for GNN ([capacity, time_window_start, time_window_end, urgency])
    node_features = torch.rand(num_stops, 4)
    
    # Adjacency matrix (sparse graph based on spatial constraints)
    distances = torch.cdist(coords, coords)
    adjacency = (distances < 30.0).float() - torch.eye(num_stops) # Connect if < 30km
    
    # Initialize Model with small dimensions
    model = HSTKL(gnn_in_dim=4, gnn_hidden_dim=16, gnn_out_dim=16)
    
    # Forward pass to compute kernel
    with torch.no_grad():
        kernel_matrix = model(coords, times, urgencies, node_features, adjacency)
        
    print("Computed Hierarchical Spatio-Temporal Kernel Matrix.")
    print(f"Kernel Matrix shape: {kernel_matrix.shape}")
    
    # Simple fuel cost function (proportional to distance)
    def fuel_fn(i, j):
        return distances[i, j] * 0.1 
        
    # Run Genetic Algorithm mapping Kernel Space to Routes
    print("\nRunning Kernel-guided Genetic Algorithm Route Optimization...")
    best_route = kernel_genetic_algorithm(
        kernel_matrix, 
        population_size=50, 
        num_generations=100, 
        alpha=0.5, 
        fuel_fn=fuel_fn, 
        stop_count=num_stops
    )
    
    print("Optimization Complete.")
    print("Best Route Sequence:", best_route)

if __name__ == "__main__":
    demo_hstkl()
