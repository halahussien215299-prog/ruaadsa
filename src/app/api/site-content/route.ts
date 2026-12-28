import { NextResponse, connection } from "next/server";
import { fetchSiteContentFromDbOrFallback } from "@/lib/siteContentService";

export async function GET() {
  await connection();
  try {
    const { content, fromDatabase } = await fetchSiteContentFromDbOrFallback();
    const activePortfolio = content.portfolio.filter(
      (item) => item.isActive !== false
    );

    return NextResponse.json(
      {
        success: true,
        fromDatabase,
        content: {
          ...content,
          portfolio: activePortfolio,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching public site content:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل إعدادات الموقع" },
      { status: 500 }
    );
  }
}
