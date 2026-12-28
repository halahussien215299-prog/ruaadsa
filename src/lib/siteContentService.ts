import { connectToDatabase } from "@/lib/mongodb";
import { SiteContentModel } from "@/models/SiteContent";
import {
  DynamicSiteContent,
  getDefaultSiteContent,
} from "@/config/siteContentDefaults";

export type { DynamicSiteContent, DynamicPortfolioItem } from "@/config/siteContentDefaults";
export { getDefaultSiteContent } from "@/config/siteContentDefaults";

export async function fetchSiteContentFromDbOrFallback(): Promise<{
  content: DynamicSiteContent;
  fromDatabase: boolean;
}> {
  const defaults = getDefaultSiteContent();
  const db = await connectToDatabase();
  if (!db) {
    return { content: defaults, fromDatabase: false };
  }

  let doc: any = await SiteContentModel.findOne({ key: "main" }).lean();
  if (!doc) {
    try {
      const created = await SiteContentModel.create({
        key: "main",
        ...defaults,
      });
      doc = created.toObject();
    } catch {
      doc = await SiteContentModel.findOne({ key: "main" }).lean();
    }
  }

  if (!doc) {
    return { content: defaults, fromDatabase: true };
  }

  return {
    fromDatabase: true,
    content: {
      contact: {
        phone: doc.contact?.phone || defaults.contact.phone,
        phoneFormatted:
          doc.contact?.phoneFormatted || defaults.contact.phoneFormatted,
        whatsapp: doc.contact?.whatsapp || defaults.contact.whatsapp,
        whatsappFormatted:
          doc.contact?.whatsappFormatted || defaults.contact.whatsappFormatted,
        email: doc.contact?.email || defaults.contact.email,
        workingHours:
          doc.contact?.workingHours || defaults.contact.workingHours,
        city: doc.contact?.city || defaults.contact.city,
      },
      hero: {
        badgeText: doc.hero?.badgeText || defaults.hero.badgeText,
        headlinePrefix:
          doc.hero?.headlinePrefix || defaults.hero.headlinePrefix,
        supportingText:
          doc.hero?.supportingText || defaults.hero.supportingText,
      },
      promo: {
        showTopBar: doc.promo?.showTopBar !== false,
        showSpotlightPopup: doc.promo?.showSpotlightPopup !== false,
        topBarMessages:
          Array.isArray(doc.promo?.topBarMessages) &&
          doc.promo.topBarMessages.length > 0
            ? doc.promo.topBarMessages
            : defaults.promo.topBarMessages,
      },
      faqs:
        Array.isArray(doc.faqs) && doc.faqs.length > 0
          ? doc.faqs
          : defaults.faqs,
      portfolio:
        Array.isArray(doc.portfolio) && doc.portfolio.length > 0
          ? doc.portfolio
          : defaults.portfolio,
    },
  };
}
