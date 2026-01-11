export type Position = [number, number];

export type Geometry = {
    type: string;
    coordinates: unknown;
};

export type Feature = {
    type: string;
    properties?: Record<string, unknown> | null;
    geometry: Geometry;
};

export type PriorityReason = {
    distance_to_hotspot_m: number;
    historical_frequency: number;
    forecast_rain_mm: number;
};

export type DrainRecord = {
    id: string;
    name?: string;
    coords: Position;
    priority: "high" | "medium" | "low";
    confidence: "high" | "medium" | "low";
    status: "active" | "under_observation" | "resolved";
    ward?: string;
    priority_reason: PriorityReason;
    explanation?: string;
    last_updated?: string;
    resolution_verified?: boolean;
    verification_method?: string | null;
    water_level?: number;
    lifecycle_stage?: "predicted" | "prioritized" | "assigned" | "action_taken" | "verified" | "resolved";
    computed?: {
        priority: "high" | "medium" | "low";
        confidence: "high" | "medium" | "low";
        score: number;
        explanation: PriorityReason;
    };
};

export type WaterloggingHotspot = {
    id: string;
    coords: Position;
    status?: string;
    reason?: PriorityReason;
};

export type PriorityArea = {
    id: string;
    coords: Position;
    radius?: number;
};

export type DrainsApiResponse = {
    drains: DrainRecord[];
    drains_geo: Feature[];
    roads_geo: Feature[];
    ward_scores: Array<{ ward: string; high_priority: number; medium_priority?: number; low_priority?: number }>;
    city_metrics: {
        high_priority_drains: number;
        resolved: number;
        avg_response_time_days: number;
        last_updated: string;
    };
    waterlogging_hotspots: WaterloggingHotspot[];
    last_updated: string;
};
