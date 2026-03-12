export interface Vehicle {
  id: string;
  name: string;
  driver: string;
  lat: number;
  lng: number;
  status: "active" | "idle" | "maintenance";
  speed: number;
  eta: string;
  fuel: number;
  route: [number, number][];
  alternateRoute?: [number, number][];
  deliveries: number;
  completedDeliveries: number;
  assignedStops: string[];
}

export type StopPriority = "urgent" | "high" | "normal" | "low";

export interface DeliveryStop {
  id: string;
  name: string;
  locationType: string;
  lat: number;
  lng: number;
  status: "pending" | "delivered" | "in-transit";
  eta: string;
  assignedVehicle: string;
  priority: StopPriority;
}

export const warehouseLocation: [number, number] = [13.0827, 80.2707]; // Chennai Central

export const vehicles: Vehicle[] = [
  {
    id: "TN-001",
    name: "Fleet TN-001",
    driver: "Rajesh Kumar",
    lat: 13.0604,
    lng: 80.2496,
    status: "active",
    speed: 38,
    eta: "14:32",
    fuel: 72,
    deliveries: 10,
    completedDeliveries: 4,
    assignedStops: ["D-001", "D-002", "D-003", "D-004", "D-005"],
    route: [
      [13.0827, 80.2707],
      [13.0780, 80.2650],
      [13.0720, 80.2600],
      [13.0670, 80.2550],
      [13.0604, 80.2496],
      [13.0550, 80.2440],
      [13.0480, 80.2400],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0800, 80.2750],
      [13.0740, 80.2700],
      [13.0680, 80.2620],
      [13.0604, 80.2496],
      [13.0550, 80.2440],
      [13.0480, 80.2400],
    ],
  },
  {
    id: "TN-002",
    name: "Fleet TN-002",
    driver: "Priya Sharma",
    lat: 13.0878,
    lng: 80.2785,
    status: "active",
    speed: 32,
    eta: "15:10",
    fuel: 58,
    deliveries: 8,
    completedDeliveries: 3,
    assignedStops: ["D-006", "D-007", "D-008", "D-009"],
    route: [
      [13.0827, 80.2707],
      [13.0850, 80.2730],
      [13.0878, 80.2785],
      [13.0910, 80.2820],
      [13.0950, 80.2860],
      [13.1000, 80.2900],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0840, 80.2680],
      [13.0870, 80.2740],
      [13.0878, 80.2785],
      [13.0920, 80.2850],
      [13.1000, 80.2900],
    ],
  },
  {
    id: "TN-003",
    name: "Fleet TN-003",
    driver: "Arun Patel",
    lat: 13.0674,
    lng: 80.2376,
    status: "active",
    speed: 45,
    eta: "13:45",
    fuel: 85,
    deliveries: 12,
    completedDeliveries: 7,
    assignedStops: ["D-010", "D-011", "D-012", "D-013", "D-014"],
    route: [
      [13.0827, 80.2707],
      [13.0790, 80.2640],
      [13.0740, 80.2550],
      [13.0700, 80.2470],
      [13.0674, 80.2376],
      [13.0630, 80.2300],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0810, 80.2680],
      [13.0770, 80.2580],
      [13.0730, 80.2480],
      [13.0674, 80.2376],
      [13.0630, 80.2300],
    ],
  },
  {
    id: "TN-004",
    name: "Fleet TN-004",
    driver: "Deepa Nair",
    lat: 13.0475,
    lng: 80.2090,
    status: "active",
    speed: 29,
    eta: "16:00",
    fuel: 64,
    deliveries: 9,
    completedDeliveries: 2,
    assignedStops: ["D-015", "D-016", "D-017", "D-018"],
    route: [
      [13.0827, 80.2707],
      [13.0760, 80.2600],
      [13.0680, 80.2480],
      [13.0600, 80.2350],
      [13.0530, 80.2220],
      [13.0475, 80.2090],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0800, 80.2650],
      [13.0720, 80.2520],
      [13.0640, 80.2380],
      [13.0560, 80.2250],
      [13.0475, 80.2090],
    ],
  },
  {
    id: "TN-005",
    name: "Fleet TN-005",
    driver: "Karthik Rajan",
    lat: 13.1100,
    lng: 80.2930,
    status: "active",
    speed: 36,
    eta: "15:30",
    fuel: 48,
    deliveries: 11,
    completedDeliveries: 5,
    assignedStops: ["D-019", "D-020", "D-021", "D-022", "D-023"],
    route: [
      [13.0827, 80.2707],
      [13.0880, 80.2750],
      [13.0940, 80.2800],
      [13.1000, 80.2850],
      [13.1050, 80.2890],
      [13.1100, 80.2930],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0860, 80.2780],
      [13.0920, 80.2830],
      [13.0980, 80.2870],
      [13.1040, 80.2910],
      [13.1100, 80.2930],
    ],
  },
  {
    id: "TN-006",
    name: "Fleet TN-006",
    driver: "Lakshmi Venkat",
    lat: 13.0400,
    lng: 80.2650,
    status: "idle",
    speed: 0,
    eta: "—",
    fuel: 91,
    deliveries: 6,
    completedDeliveries: 6,
    assignedStops: ["D-024"],
    route: [
      [13.0827, 80.2707],
      [13.0750, 80.2700],
      [13.0650, 80.2680],
      [13.0550, 80.2670],
      [13.0400, 80.2650],
    ],
  },
  {
    id: "TN-007",
    name: "Fleet TN-007",
    driver: "Suresh Babu",
    lat: 13.1200,
    lng: 80.2300,
    status: "active",
    speed: 40,
    eta: "14:50",
    fuel: 55,
    deliveries: 7,
    completedDeliveries: 3,
    assignedStops: ["D-025", "D-026", "D-027", "D-028"],
    route: [
      [13.0827, 80.2707],
      [13.0900, 80.2650],
      [13.0980, 80.2560],
      [13.1050, 80.2470],
      [13.1130, 80.2380],
      [13.1200, 80.2300],
    ],
    alternateRoute: [
      [13.0827, 80.2707],
      [13.0870, 80.2680],
      [13.0950, 80.2600],
      [13.1030, 80.2500],
      [13.1120, 80.2400],
      [13.1200, 80.2300],
    ],
  },
];

export const deliveryStops: DeliveryStop[] = [
  // TN-001 stops
  { id: "D-001", name: "T. Nagar Market", locationType: "Supermarket", lat: 13.0418, lng: 80.2341, status: "delivered", eta: "13:15", assignedVehicle: "TN-001", priority: "urgent" },
  { id: "D-002", name: "Mambalam Store", locationType: "Grocery Store", lat: 13.0460, lng: 80.2290, status: "delivered", eta: "13:35", assignedVehicle: "TN-001", priority: "high" },
  { id: "D-003", name: "Saidapet Depot", locationType: "Warehouse", lat: 13.0210, lng: 80.2240, status: "in-transit", eta: "14:20", assignedVehicle: "TN-001", priority: "urgent" },
  { id: "D-004", name: "Guindy Industrial", locationType: "Industrial Park", lat: 13.0067, lng: 80.2206, status: "pending", eta: "14:45", assignedVehicle: "TN-001", priority: "high" },
  { id: "D-005", name: "Velachery Hub", locationType: "Shopping Mall", lat: 12.9815, lng: 80.2180, status: "pending", eta: "15:10", assignedVehicle: "TN-001", priority: "normal" },
  // TN-002 stops
  { id: "D-006", name: "Anna Nagar Warehouse", locationType: "Distribution Center", lat: 13.0850, lng: 80.2100, status: "delivered", eta: "14:10", assignedVehicle: "TN-002", priority: "high" },
  { id: "D-007", name: "Kilpauk Medical", locationType: "Hospital", lat: 13.0790, lng: 80.2450, status: "in-transit", eta: "15:00", assignedVehicle: "TN-002", priority: "urgent" },
  { id: "D-008", name: "Egmore Station", locationType: "Railway Station", lat: 13.0732, lng: 80.2609, status: "pending", eta: "15:20", assignedVehicle: "TN-002", priority: "normal" },
  { id: "D-009", name: "Chetpet Junction", locationType: "Convenience Store", lat: 13.0720, lng: 80.2420, status: "pending", eta: "15:40", assignedVehicle: "TN-002", priority: "low" },
  // TN-003 stops
  { id: "D-010", name: "Mylapore Temple", locationType: "Temple Complex", lat: 13.0368, lng: 80.2676, status: "delivered", eta: "13:00", assignedVehicle: "TN-003", priority: "high" },
  { id: "D-011", name: "Adyar Signal", locationType: "Retail Outlet", lat: 13.0063, lng: 80.2574, status: "delivered", eta: "13:25", assignedVehicle: "TN-003", priority: "normal" },
  { id: "D-012", name: "Besant Nagar Beach", locationType: "Restaurant", lat: 13.0002, lng: 80.2668, status: "in-transit", eta: "13:55", assignedVehicle: "TN-003", priority: "urgent" },
  { id: "D-013", name: "Thiruvanmiyur Mall", locationType: "Shopping Mall", lat: 12.9830, lng: 80.2587, status: "pending", eta: "14:15", assignedVehicle: "TN-003", priority: "high" },
  { id: "D-014", name: "Sholinganallur IT", locationType: "Tech Park", lat: 12.9010, lng: 80.2279, status: "pending", eta: "14:40", assignedVehicle: "TN-003", priority: "normal" },
  // TN-004 stops
  { id: "D-015", name: "Porur Junction", locationType: "Pharmacy", lat: 13.0355, lng: 80.1558, status: "in-transit", eta: "15:30", assignedVehicle: "TN-004", priority: "urgent" },
  { id: "D-016", name: "Valasaravakkam", locationType: "Supermarket", lat: 13.0463, lng: 80.1715, status: "pending", eta: "15:50", assignedVehicle: "TN-004", priority: "high" },
  { id: "D-017", name: "Virugambakkam", locationType: "Apartment Complex", lat: 13.0524, lng: 80.1900, status: "pending", eta: "16:10", assignedVehicle: "TN-004", priority: "normal" },
  { id: "D-018", name: "Ashok Nagar", locationType: "Grocery Store", lat: 13.0388, lng: 80.2118, status: "pending", eta: "16:30", assignedVehicle: "TN-004", priority: "low" },
  // TN-005 stops
  { id: "D-019", name: "Perambur Market", locationType: "Wholesale Market", lat: 13.1074, lng: 80.2368, status: "delivered", eta: "14:30", assignedVehicle: "TN-005", priority: "high" },
  { id: "D-020", name: "Kolathur Bus Stand", locationType: "Bus Terminal", lat: 13.1218, lng: 80.2143, status: "in-transit", eta: "15:15", assignedVehicle: "TN-005", priority: "urgent" },
  { id: "D-021", name: "Villivakkam", locationType: "Medical Store", lat: 13.1100, lng: 80.2050, status: "pending", eta: "15:35", assignedVehicle: "TN-005", priority: "high" },
  { id: "D-022", name: "Ambattur Industrial", locationType: "Factory", lat: 13.1143, lng: 80.1549, status: "pending", eta: "15:55", assignedVehicle: "TN-005", priority: "normal" },
  { id: "D-023", name: "Avadi Camp", locationType: "Military Base", lat: 13.1145, lng: 80.1009, status: "pending", eta: "16:20", assignedVehicle: "TN-005", priority: "low" },
  // TN-006 stop
  { id: "D-024", name: "Chromepet Station", locationType: "Railway Station", lat: 12.9516, lng: 80.1415, status: "delivered", eta: "13:45", assignedVehicle: "TN-006", priority: "normal" },
  // TN-007 stops
  { id: "D-025", name: "Madhavaram", locationType: "Supermarket", lat: 13.1489, lng: 80.2310, status: "in-transit", eta: "14:30", assignedVehicle: "TN-007", priority: "urgent" },
  { id: "D-026", name: "Ennore Port", locationType: "Port Terminal", lat: 13.2120, lng: 80.3210, status: "pending", eta: "14:55", assignedVehicle: "TN-007", priority: "high" },
  { id: "D-027", name: "Tiruvottiyur", locationType: "Retail Store", lat: 13.1600, lng: 80.3000, status: "pending", eta: "15:15", assignedVehicle: "TN-007", priority: "normal" },
  { id: "D-028", name: "Tondiarpet", locationType: "Convenience Store", lat: 13.1280, lng: 80.2860, status: "pending", eta: "15:35", assignedVehicle: "TN-007", priority: "low" },
];

export const congestionZones = [
  { center: [13.0604, 80.2496] as [number, number], radius: 500, severity: "high" as const, label: "T. Nagar Traffic" },
  { center: [13.0878, 80.2785] as [number, number], radius: 400, severity: "medium" as const, label: "Egmore Congestion" },
  { center: [13.0400, 80.2200] as [number, number], radius: 350, severity: "high" as const, label: "Guindy Bottleneck" },
  { center: [13.1100, 80.2300] as [number, number], radius: 300, severity: "low" as const, label: "Perambur Slowdown" },
  { center: [13.0350, 80.1600] as [number, number], radius: 400, severity: "medium" as const, label: "Porur Jam" },
];

export type HazardType = "accident" | "rain" | "construction" | "flood";

export interface HazardZone {
  id: string;
  center: [number, number];
  radius: number;
  type: HazardType;
  label: string;
  description: string;
  affectedVehicles: string[];
  severity: "high" | "medium" | "low";
}

export const hazardZones: HazardZone[] = [
  {
    id: "H-001", center: [13.0150, 80.2200], radius: 450, type: "accident",
    label: "Accident — GST Road", description: "Multi-vehicle collision blocking 2 lanes",
    affectedVehicles: ["TN-004", "TN-001"], severity: "high",
  },
  {
    id: "H-002", center: [13.0002, 80.2668], radius: 600, type: "rain",
    label: "Heavy Rain — OMR / Besant Nagar", description: "Severe downpour, visibility <200m, roads waterlogged",
    affectedVehicles: ["TN-003"], severity: "high",
  },
  {
    id: "H-003", center: [13.0732, 80.2609], radius: 350, type: "construction",
    label: "Road Work — Egmore", description: "Metro construction causing single-lane traffic",
    affectedVehicles: ["TN-002"], severity: "medium",
  },
  {
    id: "H-004", center: [13.1218, 80.2143], radius: 400, type: "rain",
    label: "Rain — Kolathur", description: "Moderate rainfall, roads slippery",
    affectedVehicles: ["TN-005"], severity: "medium",
  },
  {
    id: "H-005", center: [13.0463, 80.1715], radius: 300, type: "flood",
    label: "Waterlogging — Valasaravakkam", description: "Low-lying area flooded, vehicles detoured",
    affectedVehicles: ["TN-004"], severity: "high",
  },
];

export const analyticsData = {
  distanceVsTime: [
    { month: "Jan", before: 12400, after: 9800 },
    { month: "Feb", before: 13100, after: 10200 },
    { month: "Mar", before: 11800, after: 9100 },
    { month: "Apr", before: 14200, after: 10800 },
    { month: "May", before: 13600, after: 10500 },
    { month: "Jun", before: 15100, after: 11200 },
  ],
  fuelSaved: [
    { month: "Jan", saved: 18 },
    { month: "Feb", saved: 22 },
    { month: "Mar", saved: 25 },
    { month: "Apr", saved: 28 },
    { month: "May", saved: 31 },
    { month: "Jun", saved: 34 },
  ],
  co2Reduction: [
    { month: "Jan", reduction: 12 },
    { month: "Feb", reduction: 16 },
    { month: "Mar", reduction: 20 },
    { month: "Apr", reduction: 24 },
    { month: "May", reduction: 27 },
    { month: "Jun", reduction: 30 },
  ],
  onTimeRate: [
    { month: "Jan", rate: 82 },
    { month: "Feb", rate: 85 },
    { month: "Mar", rate: 88 },
    { month: "Apr", rate: 91 },
    { month: "May", rate: 93 },
    { month: "Jun", rate: 96 },
  ],
  reroutes: [
    { month: "Jan", count: 45 },
    { month: "Feb", count: 38 },
    { month: "Mar", count: 52 },
    { month: "Apr", count: 41 },
    { month: "May", count: 35 },
    { month: "Jun", count: 29 },
  ],
};

export const driverNavSteps = [
  { instruction: "Head south on Anna Salai", distance: "0.5 km", time: "2 min", completed: true },
  { instruction: "Turn left onto Mount Road", distance: "1.2 km", time: "4 min", completed: true },
  { instruction: "Continue onto Poonamallee High Rd", distance: "0.8 km", time: "3 min", completed: true },
  { instruction: "Turn right onto Arcot Road", distance: "1.5 km", time: "5 min", completed: false },
  { instruction: "Turn left onto Kodambakkam High Rd", distance: "0.6 km", time: "3 min", completed: false },
  { instruction: "Arrive at T. Nagar Market", distance: "—", time: "—", completed: false },
];

export const aiInsights = [
  {
    title: "Predicted Congestion: T. Nagar",
    description: "High traffic expected between 4:00 PM – 7:00 PM on Usman Road. Recommend early dispatch for TN-001.",
    confidence: 92,
    type: "congestion" as const,
  },
  {
    title: "High-Risk Delay: Guindy Industrial",
    description: "Road work on GST Road may cause 15-20 min delays. Alternative via Inner Ring Road recommended for TN-004.",
    confidence: 87,
    type: "delay" as const,
  },
  {
    title: "Fleet Optimization Opportunity",
    description: "Consolidating TN-004 and TN-006 routes could save 14% fuel and reduce 1 vehicle deployment.",
    confidence: 78,
    type: "optimization" as const,
  },
  {
    title: "Weather Impact Alert",
    description: "Heavy rain forecasted at 5:00 PM. Deliveries in OMR & ECR area should be prioritized before 4:30 PM.",
    confidence: 85,
    type: "weather" as const,
  },
];
