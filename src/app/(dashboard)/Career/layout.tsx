import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Career Opportunities",
  description:
    "Explore career opportunities, required skills and professional development pathways with NEXTOR.",
};

export default function CareerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}