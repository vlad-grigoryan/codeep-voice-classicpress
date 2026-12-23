// Польские числа словами: количественные с падежом и родом, порядковые.
//
// Устроено как русское: форма числа зависит от соседних слов, и ошибка
// в ней слышна не хуже ошибки в слове.

/** Именительный, родительный (он же предложный), дательный, творительный. */
const CASES = ["nom", "gen", "dat", "ins"];
const ONE = { m: ["jeden", "jednego", "jednemu", "jednym"], f: ["jedna", "jednej", "jednej", "jedną"], n: ["jedno", "jednego", "jednemu", "jednym"] };
const SMALL = { 2: ["dwa", "dwóch", "dwóm", "dwoma"], 3: ["trzy", "trzech", "trzem", "trzema"], 4: ["cztery", "czterech", "czterem", "czterema"] };
/** С пяти косвенная форма одна: «pięciu». */
const FLAT = {
  0: ["zero", "zera"], 5: ["pięć", "pięciu"], 6: ["sześć", "sześciu"], 7: ["siedem", "siedmiu"], 8: ["osiem", "ośmiu"], 9: ["dziewięć", "dziewięciu"], 10: ["dziesięć", "dziesięciu"],
  11: ["jedenaście", "jedenastu"], 12: ["dwanaście", "dwunastu"], 13: ["trzynaście", "trzynastu"], 14: ["czternaście", "czternastu"], 15: ["piętnaście", "piętnastu"],
  16: ["szesnaście", "szesnastu"], 17: ["siedemnaście", "siedemnastu"], 18: ["osiemnaście", "osiemnastu"], 19: ["dziewiętnaście", "dziewiętnastu"],
  20: ["dwadzieścia", "dwudziestu"], 30: ["trzydzieści", "trzydziestu"], 40: ["czterdzieści", "czterdziestu"], 50: ["pięćdziesiąt", "pięćdziesięciu"], 60: ["sześćdziesiąt", "sześćdziesięciu"],
  70: ["siedemdziesiąt", "siedemdziesięciu"], 80: ["osiemdziesiąt", "osiemdziesięciu"], 90: ["dziewięćdziesiąt", "dziewięćdziesięciu"],
  100: ["sto", "stu"], 200: ["dwieście", "dwustu"], 300: ["trzysta", "trzystu"], 400: ["czterysta", "czterystu"], 500: ["pięćset", "pięciuset"], 600: ["sześćset", "sześciuset"],
  700: ["siedemset", "siedmiuset"], 800: ["osiemset", "ośmiuset"], 900: ["dziewięćset", "dziewięciuset"],
};
/** [один, два, пять, родительный единственного] */
const BIG = [
  [1e12, ["bilion", "biliony", "bilionów", "biliona"]], [1e9, ["miliard", "miliardy", "miliardów", "miliarda"]],
  [1e6, ["milion", "miliony", "milionów", "miliona"]], [1e3, ["tysiąc", "tysiące", "tysięcy", "tysiąca"]],
];
/** Больше этого числа читаем по цифре. */
const LIMIT = 1e15;

function atom(n, c, gender, alone) {
  if (n === 1) return alone ? ONE[gender][c] : "jeden";        // «dwadzieścia jeden» не меняется
  if (n === 2 && gender === "f" && (c === 0 || c === 3)) return c ? "dwiema" : "dwie";
  return SMALL[n]?.[c] ?? FLAT[n][c ? 1 : 0];
}

/** Форма слова после числа: 0 — один, 1 — два, 2 — пять. 21 — тоже «пять». */
export function pluralForm(n) {
  if (n === 1) return 0;
  const d = n % 10, t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? 1 : 2;
}

/** 21, "gen" → «dwudziestu jeden». */
export function cardinal(value, kase = "nom", gender = "m") {
  let n = Math.trunc(Math.abs(Number(value)));
  if (!Number.isFinite(n) || n >= LIMIT) return digits(value);
  const c = Math.max(0, CASES.indexOf(kase));
  const whole = n;
  if (!n) return FLAT[0][c ? 1 : 0];
  const out = [];
  for (const [size, [one, few, many, ofOne]] of BIG) {
    const k = Math.trunc(n / size);
    n %= size;
    if (!k) continue;
    if (k > 1) out.push(cardinal(k, kase));
    const form = pluralForm(k);
    out.push(form === 0 ? (c ? ofOne : one) : c === 0 && form === 1 ? few : many);
  }
  const h = n - (n % 100);
  if (h) out.push(atom(h, c));
  n %= 100;
  if (n >= 20) { out.push(atom(n - (n % 10), c)); n %= 10; }
  if (n) out.push(atom(n, c, gender, whole === 1));
  return out.join(" ");
}

export const digits = (s) => String(s).replace(/\D/g, "").split("").map((c) => cardinal(+c)).join(" ");

const ORD = {
  1: "pierwsz", 2: "drug", 3: "trzec", 4: "czwart", 5: "piąt", 6: "szóst", 7: "siódm", 8: "ósm", 9: "dziewiąt", 10: "dziesiąt", 11: "jedenast", 12: "dwunast", 13: "trzynast", 14: "czternast",
  15: "piętnast", 16: "szesnast", 17: "siedemnast", 18: "osiemnast", 19: "dziewiętnast", 20: "dwudziest", 30: "trzydziest", 40: "czterdziest", 50: "pięćdziesiąt", 60: "sześćdziesiąt",
  70: "siedemdziesiąt", 80: "osiemdziesiąt", 90: "dziewięćdziesiąt", 100: "setn", 200: "dwusetn", 300: "trzechsetn", 400: "czterechsetn", 500: "pięćsetn", 600: "sześćsetn", 700: "siedemsetn", 800: "osiemsetn", 900: "dziewięćsetn",
};
const HARD = { "m.nom": "y", "m.gen": "ego", "m.loc": "ym", "f.nom": "a", "f.gen": "ej", "f.acc": "ą", "n.nom": "e", "pl.nom": "e", "pl.gen": "ych" };
const SOFT = { "m.nom": "i", "m.gen": "iego", "m.loc": "im", "f.nom": "a", "f.gen": "iej", "f.acc": "ą", "n.nom": "ie", "pl.nom": "ie", "pl.gen": "ich" };

function ordAtom(n, form) {
  if (n === 3) return `trzec${{ ...SOFT, "f.nom": "ia", "f.acc": "ią" }[form]}`;
  return ORD[n] + (n === 2 ? SOFT : HARD)[form];
}

/** 2026, "m.loc" → «dwa tysiące dwudziestym szóstym». Меняются только десятки и единицы. */
export function ordinal(n, form = "m.nom") {
  if (n <= 0 || n >= 1e4) return cardinal(n);
  if (n % 1000 === 0) return `${n === 1000 ? "" : cardinal(n / 1000, "gen")}tysięczn`.replace("dwóch", "dwu").replace(/^(trzech|czterech)/, "$1") + HARD[form];
  const t = n % 100, last = t || n % 1000;
  const head = n - last ? [cardinal(n - last)] : [];
  if (!t || t < 20 || t % 10 === 0) return [...head, ordAtom(last, form)].join(" ");
  return [...head, ordAtom(t - (t % 10), form), ordAtom(t % 10, form)].join(" ");
}

/** Начало сложного слова: 24 → «dwudziestocztero» (dwudziestoczterogodzinny). */
export function prefix(n) {
  const P = { 1: "jedno", 2: "dwu", 3: "trzy", 4: "cztero", 100: "stu" };
  const one = (k) => P[k] ?? cardinal(k, "gen").replace(/iu$/, "io").replace(/stu$/, k < 100 ? "sto" : "stu");
  if (n > 20 && n < 100 && n % 10) return one(n - (n % 10)) + one(n % 10);
  return n <= 100 ? one(n) : cardinal(n, "gen").replace(/\s/g, "");
}
