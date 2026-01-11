import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const inputData = JSON.stringify(body);

        const pythonProcess = spawn(
            "conda",
            [
                "run",
                "-n",
                "base",
                "python",
                "predict_severity.py",
                "risk_severity.py",
                "caption_generator.py"
            ],
            {
                env: {
                    ...process.env,
                    PYTHONUNBUFFERED: "1"
                }
            }
        );

        let stdout = "";
        let stderr = "";

        pythonProcess.stdout.on("data", (data) => {
            stdout += data.toString();
        });

        pythonProcess.stderr.on("data", (data) => {
            stderr += data.toString();
        });

        // Send input to Python via stdin
        pythonProcess.stdin.write(inputData);
        pythonProcess.stdin.end();

        return await new Promise((resolve) => {
            pythonProcess.on("close", (code) => {
                if (code !== 0) {
                    resolve(
                        NextResponse.json(
                            { error: stderr || "Python process failed" },
                            { status: 500 }
                        )
                    );
                } else {
                    resolve(
                        NextResponse.json({
                            success: true,
                            output: stdout.trim()
                        })
                    );
                }
            });
        });

    } catch (err: any) {
        return NextResponse.json(
            { error: err.message },
            { status: 500 }
        );
    }
}
