export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: amount % 100 ? 2 : 0,
  }).format(amount / 100);
export const day = (d: Date | string = new Date()) =>
  new Date(+new Date(d) + 19800000).toISOString().slice(0, 10);
export const dateTime = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 16);
export const date = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
export const time = (d: string) =>
  new Date(d).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
export const label = (s: string) =>
  s
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
export const paid = (b: { payments: { amount: number }[] }) =>
  b.payments.reduce((sum, p) => sum + p.amount, 0);
export const balance = (b: {
  grandTotal: number;
  payments: { amount: number }[];
}) => b.grandTotal - paid(b);
export const blocked =
  "Discharge cannot be completed until the outstanding balance is settled.";
export const transitions: Record<string, string[]> = {
  BOOKED: ["CONFIRMED", "CHECKED_IN", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["CANCELLED"],
};
export function paise(s: string) {
  const [whole, fraction = ""] = s.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
