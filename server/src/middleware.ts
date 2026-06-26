import { NextRequest, NextResponse } from "next/server";

const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:10086",
  "https://servicewechat.com",
];

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin") || "";

  // 检查是否允许的源
  const isAllowed = ALLOWED_ORIGINS.some(
    (o) => origin.startsWith(o) || origin.includes("localhost")
  );

  const response = NextResponse.next();

  if (isAllowed || !origin) {
    response.headers.set("Access-Control-Allow-Origin", origin || "*");
  }

  response.headers.set("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.headers.set("Access-Control-Max-Age", "86400");

  // 处理 OPTIONS 预检请求
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: response.headers,
    });
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
