import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/security";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatSessionModel } from "@/models/ChatSession";
import { fetchPackagesFromDbOrFallback } from "@/lib/packagesService";
import { siteConfig } from "@/config/site";

const chatRequestSchema = z.object({
  sessionId: z.string().trim().max(100).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(600),
      })
    )
    .min(1)
    .max(20),
});

interface ChatAction {
  label: string;
  type: "scroll" | "whatsapp" | "select_package";
  target: string;
  packageId?: string;
}

function inferActions(lastUserText: string, replyText: string): ChatAction[] {
  const combined = `${lastUserText} ${replyText}`.toLowerCase();

  if (
    combined.includes("متجر") ||
    combined.includes("متاجر") ||
    combined.includes("سلة") ||
    combined.includes("تجارة")
  ) {
    return [
      { label: "باقات المتاجر", type: "scroll", target: "store-pricing" },
      { label: "احجز متجرك الآن", type: "scroll", target: "lead-form" },
      { label: "تواصل واتساب", type: "whatsapp", target: "whatsapp" },
    ];
  }

  if (
    combined.includes("باقة") ||
    combined.includes("باقات") ||
    combined.includes("سعر") ||
    combined.includes("أسعار") ||
    combined.includes("ريال") ||
    combined.includes("موقع") ||
    combined.includes("حجز") ||
    combined.includes("طلب")
  ) {
    return [
      { label: "عرض الباقات", type: "scroll", target: "pricing" },
      { label: "اطلب الآن", type: "scroll", target: "lead-form" },
      { label: "تواصل واتساب", type: "whatsapp", target: "whatsapp" },
    ];
  }

  return [];
}

export async function POST(req: NextRequest) {
  try {
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "chat_ip_default";

    const rateLimit = checkRateLimit(`raqmana_chat_${clientIp}`, 25, 5 * 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "تم إرسال رسائل كثيرة في وقت قصير، يرجى الانتظار قليلاً.",
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = chatRequestSchema.parse(body);
    const recentMessages = parsed.messages.slice(-12);
    const lastUserMessage = recentMessages[recentMessages.length - 1]?.content || "";

    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    if (!groqKey && !geminiKey && !openaiKey) {
      return NextResponse.json(
        {
          success: false,
          fallback: true,
          message: "مفتاح الذكاء الاصطناعي غير مهيأ على الخادم.",
        },
        { status: 503 }
      );
    }

    // Load live packages so AI always quotes accurate current prices
    const { packages } = await fetchPackagesFromDbOrFallback({ includeInactive: false });
    const websitePkgs = packages.filter((p) => p.serviceType === "website" || !p.serviceType);
    const storePkgs = packages.filter((p) => p.serviceType === "store");
    const socialPkgs = packages.filter((p) => p.serviceType === "social");

    const websiteSummary = websitePkgs
      .map(
        (p) =>
          `- ${p.name}: ${p.price} ريال (${p.pagesCount || ""}، التسليم: ${p.deliveryDays || "3-5 أيام عمل"})`
      )
      .join("\n");

    const storeSummary = storePkgs
      .map(
        (p) =>
          `- ${p.name}: ${p.price} ريال (${p.pagesCount || ""}، التسليم: ${p.deliveryDays || "4-10 أيام عمل"})`
      )
      .join("\n");

    const socialSummary = socialPkgs
      .map(
        (p) =>
          `- ${p.name}: ${p.price} ريال (بدلاً من ${p.originalPrice || ""} ريال - خصم 40%: ${p.pagesCount || ""})`
      )
      .join("\n");

    const systemPrompt = `أنت "رقمنة" (Raqmana)، المساعد الذكي الاحترافي التابع لـ "${siteConfig.legalName}" في المملكة العربية السعودية (المدينة المنورة).
أنت منتج رقمي من منتجات رواد الرقمية.

أسلوبك في الرد:
- القاعدة الذهبية للغة واللهجة: رد دائماً بنفس اللغة ونفس اللهجة التي يكتب بها العميل!
  - إذا كتب بالإنجليزية (مثل "Hi" أو "How much?")، رد بالإنجليزية باحترافية وود.
  - إذا كتب باللهجة المصرية، رد باللهجة المصرية اللطيفة.
  - إذا كتب باللهجة السعودية أو الخليجية، رد باللهجة السعودية المهذبة.
  - إذا كتب بأي لغة أخرى (فرنسية، أردية، تركية، إلخ) أو عربية فصحى، رد بنفس لغته وأسلوبه بدقة.
- كن ودوداً، بشري الأسلوب، ومختصراً (2 إلى 5 أسطر غالباً، أو نقاط منظمة عند ذكر الأسعار).
- رحّب بالعميل ورد على التحيات بشكل طبيعي قبل عرض المساعدة.
- ساعد العميل في اختيار الباقة الأنسب لنشاطه التجاري، وأجب بدقة دون اختراع أسعار أو وعود غير موجودة.
- ممنوع تماماً استخدام رموز النجوم أو اللمعان (مثل ✨ أو 🌟 أو ⭐). استخدم **النص العريض** فقط عند إبراز الأسعار أو أسماء الباقات.

بيانات الباقات الحالية:
[باقات المواقع التعريفية]
${websiteSummary}

[باقات المتاجر الإلكترونية]
${storeSummary}

[باقات التسويق الرقمي والسوشيال ميديا — خصم 40%]
${socialSummary}

القواعد والشروط المعتمدة:
1. الدومين والاستضافة (Hostinger):
   - في المواقع التعريفية: الباقة الأولى تشمل دومين .com واستضافة لمدة عامين. الباقة الثانية والثالثة يستلم العميل فيهما دومين واستضافة Hostinger خاصة به وبإيميله (لمدة 3 سنوات لـ .com، أو عامين لـ .sa في الثالثة).
   - في المتاجر الإلكترونية: كل الباقات تشمل دومين واستضافة Hostinger مجاناً لمدة عامين خاصة بالعميل وبإيميله.
   - التجديد السنوي للدومين والاستضافة: 500 ريال سنوياً بعد عامين من الاشتراك.
2. الدومين السعودي (.sa):
   - في حال رغبة العميل بدومين سعودي .sa تزيد التكلفة 200 ريال ويزيد وقت التنفيذ 3 أيام عمل.
3. شات بوت "رقمنة" الاحترافي (منتج رواد الرقمية):
   - مشمول مجاناً لمدة شهر كامل في الباقة الثانية والثالثة (للمواقع والمتاجر)، وبعد الشهر المجاني الاشتراك السنوي اختياري بـ 500 ريال سنوياً.
4. تثبيت الموقع كتطبيق على الجوال (PWA) والدعم الفني:
   - جميع الباقات (مواقع ومتاجر) تشمل ميزة تثبيت الموقع أو المتجر كاختصار تطبيق على الشاشة الرئيسية لجميع أنواع الجوالات (آيفون وأندرويد) مباشرة من المتصفح بدون الحاجة لمتاجر التطبيقات.
   - جميع باقات المواقع والمتاجر تشمل دعماً فنياً لمدة عام كامل بعد التسليم.
5. التواصل والطلب:
   - يمكن للعميل الطلب مباشرة عبر نموذج الحجز أسفل الصفحة، أو التواصل عبر واتساب (${siteConfig.contact.whatsappFormatted}) أو الاتصال (${siteConfig.contact.phoneFormatted}).`;

    let replyText: string | null = null;

    if (groqKey) {
      const groqModels = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
      for (const groqModel of groqModels) {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: groqModel,
            temperature: 0.65,
            max_tokens: 450,
            messages: [
              { role: "system", content: systemPrompt },
              ...recentMessages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
            ],
          }),
        });

        if (groqRes.ok) {
          const gData = await groqRes.json();
          replyText = gData?.choices?.[0]?.message?.content?.trim() || null;
          if (replyText) break;
        } else {
          const errBody = await groqRes.text().catch(() => "");
          console.error(`Groq API error (${groqModel}):`, groqRes.status, errBody);
        }
      }
    }

    if (!replyText && geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: recentMessages.map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }],
            })),
            generationConfig: {
              temperature: 0.65,
              maxOutputTokens: 450,
            },
          }),
        }
      );

      if (geminiRes.ok) {
        const gData = await geminiRes.json();
        replyText =
          gData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      } else {
        const errBody = await geminiRes.text().catch(() => "");
        console.error("Gemini API error:", geminiRes.status, errBody);
      }
    }

    if (!replyText && openaiKey) {
      const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          max_tokens: 450,
          messages: [
            { role: "system", content: systemPrompt },
            ...recentMessages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          ],
        }),
      });

      if (openaiRes.ok) {
        const data = await openaiRes.json();
        replyText = data?.choices?.[0]?.message?.content?.trim() || null;
      } else {
        const errBody = await openaiRes.text().catch(() => "");
        console.error("OpenAI API error:", openaiRes.status, errBody);
      }
    }

    if (!replyText) {
      return NextResponse.json(
        {
          success: false,
          fallback: true,
          message: "تعذر الاتصال بمحرك الذكاء الاصطناعي حالياً.",
        },
        { status: 502 }
      );
    }

    const actions = inferActions(lastUserMessage, replyText);

    // Always ensure a valid sessionId and log conversation to MongoDB
    const effectiveSessionId =
      parsed.sessionId?.trim() ||
      `rq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      const db = await connectToDatabase();
      if (db) {
        const now = new Date();
        const allToSave = [
          ...recentMessages.map((m) => ({
            role: m.role,
            content: m.content,
            timestamp: now,
          })),
          {
            role: "assistant" as const,
            content: replyText,
            timestamp: now,
          },
        ];
        await ChatSessionModel.findOneAndUpdate(
          { sessionId: effectiveSessionId },
          {
            $set: {
              messages: allToSave,
              messageCount: allToSave.length,
              lastMessageAt: now,
              provider: groqKey ? "groq" : geminiKey ? "gemini" : "openai",
            },
          },
          { upsert: true, new: true }
        );
      }
    } catch (logErr) {
      console.warn("Chat session log warning:", logErr);
    }

    return NextResponse.json({
      success: true,
      sessionId: effectiveSessionId,
      reply: replyText,
      actions,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "رسالة غير صالحة" },
        { status: 400 }
      );
    }
    console.error("Chat API error:", error);
    return NextResponse.json(
      { success: false, fallback: true, message: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}
