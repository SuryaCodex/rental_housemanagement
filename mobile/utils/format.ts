/**
 * Formats integer paise safely as Indian Rupees (₹) for mobile display.
 */
export function formatINRFromPaise(paise: number, showDecimals = false): string {
  const rupees = paise / 100;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    }).format(rupees);
  } catch {
    return `₹${rupees.toFixed(showDecimals ? 2 : 0)}`;
  }
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return datePart;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}
