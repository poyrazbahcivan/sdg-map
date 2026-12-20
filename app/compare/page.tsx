import type { Metadata } from "next";
import Compare from "@/components/Compare";
import { getGoals, getMeta } from "@/lib/data";

export const metadata: Metadata = {
  title: "Compare countries",
  description: "Compare up to four countries on the SDG Index and all 17 Global Goals, side by side.",
  alternates: { canonical: "/compare/" },
};

export default function ComparePage() {
  const goals = getGoals().map((g) => ({ id: g.id, title: g.title, color: g.color }));
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-10 sm:px-6">
      <h1 className="text-title font-medium sm:text-h1">Compare countries</h1>
      <Compare goals={goals} firstYear={getMeta().years[0]} edition={getMeta().edition} />
    </div>
  );
}
