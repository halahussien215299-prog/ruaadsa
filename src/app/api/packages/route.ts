import { NextResponse, connection } from "next/server";
import { fetchPackagesFromDbOrFallback } from "@/lib/packagesService";

export async function GET() {
  await connection();
  try {
    const { packages, fromDatabase } = await fetchPackagesFromDbOrFallback({
      includeInactive: false,
    });

    const websitePackages = packages.filter((p) => p.serviceType === "website" || !p.serviceType);
    const storePackages = packages.filter((p) => p.serviceType === "store");
    const socialPackages = packages.filter((p) => p.serviceType === "social");

    return NextResponse.json(
      {
        success: true,
        fromDatabase,
        websitePackages,
        storePackages,
        socialPackages,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching public packages:", error);
    return NextResponse.json(
      {
        success: false,
        message: "تعذر تحميل الباقات",
      },
      { status: 500 }
    );
  }
}
