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

interface PackagesContextValue {
  websitePackages: PricingPackage[];
  storePackages: PricingPackage[];
  allPackages: PricingPackage[];
  minWebsitePrice: number;
  minStorePrice: number;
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

const PackagesContext = createContext<PackagesContextValue>({
  websitePackages: defaultWebsites,
  storePackages: defaultStores,
  allPackages: [...defaultWebsites, ...defaultStores],
  minWebsitePrice: Math.min(...defaultWebsites.map((p) => p.price)),
  minStorePrice: Math.min(...defaultStores.map((p) => p.price)),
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
  const [loading, setLoading] = useState(false);

  const refreshPackages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/packages", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.websitePackages) && data.websitePackages.length > 0) {
          setWebsitePackages(data.websitePackages);
        }
        if (Array.isArray(data.storePackages) && data.storePackages.length > 0) {
          setStorePackages(data.storePackages);
        }
      }
    } catch {
      // Keep default siteConfig fallback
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
