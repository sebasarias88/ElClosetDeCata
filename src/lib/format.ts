export const money = (n: number) => "$ " + Math.round(n || 0).toLocaleString("es-CO");

export const shortMoney = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `$ ${(n / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1).replace(".", ",")} M`;
  if (a >= 1_000) return `$ ${Math.round(n / 1_000)} mil`;
  return money(n);
};

export const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

export const fmtDateShort = (t: number) => new Date(t).toLocaleDateString("es-CO", { day: "numeric", month: "short" });

export const fmtDateTime = (t: number) =>
  new Date(t).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export const DAY = 86_400_000;

export const startOfDay = (t = Date.now()) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const daysBetween = (a: number, b: number) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);

/** yyyy-mm-dd in local time (never toISOString, which is UTC). */
export const toInputDate = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const fromInputDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getTime();
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "producto";

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

/** Any Colombian phone format ("310 736 6102", "+57 310…", "57310…") → 57XXXXXXXXXX for wa.me */
export const toWaNumber = (phone: string) => {
  let d = onlyDigits(phone);
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (d.length === 10 && d.startsWith("3")) return "57" + d;
  return d;
};

export const waLink = (phone: string, text: string) => `https://wa.me/${toWaNumber(phone)}?text=${encodeURIComponent(text)}`;

export const prettyPhone = (phone: string) => {
  const d = toWaNumber(phone);
  return d.length === 12 ? `+${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : phone;
};

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

export const pct = (n: number) => `${Math.round(n)}%`;

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
