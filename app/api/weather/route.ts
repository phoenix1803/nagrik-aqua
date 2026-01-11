import { NextResponse } from "next/server";

type Day = {
    date: string;
    rain_mm: number;
    temp_max_c: number;
    temp_min_c: number;
    risk: "high" | "medium" | "low";
};

export async function GET() {
    try {
        // Delhi coordinates
        const latitude = 28.6139;
        const longitude = 77.2090;

        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=Asia/Kolkata&forecast_days=7`
        );

        if (!response.ok) {
            throw new Error("Failed to fetch weather data");
        }

        const data = await response.json();

        const forecast: Day[] = data.daily.time.map((date: string, idx: number) => {
            const rain_mm = data.daily.precipitation_sum[idx] || 0;
            const risk = rain_mm >= 30 ? "high" : rain_mm >= 18 ? "medium" : "low";

            return {
                date,
                rain_mm: Math.round(rain_mm * 10) / 10,
                temp_max_c: Math.round(data.daily.temperature_2m_max[idx] * 10) / 10,
                temp_min_c: Math.round(data.daily.temperature_2m_min[idx] * 10) / 10,
                risk,
            };
        });

        return NextResponse.json({ forecast, last_updated: new Date().toISOString() });
    } catch (error) {
        console.error("Weather API error:", error);
        // Fallback to simulated data
        const start = new Date();
        const forecast: Day[] = Array.from({ length: 7 }).map((_, idx) => {
            const day = new Date(start);
            day.setDate(start.getDate() + idx);
            const rain = [32, 24, 18, 12, 28, 34, 16][idx % 7];
            const risk = rain >= 30 ? "high" : rain >= 18 ? "medium" : "low";
            return {
                date: day.toISOString().slice(0, 10),
                rain_mm: rain,
                temp_max_c: 36 - idx * 0.4,
                temp_min_c: 28 - idx * 0.3,
                risk,
            };
        });
        return NextResponse.json({ forecast, last_updated: new Date().toISOString() });
    }
}
