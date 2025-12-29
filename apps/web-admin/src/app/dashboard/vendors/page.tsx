/**
 * Vendors List Page - Pattern A: ListPage
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { ListPage, StatusBadge, Button } from "@glanz/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@glanz/ui";
import { createBrowserClient } from "@glanz/supabase-client";
import { Vendor, VendorStatus } from "@glanz/contracts";
import { useRouter } from "next/navigation";
import { MoreVertical, Eye, CheckCircle, XCircle } from "lucide-react";

export default function VendorsPage() {
  const router = useRouter();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function fetchVendors() {
      try {
        setIsLoading(true);
        const supabase = createBrowserClient();
        const { data, error: fetchError } = await supabase
          .from("vendors")
          .select("*")
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;
        setVendors(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load vendors");
      } finally {
        setIsLoading(false);
      }
    }

    fetchVendors();
  }, []);

  const filteredVendors = useMemo(() => {
    if (!searchQuery) return vendors;
    return vendors.filter(
      (vendor) =>
        vendor.store_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vendor.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [vendors, searchQuery]);

  const columns = [
    {
      key: "store_name",
      header: "Store Name",
      cell: (row: Vendor) => (
        <div>
          <div className="font-medium">{row.store_name || "N/A"}</div>
          <div className="text-sm text-gray-500">{row.email}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (row: Vendor) => {
        const statusMap: Record<VendorStatus, "pending" | "active" | "error"> = {
          [VendorStatus.PENDING]: "pending",
          [VendorStatus.ACTIVE]: "active",
          [VendorStatus.SUSPENDED]: "error",
          [VendorStatus.REJECTED]: "error",
          [VendorStatus.INACTIVE]: "error",
        };
        return (
          <StatusBadge
            status={statusMap[row.status] || "pending"}
            label={row.status}
          />
        );
      },
    },
    {
      key: "created_at",
      header: "Created",
      cell: (row: Vendor) =>
        new Date(row.created_at).toLocaleDateString(),
    },
  ];

  const rowActions = (vendor: Vendor) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/dashboard/vendors/${vendor.id}`)}>
          <Eye className="mr-2 h-4 w-4" />
          View Details
        </DropdownMenuItem>
        {vendor.status === VendorStatus.PENDING && (
          <DropdownMenuItem onClick={() => handleApprove(vendor.id)}>
            <CheckCircle className="mr-2 h-4 w-4" />
            Approve
          </DropdownMenuItem>
        )}
        {vendor.status === VendorStatus.ACTIVE && (
          <DropdownMenuItem onClick={() => handleSuspend(vendor.id)}>
            <XCircle className="mr-2 h-4 w-4" />
            Suspend
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const handleApprove = async (vendorId: string) => {
    // TODO: Implement approve logic
    console.log("Approve vendor:", vendorId);
  };

  const handleSuspend = async (vendorId: string) => {
    // TODO: Implement suspend logic
    console.log("Suspend vendor:", vendorId);
  };

  return (
    <ListPage
      title="Vendors"
      description="Manage vendor accounts and approvals"
      headerAction={{
        label: "Add Vendor",
        onClick: () => router.push("/dashboard/vendors/new"),
      }}
      search={{
        value: searchQuery,
        onChange: setSearchQuery,
        placeholder: "Search vendors...",
      }}
      columns={columns}
      data={filteredVendors}
      isLoading={isLoading}
      error={error || undefined}
      onRetry={() => window.location.reload()}
      rowActions={rowActions}
      onRowClick={(vendor) => router.push(`/dashboard/vendors/${vendor.id}`)}
      emptyMessage="No vendors found"
      emptyAction={{
        label: "Add First Vendor",
        onClick: () => router.push("/dashboard/vendors/new"),
      }}
    />
  );
}


