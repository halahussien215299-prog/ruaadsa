"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { siteConfig, getAllPackages, PricingPackage } from "@/config/site";
import { downloadElementAsA4Pdf } from "@/lib/downloadPdf";
import {
  FileText,
  Receipt,
  Printer,
  Download,
  Link2,
  Copy,
  CheckCircle2,
  MessageCircle,
  Trash2,
  ExternalLink,
  Plus,
  Upload,
  Stamp,
  X,
  ClipboardList,
} from "lucide-react";

interface LeadOption {
  _id: string;
  reference: string;
  name: string;
  phone: string;
  business?: string;
  packageId?: string;
  packageName: string;
  price?: number;
  saleAmount?: number;
}

interface ContractClause {
  title: string;
  content: string;
}

interface SavedContractItem {
  _id: string;
  token: string;
  docType: "contract" | "invoice" | "quote";
  docNumber: string;
  clientName: string;
  clientPhone: string;
  packageName: string;
  totalAmount: number;
  status: "pending" | "signed";
  signedAt?: string;
  createdAt: string;
}

interface ContractInvoiceManagerProps {
  leads?: LeadOption[];
}

function buildClausesForPackage(
  pkg: PricingPackage | undefined,
  packageName: string,
  domainChoice: string,
  deliveryDays: string,
  totalAmount: number,
  paidAmount: number,
  remainingAmount: number
): ContractClause[] {
  const isStore = pkg?.serviceType === "store" || packageName.includes("متجر");
  const isTier1 = pkg?.id === "launch" || pkg?.id === "store-catalog";
  const hasRaqmana = !isTier1;
  const hasHostingerOwned = isStore || !isTier1;

  const scopeLines = [
    `• الخدمة / الباقة المختارة: ${packageName}.`,
    `• عدد الصفحات / النطاق: ${pkg?.pagesCount || "حسب الباقة المتفق عليها"}.`,
    `• التصميم متجاوب 100% مع كافة الأجهزة (الجوال، التابلت، والكمبيوتر) مع ميزة تثبيت الموقع كتطبيق ويب سريع (PWA) على شاشة الجوال (آيفون وأندرويد) بدون الحاجة لمتاجر تطبيقات.`,
    `• الدومين: ${domainChoice} (التجديد السنوي للدومين والاستضافة 500 ريال سنوياً بعد عامين من الاشتراك).`,
    hasHostingerOwned
      ? `• الاستضافة: حساب استضافة Hostinger خاص بالطرف الثاني وبإيميله الرسمي بالكامل، مع لوحة تحكم سهلة لإدارة المحتوى.`
      : `• الاستضافة: استضافة سحابية سريعة وآمنة مشمولة لمدة عامين، مع لوحة تحكم سهلة لإدارة المحتوى.`,
    hasRaqmana
      ? `• ميزة إضافية: تركيب شات بوت «رقمنة» الاحترافي مجاناً لمدة شهر كامل، وبعد التجربة يكون الاشتراك السنوي اختيارياً بـ 500 ريال فقط في السنة.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    {
      title: "البند الأول: نطاق العمل",
      content: `يلتزم الطرف الأول بتصميم وتطوير ${
        isStore ? "المتجر الإلكتروني" : "الموقع الإلكتروني"
      } للطرف الثاني حسب المواصفات التالية:\n${scopeLines}`,
    },
    {
      title: "البند الثاني: التكاليف وطرق الدفع",
      content: `• القيمة الإجمالية للخدمة (${packageName}): (${totalAmount.toLocaleString("en-US")}) ريال سعودي.\n• الدفعة المقدمة عند التعاقد: (${paidAmount.toLocaleString("en-US")}) ريال سعودي.\n• المبلغ المتبقي عند التسليم: (${remainingAmount.toLocaleString("en-US")}) ريال سعودي.\n• يتم السداد عبر تحويل بنكي على الحساب البنكي لمؤسسة رواد الرقمية للدعاية والإعلان (البنك الأهلي السعودي): SA7210000001400033305105.`,
    },
    {
      title: "البند الثالث: التزامات المصمم",
      content: `1. الالتزام بالمواصفات والجودة المحددة.\n2. تسليم المشروع خلال مدة (${deliveryDays}) من تاريخ اعتماد العقد واستلام البيانات والدفعة المقدمة (وقابلة للزيادة حسب الطلبات أو الإضافات التي يطلبها العميل، أو +3 أيام عمل للدومين السعودي .sa).\n3. تقديم الدعم الفني المعتمد (دعم فني لمدة عام كامل) و(${pkg?.revisionRounds || "جولتين إلى 3 جولات تعديل"}).`,
    },
    {
      title: "البند الرابع: التزامات العميل والتعديلات",
      content: `1. تزويد المصمم بجميع المحتويات والبيانات اللازمة للتصميم والالتزام بمواعيد الدفعات.\n2. ألا يتأخر العميل في الرد أو تسليم الطلبات التي يطلبها المصمم أكثر من «24 ساعة».\n3. مدة التسليم قد تزيد تبعاً لحجم الطلبات أو الإضافات الجديدة التي يطلبها العميل أثناء التنفيذ.\n4. بعد استلام الموقع أو المتجر، يلتزم العميل بحصر وطلب جميع تعديلاته دفعة واحدة (مرة واحدة) بشكل واضح ومرتب.`,
    },
    {
      title: "البند الخامس: الملكية وحقوق الاستخدام",
      content: `بعد التسليم الكامل للمشروع وسداد المبلغ المتفق عليه، تنتقل ملكية الموقع وحساباته للطرف الثاني بالكامل.`,
    },
    {
      title: "البند السادس: السرية",
      content: `يتعهد الطرفان بالحفاظ على سرية كافة المعلومات والبيانات المتبادلة خلال تنفيذ المشروع.`,
    },
    {
      title: "البند السابع: إنهاء العقد",
      content: `يحق لأي من الطرفين إنهاء العقد في حال أخل الطرف الآخر بأي من بنوده، بعد إشعاره بذلك وعدم تجاوبه خلال «15» يوم عمل.`,
    },
    {
      title: "البند الثامن: النزاعات",
      content: `في حال حدوث نزاع، يتم حله ودياً أولاً، وإن تعذر، يتم اللجوء إلى الجهات القضائية المختصة في المملكة العربية السعودية.\n• هذا العقد ساري عند توقيع العميل على العقد أونلاين من خلال الرابط وبعد إتمام الدفع وإرسال الإيصال عبر الواتساب.`,
    },
  ];
}

function buildQuoteClausesForPackage(
  pkg: PricingPackage | undefined,
  packageName: string,
  domainChoice: string,
  deliveryDays: string,
  totalAmount: number,
  paidAmount: number,
  remainingAmount: number,
  quoteValidity: string
): ContractClause[] {
  const isStore = pkg?.serviceType === "store" || packageName.includes("متجر");
  const isTier1 = pkg?.id === "launch" || pkg?.id === "store-catalog";
  const hasRaqmana = !isTier1;
  const hasHostingerOwned = isStore || !isTier1;

  const techLines = [
    `• الخدمة / الباقة المقترحة: ${packageName}.`,
    `• عدد الصفحات / النطاق: ${pkg?.pagesCount || "حسب الباقة المتفق عليها"}.`,
    `• تصميم عصري متجاوب 100% مع الجوال والتابلت والكمبيوتر، مع دعم تطبيق الويب السريع (PWA) للتثبيت على شاشة الجوال.`,
    `• الدومين: ${domainChoice} (التجديد السنوي للدومين والاستضافة 500 ريال سنوياً بعد عامين من الاشتراك).`,
    hasHostingerOwned
      ? `• الاستضافة: حساب استضافة Hostinger خاص بالعميل وبإيميله الرسمي بالكامل، مع لوحة تحكم سهلة.`
      : `• الاستضافة: استضافة سحابية سريعة وآمنة مشمولة لمدة عامين، مع لوحة تحكم سهلة.`,
    hasRaqmana
      ? `• ميزة إضافية: تركيب شات بوت «رقمنة» الاحترافي مجاناً لمدة شهر كامل (التجديد السنوي اختياري بـ 500 ريال فقط).`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    {
      title: "1. نطاق العرض والمواصفات التقنية",
      content: `يسر مؤسسة رواد الرقمية تقديم عرض السعر التالي لتصميم وتطوير ${
        isStore ? "المتجر الإلكتروني" : "الموقع الإلكتروني"
      } وفق المواصفات الآتية:\n${techLines}`,
    },
    {
      title: "2. مدة التنفيذ والدعم الفني وصلاحية العرض",
      content: `• مدة التنفيذ والتسليم: (${deliveryDays}) من تاريخ اعتماد العرض واستلام البيانات والدفعة المقدمة (أو +3 أيام عمل للدومين السعودي .sa).\n• يشمل العرض دعم فني لمدة عام كامل و(${pkg?.revisionRounds || "جولتين إلى 3 جولات تعديل"}).\n• مدة صلاحية عرض السعر: (${quoteValidity}).`,
    },
  ];
}

export function ContractInvoiceManager({
  leads = [],
}: ContractInvoiceManagerProps) {
  const allPackages = getAllPackages();
  const defaultPkg = allPackages.find((p) => p.id === "business") || allPackages[0];

  const [docType, setDocType] = useState<"contract" | "invoice" | "quote">("contract");
  const [quoteValidity, setQuoteValidity] = useState("7 أيام من تاريخ الإصدار");
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [selectedPkgId, setSelectedPkgId] = useState(defaultPkg?.id || "business");
  const [docNumber, setDocNumber] = useState(
    `RD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientBusiness, setClientBusiness] = useState("");
  const [clientUnifiedNumber, setClientUnifiedNumber] = useState("");
  const [clientIdNumber, setClientIdNumber] = useState("");
  const [packageName, setPackageName] = useState(defaultPkg?.name || "باقة الأعمال");
  const [amount, setAmount] = useState(String(defaultPkg?.price || 2100));
  const [discount, setDiscount] = useState("0");
  const [discountType, setDiscountType] = useState<"amount" | "percent">("amount");
  const [paidAmount, setPaidAmount] = useState(
    String(Math.round((defaultPkg?.price || 2100) / 2))
  );
  const [vatRate, setVatRate] = useState<"0" | "15">("0");
  const [domainChoice, setDomainChoice] = useState(".com (مشمول)");
  const [deliveryDays, setDeliveryDays] = useState(
    defaultPkg?.deliveryDays || "3 - 5 أيام عمل"
  );
  const [salesRep, setSalesRep] = useState("");
  const [agencyStampUrl, setAgencyStampUrl] = useState("");

  const [clauses, setClauses] = useState<ContractClause[]>(() =>
    buildClausesForPackage(
      defaultPkg,
      defaultPkg?.name || "باقة الأعمال",
      ".com (مشمول)",
      defaultPkg?.deliveryDays || "3 - 5 أيام عمل",
      defaultPkg?.price || 2100,
      Math.round((defaultPkg?.price || 2100) / 2),
      Math.round((defaultPkg?.price || 2100) / 2)
    )
  );
  const [extraTerms, setExtraTerms] = useState("");

  const [savedContracts, setSavedContracts] = useState<SavedContractItem[]>([]);
  const [creatingLink, setCreatingLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [linkError, setLinkError] = useState("");

  const baseAmount = Number(amount) || 0;
  const rawDiscount = Number(discount) || 0;
  const discountAmount = Math.min(
    baseAmount,
    Math.max(
      0,
      discountType === "percent"
        ? Math.round((baseAmount * rawDiscount) / 100)
        : rawDiscount
    )
  );
  const afterDiscount = Math.max(0, baseAmount - discountAmount);
  const vatAmount = vatRate === "15" ? Math.round(afterDiscount * 0.15) : 0;
  const totalAmount = afterDiscount + vatAmount;
  const paid = Number(paidAmount) || 0;
  const remaining = Math.max(0, totalAmount - paid);

  // Sync financial numbers in clauses whenever price, discount, VAT, paidAmount, or validity changes
  useEffect(() => {
    setClauses((prev) =>
      prev.map((cl) => {
        if (docType === "contract" && cl.title.includes("البند الثاني")) {
          return {
            ...cl,
            content: `• القيمة الإجمالية للخدمة (${packageName}): (${totalAmount.toLocaleString("en-US")}) ريال سعودي${discountAmount > 0 ? ` (بعد خصم ${discountAmount.toLocaleString("en-US")} ر.س)` : ""}.\n• الدفعة المقدمة عند التعاقد: (${paid.toLocaleString("en-US")}) ريال سعودي.\n• المبلغ المتبقي عند التسليم: (${remaining.toLocaleString("en-US")}) ريال سعودي.\n• يتم السداد عبر تحويل بنكي على الحساب البنكي لمؤسسة رواد الرقمية للدعاية والإعلان (البنك الأهلي السعودي): SA7210000001400033305105.`,
          };
        }
        if (docType === "quote" && cl.title.includes("صلاحية العرض")) {
          return {
            ...cl,
            content: cl.content.replace(
              /• مدة صلاحية عرض السعر: \(.*?\)\./,
              `• مدة صلاحية عرض السعر: (${quoteValidity}).`
            ),
          };
        }
        return cl;
      })
    );
  }, [docType, packageName, totalAmount, discountAmount, paid, remaining, quoteValidity]);

  const regenerateClauses = (
    pkgObj: PricingPackage | undefined,
    pName: string,
    dom: string,
    days: string,
    tot: number,
    pPaid: number,
    pRem: number,
    targetType: "contract" | "invoice" | "quote" = docType,
    validity: string = quoteValidity
  ) => {
    if (targetType === "quote") {
      setClauses(
        buildQuoteClausesForPackage(
          pkgObj,
          pName,
          dom,
          days,
          tot,
          pPaid,
          pRem,
          validity
        )
      );
      return;
    }
    setClauses(
      buildClausesForPackage(pkgObj, pName, dom, days, tot, pPaid, pRem)
    );
  };

  const handleSwitchDocType = (nextType: "contract" | "invoice" | "quote") => {
    setDocType(nextType);
    if (nextType === "contract" || nextType === "quote") {
      const pkg = allPackages.find((p) => p.id === selectedPkgId);
      regenerateClauses(
        pkg,
        packageName,
        domainChoice,
        deliveryDays,
        totalAmount,
        paid,
        remaining,
        nextType,
        quoteValidity
      );
    }
  };

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    const pkg = allPackages.find((p) => p.id === pkgId);
    if (!pkg) return;
    setPackageName(pkg.name);
    setAmount(String(pkg.price));
    const half = Math.round(pkg.price / 2);
    setPaidAmount(String(half));
    setDeliveryDays(pkg.deliveryDays || "3 - 5 أيام عمل");
    const vat = vatRate === "15" ? Math.round(pkg.price * 0.15) : 0;
    const tot = pkg.price + vat;
    regenerateClauses(
      pkg,
      pkg.name,
      domainChoice,
      pkg.deliveryDays || "3 - 5 أيام عمل",
      tot,
      half,
      Math.max(0, tot - half)
    );
  };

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
    const half = Math.round(p / 2);
    setPaidAmount(String(half));
    setDocNumber(found.reference || docNumber);

    const matchedPkg =
      allPackages.find((pk) => pk.id === found.packageId) ||
      allPackages.find((pk) => found.packageName.includes(pk.name));
    if (matchedPkg) setSelectedPkgId(matchedPkg.id);
    const vat = vatRate === "15" ? Math.round(p * 0.15) : 0;
    const tot = p + vat;
    regenerateClauses(
      matchedPkg,
      found.packageName,
      domainChoice,
      matchedPkg?.deliveryDays || deliveryDays,
      tot,
      half,
      Math.max(0, tot - half)
    );
  };

  const handleUploadAgencyStamp = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 450_000) {
      setLinkError("حجم صورة الختم يجب أن يكون أقل من 450 كيلوبايت");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAgencyStampUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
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
          quoteValidity,
          docNumber,
          issueDate,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          clientBusiness: clientBusiness.trim(),
          clientUnifiedNumber: clientUnifiedNumber.trim(),
          clientIdNumber: clientIdNumber.trim(),
          packageName,
          baseAmount,
          discountAmount,
          vatRate,
          vatAmount,
          totalAmount,
          paidAmount: paid,
          remainingAmount: remaining,
          domainChoice,
          deliveryDays,
          salesRep: salesRep.trim(),
          clauses,
          extraTerms,
          agencyStampDataUrl: agencyStampUrl,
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
      const res = await fetch(
        `/api/admin/contracts?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) await fetchSavedContracts();
    } catch {
      // ignore
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setLinkError("");
    try {
      const prefix =
        docType === "invoice"
          ? "invoice"
          : docType === "quote"
            ? "quote"
            : "contract";
      await downloadElementAsA4Pdf(
        "printable-document",
        `rowad-${prefix}-${docNumber || "A4"}.pdf`
      );
    } catch {
      setLinkError("تعذر توليد ملف PDF مباشرة، يمكنك استخدام زر الطباعة (A4).");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls & Editor */}
      <div className="print:hidden bg-white rounded-2xl border border-[#ECE8F2] p-5 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECE8F2]">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#15101E]">
              إصدار العقود والفواتير وعروض الأسعار
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              اختر نوع المستند (عقد، عرض سعر، أو فاتورة)، حدد الباقة أو العميل، عدّل البنود بحرية، وأنشئ رابط مشاركة وتوقيع إلكتروني.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchDocType("contract")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                docType === "contract"
                  ? "bg-[#56138A] text-white border-[#56138A]"
                  : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>عقد رسمي</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchDocType("quote")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                docType === "quote"
                  ? "bg-[#56138A] text-white border-[#56138A]"
                  : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>عرض سعر</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchDocType("invoice")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                docType === "invoice"
                  ? "bg-[#56138A] text-white border-[#56138A]"
                  : "bg-[#FAF9FC] text-[#4B5563] border-[#ECE8F2]"
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>فاتورة</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateSignLink}
              disabled={creatingLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C99726] hover:bg-[#B3841E] text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" />
              <span>
                {creatingLink
                  ? "جارٍ الإنشاء..."
                  : docType === "quote"
                    ? "إنشاء رابط عرض السعر"
                    : "إنشاء رابط توقيع للعميل"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? "جارٍ التجهيز..." : "تحميل PDF (A4)"}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D5CBE3] hover:bg-[#FAF9FC] text-[#320853] text-xs font-bold"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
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
                  docType === "quote"
                    ? `السلام عليكم ${clientName}، تفضل رابط عرض السعر المقدم لكم من مؤسسة رواد الرقمية للمراجعة والاعتماد:\n${generatedLink}`
                    : docType === "invoice"
                      ? `السلام عليكم ${clientName}، تفضل رابط الفاتورة الخاصة بكم مع مؤسسة رواد الرقمية:\n${generatedLink}`
                      : `السلام عليكم ${clientName}، تفضل رابط العقد الإلكتروني الخاص بكم مع مؤسسة رواد الرقمية للمراجعة والتوقيع:\n${generatedLink}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>إرسال واتساب</span>
              </a>
            </div>
          </div>
        )}

        {/* Quick Selectors: Lead + Package + Stamp */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold mb-1">
              تعبئة تلقائية من عميل
            </label>
            <select
              value={selectedLeadId}
              onChange={(e) => handleSelectLead(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
            >
              <option value="">-- اختر عميلاً (اختياري) --</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} — {l.packageName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">
              توليد البنود حسب الباقة
            </label>
            <select
              value={selectedPkgId}
              onChange={(e) => handleSelectPackage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
            >
              {allPackages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.price} ر.س)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold mb-1">
              ختم المؤسسة الرسمي (اختياري)
            </label>
            <div className="flex items-center gap-2">
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#D5CBE3] bg-[#FAF9FC] hover:bg-[#F5EEFA] text-xs font-bold text-[#56138A] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{agencyStampUrl ? "تغيير صورة الختم" : "رفع صورة الختم"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadAgencyStamp}
                  className="hidden"
                />
              </label>
              {agencyStampUrl && (
                <button
                  type="button"
                  onClick={() => setAgencyStampUrl("")}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-xl border border-red-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Client & Financial Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold mb-1">اسم العميل / المخول *</label>
            <input
              type="text"
              placeholder="مثال: أ. حاتم عبد المعز"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">اسم المؤسسة / الشركة</label>
            <input
              type="text"
              placeholder="مثال: مؤسسة أفاق الغراء"
              value={clientBusiness}
              onChange={(e) => setClientBusiness(e.target.value)}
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
            <label className="block text-[11px] font-bold mb-1">الرقم الموحد / الهوية</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                placeholder="الرقم الموحد"
                value={clientUnifiedNumber}
                onChange={(e) => setClientUnifiedNumber(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-[#D5CBE3] text-[11px]"
              />
              <input
                type="text"
                placeholder="رقم الهوية"
                value={clientIdNumber}
                onChange={(e) => setClientIdNumber(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-[#D5CBE3] text-[11px]"
              />
            </div>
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
            <label className="block text-[11px] font-bold mb-1">الخصم (اختياري)</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                placeholder="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "amount" | "percent")}
                className="px-2 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white font-bold text-[#56138A]"
              >
                <option value="amount">ر.س</option>
                <option value="percent">%</option>
              </select>
            </div>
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
            <label className="block text-[11px] font-bold mb-1">الضريبة (VAT)</label>
            <select
              value={vatRate}
              onChange={(e) => setVatRate(e.target.value as "0" | "15")}
              className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs bg-white"
            >
              <option value="0">بدون ضريبة (0%)</option>
              <option value="15">ضريبة 15%</option>
            </select>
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
          {docType === "quote" && (
            <div>
              <label className="block text-[11px] font-bold mb-1">مدة صلاحية عرض السعر</label>
              <input
                type="text"
                placeholder="مثال: 7 أيام من تاريخ الإصدار"
                value={quoteValidity}
                onChange={(e) => setQuoteValidity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
              />
            </div>
          )}
        </div>

        {/* Dynamic Clauses Editor */}
        {(docType === "contract" || docType === "quote") && (
          <div className="pt-4 border-t border-[#ECE8F2] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-[#15101E]">
                {docType === "quote"
                  ? "تفاصيل وبنود عرض السعر (يمكنك التعديل أو إضافة بند جديد)"
                  : "بنود العقد (يمكنك تعديل أي بند أو إضافة بند جديد)"}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setClauses([
                    ...clauses,
                    { title: `بند إضافي ${clauses.length + 1}`, content: "" },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5EEFA] text-[#56138A] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة بند جديد</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {clauses.map((cl, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cl.title}
                      onChange={(e) => {
                        const next = [...clauses];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setClauses(next);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#D5CBE3] text-xs font-black bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setClauses(clauses.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={cl.content}
                    onChange={(e) => {
                      const next = [...clauses];
                      next[idx] = { ...next[idx], content: e.target.value };
                      setClauses(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#D5CBE3] text-xs leading-relaxed bg-white"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold mb-1">
            ملاحظات إضافية (اختياري)
          </label>
          <textarea
            rows={2}
            value={extraTerms}
            onChange={(e) => setExtraTerms(e.target.value)}
            placeholder="أي ملاحظات أو اتفاقات خاصة بالعميل..."
            className="w-full px-3 py-2 rounded-xl border border-[#D5CBE3] text-xs"
          />
        </div>
      </div>

      {/* Printable A4 Document Preview */}
      <div
        id="printable-document"
        className="bg-white rounded-3xl border border-[#ECE8F2] p-8 sm:p-10 max-w-4xl mx-auto shadow-sm print:shadow-none print:border-0 print:p-4"
        dir="rtl"
      >
        <div data-pdf-block className="pb-4 border-b-2 border-[#56138A]">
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
                مؤسسة رواد الرقمية للدعاية والإعلان
              </h1>
              <p className="text-[11px] text-[#4B5563] font-bold">
                الرقم الموحد / س.ت: 7043026843
              </p>
              <p className="text-[11px] text-[#6B7280]">
                المدينة المنورة — شوران — حي النبلاء | info@ruaadalraqamia.com
              </p>
            </div>
          </div>

          <div className="text-left">
            <span className="inline-block px-4 py-1.5 rounded-xl bg-[#56138A] text-white text-xs sm:text-sm font-black">
              {docType === "invoice"
                ? "فاتورة خدمات رقمية"
                : docType === "quote"
                  ? "عرض سعر خدمات رقمية"
                  : "عقد تصميم وتطوير إلكتروني"}
            </span>
            <p className="text-xs text-[#4B5563] mt-2 font-bold">
              الرقم: <span className="font-mono">{docNumber}</span>
            </p>
            <p className="text-xs text-[#6B7280]">التاريخ: {issueDate}</p>
            {docType === "quote" && quoteValidity && (
              <p className="text-[11px] text-[#966F13] font-bold mt-0.5">
                صالح لمدة: {quoteValidity}
              </p>
            )}
          </div>
          </div>
        </div>

        {/* Parties */}
        <div data-pdf-block className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-[#ECE8F2] text-xs">
          <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1">
            <p className="font-black text-[#56138A] mb-1">
              {docType === "quote" ? "مقدّم العرض (الطرف الأول):" : "الطرف الأول (المصمم):"}
            </p>
            <p><strong>الجهة:</strong> مؤسسة رواد الرقمية للدعاية والإعلان</p>
            <p><strong>الممثل:</strong> السيد الدكتور / فهد عيد الحربي</p>
            <p><strong>الرقم الموحد:</strong> 7043026843</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] space-y-1">
            <p className="font-black text-[#56138A] mb-1">
              {docType === "quote" ? "موجّه إلى (العميل):" : "الطرف الثاني (العميل):"}
            </p>
            <p><strong>الجهة / الاسم:</strong> {clientBusiness || clientName || "............................"}</p>
            <p><strong>المخول بالتوقيع:</strong> {clientName || "............................"}</p>
            <p><strong>الجوال:</strong> <span dir="ltr">{clientPhone || "05xxxxxxxx"}</span></p>
            {clientUnifiedNumber && <p><strong>الرقم الموحد:</strong> {clientUnifiedNumber}</p>}
            {clientIdNumber && <p><strong>رقم الهوية:</strong> {clientIdNumber}</p>}
          </div>
        </div>

        {/* Clauses (in Contract & Quote Modes) */}
        {(docType === "contract" || docType === "quote") && clauses.length > 0 && (
          <div className="py-5 space-y-3 border-b border-[#ECE8F2]">
            {clauses.map((cl, idx) => (
              <div
                key={idx}
                data-pdf-block
                className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] text-xs leading-relaxed"
              >
                <p className="font-black text-[#320853] mb-1">{cl.title}</p>
                <p className="text-[#374151] whitespace-pre-line">{cl.content}</p>
              </div>
            ))}
          </div>
        )}

        {/* Financial Table */}
        <div data-pdf-block className="py-5">
          {docType === "quote" && (
            <p className="text-xs font-black text-[#320853] mb-2">
              جدول العرض المالي:
            </p>
          )}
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
              {discountAmount > 0 && (
                <tr className="bg-emerald-50/60">
                  <td className="p-3 text-emerald-700 font-bold">
                    الخصم الخاص{discountType === "percent" && rawDiscount > 0 ? ` (${rawDiscount}%)` : ""}
                  </td>
                  <td className="p-3 text-left text-emerald-700 font-black">
                    - {discountAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
              )}
              {discountAmount > 0 && vatAmount > 0 && (
                <tr>
                  <td className="p-3 text-[#4B5563] font-bold">الصافي بعد الخصم</td>
                  <td className="p-3 text-left font-bold">
                    {afterDiscount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
              )}
              {vatAmount > 0 && (
                <tr>
                  <td className="p-3 text-[#4B5563]">ضريبة القيمة المضافة (15%)</td>
                  <td className="p-3 text-left font-bold">
                    {vatAmount.toLocaleString("en-US")} ر.س
                  </td>
                </tr>
              )}
              <tr className="bg-[#FAF9FC]">
                <td className="p-3 font-black text-[#320853]">
                  {docType === "quote" ? "إجمالي عرض السعر" : "الإجمالي المستحق"}
                </td>
                <td className="p-3 text-left font-black text-base text-[#56138A]">
                  {totalAmount.toLocaleString("en-US")} ر.س
                </td>
              </tr>
              <tr>
                <td className="p-3 text-emerald-700 font-bold">الدفعة المقدمة</td>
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

        {extraTerms && (
          <div data-pdf-block className="p-4 rounded-2xl bg-[#FCF8EE] border border-[#E9D6A0] text-xs text-[#684605] leading-relaxed mb-6">
            <p className="font-black mb-1">ملاحظات إضافية:</p>
            <p className="whitespace-pre-line">{extraTerms}</p>
          </div>
        )}

        {/* Bank Transfer & QR Code Box */}
        <div data-pdf-block className="p-4 rounded-2xl bg-[#FAF9FC] border border-[#ECE8F2] mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-black text-[#320853]">بيانات التحويل البنكي المعتمدة:</p>
            <p className="font-bold text-[#15101E]">
              مؤسسة رواد الرقمية للدعاية والإعلان — البنك الأهلي السعودي
            </p>
            <p className="font-mono font-black text-[#56138A]" dir="ltr">
              SA7210000001400033305105
            </p>
            <p className="text-[11px] text-[#6B7280]">
              {docType === "quote"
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

        {/* Signatures & Stamp */}
        <div data-pdf-block className="grid grid-cols-2 gap-8 pt-4 text-xs text-center">
          <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC] flex flex-col items-center justify-between min-h-[160px]">
            <p className="font-black text-[#320853]">
              الطرف الأول: مؤسسة رواد الرقمية
            </p>
            <img
              src={agencyStampUrl || "/images/rowad-stamp-sig.png"}
              alt="ختم وتوقيع رواد الرقمية"
              className="h-24 mx-auto object-contain my-2"
            />
            <p className="text-[11px] text-[#4B5563] font-bold">
              السيد الدكتور / فهد عيد الحربي
            </p>
          </div>

          <div className="p-4 rounded-2xl border border-[#ECE8F2] bg-[#FAF9FC] flex flex-col items-center justify-between min-h-[150px]">
            <p className="font-black text-[#320853]">
              {docType === "quote" ? "اعتماد وقبول العميل:" : "الطرف الثاني:"} السيد / {clientName || clientBusiness || "اسم العميل"}
            </p>
            <p className="text-gray-400 my-8">
              {docType === "quote" ? "التوقيع بالقبول والاعتماد" : "التوقيع والختم"}
            </p>
            <p className="text-[10px] text-[#6B7280]">التاريخ: {issueDate}</p>
          </div>
        </div>
      </div>

      {/* Saved Contracts List */}
      {savedContracts.length > 0 && (
        <div className="print:hidden bg-white rounded-2xl border border-[#ECE8F2] overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-[#ECE8F2] bg-[#FAF9FC] text-xs font-black text-[#15101E]">
            سجل العقود والفواتير وعروض الأسعار المُصدرة ({savedContracts.length})
          </div>
          <div className="divide-y divide-[#ECE8F2]">
            {savedContracts.map((c) => {
              const url =
                typeof window !== "undefined"
                  ? `${window.location.origin}/sign/${c.token}`
                  : `/sign/${c.token}`;
              const docLabel =
                c.docType === "quote"
                  ? "عرض سعر"
                  : c.docType === "invoice"
                    ? "فاتورة"
                    : "عقد";
              return (
                <div
                  key={c._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-[#15101E]">{c.clientName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F5EEFA] text-[#56138A] border border-[#E2D4F0]">
                        {docLabel}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.status === "signed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {c.status === "signed"
                          ? c.docType === "quote"
                            ? "تم الاعتماد ✅"
                            : "تم التوقيع ✅"
                          : c.docType === "quote"
                            ? "بانتظار الاعتماد ⏳"
                            : "بانتظار التوقيع ⏳"}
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
