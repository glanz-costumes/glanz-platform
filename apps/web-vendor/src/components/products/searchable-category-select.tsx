/**
 * Searchable Category Select Component
 * A dropdown with search functionality for selecting categories
 */

"use client";

import * as React from "react";

interface Category {
    id: string;
    name: string;
}

interface SearchableCategorySelectProps {
    categories: Category[];
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
    placeholder?: string;
}

export function SearchableCategorySelect({
    categories,
    value,
    onChange,
    required = false,
    placeholder = "Search categories..."
}: SearchableCategorySelectProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    const containerRef = React.useRef<HTMLDivElement>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);

    // Get selected category name
    const selectedCategory = categories.find(cat => cat.id === value);

    // Filter categories based on search
    const filteredCategories = React.useMemo(() => {
        if (!search.trim()) return categories;
        const searchLower = search.toLowerCase();
        return categories.filter(cat => 
            cat.name.toLowerCase().includes(searchLower)
        );
    }, [categories, search]);

    // Handle click outside to close
    React.useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearch("");
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Handle selection
    const handleSelect = (categoryId: string) => {
        onChange(categoryId);
        setIsOpen(false);
        setSearch("");
    };

    // Handle keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            setIsOpen(false);
            setSearch("");
        } else if (e.key === "Enter" && filteredCategories.length === 1) {
            handleSelect(filteredCategories[0].id);
        }
    };

    return (
        <div ref={containerRef} className="relative">
            {/* Trigger button / Selected display */}
            <button
                type="button"
                onClick={() => {
                    setIsOpen(!isOpen);
                    if (!isOpen) {
                        setTimeout(() => inputRef.current?.focus(), 10);
                    }
                }}
                className="pf-select w-full text-left flex items-center justify-between gap-2"
                style={{ cursor: "pointer" }}
            >
                <span style={{ color: selectedCategory ? "var(--admin-text)" : "var(--admin-text-subdued)" }}>
                    {selectedCategory?.name || "Select category"}
                </span>
                <svg 
                    className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                    style={{ color: "var(--admin-text-muted)" }}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Hidden input for form validation */}
            {required && (
                <input
                    type="text"
                    value={value}
                    required={required}
                    onChange={() => {}}
                    style={{ position: "absolute", opacity: 0, pointerEvents: "none", height: 0, width: 0 }}
                    tabIndex={-1}
                />
            )}

            {/* Dropdown */}
            {isOpen && (
                <div 
                    className="absolute z-50 w-full mt-1 bg-[var(--admin-bg-card)] border border-[var(--admin-border)] rounded-lg shadow-lg overflow-hidden"
                    style={{ maxHeight: "280px" }}
                >
                    {/* Search input */}
                    <div className="p-2 border-b border-[var(--admin-border-light)]">
                        <div className="relative">
                            <svg 
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4" 
                                fill="none" 
                                viewBox="0 0 24 24" 
                                stroke="currentColor"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                ref={inputRef}
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={placeholder}
                                className="w-full pl-8 pr-3 py-1.5 text-sm bg-transparent border-none outline-none"
                                style={{ color: "var(--admin-text)" }}
                            />
                        </div>
                    </div>

                    {/* Options list */}
                    <div className="overflow-y-auto" style={{ maxHeight: "220px" }}>
                        {filteredCategories.length === 0 ? (
                            <div className="px-3 py-4 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                No categories found
                            </div>
                        ) : (
                            filteredCategories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => handleSelect(cat.id)}
                                    className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--admin-bg-hover)] transition-colors flex items-center justify-between"
                                    style={{ color: "var(--admin-text)" }}
                                >
                                    <span>{cat.name}</span>
                                    {cat.id === value && (
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-secondary)" }}>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
