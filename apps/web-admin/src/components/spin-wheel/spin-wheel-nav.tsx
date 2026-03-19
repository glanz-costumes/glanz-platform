import Link from "next/link";

export default function SpinWheelNav() {
  return (
    <div className="flex gap-2 mb-6 border-b border-gray-200">
      <Link 
        href="/dashboard/spin-wheel" 
        className="px-4 py-3 font-medium text-gray-600 hover:text-gray-900 transition-colors"
      >
        ⚙️ Configuration
      </Link>
      <Link 
        href="/dashboard/spin-wheel/limits" 
        className="px-4 py-3 font-medium text-gray-600 hover:text-gray-900 transition-colors"
      >
        📅 Limits
      </Link>
      <Link 
        href="/dashboard/spin-wheel/allocations" 
        className="px-4 py-3 font-medium text-gray-600 hover:text-gray-900 transition-colors"
      >
        🎁 Bonus Spins
      </Link>
    </div>
  );
}
