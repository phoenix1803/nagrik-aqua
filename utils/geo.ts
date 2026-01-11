import fs from "fs/promises";
import type { Feature, Geometry } from "@/types/drain";

export const centralBox = {
    minLat: 28.55,
    maxLat: 28.72,
    minLng: 77.0,
    maxLng: 77.3,
};

export type FeatureCollection = { type: "FeatureCollection"; features: Feature[] };

export async function readFeatureCollection(filePath: string): Promise<FeatureCollection> {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed.type !== "FeatureCollection" || !Array.isArray(parsed.features)) {
        throw new Error(`Invalid FeatureCollection: ${filePath}`);
    }
    return parsed as FeatureCollection;
}

export function flattenCoords(geometry: Geometry): [number, number][] {
    if (!geometry?.coordinates) return [];
    const coords: [number, number][] = [];
    const walk = (value: unknown) => {
        if (Array.isArray(value)) {
            if (typeof value[0] === "number" && typeof value[1] === "number") {
                coords.push([value[0], value[1]]);
            } else {
                (value as unknown[]).forEach(walk);
            }
        }
    };
    walk(geometry.coordinates);
    return coords;
}

export function featureTouchesCentral(feature: Feature) {
    return flattenCoords(feature.geometry).some(([lng, lat]) =>
        lat >= centralBox.minLat && lat <= centralBox.maxLat && lng >= centralBox.minLng && lng <= centralBox.maxLng,
    );
}
