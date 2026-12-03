import { NextResponse } from "next/server";

export interface IncomingCameraEvent {
  id: string;
  visitor_id: string;
  timestamp: string;
  is_returning: boolean;
  dwell_seconds: number;
  payment_method: "momo" | "cash";
  amount: number;
}

const globalForCamera = globalThis as unknown as {
  momoCameraEvents?: IncomingCameraEvent[];
};

if (!globalForCamera.momoCameraEvents) {
  globalForCamera.momoCameraEvents = [];
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET() {
  return NextResponse.json(
    { events: globalForCamera.momoCameraEvents || [] },
    { headers: corsHeaders }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const fallbackTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

   const r = Math.random();
    const randomAmount =
      r < 0.5
        ? (Math.floor(Math.random() * 100) + 1) * 1000
        : r < 0.85
        ? (Math.floor(Math.random() * 900) + 101) * 1000
        : (Math.floor(Math.random() * 9000) + 1001) * 1000;

    const newEvent: IncomingCameraEvent = {
      id: `cam-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      visitor_id: String(body.visitor_id || "KH_999"),
      timestamp: String(body.timestamp || fallbackTime),
      is_returning: Boolean(body.is_returning),
      dwell_seconds: Number(body.dwell_seconds) || 15,
      payment_method: (body.payment_method || body.payment_status) === "momo" ? "momo" : "cash",      amount: Number(body.amount) || randomAmount,
    };

    globalForCamera.momoCameraEvents = [
      newEvent,
      ...(globalForCamera.momoCameraEvents || []),
    ].slice(0, 50);

    return NextResponse.json(
      { status: "ok", event: newEvent },
      { status: 201, headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu JSON gửi lên không hợp lệ" },
      { status: 400, headers: corsHeaders }
    );
  }
}

export async function DELETE() {
  globalForCamera.momoCameraEvents = [];
  return NextResponse.json({ status: "cleared" }, { headers: corsHeaders });
}