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
 * Ensure the Package collection has initial records if empty, then return packages.
 * Falls back to siteConfig if MongoDB is unavailable.
 */
export async function fetchPackagesFromDbOrFallback(options: {
  includeInactive?: boolean;
} = {}): Promise<{
  packages: PricingPackage[];
  fromDatabase: boolean;
}> {
  const db = await connectToDatabase();
  if (!db) {
    return {
      packages: getDefaultSeedPackages(),
      fromDatabase: false,
    };
  }

  const count = await PackageModel.countDocuments();
  if (count === 0) {
    const defaults = getDefaultSeedPackages();
    await PackageModel.insertMany(defaults, { ordered: false }).catch((err) => {
      console.warn("Seed packages warning:", err?.message || err);
    });
  }

  const filter = options.includeInactive ? {} : { isActive: { $ne: false } };
  const docs = await PackageModel.find(filter)
    .sort({ serviceType: 1, sortOrder: 1, price: 1 })
    .lean();

  const normalized: PricingPackage[] = docs.map((doc: any) => ({
    id: doc.id,
    serviceType: doc.serviceType || "website",
    name: doc.name,
    badge: doc.badge || undefined,
    isRecommended: Boolean(doc.isRecommended),
    price: Number(doc.price),
    originalPrice:
      doc.originalPrice !== undefined && doc.originalPrice !== null
        ? Number(doc.originalPrice)
        : undefined,
    currency: doc.currency || "ريال",
    description: doc.description || "",
    targetAudience: doc.targetAudience || "",
    features: Array.isArray(doc.features) ? doc.features : [],
    pagesCount: doc.pagesCount || "",
    deliveryDays: doc.deliveryDays || "",
    revisionRounds: doc.revisionRounds || "",
    supportDuration: doc.supportDuration || "",
    isActive: doc.isActive !== false,
    sortOrder: Number(doc.sortOrder ?? 0),
  }));

  return {
    packages: normalized,
    fromDatabase: true,
  };
}
