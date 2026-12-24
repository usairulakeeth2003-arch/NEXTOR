
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),

  title: {
    default: "NEXTOR — Career & Skill Intelligence",
    template: "%s | NEXTOR",
  },

  description:
    "NEXTOR helps students, graduates and professionals identify skill gaps, explore career opportunities, discover personalised learning pathways and find relevant job opportunities.",

  applicationName: "NEXTOR",

  keywords: [
    "NEXTOR",
    "Career Recommendation System",
    "Skill Gap Identification",
    "Career Development",
    "Career Guidance",
    "Learning Pathways",
    "Job Recommendations",
    "Professional Development",
  ],

  openGraph: {
    title: "NEXTOR — Career & Skill Intelligence",
    description:
      "Identify skill gaps, explore career opportunities and discover personalised learning pathways with NEXTOR.",
    siteName: "NEXTOR",
    type: "website",
    locale: "en_US",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
