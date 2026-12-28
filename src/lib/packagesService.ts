import { connectToDatabase } from "@/lib/mongodb";
import { PackageModel } from "@/models/Package";
import { siteConfig, PricingPackage } from "@/config/site";

/**
 * Build the default seed list from siteConfig
 */
export function getDefaultSeedPackages(): PricingPackage[] {
  const websites = siteConfig.packages.map((p, index) => ({
    ...p,
    serviceType: "website" as const,
    isActive: true,
    sortOrder: index + 1,
  }));

  const stores = siteConfig.storePackages.map((p, index) => ({
    ...p,
    serviceType: "store" as const,
    isActive: true,
    sortOrder: index + 1,
  }));

  const socials = (siteConfig.socialPackages || []).map((p, index) => ({
    ...p,
    serviceType: "social" as const,
    isActive: true,
    sortOrder: index + 1,
  }));

  return [...websites, ...stores, ...socials];
}

/**
 * Ensure all default packages exist in MongoDB (including newly added categories like social)
 * and repair any package whose features array became empty.
 * Falls back to siteConfig if MongoDB is unavailable.
 */
export async function fetchPackagesFromDbOrFallback(options: {
  includeInactive?: boolean;
} = {}): Promise<{
  packages: PricingPackage[];
  fromDatabase: boolean;
}> {
  const defaults = getDefaultSeedPackages();
  const db = await connectToDatabase();
  if (!db) {
    return {
      packages: defaults,
      fromDatabase: false,
    };
  }

  const existingIdsDocs = await PackageModel.find({})
    .select("id features")
    .lean();
  const existingMap = new Map<string, any>(
    existingIdsDocs.map((d: any) => [d.id, d])
  );

  // Seed any missing default packages (e.g. newly added socialPackages)
  const missingDefaults = defaults.filter((d) => !existingMap.has(d.id));
  if (missingDefaults.length > 0) {
    await PackageModel.insertMany(missingDefaults, { ordered: false }).catch(
      (err) => {
        console.warn("Seed missing packages warning:", err?.message || err);
      }
    );
  }

  // Repair any package that accidentally has an empty features array
  for (const def of defaults) {
    const existing = existingMap.get(def.id);
    if (
      existing &&
      (!Array.isArray(existing.features) || existing.features.length === 0) &&
      def.features.length > 0
    ) {
      await PackageModel.updateOne(
        { id: def.id },
        { $set: { features: def.features } }
      ).catch(() => {});
    }
  }

  const filter = options.includeInactive ? {} : { isActive: { $ne: false } };
  const docs = await PackageModel.find(filter)
    .sort({ serviceType: 1, sortOrder: 1, price: 1 })
    .lean();

  const defaultById = new Map(defaults.map((d) => [d.id, d]));

  const normalized: PricingPackage[] = docs.map((doc: any) => {
    const def = defaultById.get(doc.id);
    const features =
      Array.isArray(doc.features) && doc.features.length > 0
        ? doc.features
        : def?.features || [];

    return {
      id: doc.id,
      serviceType: doc.serviceType || def?.serviceType || "website",
      name: doc.name,
      badge: doc.badge || undefined,
      isRecommended: Boolean(doc.isRecommended),
      price: Number(doc.price),
      originalPrice:
        doc.originalPrice !== undefined && doc.originalPrice !== null
          ? Number(doc.originalPrice)
          : undefined,
      currency: doc.currency || "ريال",
      description: doc.description || def?.description || "",
      targetAudience: doc.targetAudience || def?.targetAudience || "",
      features,
      pagesCount: doc.pagesCount || def?.pagesCount || "",
      deliveryDays: doc.deliveryDays || def?.deliveryDays || "",
      revisionRounds: doc.revisionRounds || def?.revisionRounds || "",
      supportDuration:
        doc.supportDuration &&
        !/14 يوماً|30 يوماً|60 يوماً/.test(doc.supportDuration)
          ? doc.supportDuration
          : def?.supportDuration || "دعم فني لمدة عام كامل",
      isActive: doc.isActive !== false,
      sortOrder: Number(doc.sortOrder ?? 0),
    };
  });

  return {
    packages: normalized,
    fromDatabase: true,
  };
}
