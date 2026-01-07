export const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat("en-IN", {
        style: "decimal",
        maximumFractionDigits: 0,
    }).format(amount);
};
