import { NextResponse } from "next/server";
import { DELAYS, wait } from "@/utils/delay";

export async function GET() {
    await wait(DELAYS.simulate);
    return NextResponse.json({
        message: "Alert: Rainfall predicted in 7 days",
        high_priority_drains: 6,
        simulated: true,
        timestamp: new Date().toISOString(),
    });
}
