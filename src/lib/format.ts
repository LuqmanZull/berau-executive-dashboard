export const formatNumber = (value: number, digits = 0) => new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
}).format(value);

export const formatRupiah = (value: number) => `Rp ${formatNumber(value, 0)}`;

export const formatDateTime = (date: Date) => new Intl.DateTimeFormat('id-ID', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
}).format(date);

export const daysToDate = (days: number, from = new Date()) => {
  const target = new Date(from.getTime() + days * 86_400_000);
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(target);
};
