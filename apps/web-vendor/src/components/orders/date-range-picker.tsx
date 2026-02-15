"use client";

import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";

interface DateRangePickerProps {
    dateRange?: { from?: Date; to?: Date };
    onDateRangeChange?: (range: { from?: Date; to?: Date } | undefined) => void;
    placeholder?: string;
    disabled?: boolean;
    maxDate?: Date;
    minDate?: Date;
    className?: string;
}

export function DateRangePicker({
    dateRange,
    onDateRangeChange,
    placeholder = "Pick a date range",
    disabled = false,
    maxDate,
    minDate,
    className,
}: DateRangePickerProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [internalRange, setInternalRange] = React.useState<{ from?: Date; to?: Date } | undefined>(dateRange);

    // Sync internal range with prop when popover opens
    React.useEffect(() => {
        if (isOpen) {
            setInternalRange(dateRange);
        }
    }, [isOpen, dateRange]);

    const handleSelect = (range: DateRange | undefined) => {
        setInternalRange(range ? { from: range.from, to: range.to } : undefined);
        
        if (range) {
            // Only propagate to parent if both are selected or it's a new selection
            if (range.from && range.to) {
                onDateRangeChange?.({
                    from: range.from,
                    to: range.to,
                });
                // Close popover when both dates are selected
                setIsOpen(false);
            } else if (range.from && !range.to) {
                // If only 'from' is picked, we still propagate it so search updates
                // BUT we don't close the popover
                onDateRangeChange?.({
                    from: range.from,
                    to: undefined,
                });
            }
        } else {
            onDateRangeChange?.(undefined);
        }
    };

    const displayText = React.useMemo(() => {
        if (!dateRange?.from) {
            return placeholder;
        }
        if (dateRange.from && !dateRange.to) {
            return `${format(dateRange.from, "LLL dd, y")} - ...`;
        }
        if (dateRange.from && dateRange.to) {
            return `${format(dateRange.from, "LLL dd, y")} - ${format(dateRange.to, "LLL dd, y")}`;
        }
        return placeholder;
    }, [dateRange, placeholder]);

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={cn(
                        "w-full justify-start text-left font-normal",
                        !dateRange?.from && "text-muted-foreground",
                        className
                    )}
                    disabled={disabled}
                    style={{
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg)",
                        color: dateRange?.from ? "var(--admin-text)" : "var(--admin-text-muted)",
                    }}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {displayText}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="range"
                    selected={{
                        from: internalRange?.from,
                        to: internalRange?.to,
                    }}
                    onSelect={handleSelect}
                    disabled={disabled}
                    initialFocus
                    toDate={maxDate}
                    fromDate={minDate}
                    numberOfMonths={2}
                />
            </PopoverContent>
        </Popover>
    );
}
