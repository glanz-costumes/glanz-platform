/**
 * Size Chart Builder
 * Simple per-product table + guidelines editor with an optional preset.
 */

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SizeChartRow, SizeChartColumn } from "@/domain/products";

interface SizeChartBuilderProps {
  columns: SizeChartColumn[];
  onColumnsChange: (cols: SizeChartColumn[]) => void;
  rows: SizeChartRow[];
  onRowsChange: (rows: SizeChartRow[]) => void;
  guidelines: string;
  onGuidelinesChange: (value: string) => void;
}

interface SizeChartTemplate {
  id: string;
  label: string;
  columns: SizeChartColumn[];
  rows: SizeChartRow[];
  guidelines: string;
}

const TEMPLATES: SizeChartTemplate[] = [
  {
    id: "shirt",
    label: "Men shirt",
    columns: [
      { key: "chest", label: "Chest" },
      { key: "brand_size", label: "Brand size" },
      { key: "shoulder", label: "Shoulder" },
      { key: "length", label: "Length" },
    ],
    rows: [
      { size: "38", chest: 38.5, brand_size: 38, shoulder: 16.5, length: 29.5 },
      { size: "40", chest: 40.5, brand_size: 40, shoulder: 17.5, length: 30.5 },
      { size: "42", chest: 42.5, brand_size: 42, shoulder: 18.5, length: 31.0 },
    ],
    guidelines:
      "Use this chart to find your best fit for full sleeve shirts. Chest is measured around the fullest part, shoulder from tip to tip, and length from the highest shoulder point down to the hem.",
  },
  {
    id: "pants",
    label: "Men pants",
    columns: [
      { key: "waist", label: "Waist" },
      { key: "hip", label: "Hip" },
      { key: "inseam", label: "Inseam" },
      { key: "length", label: "Outseam length" },
    ],
    rows: [
      { size: "30", waist: 30, hip: 38, inseam: 30, length: 40 },
      { size: "32", waist: 32, hip: 40, inseam: 30, length: 40.5 },
      { size: "34", waist: 34, hip: 42, inseam: 31, length: 41 },
    ],
    guidelines:
      "Waist is measured around the natural waistline, hip around the widest part, inseam from crotch to ankle, and outseam length from waist to hem.",
  },
  {
    id: "kurta",
    label: "Kurta / dress",
    columns: [
      { key: "bust", label: "Bust" },
      { key: "waist", label: "Waist" },
      { key: "hip", label: "Hip" },
      { key: "length", label: "Length" },
    ],
    rows: [
      { size: "S", bust: 34, waist: 30, hip: 38, length: 44 },
      { size: "M", bust: 36, waist: 32, hip: 40, length: 45 },
      { size: "L", bust: 38, waist: 34, hip: 42, length: 46 },
    ],
    guidelines:
      "Bust is measured around the fullest part, waist at the narrowest part, hip at the widest part, and length from shoulder to hem.",
  },
  {
    id: "kids",
    label: "Kids costume",
    columns: [
      { key: "height", label: "Height (cm)" },
      { key: "chest", label: "Chest" },
      { key: "waist", label: "Waist" },
    ],
    rows: [
      { size: "3-4Y", height: 104, chest: 22, waist: 21 },
      { size: "5-6Y", height: 116, chest: 24, waist: 22 },
      { size: "7-8Y", height: 128, chest: 26, waist: 23 },
    ],
    guidelines:
      "Use child height as the main reference. Chest and waist are measured around the fullest part while the child is standing straight.",
  },
];

export function SizeChartBuilder({
  columns,
  onColumnsChange,
  rows,
  onRowsChange,
  guidelines,
  onGuidelinesChange,
}: SizeChartBuilderProps) {
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string | undefined>();
  const handleCellChange = (
    index: number,
    field: keyof SizeChartRow,
    value: string,
  ) => {
    const next = rows.slice();
    if (!next[index]) next[index] = {};
    next[index][field] = value;
    onRowsChange(next);
  };

  const handleAddRow = () => {
    onRowsChange([
      ...rows,
      { size: "" },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    const next = rows.slice();
    next.splice(index, 1);
    onRowsChange(next);
  };

  const applyTemplate = (templateId: string) => {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    onColumnsChange(template.columns);
    onRowsChange(template.rows);
    if (!guidelines.trim()) {
      onGuidelinesChange(template.guidelines);
    }
  };

  const handleAddColumn = () => {
    const key = `col_${Date.now().toString(36)}`;
    const label = `Column ${columns.length + 1}`;
    onColumnsChange([...columns, { key, label }]);
  };

  const handleColumnLabelChange = (key: string, label: string) => {
    onColumnsChange(
      columns.map((col) => (col.key === key ? { ...col, label } : col)),
    );
  };

  const handleRemoveColumn = (key: string) => {
    const nextColumns = columns.filter((col) => col.key !== key);
    const nextRows = rows.map((row) => {
      const copy = { ...row };
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete copy[key];
      return copy;
    });
    onColumnsChange(nextColumns);
    onRowsChange(nextRows);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Size chart table</h3>
        <div className="flex gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Template</span>
            <Select
              value={selectedTemplateId}
              onValueChange={(value) => {
                setSelectedTemplateId(value);
                applyTemplate(value);
              }}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue placeholder="Choose template" />
              </SelectTrigger>
              <SelectContent>
                {TEMPLATES.map((tpl) => (
                  <SelectItem key={tpl.id} value={tpl.id}>
                    {tpl.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddRow}
          >
            Add row
          </Button>
        </div>
      </div>

      {/* Column editor */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Columns are fully configurable per product. &quot;Size&quot; is always the first column.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Columns:</span>
          <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs bg-muted">
            Size
          </span>
          {columns.map((col) => (
            <div
              key={col.key}
              className="flex items-center gap-1 rounded-full border px-1.5 py-1 bg-background"
            >
              <Input
                value={col.label}
                onChange={(e) =>
                  handleColumnLabelChange(col.key, e.target.value)
                }
                className="h-7 w-28 border-none text-xs px-2"
              />
              <button
                type="button"
                onClick={() => handleRemoveColumn(col.key)}
                className="text-[11px] text-muted-foreground hover:text-destructive px-1"
              >
                ✕
              </button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={handleAddColumn}
          >
            + Column
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border" style={{ borderColor: "var(--admin-border)" }}>
        <table className="w-full text-sm border-collapse min-w-[520px]">
          <thead>
            <tr className="bg-muted/40">
              <th className="px-3 py-2 text-left font-medium">Size</th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="px-3 py-2 text-left font-medium"
                >
                  {col.label}
                </th>
              ))}
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  className="px-3 py-4 text-xs text-muted-foreground"
                  colSpan={6}
                >
                  No rows yet. Click &quot;Use shirt template&quot; or &quot;Add row&quot; to get
                  started.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={index}
                  className={index % 2 === 0 ? "bg-background" : "bg-muted/10"}
                >
                  <td className="px-3 py-1.5">
                    <Input
                      value={row.size ?? ""}
                      onChange={(e) =>
                        handleCellChange(index, "size", e.target.value)
                      }
                      placeholder="38"
                      className="h-8"
                    />
                  </td>
                  {columns.map((col) => (
                    <td key={col.key} className="px-3 py-1.5">
                      <Input
                        value={row[col.key] ?? ""}
                        onChange={(e) =>
                          handleCellChange(
                            index,
                            col.key as keyof SizeChartRow,
                            e.target.value,
                          )
                        }
                        placeholder={col.label}
                        className="h-8"
                      />
                    </td>
                  ))}
                  <td className="px-2 py-1.5 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-xs text-destructive"
                      onClick={() => handleRemoveRow(index)}
                    >
                      ✕
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">
          Measurement guidelines
        </label>
        <Textarea
          value={guidelines}
          onChange={(e) => onGuidelinesChange(e.target.value)}
          rows={4}
          placeholder="Describe how to measure chest, shoulder, length, etc. This text is shown under the table on the product page."
        />
      </div>
    </div>
  );
}

