import { siteConfig } from "@/config/site";
import { portfolioItems, PortfolioItem } from "@/config/portfolio";

export interface DynamicPortfolioItem extends PortfolioItem {
  isActive?: boolean;
}

export interface DynamicSiteContent {
  contact: {
    phone: string;
    phoneFormatted: string;
    whatsapp: string;
    whatsappFormatted: string;
    email: string;
    workingHours: string;
    city: string;
  };
  hero: {
    badgeText: string;
    headlinePrefix: string;
    supportingText: string;
  };
  promo: {
    showTopBar: boolean;
    showSpotlightPopup: boolean;
    topBarMessages: {
      badge: string;
      text: string;
      cta: string;
      action: "raqmana" | "pricing" | "store-pricing";
    }[];
  };
  faqs: {
    question: string;
    answer: string;
  }[];
  portfolio: DynamicPortfolioItem[];
}

export function getDefaultSiteContent(): DynamicSiteContent {
  return {
    contact: {
      phone: siteConfig.contact.phone,
      phoneFormatted: siteConfig.contact.phoneFormatted,
      whatsapp: siteConfig.contact.whatsapp,
      whatsappFormatted: siteConfig.contact.whatsappFormatted,
      email: siteConfig.contact.email,
      workingHours: siteConfig.contact.workingHours,
      city: siteConfig.city,
    },
    hero: {
      badgeText: "عرض خاص للأنشطة والشركات السعودية",
      headlinePrefix: "موقع إلكتروني احترافي لنشاطك",
      supportingText:
        "خلّ نشاطك يظهر بصورة احترافية قدّام عملائك. موقع متوافق مع الجوال ، مع دومين .com واستضافة تبدأ من عامين حتى 3 سنوات ولوحة تحكم لإدارة محتواك.",
    },
    promo: {
      showTopBar: true,
      showSpotlightPopup: true,
      topBarMessages: [
        {
          badge: "جديد",
          text: "شات بوت «رقمنة» بأسلوب بشري — مجاناً لمدة شهر في الباقة 2 و 3 (ثم 500 ر.س/سنوياً)",
          cta: "جرّب رقمنة",
          action: "raqmana",
        },
        {
          badge: "عرض خاص",
          text: "مواقع احترافية ومتاجر إلكترونية مع استضافة Hostinger بإيميلك",
          cta: "عرض الباقات",
          action: "pricing",
        },
        {
          badge: "ميزة حصرية",
          text: "كل باقات المتاجر تشمل دومين واستضافة Hostinger مجاناً عامين — والتجديد 500 ر.س/سنوياً",
          cta: "باقات المتاجر",
          action: "store-pricing",
        },
      ],
    },
    faqs: siteConfig.faqs,
    portfolio: portfolioItems.map((item) => ({ ...item, isActive: true })),
  };
}
