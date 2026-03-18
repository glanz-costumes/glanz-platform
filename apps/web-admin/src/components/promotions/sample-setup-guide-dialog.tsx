"use client";

import React, { useMemo, useState } from "react";
import { X, Copy, CheckCircle2, AlertTriangle, Sparkles } from "lucide-react";
import { toast } from "sonner";

type GuideTab = "overview" | "coupon" | "wheel" | "checklist";

interface SampleSetupGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

const categorySql = `SELECT id, name
FROM public.categories
WHERE is_active = true
ORDER BY name;`;

const vendorSql = `SELECT id, store_name, business_name
FROM public.vendors
ORDER BY store_name;`;

const couponSql = `INSERT INTO public.coupons (
  code,
  name,
  discount_type,
  discount_value,
  min_order_amount,
  max_discount_amount,
  applicable_product_ids,
  applicable_category_ids,
  applicable_vendor_ids,
  max_uses_per_user,
  total_max_uses,
  starts_at,
  expires_at,
  is_active
)
VALUES
(
  'SPIN10',
  '10% Off All Products',
  'percentage',
  10,
  1500,
  500,
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  1,
  200,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
),
(
  'BRIDAL500',
  'Flat 500 Off Bridal',
  'fixed_amount',
  500,
  4000,
  NULL,
  ARRAY[]::UUID[],
  ARRAY['BRIDAL_CATEGORY_ID']::UUID[],
  ARRAY[]::UUID[],
  1,
  50,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
),
(
  'VENDOR15',
  '15% Off Vendor Collection',
  'percentage',
  15,
  2500,
  700,
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  ARRAY['VENDOR_ID']::UUID[],
  1,
  75,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
);`;

const wheelSql = `UPDATE public.spin_wheel_campaigns
SET is_active = false;

WITH new_campaign AS (
  INSERT INTO public.spin_wheel_campaigns (
    name,
    start_date,
    end_date,
    is_active,
    max_spins_per_user_per_day
  )
  VALUES (
    'Festival Lucky Spin',
    NOW(),
    NOW() + INTERVAL '30 days',
    true,
    1
  )
  RETURNING id
)
INSERT INTO public.spin_wheel_slices (
  campaign_id,
  label,
  color,
  probability,
  result_type,
  coupon_id
)
SELECT
  new_campaign.id,
  demo.label,
  demo.color,
  demo.probability,
  demo.result_type,
  (
    SELECT id
    FROM public.coupons
    WHERE code = demo.coupon_code
  )
FROM new_campaign
CROSS JOIN (
  VALUES
    ('10% OFF', '#F59E0B', 40, 'coupon', 'SPIN10'),
    ('Rs500 OFF BRIDAL', '#EF4444', 20, 'coupon', 'BRIDAL500'),
    ('15% OFF SPECIAL STORE', '#10B981', 10, 'coupon', 'VENDOR15'),
    ('BETTER LUCK NEXT TIME', '#64748B', 30, 'no_win', NULL)
) AS demo(label, color, probability, result_type, coupon_code);`;

function SqlBlock({ title, sql }: { title: string; sql: string }) {
  const copySql = async () => {
    await navigator.clipboard.writeText(sql);
    toast.success("SQL copied", { description: `${title} copied to clipboard` });
  };

  return (
    <div className="rounded-2xl border border-[var(--admin-border)] overflow-hidden bg-[var(--admin-bg)]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-bg-card)]">
        <h4 className="text-sm font-bold">{title}</h4>
        <button
          type="button"
          onClick={copySql}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-bg-subtle)] transition-colors"
        >
          <Copy size={14} /> Copy SQL
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs leading-5 text-[var(--admin-text)]">{sql}</pre>
    </div>
  );
}

export default function SampleSetupGuideDialog({ open, onClose }: SampleSetupGuideDialogProps) {
  const [tab, setTab] = useState<GuideTab>("overview");

  const tabButtonClass = (name: GuideTab) =>
    `px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
      tab === name
        ? "bg-[var(--admin-secondary)] text-white"
        : "bg-[var(--admin-bg)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-bg-subtle)]"
    }`;

  const content = useMemo(() => {
    if (tab === "overview") {
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl p-4 border border-[var(--admin-border)] bg-[var(--admin-bg)]">
              <p className="text-xs uppercase font-bold text-[var(--admin-text-muted)]">Step 1</p>
              <p className="font-bold mt-1">Create Coupons</p>
              <p className="text-sm text-[var(--admin-text-muted)] mt-1">SPIN10, BRIDAL500, VENDOR15</p>
            </div>
            <div className="rounded-2xl p-4 border border-[var(--admin-border)] bg-[var(--admin-bg)]">
              <p className="text-xs uppercase font-bold text-[var(--admin-text-muted)]">Step 2</p>
              <p className="font-bold mt-1">Attach To Wheel</p>
              <p className="text-sm text-[var(--admin-text-muted)] mt-1">Map each coupon to a slice</p>
            </div>
            <div className="rounded-2xl p-4 border border-[var(--admin-border)] bg-[var(--admin-bg)]">
              <p className="text-xs uppercase font-bold text-[var(--admin-text-muted)]">Step 3</p>
              <p className="font-bold mt-1">Validate At Checkout</p>
              <p className="text-sm text-[var(--admin-text-muted)] mt-1">Coupon rules apply to cart lines</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--admin-border)] p-4 bg-[var(--admin-bg)]">
            <p className="font-bold mb-3">Recommended Wheel Mix</p>
            <div className="h-4 rounded-full overflow-hidden flex shadow-inner">
              <div className="h-full bg-amber-500" style={{ width: "40%" }} />
              <div className="h-full bg-red-500" style={{ width: "20%" }} />
              <div className="h-full bg-emerald-500" style={{ width: "10%" }} />
              <div className="h-full bg-slate-500" style={{ width: "30%" }} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 text-xs">
              <span>40% 10% OFF</span>
              <span>20% Rs500 BRIDAL</span>
              <span>10% VENDOR15</span>
              <span>30% No Win</span>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-800">Before running setup</p>
            <ul className="mt-2 text-sm text-amber-700 list-disc pl-5 space-y-1">
              <li>Find real category and vendor IDs first</li>
              <li>Keep exactly one active campaign</li>
              <li>Use strict usage caps in early rollout</li>
            </ul>
          </div>
        </div>
      );
    }

    if (tab === "coupon") {
      return (
        <div className="space-y-4">
          <SqlBlock title="Lookup Categories" sql={categorySql} />
          <SqlBlock title="Lookup Vendors" sql={vendorSql} />
          <SqlBlock title="Insert Demo Coupons" sql={couponSql} />
        </div>
      );
    }

    if (tab === "wheel") {
      return (
        <div className="space-y-4">
          <SqlBlock title="Create Demo Campaign + Slices" sql={wheelSql} />
          <div className="rounded-2xl border border-[var(--admin-border)] p-4 bg-[var(--admin-bg)] text-sm">
            <p className="font-bold">What this setup gives you</p>
            <ul className="mt-2 list-disc pl-5 text-[var(--admin-text-muted)] space-y-1">
              <li>One active 30-day campaign</li>
              <li>Three winning coupon slices and one no-win slice</li>
              <li>Total probability exactly equal to 100%</li>
            </ul>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {[
          "Discount value must be greater than zero",
          "Percentage coupons cannot exceed 100",
          "Expiry date must be after start date",
          "Coupon slices require selected coupon",
          "No-win slices cannot have a coupon",
          "Wheel probabilities must total exactly 100",
          "Do not activate wheel with empty prize setup",
        ].map((item) => (
          <div key={item} className="rounded-xl border border-[var(--admin-border)] p-3 bg-[var(--admin-bg)] text-sm flex items-start gap-2">
            <CheckCircle2 size={16} className="text-[var(--admin-success)] mt-0.5" />
            <span>{item}</span>
          </div>
        ))}

        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex gap-2">
          <AlertTriangle size={16} className="mt-0.5" />
          <span>
            If you disable a coupon that is already connected to an active wheel slice, customers may win a reward that cannot be redeemed.
          </span>
        </div>
      </div>
    );
  }, [tab]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-3xl border border-[var(--admin-border)] bg-[var(--admin-bg-card)] shadow-2xl">
        <div className="px-6 py-4 border-b border-[var(--admin-border)] bg-[var(--admin-bg-subtle)] flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Sparkles size={18} className="text-[var(--admin-secondary)]" /> Sample Setup Guide
            </h2>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">
              Use this checklist to configure coupons and wheel safely for demos and initial rollout.
            </p>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              Long-form reference: <a href="/docs/web-admin/coupon-spin-wheel-business-guide.md" className="underline">coupon-spin-wheel-business-guide.md</a>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[var(--admin-bg)] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 flex flex-wrap gap-2 border-b border-[var(--admin-border)]">
          <button type="button" className={tabButtonClass("overview")} onClick={() => setTab("overview")}>Overview</button>
          <button type="button" className={tabButtonClass("coupon")} onClick={() => setTab("coupon")}>Coupon Setup</button>
          <button type="button" className={tabButtonClass("wheel")} onClick={() => setTab("wheel")}>Wheel Setup</button>
          <button type="button" className={tabButtonClass("checklist")} onClick={() => setTab("checklist")}>Validation Checklist</button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[70vh]">{content}</div>
      </div>
    </div>
  );
}
