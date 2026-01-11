import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { readFeatureCollection } from "@/utils/geo";
import { DELAYS, wait } from "@/utils/delay";
import { computePriority } from "@/utils/priority";
import type { DrainRecord, DrainsApiResponse } from "@/types/drain";

const drainsPath = path.resolve(process.cwd(), "data", "geo", "drains", "central_delhi.geojson");
const roadsPath = path.resolve(process.cwd(), "data", "geo", "roads", "central_delhi.geojson");
const drainPriorityPath = path.resolve(process.cwd(), "data", "derived", "drain_priority.json");
const wardScoresPath = path.resolve(process.cwd(), "data", "derived", "ward_scores.json");
const cityMetricsPath = path.resolve(process.cwd(), "data", "derived", "city_metrics.json");

export async function GET() {
    await wait(DELAYS.drains);

    const [drainsFC, roadsFC, drainPriorityRaw, wardScoresRaw, cityMetricsRaw] = await Promise.all([
        readFeatureCollection(drainsPath),
        readFeatureCollection(roadsPath),
        fs.readFile(drainPriorityPath, "utf-8"),
        fs.readFile(wardScoresPath, "utf-8"),
        fs.readFile(cityMetricsPath, "utf-8"),
    ]);

    const drainPriority = JSON.parse(drainPriorityRaw) as DrainRecord[];
    const wardScores = JSON.parse(wardScoresRaw) as DrainsApiResponse["ward_scores"];
    const cityMetrics = JSON.parse(cityMetricsRaw) as DrainsApiResponse["city_metrics"];

    // Reduce payload size for map rendering while keeping determinism.
    const roadsSample = roadsFC.features.filter((_, idx) => idx % 40 === 0);
    const drainsGeo = drainsFC.features.slice(0, 900);

    const computed = drainPriority.map((item) => {
        const derived = computePriority(
            item.priority_reason.distance_to_hotspot_m,
            item.priority_reason.historical_frequency,
            item.priority_reason.forecast_rain_mm,
        );
        const drain: DrainRecord = { ...item, computed: derived };
        return drain;
    });

    const waterloggingHotspots = computed
        .filter((d) => d.priority === "high")
        .slice(0, 6)
        .map((d) => ({
            id: d.id,
            coords: d.coords,
            reason: d.priority_reason,
            status: d.status,
        }));

    const payload: DrainsApiResponse = {
        drains: computed,
        drains_geo: drainsGeo,
        roads_geo: roadsSample,
        ward_scores: wardScores,
        city_metrics: cityMetrics,
        waterlogging_hotspots: waterloggingHotspots,
        last_updated: new Date().toISOString(),
    };

    return NextResponse.json(payload);
}
