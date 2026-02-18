/**
 * Format amount to Indian Rupees (INR) with proper Indian number formatting
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string (e.g., "₹1,25,000")
 */
export function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}
