import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { TransactionModel } from "@/models/Transaction";
import { verifySignedSessionToken } from "@/lib/security";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

function checkAuth(req: NextRequest): boolean {
  const sessionCookie = req.cookies.get("rowad_admin_session");
  return verifySignedSessionToken(sessionCookie?.value);
}

const txSchema = z.object({
  type: z.enum(["income", "expense"]),
  title: z.string().trim().min(2, "الوصف مطلوب").max(200),
  category: z.string().trim().min(1).max(80).default("أخرى"),
  amount: z.number().min(0.01, "المبلغ يجب أن يكون أكبر من صفر"),
  clientName: z.string().trim().max(120).optional().default(""),
  reference: z.string().trim().max(80).optional().default(""),
  date: z.string().optional(),
  notes: z.string().trim().max(400).optional().default(""),
});

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة حالياً" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const typeFilter = searchParams.get("type");
    const query: Record<string, any> = {};
    if (typeFilter === "income" || typeFilter === "expense") {
      query.type = typeFilter;
    }

    const transactions = await TransactionModel.find(query)
      .sort({ date: -1, createdAt: -1 })
      .limit(300)
      .lean();

    const allTx = await TransactionModel.find({}).select("type amount").lean();
    let totalIncome = 0;
    let totalExpense = 0;
    for (const tx of allTx) {
      if (tx.type === "income") totalIncome += Number(tx.amount || 0);
      else if (tx.type === "expense") totalExpense += Number(tx.amount || 0);
    }

    return NextResponse.json(
      {
        success: true,
        transactions,
        summary: {
          totalIncome,
          totalExpense,
          netProfit: totalIncome - totalExpense,
          count: allTx.length,
        },
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error fetching finance transactions:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تحميل السجل المالي" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = txSchema.parse(body);

    const created = await TransactionModel.create({
      ...parsed,
      date: parsed.date ? new Date(parsed.date) : new Date(),
    });

    return NextResponse.json(
      { success: true, transaction: created, message: "تم تسجيل العملية بنجاح" },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }
    console.error("Error creating transaction:", error);
    return NextResponse.json(
      { success: false, message: "تعذر تسجيل العملية المالية" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json(
      { success: false, message: "غير مصرح لك بالوصول" },
      { status: 401, headers: NO_CACHE_HEADERS }
    );
  }

  try {
    const db = await connectToDatabase();
    if (!db) {
      return NextResponse.json(
        { success: false, message: "قاعدة البيانات غير متصلة" },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { success: false, message: "معرّف العملية مطلوب" },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    await TransactionModel.findByIdAndDelete(id);
    return NextResponse.json(
      { success: true, message: "تم حذف العملية" },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error("Error deleting transaction:", error);
    return NextResponse.json(
      { success: false, message: "تعذر حذف العملية" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
