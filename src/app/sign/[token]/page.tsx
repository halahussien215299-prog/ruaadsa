"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import { downloadElementAsA4Pdf } from "@/lib/downloadPdf";
import {
  CheckCircle2,
  PenTool,
  RotateCcw,
  Printer,
  Download,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Upload,
  Stamp,
  X,
  Copy,
} from "lucide-react";

interface ContractClause {
  title: string;
  content: string;
}

interface ContractData {
  token: string;
  docType: "contract" | "invoice" | "quote";
  quoteValidity?: string;
  docNumber: string;
  issueDate: string;
  clientName: string;
  clientPhone: string;
  clientBusiness?: string;
  clientUnifiedNumber?: string;
  clientIdNumber?: string;
  clientCity?: string;
  packageName: string;
  baseAmount: number;
  discountAmount?: number;
  vatRate: "0" | "15";
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  domainChoice: string;
  deliveryDays: string;
  salesRep?: string;
  clauses?: ContractClause[];
  extraTerms: string;
  agencyStampDataUrl?: string;
  status: "pending" | "signed";
  signerName?: string;
  signatureDataUrl?: string;
  clientStampDataUrl?: string;
  signedAt?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function ClientSignInner() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [contract, setContract] = useState<ContractData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [signerName, setSignerName] = useState("");
  const [signMode, setSignMode] = useState<"draw" | "upload">("draw");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [uploadedSigUrl, setUploadedSigUrl] = useState("");
  const [clientStampUrl, setClientStampUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/contracts/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok && data.success && data.contract) {
          setContract(data.contract);
          setSignerName(data.contract.clientName || "");
        } else {
          setError(data.message || "الرابط غير صالح أو غير موجود");
        }
      } catch {
        setError("تعذر الاتصال بالخادم");
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const getCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e && e.touches.length > 0) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    const mouseEvt = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: (mouseEvt.clientX - rect.left) * scaleX,
      y: (mouseEvt.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    isDrawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#320853";
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawn) setHasDrawn(true);
  };

  const stopDraw = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleUploadSignature = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 450_000) {
      setSubmitError("يرجى اختيار صورة توقيع بحجم أقل من 450 كيلوبايت.");
      return;
    }
    const url = await readFileAsDataUrl(file);
    setUploadedSigUrl(url);
    setSubmitError("");
  };

  const handleUploadStamp = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 450_000) {
      setSubmitError("يرجى اختيار صورة ختم بحجم أقل من 450 كيلوبايت.");
      return;
    }
    const url = await readFileAsDataUrl(file);
    setClientStampUrl(url);
    setSubmitError("");
  };

  const handleSubmitSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!signerName.trim() || signerName.trim().length < 2) {
      setSubmitError("يرجى كتابة الاسم الكامل للموقّع.");
      return;
    }

    let finalSignature = "";
    if (signMode === "draw") {
      if (!hasDrawn || !canvasRef.current) {
        setSubmitError("يرجى رسم التوقيع داخل المربع أو اختيار رفع صورة من الجالري.");
        return;
      }
      finalSignature = canvasRef.current.toDataURL("image/png");
    } else {
      if (!uploadedSigUrl) {
        setSubmitError("يرجى رفع صورة التوقيع من الجالري.");
        return;
      }
      finalSignature = uploadedSigUrl;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/contracts/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signatureDataUrl: finalSignature,
          ...(clientStampUrl ? { clientStampDataUrl: clientStampUrl } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.contract) {
        setContract(data.contract);
      } else {
        setSubmitError(data.message || "تعذر حفظ التوقيع");
      }
    } catch {
      setSubmitError("خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9FC] flex items-center justify-center p-6" dir="rtl">
        <div className="flex items-center gap-2 text-sm font-bold text-[#56138A]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>جارٍ تحميل المستند...</span>
        </div>
      </main>
    );
  }

  if (error || !contract) {
    return (
      <main className="min-h-screen bg-[#FAF9FC] flex items-center justify-center p-6" dir="rtl">
        <div className="bg-white rounded-3xl border border-red-200 p-8 max-w-md w-full text-center space-y-3 shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-lg font-black text-[#15101E]">تعذر فتح الرابط</h1>
          <p className="text-xs text-[#6B7280]">{error}</p>
        </div>
      </main>
    );
  }

  const isSigned = contract.status === "signed";

  return (
    <main className="min-h-screen bg-[#FAF9FC] py-8 px-4 sm:px-6 print:bg-white print:p-0" dir="rtl">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Status Banner */}
        <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-[#ECE8F2] p-4 shadow-xs">
          <div className="flex items-center gap-2.5">
            {isSigned ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="text-xs sm:text-sm font-black text-emerald-800">
                  {contract.docType === "quote"
                    ? "تم اعتماد عرض السعر إلكترونياً بنجاح"
                    : "تم توقيع هذا المستند واعتماده إلكترونياً"}
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5 text-[#56138A]" />
                <span className="text-xs sm:text-sm font-black text-[#320853]">
                  {contract.docType === "quote"
                    ? "بانتظار مراجعتك واعتماد عرض السعر أسفل المستند"
                    : "بانتظار مراجعتك وتوقيعك الإلكتروني أسفل المستند"}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={async () => {
                setDownloadingPdf(true);
                try {
                  const prefix =
                    contract.docType === "invoice"
                      ? "invoice"
                      : contract.docType === "quote"
                        ? "quote"
                        : "contract";
                  await downloadElementAsA4Pdf(
                    "printable-client-document",
                    `rowad-${prefix}-${contract.docNumber || "A4"}.pdf`
                  );
                } finally {
                  setDownloadingPdf(false);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? "جارٍ التحميل..." : "تحميل PDF (A4)"}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5EEFA] hover:bg-[#EBDCF7] text-[#56138A] text-xs font-bold"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {/* Printable Contract/Invoice Sheet */}
        <div
          id="printable-client-document"
          className="bg-white rounded-3xl border border-[#ECE8F2] p-6 sm:p-10 shadow-sm print:shadow-none print:border-0 print:p-4"
        >
          <div data-pdf-block className="pb-4 border-b-2 border-[#56138A]">
            {/* Bismillah */}
            <p className="text-center text-xs font-bold text-[#320853] mb-3">
              بسم الله الرحمن الرحيم
            </p>

            {/* Header */}
            <div className="flex items-start justify-between">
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
                <h1 className="text-base sm:text-lg font-black text-[#320853]">
                  {siteConfig.legalName}
                </h1>
                <p className="text-[11px] text-[#4B5563] font-bold">
                  الرقم الموحد / س.ت: 7043026843
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  المدينة المنورة — شوران — حي النبلاء
                </p>
              </div>
            </div>

            <div className="text-left">
              <span className="inline-block px-3.5 py-1.5 rounded-xl bg-[#56138A] text-white text-xs sm:text-sm font-black">
                {contract.docType === "invoice"
                  ? "فاتورة خدمات رقمية"
                  : contract.docType === "quote"
                    ? "عرض سعر خدمات رقمية"
                    : "عقد تصميم وتطوير إلكتروني"}
              </span>
              <p className="text-xs text-[#4B5563] mt-2 font-bold">
                الرقم: <span className="font-mono">{contract.docNumber}</span>
              </p>
              <p className="text-xs text-[#6B7280]">التاريخ: {contract.issueDate}</p>
              {contract.docType === "quote" && contract.quoteValidity && (
                <p className="text-[11px] text-[#966F13] font-bold mt-0.5">
                  صالح لمدة: {contract.quoteValidity}
                </p>
              )}
            </div>
            </div>
          </div>

          {/* Parties Info */}
          <div data-pdf-block className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-[#ECE8F2] text-xs">
            <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1">
              <p className="font-black text-[#56138A] mb-1">
                {contract.docType === "quote"
                  ? "مقدّم العرض (الطرف الأول):"
                  : "الطرف الأول (المصمم):"}
              </p>
              <p><strong>الجهة:</strong> مؤسسة رواد الرقمية للدعاية والإعلان</p>
              <p><strong>الممثل النظامي:</strong> السيد الدكتور / فهد عيد الحربي</p>
              <p><strong>الرقم الموحد:</strong> 7043026843</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1">
              <p className="font-black text-[#56138A] mb-1">
                {contract.docType === "quote"
                  ? "موجّه إلى (العميل):"
                  : "الطرف الثاني (العميل):"}
              </p>
              <p><strong>الاسم / الجهة:</strong> {contract.clientBusiness || contract.clientName}</p>
              <p><strong>المخول بالتوقيع:</strong> {contract.clientName}</p>
              {contract.clientPhone && (
                <p><strong>الجوال:</strong> <span dir="ltr">{contract.clientPhone}</span></p>
              )}
              {contract.clientUnifiedNumber && (
                <p><strong>الرقم الموحد:</strong> {contract.clientUnifiedNumber}</p>
              )}
              {contract.clientIdNumber && (
                <p><strong>رقم الهوية:</strong> {contract.clientIdNumber}</p>
              )}
            </div>
          </div>

          {/* Contract Clauses */}
          {Array.isArray(contract.clauses) && contract.clauses.length > 0 && (
            <div className="py-5 space-y-3 border-b border-[#ECE8F2]">
              {contract.clauses.map((clause, idx) => (
                <div
                  key={idx}
                  data-pdf-block
                  className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] text-xs leading-relaxed"
                >
                  <p className="font-black text-[#320853] mb-1.5">{clause.title}</p>
                  <p className="text-[#374151] whitespace-pre-line">{clause.content}</p>
                </div>
              ))}
            </div>
          )}

          {/* Financial Table */}
          <div data-pdf-block className="py-5">
            {contract.docType === "quote" && (
              <p className="text-xs font-black text-[#320853] mb-2">
                جدول العرض المالي:
              </p>
            )}
            <table className="w-full text-right text-xs border border-[#ECE8F2] rounded-xl overflow-hidden">
              <thead className="bg-[#F5EEFA] text-[#320853]">
                <tr>
                  <th className="p-3 font-black">البند / الباقة</th>
                  <th className="p-3 font-black text-left">المبلغ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8F2]">
                <tr>
                  <td className="p-3 font-bold text-[#15101E]">
                    {contract.packageName} ({contract.domainChoice})
                  </td>
                  <td className="p-3 text-left font-bold">
                    {contract.baseAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
                {(contract.discountAmount ?? 0) > 0 && (
                  <tr className="bg-emerald-50/60">
                    <td className="p-3 text-emerald-700 font-bold">الخصم الخاص</td>
                    <td className="p-3 text-left text-emerald-700 font-black">
                      - {(contract.discountAmount ?? 0).toLocaleString("en-US")} ر.س
                    </td>
                  </tr>
                )}
                {(contract.discountAmount ?? 0) > 0 && contract.vatAmount > 0 && (
                  <tr>
                    <td className="p-3 text-[#4B5563] font-bold">الصافي بعد الخصم</td>
                    <td className="p-3 text-left font-bold">
                      {Math.max(0, contract.baseAmount - (contract.discountAmount ?? 0)).toLocaleString("en-US")} ر.س
                    </td>
                  </tr>
                )}
                {contract.vatAmount > 0 && (
                  <tr>
                    <td className="p-3 text-[#4B5563]">ضريبة القيمة المضافة (15%)</td>
                    <td className="p-3 text-left font-bold">
                      {contract.vatAmount.toLocaleString("en-US")} ر.س
                    </td>
                  </tr>
                )}
                <tr className="bg-[#FAF9FC]">
                  <td className="p-3 font-black text-[#320853]">
                    {contract.docType === "quote" ? "إجمالي عرض السعر" : "الإجمالي المستحق"}
                  </td>
                  <td className="p-3 text-left font-black text-base text-[#56138A]">
                    {contract.totalAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
                <tr>
                  <td className="p-3 text-emerald-700 font-bold">الدفعة المقدمة</td>
                  <td className="p-3 text-left text-emerald-700 font-bold">
                    {contract.paidAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
                <tr>
                  <td className="p-3 text-[#966F13] font-bold">المبلغ المتبقي عند التسليم</td>
                  <td className="p-3 text-left text-[#966F13] font-black">
                    {contract.remainingAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {contract.extraTerms && (
            <div data-pdf-block className="p-4 rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0] text-xs text-[#684605] leading-relaxed mb-6">
              <p className="font-black mb-1">ملاحظات وشروط إضافية:</p>
              <p className="whitespace-pre-line">{contract.extraTerms}</p>
            </div>
          )}

          {/* Bank Transfer & QR Code Box */}
          <div data-pdf-block className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <p className="font-black text-[#320853]">بيانات التحويل البنكي المعتمدة:</p>
              <p className="font-bold text-[#15101E]">
                مؤسسة رواد الرقمية للدعاية والإعلان — البنك الأهلي السعودي
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono font-black text-[#56138A]" dir="ltr">
                  SA7210000001400033305105
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText("SA7210000001400033305105");
                    setCopiedIban(true);
                    setTimeout(() => setCopiedIban(false), 2000);
                  }}
                  className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5EEFA] hover:bg-[#EBDCF7] text-[#56138A] text-[10px] font-bold transition-colors cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedIban ? "تم نسخ الآيبان!" : "نسخ الآيبان"}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#6B7280]">
                {contract.docType === "quote"
                  ? "لتأكيد قبول عرض السعر والبدء بالتنفيذ، يرجى اعتماد العرض أونلاين وتحويل الدفعة المقدمة وإرسال الإيصال عبر الواتساب."
                  : "هذا العقد ساري عند توقيع العميل أونلاين وبعد إتمام الدفع وإرسال الإيصال عبر الواتساب."}
              </p>
            </div>
            <div className="flex-shrink-0 text-center">
              <img
                src="/images/snb-qr.png"
                alt="QR الحساب البنكي"
                className="w-24 h-24 object-contain mx-auto border border-[#ECE8F2] rounded-xl bg-white p-1"
              />
              <span className="text-[9px] text-[#6B7280] font-bold">امسح للتحويل البنكي</span>
            </div>
          </div>

          {/* Signatures & Stamps Section */}
          <div data-pdf-block className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 text-xs text-center">
            {/* First Party */}
            <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC] flex flex-col items-center justify-between min-h-[160px]">
              <p className="font-black text-[#320853]">
                الطرف الأول: {siteConfig.legalName}
              </p>
              <img
                src={contract.agencyStampDataUrl || "/images/rowad-stamp-sig.png"}
                alt="ختم وتوقيع رواد الرقمية"
                className="h-24 mx-auto object-contain my-2"
              />
              <p className="text-[11px] text-[#4B5563] font-bold">
                السيد الدكتور / فهد عيد الحربي
              </p>
            </div>

            {/* Second Party */}
            <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC] flex flex-col items-center justify-between min-h-[160px]">
              <p className="font-black text-[#320853]">
                {contract.docType === "quote" ? "اعتماد وقبول العميل:" : "الطرف الثاني:"} السيد / {contract.signerName || contract.clientName}
              </p>
              {isSigned ? (
                <div className="flex items-center justify-center gap-3 my-2">
                  {contract.signatureDataUrl && (
                    <img
                      src={contract.signatureDataUrl}
                      alt="توقيع العميل"
                      className="h-20 object-contain"
                    />
                  )}
                  {contract.clientStampDataUrl && (
                    <img
                      src={contract.clientStampDataUrl}
                      alt="ختم العميل"
                      className="h-20 object-contain"
                    />
                  )}
                </div>
              ) : (
                <p className="text-gray-400 my-8">بانتظار التوقيع والختم</p>
              )}
              <p className="text-[10px] text-emerald-700 font-bold">
                {isSigned && contract.signedAt
                  ? `تم التوقيع: ${new Date(contract.signedAt).toLocaleString("ar-SA")}`
                  : "التوقيع الإلكتروني"}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Signature + Gallery Upload Pad (Shown only when pending) */}
        {!isSigned && (
          <form
            onSubmit={handleSubmitSignature}
            className="print:hidden bg-white rounded-3xl border-2 border-[#56138A]/30 p-6 sm:p-8 shadow-md space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#15101E] flex items-center gap-2">
                <PenTool className="w-5 h-5 text-[#56138A]" />
                <span>التوقيع والختم الإلكتروني</span>
              </h2>

              <div className="flex items-center gap-1.5 bg-[#FAF9FC] p-1 rounded-xl border border-[#ECE8F2]">
                <button
                  type="button"
                  onClick={() => setSignMode("draw")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    signMode === "draw"
                      ? "bg-[#56138A] text-white"
                      : "text-[#4B5563]"
                  }`}
                >
                  رسم التوقيع يدوياً
                </button>
                <button
                  type="button"
                  onClick={() => setSignMode("upload")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    signMode === "upload"
                      ? "bg-[#56138A] text-white"
                      : "text-[#4B5563]"
                  }`}
                >
                  رفع توقيع من الجالري
                </button>
              </div>
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {submitError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#15101E] mb-1.5">
                الاسم الكامل للموقّع *
              </label>
              <input
                type="text"
                required
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="اكتب اسمك الكامل..."
                className="w-full px-4 py-3 rounded-xl border border-[#D5CBE3] text-sm focus:outline-none focus:border-[#56138A]"
              />
            </div>

            {signMode === "draw" ? (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[#15101E]">
                    ارسم توقيعك داخل المربع (بالماوس أو الإصبع) *
                  </label>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-[#56138A]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>مسح</span>
                  </button>
                </div>
                <div className="rounded-2xl border-2 border-dashed border-[#D5CBE3] bg-[#FAF9FC] overflow-hidden touch-none">
                  <canvas
                    ref={canvasRef}
                    width={700}
                    height={200}
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                    className="w-full h-44 cursor-crosshair block"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-[#15101E] mb-1.5">
                  اختر صورة التوقيع من الجالري *
                </label>
                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-[#D5CBE3] bg-[#FAF9FC] hover:bg-[#F5EEFA]/50 cursor-pointer">
                  <Upload className="w-6 h-6 text-[#56138A]" />
                  <span className="text-xs font-bold text-[#56138A]">
                    اضغط لاختيار صورة التوقيع (PNG / JPG)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadSignature}
                    className="hidden"
                  />
                </label>
                {uploadedSigUrl && (
                  <div className="mt-3 p-3 rounded-xl bg-[#FAF9FC] border border-[#ECE8F2] flex items-center justify-between">
                    <img
                      src={uploadedSigUrl}
                      alt="معاينة التوقيع"
                      className="h-16 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setUploadedSigUrl("")}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Optional Client Stamp Upload from Gallery */}
            <div className="pt-2 border-t border-[#ECE8F2]">
              <label className="block text-xs font-bold text-[#15101E] mb-1.5 flex items-center gap-1.5">
                <Stamp className="w-4 h-4 text-[#C99726]" />
                <span>إضافة ختم المؤسسة / الشركة من الجالري (اختياري)</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D5CBE3] bg-[#FAF9FC] hover:bg-[#F5EEFA] text-xs font-bold text-[#56138A] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>رفع صورة الختم</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadStamp}
                    className="hidden"
                  />
                </label>
                {clientStampUrl && (
                  <div className="flex items-center gap-2 p-2 rounded-xl border border-[#ECE8F2] bg-white">
                    <img
                      src={clientStampUrl}
                      alt="معاينة الختم"
                      className="h-12 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setClientStampUrl("")}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#56138A] to-[#320853] hover:from-[#430B6E] hover:to-[#200435] text-white font-black text-sm shadow-md disabled:opacity-60"
            >
              {submitting
                ? "جارٍ اعتماد التوقيع..."
                : "اعتماد وتوقيع العقد إلكترونياً"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ClientSignPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF9FC] flex items-center justify-center p-6" dir="rtl">
          <div className="flex items-center gap-2 text-sm font-bold text-[#56138A]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>جارٍ تحميل المستند...</span>
          </div>
        </main>
      }
    >
      <ClientSignInner />
    </Suspense>
  );
}
