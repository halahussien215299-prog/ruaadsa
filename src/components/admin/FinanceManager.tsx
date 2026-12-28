"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Trash2,
  RefreshCw,
  Download,
  AlertCircle,
  CheckCircle2,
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
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    type: "income" as "income" | "expense",
    title: "",
    category: "مبيعات مواقع",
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
        setError(data.message || "تعذر تحميل السجل المالي");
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!form.title.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      setError("يرجى إدخال الوصف والمبلغ بشكل صحيح");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: numericAmount,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm({
          type: form.type,
          title: "",
          category:
            form.type === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
          amount: "",
          clientName: "",
          reference: "",
          date: new Date().toISOString().slice(0, 10),
          notes: "",
        });
        await fetchFinance();
        onNotify?.("تمت إضافة العملية المالية بنجاح");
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
    if (!confirm("هل تريد حذف هذه العملية المالية؟")) return;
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
          notes: "مسجل تلقائياً من طلب تم بيعه",
        }),
      });
      if (res.ok) {
        await fetchFinance();
        onNotify?.(`تم تسجيل مبلغ ${amt} ريال كـ وارد للعميل ${lead.name}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      "النوع",
      "الوصف",
      "التصنيف",
      "المبلغ (ر.س)",
      "العميل",
      "المرجع",
      "التاريخ",
    ];
    const rows = transactions.map((t) => [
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
    a.download = `rowad-finance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wonLeadsNotRecorded = leads.filter(
    (l) =>
      l.status === "won" &&
      !transactions.some((t) => t.reference && t.reference === l.reference)
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
      </div>

      {/* Quick Sync Won Leads */}
      {wonLeadsNotRecorded.length > 0 && (
        <div className="bg-[#FCF8EE] border border-[#E9D6A0] rounded-2xl p-4 space-y-2">
          <p className="text-xs font-black text-[#684605]">
            طلبات مكتملة («تم البيع») لم تُرحّل للمحاسبة بعد ({wonLeadsNotRecorded.length}):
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

      {/* Add Transaction Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-4 shadow-xs"
      >
        <h3 className="text-sm font-black text-[#15101E]">تسجيل عملية مالية جديدة (وارد / صادر)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={form.type}
            onChange={(e) => {
              const t = e.target.value as "income" | "expense";
              setForm({
                ...form,
                type: t,
                category:
                  t === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
              });
            }}
            className="px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs font-bold bg-white"
          >
            <option value="income">وارد (دخل +)</option>
            <option value="expense">صادر (مصروف -)</option>
          </select>

          <input
            type="text"
            required
            placeholder="البيان / الوصف *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="lg:col-span-2 px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
          />

          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs bg-white"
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

          <input
            type="number"
            required
            min="1"
            step="any"
            placeholder="المبلغ (ريال) *"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
          />

          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-[#D5CBE3] text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="اسم العميل / الجهة (اختياري)"
            value={form.clientName}
            onChange={(e) => setForm({ ...form, clientName: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
          />
          <input
            type="text"
            placeholder="رقم مرجع / فاتورة (اختياري)"
            value={form.reference}
            onChange={(e) => setForm({ ...form, reference: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
          />
          <input
            type="text"
            placeholder="ملاحظات إضافية"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#56138A] hover:bg-[#430B6E] text-white text-xs font-bold disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? "جارٍ التسجيل..." : "إضافة للسجل المالي"}</span>
          </button>
        </div>
      </form>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[#ECE8F2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {[
              { id: "all", label: "الكل" },
              { id: "income", label: "الوارد فقط" },
              { id: "expense", label: "الصادر فقط" },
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
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير Excel/CSV</span>
            </button>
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
                <th className="p-3.5 font-bold text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F2]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    جارٍ تحميل السجل المالي...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    لا توجد عمليات مالية مسجلة بعد.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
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
    </div>
  );
}
