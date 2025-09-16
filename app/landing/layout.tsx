import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SalesTrackLive - Sales Management Platform",
  description: "Comprehensive sales management platform with real-time tracking, analytics, and field force management. Boost productivity and drive growth.",
  keywords: ["sales management", "field force tracking", "inventory management", "analytics", "business software"],
  authors: [{ name: "Adishtu Tec Lab" }],
  openGraph: {
    title: "SalesTrackLive - Sales Management Platform",
    description: "Transform your sales operations with our comprehensive management platform",
    type: "website",
  },
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      {children}
    </div>
  );
} 