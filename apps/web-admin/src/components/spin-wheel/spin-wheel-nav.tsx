"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SpinWheelNav() {
  const pathname = usePathname();

  const tabs = [
    { name: "⚙️ Configuration", href: "/dashboard/spin-wheel" },
    { name: "📅 Limits", href: "/dashboard/spin-wheel/limits" },
    // { name: "🎁 Bonus Spins", href: "/dashboard/spin-wheel/allocations" },
  ];

  return (
    <div className="flex gap-2 mb-6 border-b border-gray-200">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-3 font-medium transition-colors border-b-2 -mb-[2px] ${
              isActive
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            {tab.name}
          </Link>
        );
      })}
    </div>
  );
}
