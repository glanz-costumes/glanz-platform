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
    stockValue: string;
    onStockValueChange: (value: string) => void;
    onClose: () => void;
    onIncrement?: () => void;
    onDecrement?: () => void;
    onSave?: () => void;
    updating?: boolean;
}

export function StockManagementModal({
    product,
    stockValue,
    onStockValueChange,
    onClose,
    onIncrement,
    onDecrement,
    onSave,
    updating,
}: StockManagementModalProps) {
    const currentStock = parseInt(stockValue) || 0;
    const showLowStock = product.low_stock_threshold && currentStock > 0 && currentStock <= product.low_stock_threshold;
    const isOutOfStock = currentStock === 0;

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

    return (
        <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Manage Stock</DialogTitle>
                    <DialogDescription>{product.name}</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div>
                        <label className="text-sm font-medium mb-4 block">Stock Quantity</label>
                        {/* Stock Input with +/- buttons */}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={onDecrement}
                                disabled={updating || currentStock <= 0}
                                className="h-12 w-12"
                                aria-label="Decrease stock"
                            >
                                <Minus className="w-5 h-5" />
                            </Button>

                            <Input
                                type="number"
                                value={stockValue}
                                onChange={(e) => onStockValueChange(e.target.value)}
                                min="0"
                                className={cn(
                                    "flex-1 text-center text-xl font-bold h-12",
                                    isOutOfStock && "border-destructive focus-visible:ring-destructive",
                                    showLowStock && "border-yellow-500 focus-visible:ring-yellow-500"
                                )}
                                placeholder="0"
                                disabled={updating}
                            />

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={onIncrement}
                                disabled={updating}
                                className="h-12 w-12"
                                aria-label="Increase stock"
                            >
                                <Plus className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>

                    {/* Status Indicator */}
                    {product.low_stock_threshold && (
                        <div>
                            {isOutOfStock ? (
                                <Alert variant="destructive">
                                    <AlertTriangle className="w-4 h-4" />
                                    <AlertDescription>Out of Stock</AlertDescription>
                                </Alert>
                            ) : showLowStock ? (
                                <Alert className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950">
                                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                                    <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                                        Low Stock Alert (Threshold: {product.low_stock_threshold})
                                    </AlertDescription>
                                </Alert>
                            ) : (
                                <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                                    <AlertDescription className="text-green-800 dark:text-green-200">
                                        In Stock
                                    </AlertDescription>
                                </Alert>
                            )}
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={updating}>
                        Cancel
                    </Button>
                    <Button onClick={onSave} disabled={updating}>
                        {updating ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                Saving...
                            </>
                        ) : (
                            "Save"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

