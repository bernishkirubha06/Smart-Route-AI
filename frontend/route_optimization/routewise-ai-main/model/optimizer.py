import torch
import numpy as np
import random

def compute_route_fitness(route, kernel_matrix, fuel_function=lambda x, y: torch.tensor(0.0), alpha=1.0):
    coherence = 0.0
    fuel_cost = 0.0
    
    for i in range(len(route) - 1):
        r1, r2 = route[i], route[i+1]
        coherence += kernel_matrix[r1, r2]
        if fuel_function is not None:
            fuel_cost += fuel_function(r1, r2)
        
    return coherence - alpha * fuel_cost

def kernel_genetic_algorithm(kernel_matrix, population_size=100, num_generations=50, mutation_rate=0.1, alpha=1.0, 
                             fuel_fn=None, threshold=0.1, stop_count=0):
    population = [list(np.random.permutation(stop_count)) for _ in range(population_size)]
    
    for gen in range(num_generations):
        fitness_scores = [compute_route_fitness(ind, kernel_matrix, fuel_function=fuel_fn, alpha=alpha) for ind in population]
        
        fitness_tensor = torch.stack(fitness_scores)
        # Handle scaling to avoid inf/nan in softmax
        fitness_tensor = fitness_tensor - torch.max(fitness_tensor)
        probs = torch.softmax(fitness_tensor, dim=0).numpy()
        
        parents_idx = np.random.choice(population_size, size=population_size, p=probs, replace=True)
        parents = [population[int(i)] for i in parents_idx]
        
        new_population = []
        for i in range(0, population_size, 2):
            p1 = parents[i]
            p2 = parents[(i+1)%population_size]
            
            crossover_point = random.randint(1, stop_count - 1)
            c1 = p1[:crossover_point] + [x for x in p2 if x not in p1[:crossover_point]]
            c2 = p2[:crossover_point] + [x for x in p1 if x not in p2[:crossover_point]]
            
            for child in [c1, c2]:
                if random.random() < mutation_rate:
                    idx1, idx2 = sorted(random.sample(range(stop_count), 2))
                    child[idx1], child[idx2] = child[idx2], child[idx1]
                    
            new_population.extend([c1, c2])
            
        population = new_population[:population_size]
        
    fitness_scores = [compute_route_fitness(ind, kernel_matrix, fuel_function=fuel_fn, alpha=alpha) for ind in population]
    best_idx = torch.argmax(torch.stack(fitness_scores)).item()
    return population[best_idx]
