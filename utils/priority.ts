export type PriorityLevel = "high" | "medium" | "low";

export function computePriority(
    distanceToHotspotM: number,
    historicalFrequency: number,
    forecastRainMm: number,
) {
    const score =
        0.4 * Math.min(40, forecastRainMm) +
        0.35 * Math.min(10, historicalFrequency * 2) +
        0.25 * Math.max(0, 400 - distanceToHotspotM) / 20;

    let priority: PriorityLevel = "low";
    if (score >= 28) priority = "high";
    else if (score >= 18) priority = "medium";

    const confidence: "high" | "medium" | "low" = priority === "high" ? "high" : priority === "medium" ? "medium" : "low";

    return {
        priority,
        confidence,
        score: Number(score.toFixed(1)),
        explanation: {
            distance_to_hotspot_m: distanceToHotspotM,
            historical_frequency: historicalFrequency,
            forecast_rain_mm: Number(forecastRainMm.toFixed(1)),
        },
    };
}
