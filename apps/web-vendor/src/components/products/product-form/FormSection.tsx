/**
 * Product form section - clean card with optional title and description
 */

"use client";

import * as React from "react";

interface FormSectionProps {
    title?: string;
    description?: string;
    children: React.ReactNode;
    /** Extra content in header (e.g. toggle) */
    headerAction?: React.ReactNode;
}

export function FormSection({ title, description, headerAction, children }: FormSectionProps) {
    return (
        <section className="pf-section">
            {(title || headerAction) && (
                <div className="pf-section-header">
                    <div className="flex items-center justify-between gap-3">
                        {title && <h2 className="pf-section-title">{title}</h2>}
                        {headerAction}
                    </div>
                    {description && <p className="pf-section-desc">{description}</p>}
                </div>
            )}
            <div className="pf-section-body">{children}</div>
        </section>
    );
}
