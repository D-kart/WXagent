import { NextRequest, NextResponse } from "next/server";
import { FetchRequestSchema } from "@/lib/schema";
import { fetchArticle } from "@/lib/article-parser";

export const runtime = "edge";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = FetchRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "参数校验失败" },
        { status: 400 }
      );
    }

    const article = await fetchArticle(parsed.data.url);

    return NextResponse.json({
      success: true,
      data: article,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
