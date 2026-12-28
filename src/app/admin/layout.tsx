import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "إدارة رواد الرقمية | لوحة التحكم",
  manifest: "/admin-manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "إدارة رواد",
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
