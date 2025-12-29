/**
 * Vendor Detail Page - Pattern C: DetailPage
 */

"use client";

import * as React from "react";
import { DetailPage, ConfirmDialog } from "@glanz/ui";
import { createBrowserClient } from "@glanz/supabase-client";
import { Vendor, VendorStatus } from "@glanz/contracts";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@glanz/ui";
import { CheckCircle, XCircle, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@glanz/ui";

export default function VendorDetailPage() {
  const router = useRouter();
  const params = useParams();
  const vendorId = params.id as string;
  const supabase = createBrowserClient();

  const [vendor, setVendor] = React.useState<Vendor | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [showApproveDialog, setShowApproveDialog] = React.useState(false);
  const [showSuspendDialog, setShowSuspendDialog] = React.useState(false);

  React.useEffect(() => {
    async function fetchVendor() {
      try {
        setIsLoading(true);
        const { data, error: fetchError } = await supabase
          .from("vendors")
          .select("*")
          .eq("id", vendorId)
          .single();

        if (fetchError) throw fetchError;
        setVendor(data);
      } catch (err: any) {
        setError(err.message || "Failed to load vendor");
      } finally {
        setIsLoading(false);
      }
    }

    if (vendorId) {
      fetchVendor();
    }
  }, [vendorId, supabase]);

  const handleApprove = async () => {
    if (!vendor) return;
    try {
      const { error: updateError } = await supabase
        .from("vendors")
        .update({ status: VendorStatus.ACTIVE })
        .eq("id", vendor.id);

      if (updateError) throw updateError;
      setShowApproveDialog(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to approve vendor");
    }
  };

  const handleSuspend = async () => {
    if (!vendor) return;
    try {
      const { error: updateError } = await supabase
        .from("vendors")
        .update({ status: VendorStatus.SUSPENDED })
        .eq("id", vendor.id);

      if (updateError) throw updateError;
      setShowSuspendDialog(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to suspend vendor");
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error || !vendor) {
    return <div>Error: {error || "Vendor not found"}</div>;
  }

  const summary = [
    { label: "Store Name", value: vendor.store_name || "N/A" },
    { label: "Email", value: vendor.email || "N/A" },
    { label: "Status", value: vendor.status },
    { label: "Created", value: new Date(vendor.created_at).toLocaleDateString() },
  ];

  const tabs = [
    {
      value: "overview",
      label: "Overview",
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Vendor Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Store Name</p>
                  <p className="font-medium">{vendor.store_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium">{vendor.email || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium">{vendor.phone || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <p className="font-medium">{vendor.status}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ),
    },
    {
      value: "activity",
      label: "Activity",
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-500">No activity recorded yet.</p>
            </CardContent>
          </Card>
        </div>
      ),
    },
  ];

  const actions = {
    label: vendor.status === VendorStatus.PENDING ? "Approve Vendor" : "Suspend Vendor",
    onClick: () => {
      if (vendor.status === VendorStatus.PENDING) {
        setShowApproveDialog(true);
      } else {
        setShowSuspendDialog(true);
      }
    },
    variant: vendor.status === VendorStatus.PENDING ? "default" : "destructive" as const,
  };

  return (
    <>
      <DetailPage
        title={vendor.store_name || "Vendor Details"}
        description={`Manage vendor account: ${vendor.email}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Vendors", href: "/dashboard/vendors" },
          { label: vendor.store_name || "Vendor" },
        ]}
        summary={summary}
        tabs={tabs}
        actions={actions}
      />

      <ConfirmDialog
        open={showApproveDialog}
        onOpenChange={setShowApproveDialog}
        title="Approve Vendor"
        description={`Are you sure you want to approve ${vendor.store_name}? This will activate their account.`}
        confirmLabel="Approve"
        variant="default"
        onConfirm={handleApprove}
      />

      <ConfirmDialog
        open={showSuspendDialog}
        onOpenChange={setShowSuspendDialog}
        title="Suspend Vendor"
        description={`Are you sure you want to suspend ${vendor.store_name}? This will deactivate their account.`}
        confirmLabel="Suspend"
        variant="destructive"
        onConfirm={handleSuspend}
      />
    </>
  );
}

