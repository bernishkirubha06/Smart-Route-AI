// OSRM-based routing service for real road routes
export interface RouteStep {
  instruction: string;
  distance: string;
  duration: string;
  maneuver: {
    type: string;
    modifier?: string;
    location: [number, number]; // [lng, lat]
  };
}

export interface RouteResult {
  geometry: [number, number][]; // [lat, lng] pairs
  steps: RouteStep[];
  totalDistance: string;
  totalDuration: string;
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;
}

function buildInstruction(step: any): string {
  const type = step.maneuver?.type || "";
  const modifier = step.maneuver?.modifier || "";
  const name = step.name || "the road";

  if (type === "depart") return `Start on ${name}`;
  if (type === "arrive") return `Arrive at destination`;
  if (type === "turn") return `Turn ${modifier} onto ${name}`;
  if (type === "new name") return `Continue onto ${name}`;
  if (type === "merge") return `Merge onto ${name}`;
  if (type === "fork") return `Take the ${modifier} fork onto ${name}`;
  if (type === "roundabout" || type === "rotary") return `At the roundabout, take exit onto ${name}`;
  if (type === "end of road") return `Turn ${modifier} onto ${name}`;
  if (type === "continue") return `Continue on ${name}`;
  return `Continue on ${name}`;
}

export async function fetchRoute(waypoints: [number, number][]): Promise<RouteResult | null> {
  if (waypoints.length < 2) return null;

  // OSRM expects lng,lat format
  const coords = waypoints.map(([lat, lng]) => `${lng},${lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    if (data.code !== "Ok" || !data.routes?.length) return null;

    const route = data.routes[0];
    // GeoJSON coordinates are [lng, lat], convert to [lat, lng]
    const geometry: [number, number][] = route.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
    );

    const steps: RouteStep[] = [];
    for (const leg of route.legs) {
      for (const step of leg.steps) {
        if (step.distance < 5 && step.maneuver?.type !== "arrive") continue;
        steps.push({
          instruction: buildInstruction(step),
          distance: formatDistance(step.distance),
          duration: formatDuration(step.duration),
          maneuver: {
            type: step.maneuver?.type || "",
            modifier: step.maneuver?.modifier || "",
            location: step.maneuver?.location
              ? [step.maneuver.location[1], step.maneuver.location[0]] // convert to [lat, lng]
              : [0, 0],
          },
        });
      }
    }

    return {
      geometry,
      steps,
      totalDistance: formatDistance(route.distance),
      totalDuration: formatDuration(route.duration),
    };
  } catch (err) {
    console.error("OSRM routing failed:", err);
    return null;
  }
}

// Priority weights — higher value = deliver first
const priorityWeight: Record<string, number> = {
  urgent: 4,
  high: 3,
  normal: 2,
  low: 1,
};

function haversineDist(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Optimizes stop order: priority groups first (urgent → high → normal → low),
 * then within each group, nearest-neighbor routing from current position.
 */
export function optimizeStopOrderSync<T extends { lat: number; lng: number; priority?: string }>(
  origin: [number, number],
  stops: T[]
): T[] {
  if (stops.length <= 1) return [...stops];

  // Group stops by priority
  const groups: Record<string, T[]> = { urgent: [], high: [], normal: [], low: [] };
  stops.forEach(s => {
    const p = s.priority || "normal";
    if (!groups[p]) groups[p] = [];
    groups[p].push(s);
  });

  // For each priority group, do nearest-neighbor ordering
  const ordered: T[] = [];
  let currentLat = origin[0];
  let currentLng = origin[1];

  for (const priority of ["urgent", "high", "normal", "low"]) {
    const remaining = [...(groups[priority] || [])];
    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const dist = haversineDist(currentLat, currentLng, remaining[i].lat, remaining[i].lng);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      const picked = remaining.splice(bestIdx, 1)[0];
      ordered.push(picked);
      currentLat = picked.lat;
      currentLng = picked.lng;
    }
  }

  return ordered;
}

/**
 * Async optimization via local Python AI Model API
 */
export async function optimizeStopOrderAsync<T extends { lat: number; lng: number; priority?: string }>(
  origin: [number, number],
  stops: T[]
): Promise<T[]> {
  if (stops.length <= 1) return [...stops];

  try {
    const allStops = [{ lat: origin[0], lng: origin[1], priority: "high" }, ...stops];
    const res = await fetch("http://127.0.0.1:8000/optimize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stops: allStops })
    });

    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    const indices = data.ordered_indices as number[];

    // Map indices back. 0 is origin, 1..n are stops.
    const ordered = indices.map(i => i === 0 ? null : stops[i - 1]).filter(s => s !== null && s !== undefined) as T[];
    return ordered;
  } catch (err) {
    console.error("AI Optimization failed, returning local sync fallback:", err);
    return optimizeStopOrderSync(origin, stops);
  }
}

// Ensure old references still work by alias if needed, though we update callers
export const optimizeStopOrder = optimizeStopOrderSync;

// Build waypoints for a vehicle: warehouse → optimized stop order
export function buildWaypoints(
  warehouse: [number, number],
  stops: { lat: number; lng: number; priority?: string }[]
): [number, number][] {
  const optimized = optimizeStopOrder(warehouse, stops);
  return [warehouse, ...optimized.map((s) => [s.lat, s.lng] as [number, number])];
}

/**
 * Hazard zone definition for routing avoidance
 */
export interface HazardInfo {
  center: [number, number];
  radius: number; // meters
  type: string;
  severity: string;
  label: string;
}

/**
 * Checks if a stop is inside or near a hazard zone.
 * Returns the hazard if within range, null otherwise.
 */
export function isStopInHazard(
  stop: { lat: number; lng: number },
  hazards: HazardInfo[],
  bufferMultiplier = 1.5 // check 1.5x the hazard radius
): HazardInfo | null {
  for (const hz of hazards) {
    const distMeters = haversineDist(stop.lat, stop.lng, hz.center[0], hz.center[1]) * 1000;
    if (distMeters <= hz.radius * bufferMultiplier) {
      return hz;
    }
  }
  return null;
}

/**
 * Hazard-aware stop optimization.
 * From the vehicle's CURRENT position (not warehouse), reorders remaining stops:
 * 1. Stops in hazard zones are deprioritized (visited last) unless urgent
 * 2. Safe stops nearby are visited first
 * 3. Hazard-zone stops get a penalty multiplier on their score
 */
export function optimizeWithHazardAvoidance<
  T extends { lat: number; lng: number; priority?: string; id?: string }
>(
  currentPosition: [number, number],
  stops: T[],
  hazards: HazardInfo[]
): { optimized: T[]; rerouted: T[]; hazardMap: Map<string, HazardInfo> } {
  if (stops.length <= 1) return { optimized: [...stops], rerouted: [], hazardMap: new Map() };

  // Tag stops with hazard info
  const hazardMap = new Map<string, HazardInfo>();
  const reroutedStops: T[] = [];

  stops.forEach((stop) => {
    const hz = isStopInHazard(stop, hazards);
    if (hz && stop.id) {
      hazardMap.set(stop.id, hz);
      reroutedStops.push(stop);
    }
  });

  // Split into safe and hazard-affected stops
  const safeStops = stops.filter((s) => !s.id || !hazardMap.has(s.id));
  const hazardStops = stops.filter((s) => s.id && hazardMap.has(s.id));

  // Separate urgent hazard stops (must still be delivered, just with hazard awareness)
  const urgentHazard = hazardStops.filter((s) => s.priority === "urgent");
  const nonUrgentHazard = hazardStops.filter((s) => s.priority !== "urgent");

  // Optimize safe stops first from current position
  const orderedSafe = optimizeStopOrderSync(currentPosition, safeStops);

  // Then urgent hazard stops
  const lastSafe = orderedSafe.length > 0
    ? [orderedSafe[orderedSafe.length - 1].lat, orderedSafe[orderedSafe.length - 1].lng] as [number, number]
    : currentPosition;
  const orderedUrgentHazard = optimizeStopOrderSync(lastSafe, urgentHazard);

  // Then remaining hazard stops
  const lastUrgent = orderedUrgentHazard.length > 0
    ? [orderedUrgentHazard[orderedUrgentHazard.length - 1].lat, orderedUrgentHazard[orderedUrgentHazard.length - 1].lng] as [number, number]
    : lastSafe;
  const orderedNonUrgentHazard = optimizeStopOrderSync(lastUrgent, nonUrgentHazard);

  return {
    optimized: [...orderedSafe, ...orderedUrgentHazard, ...orderedNonUrgentHazard],
    rerouted: reroutedStops,
    hazardMap,
  };
}

export async function optimizeWithHazardAvoidanceAsync<
  T extends { lat: number; lng: number; priority?: string; id?: string }
>(
  currentPosition: [number, number],
  stops: T[],
  hazards: HazardInfo[]
): Promise<{ optimized: T[]; rerouted: T[]; hazardMap: Map<string, HazardInfo> }> {
  if (stops.length <= 1) return { optimized: [...stops], rerouted: [], hazardMap: new Map() };

  const hazardMap = new Map<string, HazardInfo>();
  const reroutedStops: T[] = [];

  stops.forEach((stop) => {
    const hz = isStopInHazard(stop, hazards);
    if (hz && stop.id) {
      hazardMap.set(stop.id, hz);
      reroutedStops.push(stop);
    }
  });

  const safeStops = stops.filter((s) => !s.id || !hazardMap.has(s.id));
  const hazardStops = stops.filter((s) => s.id && hazardMap.has(s.id));
  const urgentHazard = hazardStops.filter((s) => s.priority === "urgent");
  const nonUrgentHazard = hazardStops.filter((s) => s.priority !== "urgent");

  const orderedSafe = await optimizeStopOrderAsync(currentPosition, safeStops);

  const lastSafe = orderedSafe.length > 0
    ? [orderedSafe[orderedSafe.length - 1].lat, orderedSafe[orderedSafe.length - 1].lng] as [number, number]
    : currentPosition;
  const orderedUrgentHazard = await optimizeStopOrderAsync(lastSafe, urgentHazard);

  const lastUrgent = orderedUrgentHazard.length > 0
    ? [orderedUrgentHazard[orderedUrgentHazard.length - 1].lat, orderedUrgentHazard[orderedUrgentHazard.length - 1].lng] as [number, number]
    : lastSafe;
  const orderedNonUrgentHazard = await optimizeStopOrderAsync(lastUrgent, nonUrgentHazard);

  return {
    optimized: [...orderedSafe, ...orderedUrgentHazard, ...orderedNonUrgentHazard],
    rerouted: reroutedStops,
    hazardMap,
  };
}

/**
 * Build waypoints with hazard avoidance from current vehicle position
 */
export function buildWaypointsWithHazardAvoidance(
  currentPosition: [number, number],
  stops: { lat: number; lng: number; priority?: string; id?: string }[],
  hazards: HazardInfo[]
): { waypoints: [number, number][]; rerouted: typeof stops; hazardMap: Map<string, HazardInfo> } {
  const { optimized, rerouted, hazardMap } = optimizeWithHazardAvoidance(currentPosition, stops, hazards);
  return {
    waypoints: [currentPosition, ...optimized.map((s) => [s.lat, s.lng] as [number, number])],
    rerouted,
    hazardMap,
  };
}

/**
 * Build waypoints with hazard avoidance from current vehicle position using AI Model Async
 */
export async function buildWaypointsWithHazardAvoidanceAsync(
  currentPosition: [number, number],
  stops: { lat: number; lng: number; priority?: string; id?: string }[],
  hazards: HazardInfo[]
): Promise<{ waypoints: [number, number][]; rerouted: typeof stops; hazardMap: Map<string, HazardInfo> }> {
  const { optimized, rerouted, hazardMap } = await optimizeWithHazardAvoidanceAsync(currentPosition, stops, hazards);
  return {
    waypoints: [currentPosition, ...optimized.map((s) => [s.lat, s.lng] as [number, number])],
    rerouted,
    hazardMap,
  };
}
