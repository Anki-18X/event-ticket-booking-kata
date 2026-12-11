export function formatEventDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
