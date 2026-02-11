"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Package, Plus } from "lucide-react";

interface ProductsEmptyProps {
    hasFilters: boolean;
    onClearFilters?: () => void;
}

export function ProductsEmpty({ hasFilters, onClearFilters }: ProductsEmptyProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
            <Package className="w-16 h-16 mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">
                {hasFilters ? "No products match your filters" : "No products yet"}
            </h3>
            <p className="text-sm mb-6 text-center max-w-sm text-muted-foreground">
                {hasFilters
                    ? "Try adjusting your search or filters to find what you're looking for."
                    : "Get started by adding your first product to your catalog."}
            </p>
            {hasFilters ? (
                onClearFilters && (
                    <Button variant="outline" onClick={onClearFilters}>
                        Clear filters
                    </Button>
                )
            ) : (
                <Button
                    asChild
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
                    style={{ background: "var(--admin-secondary)", color: "#fff" }}
                >
                    <Link href="/dashboard/products/new">
                        <Plus className="w-4 h-4" />
                        <span>Add product</span>
                    </Link>
                </Button>
            )}
        </div>
    );
}

