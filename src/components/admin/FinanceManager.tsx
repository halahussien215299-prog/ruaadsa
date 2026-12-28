"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { downloadElementAsA4Pdf } from "@/lib/downloadPdf";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  Download,
  AlertCircle,
  CheckCircle2,
  Percent,
  X,
  Search,
  FileSpreadsheet,
  Calendar,
} from "lucide-react";

interface TransactionItem {
  _id: string;
  type: "income" | "expense";
  title: string;
  category: string;
  amount: number;
  clientName?: string;
  reference?: string;
  date: string;
  notes?: string;
}

interface LeadSummaryItem {
  _id: string;
  reference: string;
  name: string;
  packageName: string;
  price?: number;
  saleAmount?: number;
  status: string;
}

interface FinanceManagerProps {
  leads?: LeadSummaryItem[];
  onNotify?: (msg: string) => void;
}

const INCOME_CATEGORIES = [
  "مبيعات مواقع",
  "مبيعات متاجر",
  "اشتراك رقمنة",
  "تجديد دومين/استضافة",
  "أخرى",
];

const EXPENSE_CATEGORIES = [
  "حملات إعلانية",
  "دومينات واستضافات",
  "رواتب وعمولات",
  "اشتراكات تقنية",
  "مصاريف تشغيلية",
  "أخرى",
];

export function FinanceManager({ leads = [], onNotify }: FinanceManagerProps) {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netProfit: 0,
    count: 0,
  });
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [periodMode, setPeriodMode] = useState<"all" | "monthly" | "quarterly" | "annual">("monthly");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedQuarter, setSelectedQuarter] = useState<number>(
    Math.floor(new Date().getMonth() / 3) + 1
  );
  const [downloadingStatement, setDownloadingStatement] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: "income" as "income" | "expense",
    title: "",
    category: INCOME_CATEGORIES[0],
    amount: "",
    clientName: "",
    reference: "",
    date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const fetchFinance = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const url = new URL("/api/admin/finance", window.location.origin);
      if (typeFilter !== "all") url.searchParams.set("type", typeFilter);
      url.searchParams.set("_t", Date.now().toString());

      const res = await fetch(url.toString(), { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setTransactions(data.transactions || []);
        if (data.summary) setSummary(data.summary);
      } else {
        setError(data.message || "تعذر تحميل النظام المحاسبي");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const openModal = (type: "income" | "expense") => {
    setForm({
      type,
      title: "",
      category: type === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
      amount: "",
      clientName: "",
      reference: "",
      date: new Date().toISOString().slice(0, 10),
      notes: "",
    });
    setModalOpen(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!form.title.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      setError("يرجى إدخال البيان والمبلغ بشكل صحيح");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: numericAmount }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setModalOpen(false);
        await fetchFinance();
        onNotify?.(
          form.type === "income"
            ? "تم تسجيل الوارد بنجاح"
            : "تم تسجيل الصادر بنجاح"
        );
      } else {
        setError(data.message || "تعذر الحفظ");
      }
    } catch {
      setError("خطأ في الاتصال بالخادم");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("هل تريد حذف هذه العملية؟")) return;
    try {
      const res = await fetch(
        `/api/admin/finance?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        await fetchFinance();
        onNotify?.("تم حذف العملية");
      }
    } catch {
      // ignore
    }
  };

  const handleRecordWonLead = async (lead: LeadSummaryItem) => {
    const amt = lead.saleAmount || lead.price || 0;
    if (amt <= 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "income",
          title: `${lead.packageName} — ${lead.name}`,
          category: lead.packageName.includes("متجر")
            ? "مبيعات متاجر"
            : "مبيعات مواقع",
          amount: amt,
          clientName: lead.name,
          reference: lead.reference,
          date: new Date().toISOString().slice(0, 10),
          notes: "ترحيل تلقائي من الطلبات المكتملة",
        }),
      });
      if (res.ok) {
        await fetchFinance();
        onNotify?.(`تم ترحيل ${amt} ريال للعميل ${lead.name}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const periodTransactions = useMemo(() => {
    if (periodMode === "all") return transactions;
    return transactions.filter((tx) => {
      const d = new Date(tx.date);
      const yr = d.getFullYear();
      if (yr !== selectedYear) return false;
      if (periodMode === "annual") return true;
      const mo = d.getMonth() + 1;
      if (periodMode === "monthly") return mo === selectedMonth;
      const q = Math.floor((mo - 1) / 3) + 1;
      return q === selectedQuarter;
    });
  }, [transactions, periodMode, selectedYear, selectedMonth, selectedQuarter]);

  const periodStats = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of periodTransactions) {
      if (tx.type === "income") inc += tx.amount;
      else exp += tx.amount;
    }
    const net = inc - exp;
    const zakat = net > 0 ? Math.round(net * 0.025 * 100) / 100 : 0;
    const netAfterZakat = net - zakat;
    const margin = inc > 0 ? Math.round((net / inc) * 100) : 0;
    return { inc, exp, net, zakat, netAfterZakat, margin };
  }, [periodTransactions]);

  const profitMargin = useMemo(() => {
    if (summary.totalIncome <= 0) return 0;
    return Math.round((summary.netProfit / summary.totalIncome) * 100);
  }, [summary]);

  const categoryBreakdown = useMemo(() => {
    const incMap = new Map<string, number>();
    const expMap = new Map<string, number>();
    for (const tx of periodTransactions) {
      const map = tx.type === "income" ? incMap : expMap;
      map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }
    return {
      income: Array.from(incMap.entries()).sort((a, b) => b[1] - a[1]),
      expense: Array.from(expMap.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [periodTransactions]);

  const visibleTransactions = useMemo(() => {
    if (!search.trim()) return periodTransactions;
    const q = search.trim().toLowerCase();
    return periodTransactions.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.clientName || "").toLowerCase().includes(q) ||
        (t.reference || "").toLowerCase().includes(q)
    );
  }, [periodTransactions, search]);

  const periodLabel = useMemo(() => {
    if (periodMode === "all") return "الإجمالي الكلي (جميع الفترات)";
    if (periodMode === "annual") return `الجرد السنوي لعام ${selectedYear}`;
    if (periodMode === "quarterly")
      return `الجرد ربع السنوي — الربع ${selectedQuarter} (${selectedYear})`;
    return `الجرد الشهري — شهر ${selectedMonth} / ${selectedYear}`;
  }, [periodMode, selectedYear, selectedMonth, selectedQuarter]);

  const handleDownloadStatement = async () => {
    setDownloadingStatement(true);
    try {
      await downloadElementAsA4Pdf(
        "financial-statement-card",
        `rowad-financial-statement-${periodMode}-${selectedYear}.pdf`
      );
    } finally {
      setDownloadingStatement(false);
    }
  };

  const wonLeadsNotRecorded = leads.filter(
    (l) =>
      l.status === "won" &&
      !transactions.some((t) => t.reference && t.reference === l.reference)
  );

  const exportCsv = () => {
    const headers = [
      "النوع",
      "البيان",
      "التصنيف",
      "المبلغ (ر.س)",
      "العميل",
      "المرجع",
      "التاريخ",
    ];
    const rows = visibleTransactions.map((t) => [
      t.type === "income" ? "وارد" : "صادر",
      t.title,
      t.category,
      t.amount,
      t.clientName || "-",
      t.reference || "-",
      new Date(t.date).toLocaleDateString("en-CA"),
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rowad-accounting-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[#15101E]">
            النظام المحاسبي المصغر — رواد الرقمية
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            متابعة فورية للوارد والصادر وصافي الأرباح وتوزيع المصروفات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openModal("income")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل وارد (دخل)</span>
          </button>

          <button
            type="button"
            onClick={() => openModal("expense")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs"
          >
            <Minus className="w-4 h-4" />
            <span>تسجيل صادر (مصروف)</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#ECE8F2] hover:bg-slate-50 text-xs font-bold text-[#15101E]"
          >
            <Download className="w-4 h-4 text-[#56138A]" />
            <span>تصدير Excel</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-700">إجمالي الوارد (الدخل)</span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">
            {summary.totalIncome.toLocaleString("en-US")}{" "}
            <span className="text-xs font-bold">ر.س</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-red-700">إجمالي الصادر (المصروفات)</span>
            <TrendingDown className="w-5 h-5 text-red-500" />
          </div>
          <p className="text-2xl font-black text-red-600">
            {summary.totalExpense.toLocaleString("en-US")}{" "}
            <span className="text-xs font-bold">ر.س</span>
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#320853] to-[#56138A] text-white rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#F5D47A]">صافي الربح (المكسب)</span>
            <Wallet className="w-5 h-5 text-[#F5D47A]" />
          </div>
          <p className="text-2xl font-black text-white">
            {summary.netProfit.toLocaleString("en-US")}{" "}
            <span className="text-xs font-bold text-[#F5D47A]">ر.س</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E9D6A0] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#966F13]">هامش الربح</span>
            <Percent className="w-5 h-5 text-[#C99726]" />
          </div>
          <p className="text-2xl font-black text-[#15101E]">
            {profitMargin}%
            <span className="text-xs font-bold text-[#6B7280] mr-2">
              ({summary.count} عملية)
            </span>
          </p>
        </div>
      </div>

      {/* Inventory Period Selector + Financial Statements */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#ECE8F2]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#320853] ml-2">
              <Calendar className="w-4 h-4 text-[#56138A]" />
              <span>فترة الجرد:</span>
            </span>
            {[
              { id: "monthly", label: "جرد شهري" },
              { id: "quarterly", label: "جرد ربع سنوي" },
              { id: "annual", label: "جرد سنوي" },
              { id: "all", label: "الكل" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodMode(p.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  periodMode === p.id
                    ? "bg-[#56138A] text-white border-[#56138A]"
                    : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
                }`}
              >
                {p.label}
              </button>
            ))}

            {periodMode !== "all" && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl border border-[#D5CBE3] text-xs font-bold bg-white"
              >
                {[2025, 2026, 2027, 2028].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}

            {periodMode === "monthly" && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl border border-[#D5CBE3] text-xs font-bold bg-white"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    شهر {m}
                  </option>
                ))}
              </select>
            )}

            {periodMode === "quarterly" && (
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-xl border border-[#D5CBE3] text-xs font-bold bg-white"
              >
                <option value={1}>الربع الأول (Q1)</option>
                <option value={2}>الربع الثاني (Q2)</option>
                <option value={3}>الربع الثالث (Q3)</option>
                <option value={4}>الربع الرابع (Q4)</option>
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadStatement}
            disabled={downloadingStatement}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#320853] hover:bg-[#56138A] text-white text-xs font-bold shadow-xs disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#F5D47A]" />
            <span>
              {downloadingStatement
                ? "جارٍ التصدير..."
                : "تحميل القوائم المالية PDF (A4)"}
            </span>
          </button>
        </div>

        {/* Printable Financial Statement Card */}
        <div
          id="financial-statement-card"
          className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-4"
          dir="rtl"
        >
          <div
            data-pdf-block
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#ECE8F2]"
          >
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#320853]">
                القائمة المالية — مؤسسة رواد الرقمية للدعاية والإعلان
              </h3>
              <p className="text-xs text-[#6B7280] font-bold">{periodLabel}</p>
            </div>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
              عدد العمليات في الفترة: {periodTransactions.length}
            </span>
          </div>

          <div
            data-pdf-block
            className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs"
          >
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-emerald-700 font-bold mb-1">إجمالي الدخل (الوارد)</p>
              <p className="text-lg font-black text-emerald-800">
                {periodStats.inc.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
              <p className="text-red-700 font-bold mb-1">إجمالي الصادر (المصروفات)</p>
              <p className="text-lg font-black text-red-700">
                {periodStats.exp.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5EEFA] border border-[#E4D1F5]">
              <p className="text-[#56138A] font-bold mb-1">صافي الأرباح (قبل الزكاة)</p>
              <p className="text-lg font-black text-[#320853]">
                {periodStats.net.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FCF8EE] border border-[#E9D6A0]">
              <p className="text-[#966F13] font-bold mb-1">مخصص الزكاة (2.5%)</p>
              <p className="text-lg font-black text-[#684605]">
                {periodStats.zakat.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#320853] text-white col-span-2 lg:col-span-1">
              <p className="text-[#F5D47A] font-bold mb-1">صافي الدخل بعد الزكاة</p>
              <p className="text-lg font-black text-white">
                {periodStats.netAfterZakat.toLocaleString("en-US")} ر.س
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {(categoryBreakdown.income.length > 0 || categoryBreakdown.expense.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-3">
            <h3 className="text-xs font-black text-emerald-800">توزيع مصادر الدخل</h3>
            {categoryBreakdown.income.length === 0 ? (
              <p className="text-xs text-gray-400">لا توجد إيرادات بعد</p>
            ) : (
              categoryBreakdown.income.map(([cat, amt]) => {
                const pct = summary.totalIncome > 0 ? Math.round((amt / summary.totalIncome) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{cat}</span>
                      <span className="text-emerald-700">{amt.toLocaleString("en-US")} ر.س ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-emerald-50 overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-3">
            <h3 className="text-xs font-black text-red-700">توزيع المصروفات</h3>
            {categoryBreakdown.expense.length === 0 ? (
              <p className="text-xs text-gray-400">لا توجد مصروفات بعد</p>
            ) : (
              categoryBreakdown.expense.map(([cat, amt]) => {
                const pct = summary.totalExpense > 0 ? Math.round((amt / summary.totalExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{cat}</span>
                      <span className="text-red-600">{amt.toLocaleString("en-US")} ر.س ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-red-50 overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Quick Sync Won Leads */}
      {wonLeadsNotRecorded.length > 0 && (
        <div className="bg-[#FCF8EE] border border-[#E9D6A0] rounded-2xl p-4 space-y-2">
          <p className="text-xs font-black text-[#684605]">
            طلبات مكتملة («تم البيع») جاهزة للترحيل الفوري ({wonLeadsNotRecorded.length}):
          </p>
          <div className="flex flex-wrap gap-2">
            {wonLeadsNotRecorded.slice(0, 6).map((l) => (
              <button
                key={l._id}
                type="button"
                disabled={saving}
                onClick={() => handleRecordWonLead(l)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E9D6A0] hover:border-[#C99726] text-xs font-bold text-[#684605]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  ترحيل {l.name} ({(l.saleAmount || l.price || 0).toLocaleString("en-US")} ر.س)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Transactions Ledger Table */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[#ECE8F2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[
              { id: "all", label: "الكل" },
              { id: "income", label: "الوارد" },
              { id: "expense", label: "الصادر" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  typeFilter === f.id
                    ? "bg-[#56138A] text-white"
                    : "bg-[#FAF9FC] text-[#4B5563]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في السجل..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-[#D5CBE3] text-xs w-44 sm:w-56"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="button"
              onClick={fetchFinance}
              className="p-2 rounded-xl border border-[#ECE8F2] text-[#56138A]"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#FAF9FC] text-[#6B7280] border-b border-[#ECE8F2]">
              <tr>
                <th className="p-3.5 font-bold">النوع</th>
                <th className="p-3.5 font-bold">البيان</th>
                <th className="p-3.5 font-bold">التصنيف</th>
                <th className="p-3.5 font-bold">المبلغ</th>
                <th className="p-3.5 font-bold">العميل / المرجع</th>
                <th className="p-3.5 font-bold">التاريخ</th>
                <th className="p-3.5 font-bold text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    جارٍ التحميل...
                  </td>
                </tr>
              ) : visibleTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    لا توجد عمليات مالية مطابقة.
                  </td>
                </tr>
              ) : (
                visibleTransactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-[#FAF9FC]/70">
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                          tx.type === "income"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {tx.type === "income" ? "وارد +" : "صادر -"}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-[#15101E]">
                      {tx.title}
                      {tx.notes && (
                        <p className="text-[10px] text-gray-400 font-normal">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="p-3.5 text-[#4B5563]">{tx.category}</td>
                    <td
                      className={`p-3.5 font-black ${
                        tx.type === "income" ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {tx.amount.toLocaleString("en-US")} ر.س
                    </td>
                    <td className="p-3.5 text-[#6B7280]">
                      {tx.clientName || "-"}
                      {tx.reference && (
                        <span className="block text-[10px] font-mono">
                          {tx.reference}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-[#6B7280] whitespace-nowrap">
                      {new Date(tx.date).toLocaleDateString("ar-SA")}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(tx._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Add Income / Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-3xl border border-[#ECE8F2] w-full max-w-lg p-6 space-y-4 shadow-2xl"
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ECE8F2]">
              <h3 className="text-base font-black text-[#15101E]">
                {form.type === "income"
                  ? "تسجيل وارد جديد (+)"
                  : "تسجيل صادر / مصروف جديد (-)"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">البيان / الوصف *</label>
                <input
                  type="text"
                  required
                  placeholder={
                    form.type === "income"
                      ? "مثال: دفعة باقة الأعمال - شركة X"
                      : "مثال: إعلانات تيك توك أو حجز دومين"
                  }
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">المبلغ (ريال) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">التصنيف</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
                  >
                    {(form.type === "income"
                      ? INCOME_CATEGORIES
                      : EXPENSE_CATEGORIES
                    ).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">العميل / الجهة</label>
                  <input
                    type="text"
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">التاريخ</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">ملاحظات (اختياري)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#ECE8F2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#ECE8F2] text-xs font-bold text-gray-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold ${
                  form.type === "income"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {saving ? "جارٍ الحفظ..." : "حفظ العملية"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
