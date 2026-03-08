export const EVENT_TYPES = [
    { value: "school", label: "School" },
    { value: "wedding", label: "Wedding" },
    { value: "dance", label: "Dance" },
    { value: "theatre", label: "Theatre" },
    { value: "festival", label: "Festival" },
    { value: "film", label: "Film" },
    { value: "other", label: "Other" },
];

/** Event type values for API validation (categories) */
export const CATEGORY_EVENT_VALUES = EVENT_TYPES.map((e) => e.value);
