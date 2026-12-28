"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { siteConfig, PricingPackage } from "@/config/site";
import {
  DynamicSiteContent,
  getDefaultSiteContent,
} from "@/config/siteContentDefaults";

interface PackagesContextValue {
  websitePackages: PricingPackage[];
  storePackages: PricingPackage[];
  allPackages: PricingPackage[];
  minWebsitePrice: number;
  minStorePrice: number;
  siteContent: DynamicSiteContent;
  loading: boolean;
  refreshPackages: () => Promise<void>;
  findPackageById: (id: string) => PricingPackage | undefined;
}

const defaultWebsites = siteConfig.packages.map((p) => ({
  ...p,
  serviceType: "website" as const,
}));
const defaultStores = siteConfig.storePackages.map((p) => ({
  ...p,
  serviceType: "store" as const,
}));
const defaultSiteContent = getDefaultSiteContent();

const PackagesContext = createContext<PackagesContextValue>({
  websitePackages: defaultWebsites,
  storePackages: defaultStores,
  allPackages: [...defaultWebsites, ...defaultStores],
  minWebsitePrice: Math.min(...defaultWebsites.map((p) => p.price)),
  minStorePrice: Math.min(...defaultStores.map((p) => p.price)),
  siteContent: defaultSiteContent,
  loading: false,
  refreshPackages: async () => {},
  findPackageById: (id: string) =>
    [...defaultWebsites, ...defaultStores].find((p) => p.id === id),
});

export function PackagesProvider({ children }: { children: React.ReactNode }) {
  const [websitePackages, setWebsitePackages] =
    useState<PricingPackage[]>(defaultWebsites);
  const [storePackages, setStorePackages] =
    useState<PricingPackage[]>(defaultStores);
  const [siteContent, setSiteContent] =
    useState<DynamicSiteContent>(defaultSiteContent);
  const [loading, setLoading] = useState(false);

  const refreshPackages = useCallback(async () => {
    setLoading(true);
    try {
      const [pkgRes, contentRes] = await Promise.all([
        fetch("/api/packages", { cache: "no-store" }),
        fetch("/api/site-content", { cache: "no-store" }),
      ]);

      if (pkgRes.ok) {
        const data = await pkgRes.json();
        if (data.success) {
          if (
            Array.isArray(data.websitePackages) &&
            data.websitePackages.length > 0
          ) {
            setWebsitePackages(data.websitePackages);
          }
          if (
            Array.isArray(data.storePackages) &&
            data.storePackages.length > 0
          ) {
            setStorePackages(data.storePackages);
          }
        }
      }

      if (contentRes.ok) {
        const cData = await contentRes.json();
        if (cData.success && cData.content) {
          setSiteContent(cData.content);
        }
      }
    } catch {
      // Keep default fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPackages();
  }, [refreshPackages]);

  const allPackages = useMemo(
    () => [...websitePackages, ...storePackages],
    [websitePackages, storePackages]
  );

  const minWebsitePrice = useMemo(() => {
    if (websitePackages.length === 0) return 1500;
    return Math.min(...websitePackages.map((p) => p.price));
  }, [websitePackages]);

  const minStorePrice = useMemo(() => {
    if (storePackages.length === 0) return 2500;
    return Math.min(...storePackages.map((p) => p.price));
  }, [storePackages]);

  const findPackageById = useCallback(
    (id: string) => allPackages.find((p) => p.id === id),
    [allPackages]
  );

  return (
    <PackagesContext.Provider
      value={{
        websitePackages,
        storePackages,
        allPackages,
        minWebsitePrice,
        minStorePrice,
        siteContent,
        loading,
        refreshPackages,
        findPackageById,
      }}
    >
      {children}
    </PackagesContext.Provider>
  );
}

export function usePackages() {
  return useContext(PackagesContext);
}
