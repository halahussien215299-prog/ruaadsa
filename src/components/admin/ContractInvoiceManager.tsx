"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import {
  FileText,
  Receipt,
  Printer,
  Link2,
  Copy,
  CheckCircle2,
  MessageCircle,
  Trash2,
  ExternalLink,
} from "lucide-react";

interface LeadOption {
  _id: string;
  reference: string;
  name: string;
  phone: string;
  business?: string;
  packageName: string;
  price?: number;
  saleAmount?: number;
}

interface ContractInvoiceManagerProps {
  leads?: LeadOption[];
}

interface SavedContractItem {
  _id: string;
  token: string;
  docType: "contract" | "invoice";
  docNumber: string;
  clientName: string;
  clientPhone: string;
  packageName: string;
  totalAmount: number;
  status: "pending" | "signed";
  signedAt?: string;
  createdAt: string;
}

export function ContractInvoiceManager({
  leads = [],
}: ContractInvoiceManagerProps) {
  const [docType, setDocType] = useState<"contract" | "invoice">("contract");
  const [savedContracts, setSavedContracts] = useState<SavedContractItem[]>([]);
  const [creatingLink, setCreatingLink] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [docNumber, setDocNumber] = useState(
    `RD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientBusiness, setClientBusiness] = useState("");
  const [packageName, setPackageName] = useState("باقة الأعمال");
  const [amount, setAmount] = useState("2100");
  const [paidAmount, setPaidAmount] = useState("1050");
  const [vatRate, setVatRate] = useState<"0" | "15">("0");
  const [domainChoice, setDomainChoice] = useState(".com (مشمول)");
  const [deliveryDays, setDeliveryDays] = useState("3 - 5 أيام عمل");
  const [salesRep, setSalesRep] = useState("");
  const [extraTerms, setExtraTerms] = useState(
    "يشمل العمل تركيب شات بوت «رقمنة» مجاناً لمدة شهر (في الباقة الثانية والثالثة)، وميزة تثبيت الموقع كتطبيق على الجوال (PWA)، واستضافة Hostinger بإيميل العميل وفق تفاصيل الباقة."
  );

  const handleSelectLead = (id: string) => {
    setSelectedLeadId(id);
    const found = leads.find((l) => l._id === id);
    if (!found) return;
    setClientName(found.name);
    setClientPhone(found.phone);
    setClientBusiness(found.business || "");
    setPackageName(found.packageName);
    const p = found.saleAmount || found.price || 1500;
    setAmount(String(p));
    setPaidAmount(String(Math.round(p / 2)));
    setDocNumber(found.reference || docNumber);
  };

  const baseAmount = Number(amount) || 0;
  const vatAmount = vatRate === "15" ? Math.round(baseAmount * 0.15) : 0;
  const totalAmount = baseAmount + vatAmount;
  const paid = Number(paidAmount) || 0;
  const remaining = Math.max(0, totalAmount - paid);

  const handlePrint = () => {
    window.print();
  };

  const fetchSavedContracts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/contracts?_t=" + Date.now(), {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSavedContracts(data.contracts || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSavedContracts();
  }, [fetchSavedContracts]);

  const handleGenerateSignLink = async () => {
    if (!clientName.trim()) {
      setLinkError("يرجى إدخال اسم العميل أولاً لإنشاء رابط التوقيع");
      return;
    }
    setCreatingLink(true);
    setLinkError("");
    setGeneratedLink("");
    try {
      const res = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          docNumber,
          issueDate,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          clientBusiness: clientBusiness.trim(),
          packageName,
          baseAmount,
          vatRate,
          vatAmount,
          totalAmount,
          paidAmount: paid,
          remainingAmount: remaining,
          domainChoice,
          deliveryDays,
          salesRep: salesRep.trim(),
          extraTerms,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.signPath) {
        const fullUrl = `${window.location.origin}${data.signPath}`;
        setGeneratedLink(fullUrl);
        await fetchSavedContracts();
      } else {
        setLinkError(data.message || "تعذر إنشاء رابط التوقيع");
      }
    } catch {
      setLinkError("خطأ في الاتصال بالخادم");
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDeleteContract = async (id: string) => {
    if (!confirm("هل تريد حذف هذا العقد من السجل؟")) return;
    try {
      const res = await fetch(`/api/admin/contracts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) await fetchSavedContracts();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls & Editor (Hidden when printing) */}
      <div className="print:hidden bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECE8F2]">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#15101E]">
              إصدار العقود والفواتير للعملاء
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              اختر عميلاً من الطلبات أو أدخل البيانات يدوياً، ثم اطبع المستند أو احفظه كـ PDF لإرساله للعميل.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDocType("invoice")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                docType === "invoice"
                  ? "bg-[#56138A] text-white border-[#56138A]"
                  : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>فاتورة رسمية</span>
            </button>

            <button
              type="button"
              onClick={() => setDocType("contract")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                docType === "contract"
                  ? "bg-[#56138A] text-white border-[#56138A]"
                  : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>عقد اتفاق</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateSignLink}
              disabled={creatingLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C99726] hover:bg-[#B3841E] text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" />
              <span>
                {creatingLink ? "جارٍ الإنشاء..." : "إنشاء رابط توقيع للعميل"}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / حفظ PDF</span>
            </button>
          </div>
        </div>

        {linkError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
            {linkError}
          </div>
        )}

        {generatedLink && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5">
            <p className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>تم إنشاء رابط التوقيع الإلكتروني للعميل بنجاح:</span>
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={generatedLink}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-mono text-[#15101E]"
              />
              <button
                type="button"
                onClick={() => handleCopyLink(generatedLink)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLink ? "تم النسخ!" : "نسخ الرابط"}</span>
              </button>
              <a
                href={`https://wa.me/${clientPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                  `السلام عليكم ${clientName}، تفضل رابط العقد الإلكتروني الخاص بكم مع مؤسسة رواد الرقمية للمراجعة والتوقيع:\n${generatedLink}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>إرسال للعميل واتساب</span>
              </a>
            </div>
          </div>
        )}

        {/* Auto-fill from Lead */}
        {leads.length > 0 && (
          <div>
            <label className="block text-xs font-bold text-[#15101E] mb-1">
              تعبئة تلقائية من طلبات العملاء (اختياري)
            </label>
            <select
              value={selectedLeadId}
              onChange={(e) => handleSelectLead(e.target.value)}
              className="w-full sm:w-96 px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
            >
              <option value="">-- اختر عميلاً لتعبئة بياناته --</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} — {l.packageName} ({l.phone})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold mb-1">رقم المستند</label>
            <input
              type="text"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">تاريخ الإصدار</label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">اسم العميل *</label>
            <input
              type="text"
              placeholder="الاسم الكامل للعميل"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">جوال العميل</label>
            <input
              type="text"
              dir="ltr"
              placeholder="05xxxxxxxx"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">النشاط / الشركة</label>
            <input
              type="text"
              placeholder="اسم المؤسسة أو النشاط"
              value={clientBusiness}
              onChange={(e) => setClientBusiness(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">الباقة / الخدمة</label>
            <input
              type="text"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">المبلغ الأساسي (ريال)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">الضريبة (VAT)</label>
            <select
              value={vatRate}
              onChange={(e) => setVatRate(e.target.value as "0" | "15")}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
            >
              <option value="0">بدون ضريبة (0%)</option>
              <option value="15">إضافة ضريبة 15%</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">الدفعة المقدمة (ريال)</label>
            <input
              type="number"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">الدومين</label>
            <input
              type="text"
              value={domainChoice}
              onChange={(e) => setDomainChoice(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">مدة التنفيذ</label>
            <input
              type="text"
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">مسؤولة المبيعات</label>
            <input
              type="text"
              placeholder="الاسم (اختياري)"
              value={salesRep}
              onChange={(e) => setSalesRep(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold mb-1">ملاحظات / بنود إضافية</label>
          <textarea
            rows={2}
            value={extraTerms}
            onChange={(e) => setExtraTerms(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
          />
        </div>
      </div>

      {/* Printable A4 Preview */}
      <div
        id="printable-document"
        className="bg-white rounded-3xl border border-[#ECE8F2] p-8 sm:p-10 max-w-4xl mx-auto shadow-sm print:shadow-none print:border-0 print:p-4"
        dir="rtl"
      >
        {/* Document Header */}
        <div className="flex items-start justify-between pb-6 border-b-2 border-[#56138A]">
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 flex-shrink-0">
              <Image
                src={siteConfig.logo}
                alt={siteConfig.legalName}
                fill
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-black text-[#320853]">
                {siteConfig.legalName}
              </h1>
              <p className="text-xs text-[#6B7280]">
                {siteConfig.city} — {siteConfig.country}
              </p>
              <p className="text-[11px] text-[#6B7280]" dir="ltr">
                {siteConfig.contact.phoneFormatted} | {siteConfig.contact.email}
              </p>
            </div>
          </div>

          <div className="text-left">
            <span className="inline-block px-4 py-1.5 rounded-xl bg-[#56138A] text-white text-sm font-black">
              {docType === "invoice"
                ? "فاتورة خدمات رقمية"
                : "عقد تصميم وتطوير إلكتروني"}
            </span>
            <p className="text-xs text-[#4B5563] mt-2 font-bold">
              الرقم: <span className="font-mono">{docNumber}</span>
            </p>
            <p className="text-xs text-[#6B7280]">التاريخ: {issueDate}</p>
          </div>
        </div>

        {/* Client Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-[#ECE8F2] text-xs">
          <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1.5">
            <p className="font-black text-[#56138A] mb-1">بيانات العميل (الطرف الثاني):</p>
            <p>
              <strong>الاسم:</strong> {clientName || "............................"}
            </p>
            <p>
              <strong>النشاط / الجهة:</strong>{" "}
              {clientBusiness || "............................"}
            </p>
            <p>
              <strong>الجوال:</strong>{" "}
              <span dir="ltr">{clientPhone || "05xxxxxxxx"}</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1.5">
            <p className="font-black text-[#56138A] mb-1">تفاصيل التنفيذ:</p>
            <p>
              <strong>الخدمة / الباقة:</strong> {packageName}
            </p>
            <p>
              <strong>الدومين:</strong> {domainChoice}
            </p>
            <p>
              <strong>مدة التنفيذ المتوقعة:</strong> {deliveryDays}
            </p>
            {salesRep && (
              <p>
                <strong>مسؤولة المبيعات:</strong> {salesRep}
              </p>
            )}
          </div>
        </div>

        {/* Financial Table */}
        <div className="py-6">
          <table className="w-full text-right text-xs border border-[#ECE8F2] rounded-xl overflow-hidden">
            <thead className="bg-[#F5EEFA] text-[#320853]">
              <tr>
                <th className="p-3 font-black">البند / الوصف</th>
                <th className="p-3 font-black text-left">المبلغ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F2]">
              <tr>
                <td className="p-3 font-bold text-[#15101E]">
                  {packageName} ({domainChoice})
                </td>
                <td className="p-3 text-left font-bold">
                  {baseAmount.toLocaleString("en-US")} ر.س
                </td>
              </tr>
              {vatAmount > 0 && (
                <tr>
                  <td className="p-3 text-[#4B5563]">ضريبة القيمة المضافة (15%)</td>
                  <td className="p-3 text-left font-bold">
                    {vatAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
              )}
              <tr className="bg-[#FAF9FC]">
                <td className="p-3 font-black text-[#320853]">الإجمالي المستحق</td>
                <td className="p-3 text-left font-black text-base text-[#56138A]">
                  {totalAmount.toLocaleString("en-US")} ر.س
                </td>
              </tr>
              <tr>
                <td className="p-3 text-emerald-700 font-bold">الدفعة المقدمة المدفوعة</td>
                <td className="p-3 text-left text-emerald-700 font-bold">
                  {paid.toLocaleString("en-US")} ر.س
                </td>
              </tr>
              <tr>
                <td className="p-3 text-[#966F13] font-bold">المبلغ المتبقي عند التسليم</td>
                <td className="p-3 text-left text-[#966F13] font-black">
                  {remaining.toLocaleString("en-US")} ر.س
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Terms / Contract Clauses */}
        <div className="p-4 rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0] text-xs text-[#684605] leading-relaxed space-y-1.5">
          <p className="font-black">
            {docType === "contract" ? "بنود وشروط الاتفاق:" : "ملاحظات وشروط الفاتورة:"}
          </p>
          <p>{extraTerms}</p>
          <p>
            • التجديد السنوي للدومين والاستضافة 500 ريال سنوياً بعد انتهاء العامين من الاشتراك.
          </p>
          {docType === "contract" && (
            <p>
              • يبدأ احتساب مدة التنفيذ فور استلام الدفعة المقدمة وبيانات الهوية والمحتوى من الطرف الثاني.
            </p>
          )}
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-10 text-xs text-center">
          <div>
            <p className="font-black text-[#320853] mb-8">
              الطرف الأول: {siteConfig.legalName}
            </p>
            <div className="border-t border-dashed border-gray-300 pt-2 text-[#6B7280]">
              الختم والتوقيع المعتمد
            </div>
          </div>
          <div>
            <p className="font-black text-[#320853] mb-8">
              الطرف الثاني: {clientName || "العميل"}
            </p>
            <div className="border-t border-dashed border-gray-300 pt-2 text-[#6B7280]">
              توقيع العميل بالموافقة
            </div>
          </div>
        </div>
      </div>

      {/* Saved Contracts & Signing Status List */}
      {savedContracts.length > 0 && (
        <div className="print:hidden bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-[#ECE8F2] bg-[#FAF9FC] text-xs font-black text-[#15101E]">
            سجل العقود وروابط التوقيع المُصدرة ({savedContracts.length})
          </div>
          <div className="divide-y divide-[#ECE8F2]">
            {savedContracts.map((c) => {
              const url =
                typeof window !== "undefined"
                  ? `${window.location.origin}/sign/${c.token}`
                  : `/sign/${c.token}`;
              return (
                <div
                  key={c._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-[#15101E]">{c.clientName}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.status === "signed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {c.status === "signed" ? "تم التوقيع ✅" : "بانتظار التوقيع ⏳"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">
                      {c.packageName} • {c.totalAmount.toLocaleString("en-US")} ر.س •{" "}
                      <span className="font-mono">{c.docNumber}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(url)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5EEFA] text-[#56138A] font-bold text-[11px]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ الرابط</span>
                    </button>
                    <a
                      href={`/sign/${c.token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#ECE8F2] text-[#15101E] font-bold text-[11px]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteContract(c._id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
