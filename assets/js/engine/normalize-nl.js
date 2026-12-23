// Голландская нормализация: числа, даты, деньги, время, единицы и сокращения.
//
// Язык здесь простой: день месяца — обычное число («drie oktober»), меры
// после числа не меняются («vijf kilometer»), рода у числа нет. Порядок тот
// же, что в немецкой: сокращения, даты, время, деньги, единицы, числа.

import { cardinal, decimal, digits, ordinal } from "./words-nl.js?ver=0.8.0";
import { L, START, END, GROUPED, NUM, re, anyOf, parse, valueOf, roman, endDot, abbreviations, expand, open, close, letters } from "./normalize-shared.js?ver=0.8.0";

const MONTHS = "januari februari maart april mei juni juli augustus september oktober november december".split(" ");
const SHORT = { jan: 1, feb: 2, febr: 2, mrt: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, okt: 10, nov: 11, dec: 12 };

const W = {
  and: "en", plus: "plus", equals: "is gelijk aan", about: "ongeveer", dot: "punt", at: "apenstaartje", more: "groter dan", less: "kleiner dan",
  letters: letters("aa bee cee dee ee ef gee haa ie jee kaa el em en oo pee kuu er es tee uu vee wee iks ij zet"),
  spelled: ["URL", "USB", "CPU", "GPU", "AI", "EU", "API", "btw", "BTW", "AVG", "zzp", "mkb", "FAQ", "UI", "UX"],
};

/** [одна, много] */
const same = (w) => [w, w];
const UNITS = {
  "km/u": same("kilometer per uur"), "km/h": same("kilometer per uur"), "m/s": same("meter per seconde"), "km²": same("vierkante kilometer"), "m²": same("vierkante meter"), "m2": same("vierkante meter"), "m³": same("kubieke meter"),
  "km": same("kilometer"), "cm": same("centimeter"), "mm": same("millimeter"), "m": same("meter"),
  "kg": same("kilo"), "mg": same("milligram"), "g": same("gram"), "gr": same("gram"), "ml": same("milliliter"), "cl": same("centiliter"), "l": same("liter"), "L": same("liter"),
  "kB": same("kilobyte"), "KB": same("kilobyte"), "MB": same("megabyte"), "GB": same("gigabyte"), "TB": same("terabyte"),
  "Mbps": same("megabit per seconde"), "Mbit/s": same("megabit per seconde"), "Gbit/s": same("gigabit per seconde"),
  "Hz": same("hertz"), "kHz": same("kilohertz"), "MHz": same("megahertz"), "GHz": same("gigahertz"),
  "kWh": same("kilowattuur"), "kW": same("kilowatt"), "W": same("watt"), "V": same("volt"), "mAh": same("milliampère-uur"),
  "ms": ["milliseconde", "milliseconden"], "sec.": ["seconde", "seconden"], "sec": ["seconde", "seconden"], "s": ["seconde", "seconden"],
  "min.": ["minuut", "minuten"], "min": ["minuut", "minuten"], "u": same("uur"), "px": ["pixel", "pixels"],
  "°C": ["graad Celsius", "graden Celsius"], "° C": ["graad Celsius", "graden Celsius"], "°F": ["graad Fahrenheit", "graden Fahrenheit"], "°": ["graad", "graden"],
  "%": same("procent"), "‰": same("promille"),
};
const CURRENCY = { "€": same("euro"), "EUR": same("euro"), "euro": same("euro"), "US$": same("dollar"), "$": same("dollar"), "USD": same("dollar"), "dollar": same("dollar"), "£": same("pond"), "¥": same("yen") };
const SCALE = { "miljoen": "miljoen", "mln.": "miljoen", "mln": "miljoen", "mio": "miljoen", "M": "miljoen", "miljard": "miljard", "mld.": "miljard", "mld": "miljard" };

const ABBR = abbreviations([
  ["[Bb]ijv\\.", "!bijvoorbeeld"], ["[Bb]v\\.(?=\\s+\\p{Ll})", "!bijvoorbeeld"], ["d\\.~w\\.~z\\.", "!dat wil zeggen"], ["o\\.~a\\.", "!onder andere"], ["m\\.~a\\.~w\\.", "!met andere woorden"],
  ["t\\.~o\\.~v\\.", "!ten opzichte van"], ["i\\.~p\\.~v\\.", "!in plaats van"], ["m\\.~b\\.~t\\.", "!met betrekking tot"], ["i\\.~v\\.~m\\.", "!in verband met"], ["n\\.~a\\.~v\\.", "!naar aanleiding van"],
  ["m\\.~b\\.~v\\.", "!met behulp van"], ["t\\.~a\\.~v\\.", "!ten aanzien van"], ["e\\.~d\\.", "en dergelijke"], ["enz\\.", "enzovoort"], ["etc\\.", "etcetera"], ["t/m(?!\\p{L})", "tot en met"],
  ["a\\.~u\\.~b\\.|aub(?!\\p{L})", "alstublieft"], ["[Cc]a\\.", "!circa"], ["[Nn]rs\\.", "!nummers"], ["[Nn]r\\.", "!nummer"], ["blz\\.", "!bladzijde"], ["p\\.(?=\\s*\\d)", "!pagina"],
  ["[Dd]hr\\.", "!de heer"], ["[Mm]evr\\.", "!mevrouw"], ["[Mm]w\\.(?=\\s+\\p{Lu})", "!mevrouw"], ["[Dd]rs\\.", "!doctorandus"], ["[Dd]r\\.", "!dokter"], ["[Pp]rof\\.", "!professor"], ["[Ii]r\\.(?=\\s+\\p{Lu})", "!ingenieur"],
  ["incl\\.", "!inclusief"], ["excl\\.", "!exclusief"], ["max\\.", "!maximaal"], ["(?<!\\d\\s?)min\\.(?=\\s*\\d)", "!minimaal"], ["evt\\.", "!eventueel"], ["resp\\.", "!respectievelijk"], ["zgn\\.", "!zogenaamde"], ["zog\\.", "!zogenaamde"],
  ["v\\.~Chr\\.", "voor Christus"], ["n\\.~Chr\\.", "na Christus"], ["[Tt]el\\.", "!telefoon"], ["afb\\.(?=\\s*\\d)", "!afbeelding"], ["hfst\\.(?=\\s*\\d)", "!hoofdstuk"], ["art\\.(?=\\s*\\d)", "!artikel"], ["vs\\.?(?!\\p{L})", "!versus"], ["jl\\.", "jongstleden"],
]);

const unitRe = anyOf(Object.keys(UNITS)), curRe = anyOf(Object.keys(CURRENCY)), scaleRe = anyOf(Object.keys(SCALE));
const HOUR = "([01]?\\d|2[0-4])";

function say(raw) {
  const { whole, fraction, dot } = parse(raw);
  if (fraction) return decimal(whole, fraction, dot);
  return whole.length > 1 && whole.startsWith("0") ? digits(whole) : cardinal(whole);
}
const counted = (raw, [one, many]) => `${say(raw)} ${valueOf(parse(raw)) === 1 ? one : many}`;
const fullYear = (y) => (y.length === 2 ? Number(y) + (Number(y) < 70 ? 2000 : 1900) : Number(y));
const date = (d, mo, y) => `${cardinal(d)} ${MONTHS[mo - 1]}${y ? ` ${cardinal(y)}` : ""}`;
const valid = (d, mo) => +d >= 1 && +d <= 31 && +mo >= 1 && +mo <= 12;
const clock = (h, min) => `${cardinal(h)} uur${+min ? ` ${cardinal(min)}` : ""}`;

function money(raw, cur) {
  const p = parse(raw);
  if (p.fraction.length !== 2) return counted(raw, cur);
  const cents = +p.fraction;
  if (!+p.whole && cents) return `${cardinal(cents)} cent`;
  return `${counted(p.whole, cur)}${cents ? ` ${cardinal(cents)}` : ""}`;
}
const thousands = (raw) => String(Math.round(valueOf(parse(raw)) * 1000));

export function normalizeNl(text) {
  let s = expand(open(text, W), ABBR);

  // Века и порядковые: «XXIe eeuw», «21e», «1ste», «3de»
  s = s.replace(re(`(?<![${L}\\d])([XVI]+)(?:e|ste|de)${END}`), (x, n) => (roman(n) ? ordinal(roman(n)) : x));
  s = s.replace(re(`(?<![${L}\\d]|\\p{Lu}{2}\\s)([XVI]{2,})(?![${L}\\d]|\\s\\p{Lu}{2})`), (x, n) => (roman(n) ? cardinal(roman(n)) : x));
  s = s.replace(re(`${START}(\\d{1,4})(?:e|de|ste)${END}`), (x, n) => (+n ? ordinal(+n) : x));

  // Даты раньше телефонов: «03-10-2026» тоже начинается с нуля
  s = s.replace(/(?<![\d.,/-])(\d{4})-(\d{2})-(\d{2})(?![\d-])/g, (x, y, mo, d) => (valid(d, mo) ? date(+d, +mo, +y) : x));
  s = s.replace(/(?<![\d.,/-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/-]|[.,]\d)/g, (x, d, sep, mo, y) =>
    ((sep === "." && y.length === 2) || !valid(d, mo) ? x : date(+d, +mo, fullYear(y))));     // «7.4.12» — версия
  s = s.replace(/(?<![\d.,/-])(\d{2})([/-])(\d{2})(?![\d/-]|[.,]\d)/g, (x, d, sep, mo) => (/^0|\D0/.test(x) && valid(d, mo) ? date(+d, +mo) : x));
  s = s.replace(re(`${START}(\\d{1,2}\\s+)(${Object.keys(SHORT).sort((a, b) => b.length - a.length).join("|")})(?:\\.|${END})`), (x, d, mo) => d + MONTHS[SHORT[mo] - 1]);
  s = s.replace(/(jaren\s+)'(?=\d0(?!\d))/gi, "$1");

  // Телефоны по цифре
  const byDigit = (x) => (x.trim().startsWith("+") ? "plus " : "") + (x.match(/\d+/g) || []).map(digits).join(", ");
  s = s.replace(re(`(?<![${L}])((?:telefoon(?:nummer)?|mobiel|whatsapp|bel)\\s*:?\\s*)(\\+?\\d[\\d ()/-]{5,}\\d)`, "giu"), (x, lead, n) => lead + byDigit(n));
  s = s.replace(/(?<![\p{L}\d.,])\+\d{1,3}[ ()/-]{0,2}\d{1,4}(?:[ ()/-]{1,2}\d{2,8})+(?!\d)/gu, byDigit);
  s = s.replace(/(?<![\p{L}\d.,-])0\d{1,3}[ -]?\d{2,}(?:[ -]\d{2,})*(?![\d-])/gu, (x) => (x.replace(/\D/g, "").length === 10 ? byDigit(x) : x));

  s = s.replace(/(?<![\p{L}\d.,-])0[89]00[ -]?\d{4}(?![\d-])/gu, (x) => digits(x));

  // Время: «15:30 uur», «15.30 uur», «om 15.30», «9u30». «1:28:52» — длительность
  s = s.replace(/(?<![\d:.,])(\d{1,2}):([0-5]\d):([0-5]\d)(?![\d:])/g, (x, h, min, sec) => [counted(String(+h), UNITS.u), counted(String(+min), UNITS.min), counted(String(+sec), UNITS.s)].join(" "));
  s = s.replace(re(`(?<![${L}\\d:.,])${HOUR}[:.]([0-5]\\d)\\s?(?:uur|u)${END}`), (x, h, min) => clock(h, min));
  s = s.replace(re(`(?<![${L}\\d:.,])${HOUR}:([0-5]\\d)(?![\\d:])`), (x, h, min) => clock(h, min));
  s = s.replace(re(`(?<!${L})((?:om|vanaf|rond|tegen)\\s+)${HOUR}\\.([0-5]\\d)(?!\\d|[.,]\\d|\\s?(?:${curRe}|${unitRe}))`, "giu"), (x, lead, h, min) => lead + clock(h, min));
  s = s.replace(re(`(?<![${L}\\d:.,])${HOUR}u([0-5]\\d)${END}`), (x, h, min) => clock(h, min));
  s = s.replace(/(?<![\d:.,])(\d{1,3}):(\d{1,3})(?![\d:])/g, (x, a, b) => `${cardinal(a)} op ${cardinal(b)}`);

  s = s.replace(/(^|[\s("])[-−–](?=\d)/g, "$1min ").replace(/\s*±\s*/g, " plusminus ");
  s = s.replace(re(`(?<![${L}\\d.,/-])(${NUM})\\s?[-–—]\\s?(${NUM})(?![\\d-]|[.,/]\\d)`), "$1 tot $2");

  // Деньги: «€ 49,-», «€ 5 miljoen», «49,99 euro»
  s = s.replace(re(`(?<![${L}\\d])(${curRe})\\s?(${NUM})(?:,[-–—]+)?(?:\\s?(?:(${scaleRe})|([kK])${END}))?`), (x, c, n, scale, k) =>
    (/^\p{L}/u.test(c) && !/^[A-Z]{3}$/.test(c) ? x : scale ? `${say(n)} ${SCALE[scale]} ${CURRENCY[c][1]}` : money(k ? thousands(n) : n, CURRENCY[c])));
  s = s.replace(re(`${START}(${NUM})(?:,[-–—]+)?\\s?(?:(${scaleRe})|([kK]))?\\s?(${curRe})`), (x, n, scale, k, c) =>
    (scale ? `${say(n)} ${SCALE[scale]} ${CURRENCY[c][1]}` : money(k ? thousands(n) : n, CURRENCY[c])));
  s = s.replace(re(`${START}(${NUM})\\s?(M)(€|\\$|£)`), (x, n, m, c) => `${say(n)} miljoen ${CURRENCY[c][1]}`);
  s = s.replace(re(`${START}(${NUM})\\s?(${anyOf(Object.keys(SCALE).filter((k) => k !== "M"))})`), (x, n, scale, at, str) => `${say(n)} ${SCALE[scale]}${scale.endsWith(".") ? endDot(str, at + x.length) : ""}`);
  s = s.replace(re(`${START}(${NUM})[kK]${END}`), (x, n) => cardinal(thousands(n)));

  s = s.replace(re(`${START}(${NUM})\\s?(${unitRe})`), (x, n, u, at, str) => counted(n, UNITS[u]) + (u.endsWith(".") ? endDot(str, at + x.length) : ""));

  // Дроби, умножение, версии. Половина пишется слитно: «tweeënhalf»
  const HALF = { "½": "een half", "¼": "een kwart", "¾": "driekwart", "1/2": "een half", "1/4": "een kwart", "3/4": "driekwart", "1/3": "een derde", "2/3": "twee derde" };
  s = s.replace(re(`${START}(\\d+)\\s?½`), (x, n) => (n === "1" ? "anderhalf" : +n ? `${cardinal(n)}${/e$/.test(cardinal(n)) ? "ën" : "en"}half` : "een half"));
  s = s.replace(/(\d)\s?([¼¾])/g, "$1 en $2").replace(/[½¼¾]/g, (c) => HALF[c]);
  s = s.replace(/(?<![\d/.,])(1\/2|1\/4|3\/4|1\/3|2\/3)(?![\d/])/g, (x) => HALF[x]);
  s = s.replace(/(?<![\d/.,])24\/7(?![\d/])/g, "vierentwintig zeven").replace(/(?<![\d/.,])(\d{1,4})\/(\d{1,4})(?![\d/])/g, "$1 op $2");
  s = s.replace(/(\d+)\s*[×x]\s*(?=(\d+))/g, (x, a, b) => `${a} ${+a >= 100 && +b >= 100 ? "bij" : "keer"} `).replace(re(`(\\d)\\s?[×x]${END}`), "$1 keer");
  s = s.replace(re(`(?<![${L}\\d.,])\\d+(?:\\.\\d+){2,}(?!\\d)`), (x) =>
    (re(`^(?:${GROUPED})$`).test(x) ? say(x) : x.split(".").map((p) => (p.length > 1 && p.startsWith("0") ? digits(p) : cardinal(p))).join(" punt ")));

  s = s.replace(re(`(?<![${L}\\d.,])(${NUM})(?![\\d${L}])`), (x, n) => say(n));
  // Буквы вплотную к цифрам: «MP3», «H2O»
  s = s.replace(/(\p{L})(\d+)/gu, (x, c, n) => `${c} ${say(n)}`).replace(/(\d+)(\p{L})/gu, (x, n, c) => `${say(n)} ${c}`);
  return close(s.replace(/\d+/g, (x) => ` ${say(x)} `), W);
}
