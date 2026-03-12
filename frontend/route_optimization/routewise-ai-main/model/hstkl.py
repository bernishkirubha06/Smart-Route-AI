import torch
import torch.nn as nn
import math

class SpatialKernel(nn.Module):
    def __init__(self, variance=1.0, length_scale=1.0, nu=1.5):
        super().__init__()
        self.variance = nn.Parameter(torch.tensor(variance))
        self.length_scale = nn.Parameter(torch.tensor(length_scale))
        self.nu = nu # commonly 1.5 or 2.5 for exact forms

    def forward(self, x1, x2):
        # x1, x2: (N, 2) coords
        # compute distance matrix
        d = torch.cdist(x1, x2)
        
        # Matern 3/2
        if self.nu == 1.5:
            scaled_d = math.sqrt(3) * d / self.length_scale
            k = self.variance * (1 + scaled_d) * torch.exp(-scaled_d)
        elif self.nu == 2.5:
            scaled_d = math.sqrt(5) * d / self.length_scale
            k = self.variance * (1 + scaled_d + (scaled_d**2) / 3.0) * torch.exp(-scaled_d)
        else:
            # Fallback to RBF
            k = self.variance * torch.exp(-0.5 * (d / self.length_scale)**2)
        return k

class TemporalKernel(nn.Module):
    def __init__(self, base_length_scale=1.0, urgency_decay=0.5, period=24.0):
        super().__init__()
        self.base_length_scale = nn.Parameter(torch.tensor(base_length_scale))
        self.urgency_decay = nn.Parameter(torch.tensor(urgency_decay))
        self.period = period

    def forward(self, t, u):
        # t: (N, 1) time
        # u: (N, 1) urgency
        
        # time difference matrix
        dt = torch.abs(t.unsqueeze(1) - t.unsqueeze(0)) # N x N x 1
        dt = dt.squeeze(-1)
        
        # urgency difference
        du = torch.abs(u.unsqueeze(1) - u.unsqueeze(0))
        du = du.squeeze(-1)
        
        # dynamic length scale
        l_T = self.base_length_scale * torch.exp(-self.urgency_decay * du)
        
        # kernel components
        exp_term = torch.exp(-dt / l_T)
        cos_term = torch.cos(2 * math.pi * dt / self.period)
        
        return exp_term * cos_term

class HierarchicalGNN(nn.Module):
    def __init__(self, in_dim, hidden_dim, out_dim):
        super().__init__()
        self.linear = nn.Linear(in_dim, hidden_dim)
        self.out_linear = nn.Linear(hidden_dim, out_dim)
        self.act = nn.ReLU()
    
    def forward(self, node_features, adjacency):
        # node_features: (N, in_dim)
        # adjacency: (N, N) edge weights
        
        h = self.linear(node_features)
        
        # message passing
        h = torch.matmul(adjacency, h) # simplified GCN step
        h = self.act(h)
        
        h = self.out_linear(h)
        return h

class HierarchicalKernel(nn.Module):
    def __init__(self, in_features, hidden_features, out_features):
        super().__init__()
        self.gnn = HierarchicalGNN(in_features, hidden_features, out_features)
        
    def forward(self, node_features, adjacency):
        h = self.gnn(node_features, adjacency)
        # Inner product kernel on the embedded space
        k = torch.matmul(h, h.transpose(0, 1))
        return k

class TransformerEncoder(nn.Module):
    def __init__(self, input_dim, d_model=64, num_heads=4, num_layers=2):
        super().__init__()
        self.input_proj = nn.Linear(input_dim, d_model)
        
        encoder_layer = nn.TransformerEncoderLayer(d_model=d_model, nhead=num_heads, batch_first=True)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        
    def forward(self, x):
        # x: (B, N, input_dim)
        h = self.input_proj(x)
        out = self.transformer(h)
        return out

class HSTKL(nn.Module):
    def __init__(self, spatial_variance=1.0, length_scale=1.0, temporal_length_scale=1.0, 
                 gnn_in_dim=4, gnn_hidden_dim=16, gnn_out_dim=16):
        super().__init__()
        self.spatial_kernel = SpatialKernel(variance=spatial_variance, length_scale=length_scale)
        self.temporal_kernel = TemporalKernel(base_length_scale=temporal_length_scale)
        self.hierarchical_kernel = HierarchicalKernel(gnn_in_dim, gnn_hidden_dim, gnn_out_dim)
        
    def forward(self, coords, times, urgencies, node_features, adjacency):
        # Compute kernels
        K_S = self.spatial_kernel(coords, coords)
        K_T = self.temporal_kernel(times, urgencies)
        K_H = self.hierarchical_kernel(node_features, adjacency)
        
        # Multiplicative composition
        K_composite = K_S * K_T * K_H
        return K_composite
