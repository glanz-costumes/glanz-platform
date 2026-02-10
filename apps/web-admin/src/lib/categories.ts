/**
 * Centralized category types and helpers for admin.
 * Single source of truth for category shape and tree/options building.
 */

export interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    banner_url: string | null;
    parent_id: string | null;
    event_type: string | null;
    is_active: boolean;
    created_at: string;
    updated_at?: string;
    is_deleted?: boolean;
}

export interface CategoryTreeNode extends Category {
    subcategories: CategoryTreeNode[];
}

export interface CategoryOption {
    value: string;
    label: string;
    indent: number;
}

/**
 * Build flat options for parent/reassign dropdowns.
 * @param categories - Flat list of all categories
 * @param excludeDescendantIds - Optional set of category IDs to exclude (e.g. current category + its descendants to avoid circular refs)
 */
export function buildCategoryOptions(
    categories: Category[],
    excludeDescendantIds?: Set<string>
): CategoryOption[] {
    const options: CategoryOption[] = [];
    const filtered = excludeDescendantIds
        ? categories.filter((c) => !excludeDescendantIds.has(c.id))
        : categories;

    const roots = filtered.filter((c) => !c.parent_id);
    const addOption = (cat: Category, indent: number) => {
        options.push({ value: cat.id, label: cat.name, indent });
        filtered.filter((c) => c.parent_id === cat.id).forEach((child) => addOption(child, indent + 1));
    };
    roots.forEach((root) => addOption(root, 0));
    return options;
}

/**
 * Build options including "Uncategorized" and "None" for reassign/parent dropdowns.
 */
export function buildCategoryOptionsWithUncategorized(
    categories: Category[],
    options: { uncategorizedLabel?: string; noneLabel?: string } = {}
): CategoryOption[] {
    const { uncategorizedLabel = "Uncategorized", noneLabel = "None (top-level category)" } = options;
    const withUncategorized: CategoryOption[] = [
        { value: "", label: uncategorizedLabel, indent: 0 },
    ];
    const roots = categories.filter((c) => !c.parent_id);
    const addOption = (cat: Category, indent: number) => {
        withUncategorized.push({ value: cat.id, label: cat.name, indent });
        categories.filter((c) => c.parent_id === cat.id).forEach((child) => addOption(child, indent + 1));
    };
    roots.forEach((root) => addOption(root, 0));
    return withUncategorized;
}

/**
 * Build tree structure from flat list (roots with subcategories).
 */
export function buildCategoryTree(categories: Category[]): CategoryTreeNode[] {
    const roots = categories.filter((c) => !c.parent_id);
    const byParent = new Map<string | null, Category[]>();
    categories.forEach((c) => {
        const key = c.parent_id;
        if (!byParent.has(key)) byParent.set(key, []);
        byParent.get(key)!.push(c);
    });

    const toNode = (cat: Category): CategoryTreeNode => ({
        ...cat,
        subcategories: (byParent.get(cat.id) || []).map(toNode),
    });

    return roots.map(toNode);
}

/**
 * Get descendant IDs for a category (for excluding from parent/reassign options).
 */
export function getDescendantIds(categoryId: string, categories: Category[]): string[] {
    const ids: string[] = [];
    const collect = (parentId: string) => {
        categories.filter((c) => c.parent_id === parentId).forEach((c) => {
            ids.push(c.id);
            collect(c.id);
        });
    };
    collect(categoryId);
    return ids;
}
