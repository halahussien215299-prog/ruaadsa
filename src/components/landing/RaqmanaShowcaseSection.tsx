"use client";

import React from "react";
import {
  Bot,
  ArrowLeft,
  MessageSquare,
  Clock,
  Zap,
  CheckCircle2,
  UserCheck,
  ShieldCheck,
  Send,
} from "lucide-react";

export function RaqmanaShowcaseSection() {
  const handleOpenLiveDemo = () => {
    window.dispatchEvent(new CustomEvent("rowad:openRaqmana"));
  };

  return (
    <section
      id="raqmana-product"
      className="py-16 sm:py-24 bg-[#FAF9FC] border-y border-[#ECE8F2] relative overflow-hidden"
    >
      {/* Subtle Ambient Accent */}
      <div className="absolute top-0 right-1/4 w-[480px] h-[320px] bg-[#56138A]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[420px] h-[280px] bg-[#C99726]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5EEFA] border border-[#E4D1F5] text-[#56138A] text-xs font-bold mb-3">
            <Bot className="w-4 h-4 text-[#56138A]" />
            <span>منتج رقمي حصري من رواد الرقمية</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#15101E] tracking-tight leading-snug">
            تعرّف على{" "}
            <span className="text-[#56138A]">«رقمنة»</span> — شات بوت ذكي
            بأسلوب بشري تفاعلي
          </h2>

          <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
            لا تترك زوار إعلاناتك ينتظرون الرد. «رقمنة» يتحدث مع عملائك بأسلوب
            بشري طبيعي ولهجة سعودية لبقة، يفهم نشاطهم، يجاوب على كل تفاصيل
            الأسعار والباقات، ويوجههم للحجز أو الواتساب فوراً — ويمكنك تجربته
            الآن مباشرة على هذه الصفحة.
          </p>
        </div>

        {/* Bento Grid: Interactive Preview + 4 Feature Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left / Main Framed Interactive Chat Mockup (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#ECE8F2] shadow-[0_18px_50px_-15px_rgba(50,8,83,0.12)] p-5 sm:p-7 flex flex-col justify-between">
            <div>
              {/* Mockup Top Bar */}
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#ECE8F2]">
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#56138A] to-[#320853] flex items-center justify-center text-white shadow-sm">
                    <Bot className="w-5 h-5 text-[#F5D47A]" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-black text-[#15101E]">
                        رقمنة — المساعد الذكي
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF2DC] text-[#966F13] border border-[#E9D6A0]">
                        بشري التفاعل
                      </span>
                    </div>
                    <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                      متصل الآن • يرد خلال أقل من ثانية
                    </p>
                  </div>
                </div>

                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-[#56138A] bg-[#F5EEFA] px-3 py-1 rounded-full">
                  <Zap className="w-3.5 h-3.5 text-[#C99726]" />
                  <span>تجربة حية متاحة</span>
                </span>
              </div>

              {/* Simulated Realistic Human-like Conversation */}
              <div className="space-y-3.5 bg-[#FAF9FC] rounded-2xl p-4 sm:p-5 border border-[#ECE8F2]">
                {/* Customer Message */}
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#56138A] text-white px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-2xs">
                    السلام عليكم، عندي شركة مقاولات وأبغى موقع احترافي، وش تنصحني
                    وكم المدة؟
                  </div>
                </div>

                {/* Raqmana Human-like AI Reply */}
                <div className="flex justify-end">
                  <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-white border border-[#ECE8F2] text-[#1F2937] px-4 py-3 text-xs sm:text-[13px] leading-relaxed shadow-2xs space-y-2">
                    <p>
                      وعليكم السلام ورحمة الله! حياك الله، لقطاع المقاولات أنصحك
                      بـ <strong className="text-[#56138A]">باقة الأعمال</strong>{" "}
                      بسعر <strong className="text-[#320853]">2,100 ريال</strong>{" "}
                      لأنها مصممة خصيصاً لهويتكم مع نموذج طلب عروض أسعار
                      واستلام دومين واستضافة Hostinger باسمك وإيميلك.
                    </p>
                    <p className="text-[#4B5563]">
                      مدة التنفيذ من <strong>3 إلى 5 أيام عمل</strong> فقط،
                      وتشملني أنا شخصياً <strong>مجاناً لمدة شهر</strong> للرد
                      على عملائك! تحب نبدأ الحجز الآن؟
                    </p>
                    <div className="pt-1 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5EEFA] text-[#56138A] text-[11px] font-bold">
                        عرض باقة الأعمال
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#14532D] text-[11px] font-bold">
                        تواصل واتساب مباشر
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Try Live CTA Bar */}
            <div className="mt-6 pt-5 border-t border-[#ECE8F2] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleOpenLiveDemo}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#56138A] via-[#6B17A6] to-[#320853] hover:from-[#430B6E] hover:to-[#200435] shadow-[0_10px_25px_-5px_rgba(86,19,138,0.35)] transition-all transform active:scale-[0.98] group cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#F5D47A]" />
                <span>جرّب «رقمنة» بنفسك الآن</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </button>

              <a
                href="#pricing"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-bold text-xs sm:text-sm text-[#320853] bg-[#FAF9FC] hover:bg-[#F5EEFA] border border-[#D5CBE3] transition-colors"
              >
                <span>شاهد الباقات المشمولة</span>
              </a>
            </div>
          </div>

          {/* Right Bento Feature Cards (5 cols) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {/* Card 1 */}
            <div className="rounded-2xl bg-white border border-[#ECE8F2] p-5 shadow-2xs hover:border-[#56138A]/35 transition-colors">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F5EEFA] text-[#56138A] flex items-center justify-center flex-shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#15101E]">
                    أسلوب بشري بنسبة كبيرة ولهجة طبيعية
                  </h4>
                  <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                    يفهم كلام العميل وردوده غير المرتبطة بقوالب جامدة، ويرد
                    بلباقة واحترافية كأنه موظف مبيعات متمرس.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className="rounded-2xl bg-white border border-[#ECE8F2] p-5 shadow-2xs hover:border-[#56138A]/35 transition-colors">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF2DC] text-[#966F13] flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#15101E]">
                    تفاعلي ويوجه العميل للشراء مباشرة
                  </h4>
                  <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                    يرشّح الباقة الأنسب لنشاط العميل، ويضع له أزراراً تفاعلية
                    فورية للحجز أو التحويل للواتساب.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3 */}
            <div className="rounded-2xl bg-white border border-[#ECE8F2] p-5 shadow-2xs hover:border-[#56138A]/35 transition-colors">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#15101E]">
                    يعمل 24/7 بدون تأخير أو إجازات
                  </h4>
                  <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                    مثالي لحملات تيك توك وسناب شات؛ يستقبل كل زائر في لحظتها
                    ويحافظ على فرص البيع ليلاً ونهاراً.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 4: Pricing Highlight */}
            <div className="rounded-2xl bg-gradient-to-br from-[#320853] to-[#56138A] text-white p-5 shadow-md">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/15 text-[#F5D47A] flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-black text-white">
                      شهر مجاناً مع باقاتنا
                    </h4>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#F5D47A] text-[#320853]">
                      500 ر.س / سنوياً بعد التجربة
                    </span>
                  </div>
                  <p className="text-xs text-purple-100 mt-1.5 leading-relaxed">
                    مشمول مجاناً لمدة شهر في الباقة الثانية والثالثة (للمواقع
                    والمتاجر)، والاشتراك السنوي اختياري بـ 500 ريال فقط في السنة.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
