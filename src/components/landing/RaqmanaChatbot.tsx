"use client";

import React, { useState, useRef, useEffect } from "react";
import { siteConfig } from "@/config/site";
import { usePackages } from "@/components/landing/PackagesContext";
import { trackContact } from "@/lib/metaPixel";
import {
  Bot,
  Send,
  X,
  RotateCcw,
  MessageCircle,
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
  Globe,
} from "lucide-react";

interface ChatAction {
  label: string;
  type: "scroll" | "whatsapp" | "select_package";
  target: string;
  packageId?: string;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  actions?: ChatAction[];
  time: string;
}

const QUICK_PROMPTS = [
  "أسعار المواقع والمتاجر",
  "تفاصيل شات بوت رقمنة",
  "مدة التنفيذ والدومين",
];

function getTimeLabel(): string {
  return new Date().toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RaqmanaChatbot() {
  const { websitePackages, storePackages, minWebsitePrice, minStorePrice } =
    usePackages();

  const [isOpen, setIsOpen] = useState(false);
  const [showGreetingBubble, setShowGreetingBubble] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const sessionIdRef = useRef<string>("");

  useEffect(() => {
    try {
      const existing = sessionStorage.getItem("raqmana_session_id");
      if (existing) {
        sessionIdRef.current = existing;
      } else {
        const created = `rq_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        sessionStorage.setItem("raqmana_session_id", created);
        sessionIdRef.current = created;
      }
    } catch {
      sessionIdRef.current = `rq_${Date.now().toString(36)}`;
    }
  }, []);

  const createWelcomeMessage = (timeLabel = "الآن"): ChatMessage => ({
    id: "welcome",
    sender: "bot",
    text:
      `أهلاً بك في **رواد الرقمية** 👋\n` +
      `أنا **رقمنة**، مساعدك الذكي. كيف أقدر أساعدك اليوم؟`,
    time: timeLabel,
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isOpen) setShowGreetingBubble(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    const handleExternalOpen = () => {
      setIsOpen(true);
      setShowGreetingBubble(false);
    };
    window.addEventListener("rowad:openRaqmana", handleExternalOpen);
    return () => window.removeEventListener("rowad:openRaqmana", handleExternalOpen);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen]);

  const generateReply = (rawQuery: string): Omit<ChatMessage, "id" | "sender" | "time"> => {
    const q = rawQuery.trim().toLowerCase();

    // 1. Chatbot / Raqmana inquiry
    if (
      q.includes("شات") ||
      q.includes("بوت") ||
      q.includes("رقمنة") ||
      q.includes("مساعد") ||
      q.includes("bot")
    ) {
      return {
        text:
          `🤖 **شات بوت «رقمنة» الاحترافي** (منتج رقمي من رواد الرقمية):\n` +
          `• يرد على عملائك 24/7 بذكاء واحترافية ويوجههم للطلب أو الواتساب.\n` +
          `• **مشمول مجاناً لمدة شهر كامل** في الباقة الثانية والثالثة (للمواقع والمتاجر).\n` +
          `• بعد الشهر المجاني، الاشتراك السنوي بـ **500 ريال فقط في السنة**.\n\n` +
          `تقدر تجربه الآن وتطلب باقتك مباشرة!`,
        actions: [
          {
            label: "اختر باقة الأعمال (شامل شهر مجاناً)",
            type: "select_package",
            target: "lead-form",
            packageId: "business",
          },
          { label: "استفسار عبر واتساب", type: "whatsapp", target: "whatsapp" },
        ],
      };
    }

    // 2. Saudi Domain .SA / Hostinger / Renewal inquiry
    if (
      q.includes(".sa") ||
      q.includes("سعودي") ||
      q.includes("دومين") ||
      q.includes("نطاق") ||
      q.includes("استضاف") ||
      q.includes("تجديد") ||
      q.includes("هوستنجر") ||
      q.includes("hostinger")
    ) {
      return {
        text:
          `🌐 **تفاصيل الدومين واستضافة Hostinger:**\n` +
          `• **المواقع التعريفية:** في الباقة الثانية والثالثة يستلم العميل دومين واستضافة **Hostinger** خاصة به وبإيميله.\n` +
          `• **المتاجر الإلكترونية:** كل الباقات تشمل دومين واستضافة **Hostinger مجاناً لمدة عامين** خاصة بالعميل وبإيميله.\n` +
          `• **التجديد السنوي:** **500 ريال سنوياً** للدومين والاستضافة بعد عامين من الاشتراك.\n\n` +
          `🇸🇦 **الدومين السعودي (.sa):**\n` +
          `في حال رغبتك بحجز دومين .sa، تزيد التكلفة **200 ريال** ويزيد وقت التنفيذ **3 أيام عمل**.`,
        actions: [
          { label: "احجز الآن واختر الدومين", type: "scroll", target: "lead-form" },
        ],
      };
    }

    // 3. E-commerce stores inquiry
    if (
      q.includes("متجر") ||
      q.includes("متاجر") ||
      q.includes("سلة") ||
      q.includes("تجارة") ||
      q.includes("دفع")
    ) {
      const storeLines = storePackages
        .map((p) => `• **${p.name}:** ${p.price.toLocaleString("en-US")} ريال`)
        .join("\n");
      return {
        text:
          `🛒 **باقات المتاجر الإلكترونية تبدأ من ${minStorePrice.toLocaleString("en-US")} ريال:**\n` +
          `${storeLines}\n\n` +
          `الباقة الثانية والثالثة تشملان **شات بوت «رقمنة» مجاناً لمدة شهر** (ثم 500 ريال سنوياً اختيارياً).`,
        actions: [
          { label: "عرض باقات المتاجر", type: "scroll", target: "store-pricing" },
          {
            label: "اطلب متجر الآن",
            type: "select_package",
            target: "lead-form",
            packageId: storePackages[1]?.id || "store-salla",
          },
        ],
      };
    }

    // 4. Website pricing inquiry
    if (
      q.includes("سعر") ||
      q.includes("اسعار") ||
      q.includes("أسعار") ||
      q.includes("بكم") ||
      q.includes("باقة") ||
      q.includes("باقات") ||
      q.includes("موقع") ||
      q.includes("مواقع")
    ) {
      const webLines = websitePackages
        .map((p) => `• **${p.name}:** ${p.price.toLocaleString("en-US")} ريال`)
        .join("\n");
      return {
        text:
          `🌐 **باقات تصميم المواقع التعريفية تبدأ من ${minWebsitePrice.toLocaleString("en-US")} ريال:**\n` +
          `${webLines}\n\n` +
          `✅ تشمل الدومين والاستضافة (من عامين إلى 3 سنوات)، لوحة تحكم، وشات بوت **رقمنة** مجاناً لمدة شهر في الباقة الثانية والثالثة.`,
        actions: [
          { label: "مقارنة باقات المواقع", type: "scroll", target: "pricing" },
          {
            label: "احجز باقة الأعمال",
            type: "select_package",
            target: "lead-form",
            packageId: websitePackages[1]?.id || "business",
          },
        ],
      };
    }

    // 5. Delivery timeline
    if (q.includes("مدة") || q.includes("وقت") || q.includes("متى") || q.includes("تسليم")) {
      return {
        text:
          `⏱️ **مدة التنفيذ والتسليم:**\n` +
          `• المواقع التعريفية: **3 إلى 5 أيام عمل**.\n` +
          `• المتاجر الإلكترونية: **4 إلى 10 أيام عمل** حسب الباقة.\n` +
          `• في حال طلب دومين سعودي \`.sa\`: يُضاف **3 أيام عمل** لإجراءات التوثيق والتسجيل.`,
        actions: [
          { label: "ابدأ طلبك الآن", type: "scroll", target: "lead-form" },
        ],
      };
    }

    // 6. Order / Contact
    if (
      q.includes("طلب") ||
      q.includes("اطلب") ||
      q.includes("حجز") ||
      q.includes("احجز") ||
      q.includes("تواصل") ||
      q.includes("واتساب") ||
      q.includes("رقم")
    ) {
      return {
        text:
          `🚀 **يسعدنا بدء مشروعك فوراً!**\n` +
          `يمكنك تعبئة نموذج الطلب السريع في أسفل الصفحة خلال 30 ثانية، أو التواصل مباشرة مع مستشارنا عبر الواتساب.`,
        actions: [
          { label: "الانتقال لنموذج الطلب", type: "scroll", target: "lead-form" },
          { label: "محادثة واتساب فورية", type: "whatsapp", target: "whatsapp" },
        ],
      };
    }

    // Fallback smart response
    return {
      text:
        `شكراً لتواصلك مع **رقمنة**\n` +
        `يمكنني مساعدتك فوراً بخصوص:\n` +
        `• أسعار باقات المواقع (تبدأ من **${minWebsitePrice.toLocaleString("en-US")} ريال**) والمتاجر (تبدأ من **${minStorePrice.toLocaleString("en-US")} ريال**)\n` +
        `• مميزات شات بوت **رقمنة** (شهر مجاناً في الباقة 2 و 3 ثم 500 ريال/سنوياً)\n` +
        `• تفاصيل الدومين .com و .sa ومدة التنفيذ`,
      actions: [
        { label: "عرض الباقات", type: "scroll", target: "pricing" },
        { label: "تواصل واتساب", type: "whatsapp", target: "whatsapp" },
      ],
    };
  };

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || isTyping) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: "user",
      text: content,
      time: getTimeLabel(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textToSend) setInput("");
    setIsTyping(true);

    if (!sessionIdRef.current) {
      sessionIdRef.current = `rq_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      try {
        sessionStorage.setItem("raqmana_session_id", sessionIdRef.current);
      } catch {
        // ignore
      }
    }

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
          content: m.text,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      if (data.sessionId) {
        sessionIdRef.current = data.sessionId;
      }
      if (res.ok && data.success && data.reply) {
        const botMsg: ChatMessage = {
          id: `b_${Date.now()}`,
          sender: "bot",
          text: data.reply,
          actions: Array.isArray(data.actions) ? data.actions : undefined,
          time: getTimeLabel(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }
    } catch {
      // Fallback to local engine if network/API unavailable
    }

    const fallback = generateReply(content);
    const botMsg: ChatMessage = {
      id: `b_${Date.now()}`,
      sender: "bot",
      text: fallback.text,
      actions: fallback.actions,
      time: getTimeLabel(),
    };
    setMessages((prev) => [...prev, botMsg]);
    setIsTyping(false);
  };

  const handleActionClick = (action: ChatAction) => {
    if (action.type === "whatsapp") {
      trackContact("WhatsApp", "Raqmana Chatbot");
      const url = `https://wa.me/${siteConfig.contact.whatsapp.replace(
        /[^0-9]/g,
        ""
      )}?text=${encodeURIComponent(siteConfig.whatsappMessages.default)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (action.type === "select_package" && action.packageId) {
      window.dispatchEvent(
        new CustomEvent("rowad:selectPackage", {
          detail: { packageId: action.packageId },
        })
      );
    }

    const el = document.getElementById(action.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setIsOpen(false);
    }
  };

  const formatMessageText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-black text-[#320853]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div
      className="fixed bottom-20 sm:bottom-6 left-4 sm:left-6 z-50 flex flex-col items-start"
      dir="rtl"
    >
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[380px] max-h-[75vh] sm:max-h-[560px] bg-white rounded-3xl border border-[#E4D1F5] shadow-[0_20px_60px_-15px_rgba(50,8,83,0.35)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-l from-[#56138A] via-[#460E73] to-[#320853] text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-[#F5D47A]" />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#320853]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black tracking-tight">رقمنة</h3>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#F5D47A] text-[#320853]">
                    AI
                  </span>
                </div>
                <p className="text-[10px] text-purple-100/90 font-medium">
                  منتج رقمي من رواد الرقمية • متصل الآن
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([createWelcomeMessage(getTimeLabel())])}
                title="إعادة بدء المحادثة"
                className="p-1.5 rounded-xl hover:bg-white/15 text-purple-100 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="إغلاق"
                className="p-1.5 rounded-xl hover:bg-white/15 text-purple-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9FC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-start" : "items-end"
                }`}
              >
                <div
                  dir="auto"
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-2xs ${
                    msg.sender === "user"
                      ? "bg-[#56138A] text-white rounded-br-sm"
                      : "bg-white text-[#1F2937] border border-[#ECE8F2] rounded-bl-sm"
                  }`}
                >
                  {msg.sender === "bot" ? formatMessageText(msg.text) : msg.text}

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleActionClick(act)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                            act.type === "whatsapp"
                              ? "bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]"
                              : "bg-[#F5EEFA] text-[#56138A] hover:bg-[#EBDCF7]"
                          }`}
                        >
                          {act.type === "whatsapp" ? (
                            <MessageCircle className="w-3 h-3" />
                          ) : (
                            <ArrowLeft className="w-3 h-3" />
                          )}
                          <span>{act.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-gray-400 mt-1 px-1">
                  {msg.time}
                </span>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-end">
                <div className="bg-white border border-[#ECE8F2] rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-[#56138A] font-bold flex items-center gap-1.5 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#56138A] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#56138A] animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#56138A] animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts (shown only before first user message, no scrollbar) */}
          {messages.length === 1 && (
            <div className="px-3.5 py-2 bg-[#FAF9FC] border-t border-[#ECE8F2] flex flex-wrap items-center gap-1.5">
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#F5EEFA] border border-[#ECE8F2] hover:border-[#D5CBE3] text-[10px] font-bold text-[#56138A] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-[#ECE8F2] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب سؤالك هنا لرقمنة..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#ECE8F2] focus:border-[#56138A] focus:outline-none text-xs text-[#15101E]"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="إرسال"
              className="p-2.5 rounded-xl bg-gradient-to-r from-[#56138A] to-[#320853] text-white disabled:opacity-40 hover:shadow-md transition-all active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Footer Branding */}
          <div className="px-3 py-1.5 bg-[#FAF9FC] border-t border-[#ECE8F2] text-center text-[9px] text-[#6B7280] font-medium">
            مدعوم بواسطة <strong className="text-[#56138A]">رقمنة</strong> — أحد منتجات{" "}
            <strong className="text-[#320853]">رواد الرقمية</strong> الرقمية
          </div>
        </div>
      )}

      {/* Greeting Bubble */}
      {!isOpen && showGreetingBubble && (
        <div className="mb-2.5 max-w-[240px] bg-white border border-[#E4D1F5] rounded-2xl rounded-bl-sm p-3 shadow-lg text-xs text-[#15101E] relative animate-in fade-in slide-in-from-bottom-2 duration-200">
          <button
            type="button"
            onClick={() => setShowGreetingBubble(false)}
            aria-label="إغلاق"
            className="absolute top-1.5 left-1.5 p-0.5 text-gray-400 hover:text-gray-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <p className="font-bold text-[#56138A] mb-0.5 flex items-center gap-1">
            <Bot className="w-3.5 h-3.5 text-[#56138A]" />
            <span>أهلاً بك! أنا رقمنة</span>
          </p>
          <p className="text-[11px] text-[#4B5563] leading-snug">
            اسألني عن الأسعار، الباقات، أو شات بوت الأعمال الذكي!
          </p>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setShowGreetingBubble(false);
        }}
        className="group inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#56138A] via-[#6B17A6] to-[#320853] text-white shadow-[0_10px_30px_rgba(86,19,138,0.4)] hover:shadow-[0_14px_35px_rgba(86,19,138,0.55)] transition-all transform hover:scale-105 active:scale-95 border border-white/15"
      >
        <div className="relative flex items-center justify-center">
          <Bot className="w-5 h-5 text-[#F5D47A]" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#56138A] animate-pulse" />
        </div>
        <span className="text-xs sm:text-sm font-black tracking-tight">
          {isOpen ? "إغلاق رقمنة" : "تحدث مع رقمنة"}
        </span>
      </button>
    </div>
  );
}
