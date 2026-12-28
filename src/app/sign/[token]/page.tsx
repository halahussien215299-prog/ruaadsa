"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import {
  CheckCircle2,
  PenTool,
  RotateCcw,
  Printer,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface ContractData {
  token: string;
  docType: "contract" | "invoice";
  docNumber: string;
  issueDate: string;
  clientName: string;
  clientPhone: string;
  clientBusiness?: string;
  packageName: string;
  baseAmount: number;
  vatRate: "0" | "15";
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  domainChoice: string;
  deliveryDays: string;
  salesRep?: string;
  extraTerms: string;
  status: "pending" | "signed";
  signerName?: string;
  signatureDataUrl?: string;
  signedAt?: string;
}

function ClientSignInner() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [contract, setContract] = useState<ContractData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [signerName, setSignerName] = useState("");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  const handleSubmitSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!signerName.trim() || signerName.trim().length < 2) {
      setSubmitError("يرجى كتابة الاسم الكامل للموقّع.");
      return;
    }
    if (!hasDrawn || !canvasRef.current) {
      setSubmitError("يرجى رسم التوقيع داخل المربع المخصص.");
      return;
    }

    setSubmitting(true);
    try {
      const signatureDataUrl = canvasRef.current.toDataURL("image/png");
      const res = await fetch(`/api/contracts/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signatureDataUrl,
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
                  تم توقيع هذا المستند واعتماده إلكترونياً
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5 text-[#56138A]" />
                <span className="text-xs sm:text-sm font-black text-[#320853]">
                  بانتظار مراجعتك وتوقيعك الإلكتروني أسفل المستند
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5EEFA] hover:bg-[#EBDCF7] text-[#56138A] text-xs font-bold"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة / حفظ PDF</span>
          </button>
        </div>

        {/* Printable Contract/Invoice Sheet */}
        <div className="bg-white rounded-3xl border border-[#ECE8F2] p-6 sm:p-10 shadow-sm print:shadow-none print:border-0 print:p-4">
          {/* Header */}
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
                <h1 className="text-base sm:text-lg font-black text-[#320853]">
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
              <span className="inline-block px-3.5 py-1.5 rounded-xl bg-[#56138A] text-white text-xs sm:text-sm font-black">
                {contract.docType === "invoice"
                  ? "فاتورة خدمات رقمية"
                  : "عقد تصميم وتطوير إلكتروني"}
              </span>
              <p className="text-xs text-[#4B5563] mt-2 font-bold">
                الرقم: <span className="font-mono">{contract.docNumber}</span>
              </p>
              <p className="text-xs text-[#6B7280]">التاريخ: {contract.issueDate}</p>
            </div>
          </div>

          {/* Client & Service Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-[#ECE8F2] text-xs">
            <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1.5">
              <p className="font-black text-[#56138A] mb-1">بيانات العميل (الطرف الثاني):</p>
              <p><strong>الاسم:</strong> {contract.clientName}</p>
              {contract.clientBusiness && (
                <p><strong>النشاط / الجهة:</strong> {contract.clientBusiness}</p>
              )}
              {contract.clientPhone && (
                <p>
                  <strong>الجوال:</strong>{" "}
                  <span dir="ltr">{contract.clientPhone}</span>
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1.5">
              <p className="font-black text-[#56138A] mb-1">تفاصيل التنفيذ:</p>
              <p><strong>الخدمة / الباقة:</strong> {contract.packageName}</p>
              <p><strong>الدومين:</strong> {contract.domainChoice}</p>
              <p><strong>مدة التنفيذ المتوقعة:</strong> {contract.deliveryDays}</p>
              {contract.salesRep && (
                <p><strong>مسؤولة المبيعات:</strong> {contract.salesRep}</p>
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
                    {contract.packageName} ({contract.domainChoice})
                  </td>
                  <td className="p-3 text-left font-bold">
                    {contract.baseAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
                {contract.vatAmount > 0 && (
                  <tr>
                    <td className="p-3 text-[#4B5563]">ضريبة القيمة المضافة (15%)</td>
                    <td className="p-3 text-left font-bold">
                      {contract.vatAmount.toLocaleString("en-US")} ر.س
                    </td>
                  </tr>
                )}
                <tr className="bg-[#FAF9FC]">
                  <td className="p-3 font-black text-[#320853]">الإجمالي المستحق</td>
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

          {/* Terms */}
          <div className="p-4 rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0] text-xs text-[#684605] leading-relaxed space-y-1.5">
            <p className="font-black">بنود وشروط الاتفاق:</p>
            <p>{contract.extraTerms}</p>
            <p>• التجديد السنوي للدومين والاستضافة 500 ريال سنوياً بعد انتهاء العامين من الاشتراك.</p>
            <p>• يبدأ احتساب مدة التنفيذ فور استلام الدفعة المقدمة وبيانات الهوية والمحتوى من الطرف الثاني.</p>
          </div>

          {/* Signatures Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 text-xs text-center">
            <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC]">
              <p className="font-black text-[#320853] mb-3">
                الطرف الأول: {siteConfig.legalName}
              </p>
              <p className="text-emerald-700 font-bold text-[11px] py-6">
                معتمد ومختوم إلكترونياً
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC]">
              <p className="font-black text-[#320853] mb-3">
                الطرف الثاني: {contract.signerName || contract.clientName}
              </p>
              {isSigned && contract.signatureDataUrl ? (
                <div className="space-y-1">
                  <img
                    src={contract.signatureDataUrl}
                    alt="توقيع العميل"
                    className="h-20 mx-auto object-contain"
                  />
                  <p className="text-[10px] text-emerald-700 font-bold">
                    تم التوقيع بتاريخ:{" "}
                    {contract.signedAt
                      ? new Date(contract.signedAt).toLocaleString("ar-SA")
                      : ""}
                  </p>
                </div>
              ) : (
                <p className="text-gray-400 py-6">بانتظار التوقيع</p>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Signature Pad (Shown only when pending) */}
        {!isSigned && (
          <form
            onSubmit={handleSubmitSignature}
            className="print:hidden bg-white rounded-3xl border-2 border-[#56138A]/30 p-6 sm:p-8 shadow-md space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#15101E] flex items-center gap-2">
                <PenTool className="w-5 h-5 text-[#56138A]" />
                <span>التوقيع الإلكتروني واعتماد العقد</span>
              </h2>
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-[#56138A]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>مسح التوقيع</span>
              </button>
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

            <div>
              <label className="block text-xs font-bold text-[#15101E] mb-1.5">
                ارسم توقيعك داخل المربع (بالماوس أو الإصبع) *
              </label>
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
