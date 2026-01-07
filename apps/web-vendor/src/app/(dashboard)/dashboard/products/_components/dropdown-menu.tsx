"use client";

import * as React from "react";
import { createPortal } from "react-dom";

interface DropdownMenuProps {
    trigger: React.ReactNode;
    children: React.ReactNode;
    align?: "left" | "right";
}

export function DropdownMenu({ trigger, children, align = "right" }: DropdownMenuProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [position, setPosition] = React.useState({ top: 0, left: 0 });
    const [menuPosition, setMenuPosition] = React.useState<"bottom" | "top">("bottom");
    const triggerRef = React.useRef<HTMLDivElement>(null);
    const menuRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node) &&
                triggerRef.current &&
                !triggerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            
            // Calculate position
            if (triggerRef.current) {
                const rect = triggerRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                const menuHeight = 200; // Approximate menu height
                
                // Determine if menu should appear above or below
                const shouldShowAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;
                setMenuPosition(shouldShowAbove ? "top" : "bottom");
                
                // Calculate left position
                const left = align === "right" 
                    ? rect.right 
                    : rect.left;
                
                // Calculate top position
                const top = shouldShowAbove
                    ? rect.top - menuHeight
                    : rect.bottom;
                
                setPosition({
                    top: shouldShowAbove ? rect.top - 4 : rect.bottom + 4,
                    left: align === "right" ? rect.right : left,
                });
            }
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen, align]);


    return (
        <>
            <div
                ref={triggerRef}
                onClick={() => setIsOpen(!isOpen)}
                className="cursor-pointer"
            >
                {trigger}
            </div>
            {isOpen &&
                typeof window !== "undefined" &&
                createPortal(
                    <div
                        ref={menuRef}
                        className="fixed z-[9999]"
                        style={{
                            top: `${position.top}px`,
                            left: align === "right" ? "auto" : `${position.left}px`,
                            right: align === "right" ? `${window.innerWidth - position.left}px` : "auto",
                            transform: align === "right" ? "translateX(-100%)" : "none",
                        }}
                    >
                        <div
                            className="w-48 rounded-md shadow-lg"
                            style={{
                                background: "var(--admin-bg-card)",
                                boxShadow: "var(--admin-shadow-lg)",
                                border: "1px solid var(--admin-border)",
                            }}
                        >
                            {children}
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}

interface DropdownMenuItemProps {
    children: React.ReactNode;
    onClick?: () => void;
    variant?: "default" | "destructive";
}

export function DropdownMenuItem({ children, onClick, variant = "default" }: DropdownMenuItemProps) {
    return (
        <button
            onClick={onClick}
            className="w-full text-left px-4 py-2 text-sm transition-colors"
            style={{
                color: variant === "destructive" ? "var(--admin-accent)" : "var(--admin-text)",
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.background =
                    variant === "destructive" ? "var(--admin-accent-light)" : "var(--admin-bg-hover)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
            }}
        >
            {children}
        </button>
    );
}

export function DropdownMenuSeparator() {
    return <div className="my-1" style={{ borderColor: "var(--admin-border)", borderTopWidth: "1px" }} />;
}

