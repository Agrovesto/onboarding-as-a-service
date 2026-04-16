/** Shared formatters for organization farmer detail tabs (sales, financing, etc.). */
export const nairaFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});
