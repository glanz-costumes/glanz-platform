"use client";

import * as React from "react";
import { Product } from "@/stores/use-products-store";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, CheckCircle2, Minus, Plus, Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface StockManagementModalProps {
    product: Product;
    onClose: () => void;
    onSave: (updates: { variantId?: string; stock: number }[]) => Promise<void>;
    updating?: boolean;
}

export function StockManagementModal({
    product,
    onClose,
    onSave,
    updating,
}: StockManagementModalProps) {
    const hasVariantInventory = (product.variants?.length ?? 0) > 0;

    const getInitialStocks = React.useCallback(() => {
        return (
            hasVariantInventory
                ? (product.variants?.reduce((acc, variant) => {
                      acc[variant.id] = variant.stock_quantity || 0;
                      return acc;
                  }, {} as Record<string, number>) || { base: product.total_stock || 0 })
                : { base: product.total_stock || 0 }
        );
    }, [product, hasVariantInventory]);

    // Local state to track changes for all variants
    const [stocks, setStocks] = React.useState<Record<string, number>>(getInitialStocks);

    React.useEffect(() => {
        setStocks(getInitialStocks());
    }, [getInitialStocks]);

    const handleUpdateStock = (id: string, value: number) => {
        setStocks(prev => ({
            ...prev,
            [id]: Math.max(0, value)
        }));
    };

    const handleSave = async () => {
        const updates = Object.entries(stocks).map(([id, stock]) => ({
            variantId: id === "base" ? undefined : id,
            stock
        }));
        await onSave(updates);
    };

    // Handle inventory tracking disabled case
    if (!product.track_inventory) {
        return (
            <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <div className="flex justify-center mb-4">
                            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                                <Package className="w-6 h-6 text-muted-foreground" />
                            </div>
                        </div>
                        <DialogTitle>Inventory Tracking Disabled</DialogTitle>
                        <DialogDescription className="text-center">{product.name}</DialogDescription>
                    </DialogHeader>
                    <div className="text-center space-y-2">
                        <p className="text-sm">
                            This product is set to &quot;Always Available&quot; because inventory tracking is disabled.
                        </p>
                        <p className="text-sm text-muted-foreground">
                            To manage stock, please enable &quot;Track Inventory&quot; in the product&apos;s edit page.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={onClose} className="w-full">
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    const hasVariants = hasVariantInventory;

    return (
        <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className={cn("sm:max-w-md", hasVariants && "max-h-[85vh] flex flex-col")}>
                <DialogHeader>
                    <DialogTitle>Manage Stock</DialogTitle>
                    <DialogDescription className="truncate">{product.name}</DialogDescription>
                </DialogHeader>

                <div className={cn("space-y-4 py-2", hasVariants && "overflow-y-auto pr-2")}>
                    {hasVariants ? (
                        <div className="space-y-3">
                            {product.variants!.map((variant, index) => {
                                const variantTitle =
                                    variant.name?.trim() ||
                                    [variant.color, variant.size].filter(Boolean).join(" / ") ||
                                    variant.sku ||
                                    `Variant ${index + 1}`;

                                return (
                                <div key={variant.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border bg-card">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-semibold truncate">
                                            {variantTitle}
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-muted-foreground flex gap-2">
                                            {variant.color && <span>Color: {variant.color}</span>}
                                            {variant.size && <span>Size: {variant.size}</span>}
                                            {variant.sku && <span>SKU: {variant.sku}</span>}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => handleUpdateStock(variant.id, (stocks[variant.id] || 0) - 1)}
                                            disabled={updating || (stocks[variant.id] || 0) <= 0}
                                        >
                                            <Minus className="w-3 h-3" />
                                        </Button>
                                        <Input
                                            type="number"
                                            className="w-16 h-8 text-center text-sm font-bold p-1"
                                            value={stocks[variant.id] ?? 0}
                                            onChange={(e) => handleUpdateStock(variant.id, parseInt(e.target.value) || 0)}
                                            disabled={updating}
                                        />
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => handleUpdateStock(variant.id, (stocks[variant.id] || 0) + 1)}
                                            disabled={updating}
                                        >
                                            <Plus className="w-3 h-3" />
                                        </Button>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="space-y-4 py-4">
                            <label className="text-sm font-medium block text-center">Base Stock Quantity</label>
                            <div className="flex items-center justify-center gap-4">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleUpdateStock("base", (stocks["base"] || 0) - 1)}
                                    disabled={updating || (stocks["base"] || 0) <= 0}
                                    className="h-12 w-12"
                                >
                                    <Minus className="w-5 h-5" />
                                </Button>
                                <Input
                                    type="number"
                                    value={stocks["base"] ?? 0}
                                    onChange={(e) => handleUpdateStock("base", parseInt(e.target.value) || 0)}
                                    className="w-24 text-center text-2xl font-bold h-12"
                                    disabled={updating}
                                />
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => handleUpdateStock("base", (stocks["base"] || 0) + 1)}
                                    disabled={updating}
                                    className="h-12 w-12"
                                >
                                    <Plus className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Low Stock Threshold Info */}
                    {product.low_stock_threshold && !hasVariants && (
                        <Alert className={cn(
                            "py-2",
                            (stocks["base"] || 0) <= product.low_stock_threshold ? "border-yellow-500 bg-yellow-50" : "bg-muted/30"
                        )}>
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription className="text-xs">
                                Low stock threshold is set to {product.low_stock_threshold}
                            </AlertDescription>
                        </Alert>
                    )}
                </div>

                <DialogFooter className="mt-4 gap-2 sm:gap-2 sm:justify-end">
                    <Button variant="outline" onClick={onClose} disabled={updating}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={updating} className="min-w-[100px]">
                        {updating ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                Saving...
                            </>
                        ) : (
                            "Update Stock"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

