"use client";

import Image from "next/image";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@glanz/ui";
import { Button } from "@/components/ui/button";
import { Ruler } from "lucide-react";

interface SizeChartDialogProps {
    sizeChartUrl?: string | null;
    sizeChartTable?: any[] | null;
    sizeChartColumns?: any[] | null;
    sizeChartGuidelines?: string | null;
}

export function SizeChartDialog({
    sizeChartUrl,
    sizeChartTable,
    sizeChartColumns,
    sizeChartGuidelines,
}: SizeChartDialogProps) {
    const hasSizeChart = (sizeChartTable && sizeChartTable.length > 0) || !!sizeChartUrl;

    if (!hasSizeChart) return null;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="text-xs font-medium text-primary hover:text-primary/80 border-primary/20 hover:border-primary/40"
                >
                    <Ruler className="w-3.5 h-3.5 mr-1.5" />
                    Size Guide
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black font-playfair-custom text-gray-900">
                        Size Chart
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 mt-4">
                    {/* Guidelines text if present */}
                    {sizeChartGuidelines && (
                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                {sizeChartGuidelines}
                            </p>
                        </div>
                    )}

                    {/* Table from structured data if available */}
                    {Array.isArray(sizeChartTable) && sizeChartTable.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-gray-200">
                            <table className="w-full text-sm border-collapse">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-bold text-gray-900 uppercase tracking-wider text-xs">
                                            Size
                                        </th>
                                        {(sizeChartColumns || []).map((col: any) => (
                                            <th
                                                key={col.key}
                                                className="px-4 py-3 text-left font-bold text-gray-900 uppercase tracking-wider text-xs"
                                            >
                                                {col.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {sizeChartTable.map((row: any, idx: number) => (
                                        <tr
                                            key={idx}
                                            className={idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}
                                        >
                                            <td className="px-4 py-3 font-semibold text-gray-900">
                                                {row.size}
                                            </td>
                                            {(sizeChartColumns || []).map((col: any) => (
                                                <td key={col.key} className="px-4 py-3 text-gray-700">
                                                    {row[col.key] ?? "-"}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Diagram image fallback / extra */}
                    {sizeChartUrl && (
                        <div className="relative w-full aspect-video overflow-hidden rounded-xl bg-gray-50 border border-gray-200">
                            <Image
                                src={sizeChartUrl}
                                alt="Size chart"
                                fill
                                className="object-contain p-4"
                            />
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
