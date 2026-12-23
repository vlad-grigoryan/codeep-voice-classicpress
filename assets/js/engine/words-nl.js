// Голландские числа словами.

const ONES = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf",
  "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien"];
const TENS = ["", "", "twintig", "dertig", "veertig", "vijftig", "zestig", "zeventig", "tachtig", "negentig"];
const BIG = [[1e12, "biljoen"], [1e9, "miljard"], [1e6, "miljoen"]];
/** Больше этого числа читаем по цифре. */
const LIMIT = 1e15;

function below100(n) {
  if (n < 20) return ONES[n];
  const u = n % 10;
  // Две точки стоят там, где сошлись две «e»: tweeëntwintig
  return `${u ? `${ONES[u]}${u === 2 || u === 3 ? "ën" : "en"}` : ""}${TENS[Math.trunc(n / 10)]}`;
}
function below1000(n) {
  const h = Math.trunc(n / 100), rest = n % 100;
  return `${h ? `${h === 1 ? "" : ONES[h]}honderd` : ""}${rest ? below100(rest) : ""}`;
}

/** 2026 → «tweeduizend zesentwintig». Отдельная единица — «één», а не артикль «een». */
export function cardinal(value) {
  const n = Math.trunc(Math.abs(Number(value)));
  if (!Number.isFinite(n) || n >= LIMIT) return digits(value);
  if (n < 2) return n ? "één" : "nul";
  // 1100…1999 читают сотнями, и годы, и количества: «vijftienhonderd woorden»
  if (n >= 1100 && n < 2000) return `${below100(Math.trunc(n / 100))}honderd${n % 100 ? below100(n % 100) : ""}`;
  const out = [];
  let rest = n;
  for (const [size, word] of BIG) {
    const k = Math.trunc(rest / size);
    if (k) out.push(`${k === 1 ? "één" : below1000(k)} ${word}`);
    rest %= size;
  }
  const k = Math.trunc(rest / 1000), tail = rest % 1000;
  if (k) out.push(`${k === 1 ? "" : below1000(k)}duizend`);
  if (tail) out.push(below1000(tail));
  return out.join(" ");
}

const ORD = { 1: "eerste", 3: "derde", 8: "achtste" };
/** 3 → «derde», 21 → «eenentwintigste», 101 → «honderdeerste». */
export function ordinal(n) {
  const tail = n % 100;
  if (tail && tail < 20) {
    const head = n - tail;
    return (head ? cardinal(head) + (n > 1000 ? " " : "") : "") + (ORD[tail] ?? `${ONES[tail]}de`);
  }
  return `${cardinal(n)}ste`;
}

/** По цифре: «0800» → «nul acht nul nul». */
export const digits = (s) => String(s).replace(/\D/g, "").split("").map((c) => (c === "1" ? "één" : ONES[+c])).join(" ");

/** Дробь: две цифры читают числом, длиннее или с нулём впереди — по цифре. */
export function decimal(whole, fraction, dot) {
  const tail = fraction.length <= 2 && !fraction.startsWith("0") ? cardinal(fraction) : digits(fraction);
  return `${cardinal(whole)} ${dot ? "punt" : "komma"} ${tail}`;
}
