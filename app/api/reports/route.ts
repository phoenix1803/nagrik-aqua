import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { DELAYS, wait } from "@/utils/delay";

const reportsPath = path.resolve(process.cwd(), "data", "reports", "reports.json");

type Report = {
    id: string;
    image: string;
    coords: [number, number];
    caption: string;
    priority: "high" | "medium" | "low";
    linked_drains: string[];
    created_at: string;
    notes?: string;
    traffic_issue?: boolean;
    nearest_road?: string;
    nearby_drains?: Array<{ id: string; distance_m: number }>;
};

async function readReports(): Promise<Report[]> {
    const raw = await fs.readFile(reportsPath, "utf-8");
    return JSON.parse(raw) as Report[];
}

async function writeReports(value: Report[]) {
    await fs.writeFile(reportsPath, JSON.stringify(value, null, 2));
}

export async function GET() {
    await wait(DELAYS.reports);
    const reports = await readReports();
    return NextResponse.json({ reports });
}

export async function POST(request: Request) {
    const contentType = request.headers.get("content-type") || "";
    let inputCaption: string | undefined;
    let coords: [number, number] | undefined;
    let traffic_issue: boolean | undefined;
    let notes: string | undefined;
    let linked_drains: string[] | undefined;
    let imageBuffer: Buffer | null = null;

    if (contentType.includes("multipart/form-data")) {
        const form = await request.formData();
        inputCaption = (form.get("caption") as string) || undefined;
        const latStr = form.get("lat") as string | null;
        const lngStr = form.get("lng") as string | null;
        if (latStr && lngStr) {
            coords = [Number(lngStr), Number(latStr)];
        }
        traffic_issue = (form.get("traffic_issue") as string | null) === "true";
        notes = (form.get("notes") as string) || undefined;
        try {
            linked_drains = JSON.parse((form.get("linked_drains") as string) || "[]");
        } catch {
            linked_drains = [];
        }
        const file = form.get("image") as unknown as File | null;
        if (file) {
            const ab = await file.arrayBuffer();
            imageBuffer = Buffer.from(ab);
        }
    } else {
        const body = await request.json();
        inputCaption = body.caption;
        coords = body.coords;
        traffic_issue = body.traffic_issue;
        notes = body.notes;
        linked_drains = body.linked_drains;
    }

    await wait(DELAYS.reports);

    if (!coords || coords.length !== 2) {
        return NextResponse.json({ error: "coords are required" }, { status: 400 });
    }

    // Auto-generate AI caption if not provided
    const aiCaptions = [
        "Waterlogging observed at street level. Road depicted with significant water accumulation. No potholes visible. Relatively clear water with minor debris.",
        "Severe waterlogging. Road depicted partially submerged. No visible potholes beneath water. Relatively clear water allowing surface visibility.",
        "Moderate waterlogging in low-lying area. Road depicted with water pooling. No potholes visible. Relatively clear water with minor turbidity.",
        "Waterlogging at intersection. Road depicted with blocked drainage. No potholes observed. Relatively clear water showing road markings.",
    ];
    const caption = inputCaption || aiCaptions[Math.floor(Math.random() * aiCaptions.length)];

    const reports = await readReports();
    const id = `REP-${String(reports.length + 1).padStart(3, "0")}`;
    const uploadDir = path.resolve(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    const imagePath = path.join(uploadDir, `${id}.jpg`);
    if (imageBuffer) {
        await fs.writeFile(imagePath, imageBuffer);
    }

    // Compute nearby drains (top 3) from derived data
    const drainPriorityPath = path.resolve(process.cwd(), "data", "derived", "drain_priority.json");
    let nearby: Array<{ id: string; distance_m: number }> = [];
    try {
        const raw = await fs.readFile(drainPriorityPath, "utf-8");
        const drains = JSON.parse(raw) as Array<{ id: string; coords: [number, number] }>;
        const toMeters = (a: [number, number], b: [number, number]) => {
            const toRad = (v: number) => (v * Math.PI) / 180;
            const R = 6371000; // meters
            const dLat = toRad(b[1] - a[1]);
            const dLon = toRad(b[0] - a[0]);
            const lat1 = toRad(a[1]);
            const lat2 = toRad(b[1]);
            const aVal = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
            const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));
            return R * c;
        };
        nearby = drains
            .map((d) => ({ id: d.id, distance_m: Math.round(toMeters(coords as [number, number], d.coords)) }))
            .sort((x, y) => x.distance_m - y.distance_m)
            .slice(0, 3);
    } catch {
        nearby = [];
    }

    // Simple nearest road heuristic: Civic Centre vicinity gets specific name
    const civicCentre: [number, number] = [77.2197, 28.6328];
    const distToCivic = (() => {
        const toRad = (v: number) => (v * Math.PI) / 180;
        const R = 6371000;
        const dLat = toRad(coords[1] - civicCentre[1]);
        const dLon = toRad(coords[0] - civicCentre[0]);
        const lat1 = toRad(civicCentre[1]);
        const lat2 = toRad(coords[1]);
        const aVal = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
        const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));
        return R * c;
    })();
    const nearestRoad = distToCivic < 1000 ? "Civic Centre Road" : "Main Road";

    const newReport: Report = {
        id,
        image: `/uploads/${id}.jpg`,
        coords,
        caption,
        priority: "medium",
        linked_drains: Array.isArray(linked_drains) ? linked_drains : [],
        created_at: new Date().toISOString(),
        notes,
        traffic_issue,
        nearest_road: nearestRoad,
        nearby_drains: nearby,
    };

    reports.unshift(newReport);
    await writeReports(reports);

    return NextResponse.json({ ok: true, report: newReport });
}
