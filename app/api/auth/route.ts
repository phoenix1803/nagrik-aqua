import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { DELAYS, wait } from "@/utils/delay";

const usersPath = path.resolve(process.cwd(), "data", "auth", "users.json");

type User = {
    username: string;
    password: string;
    role: "municipal" | "central-admin";
    district: string;
};

async function readUsers(): Promise<User[]> {
    const raw = await fs.readFile(usersPath, "utf-8");
    return JSON.parse(raw) as User[];
}

async function writeUsers(users: User[]) {
    await fs.writeFile(usersPath, JSON.stringify(users, null, 2));
}

export async function POST(request: Request) {
    const body = await request.json();
    const { action, username, password, district } = body;

    await wait(DELAYS.auth);

    if (!username || !password) {
        return NextResponse.json({ error: "username and password required" }, { status: 400 });
    }

    const users = await readUsers();

    if (action === "signup") {
        const existing = users.find((u) => u.username === username);
        if (existing) {
            return NextResponse.json({ error: "user already exists" }, { status: 409 });
        }
        if (!district) {
            return NextResponse.json({ error: "district is required for municipal signup" }, { status: 400 });
        }
        const newUser: User = { username, password, role: "municipal", district };
        users.push(newUser);
        await writeUsers(users);
        return NextResponse.json({ ok: true, user: newUser, token: `demo-${username}` });
    }

    const user = users.find((u) => u.username === username && u.password === password);
    if (!user) {
        return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
    }

    return NextResponse.json({ ok: true, user, token: `demo-${user.username}` });
}
