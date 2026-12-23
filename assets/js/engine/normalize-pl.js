// Польская нормализация: числа, даты, деньги, время, единицы и сокращения.
//
// Падеж и род выводим из того, что уже написано: из предлога слева
// («do 5 plików»), из окончания существительного справа («w 3 krokach»,
// «z 2 plikami»). Чего не знаем, то оставляем в именительном: звучит сухо,
// но понятно. Годы, дни месяца и часы по-польски порядковые.

import { cardinal, digits, ordinal, pluralForm, prefix } from "./words-pl.js?ver=0.8.0";
import { L, START, END, GROUPED, NUM, re, anyOf, parse, valueOf, roman, endDot, abbreviations, expand, open, close, letters } from "./normalize-shared.js?ver=0.8.0";

const MONTHS = "stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia".split(" ");
const MONTH_RE = `(?:${MONTHS.join("|")})`;
/** Любая форма названия месяца: после неё год всегда в родительном. */
const MONTH_ANY = `(?:${MONTH_RE.slice(3, -1)}|styczeń|luty|marzec|kwiecień|maj|czerwiec|lipiec|sierpień|wrzesień|październik|listopad|grudzień|styczniu|lutym|marcu|kwietniu|maju|czerwcu|lipcu|sierpniu|wrześniu|październiku|listopadzie|grudniu)`;
const YEAR = "(1[1-9]\\d\\d|20\\d\\d)";

const W = {
  and: "i", plus: "plus", equals: "równa się", about: "około", dot: "kropka", at: "małpa", more: "większe niż", less: "mniejsze niż",
  letters: letters("a be ce de e ef gie ha i jot ka el em en o pe ku er es te u fał wu iks igrek zet"),
  spelled: ["URL", "USB", "CPU", "GPU", "AI", "UE", "USA", "API", "FAQ", "UI", "UX"],
};

/** [один, два, пять, род, родительный единственного] */
const o = (one, few, many, ofOne, g = "m") => [one, few, many, g, ofOne];
const flat = (w, g = "n") => [w, w, w, g, w];
const masc = (w) => o(w, `${w}y`, `${w}ów`, `${w}a`);
const byte = (p) => masc(`${p}bajt`), gram = (p) => masc(`${p}gram`), watt = (p) => masc(`${p}wat`);
const metre = (p) => o(`${p}metr`, `${p}metry`, `${p}metrów`, `${p}metra`), litre = (p) => o(`${p}litr`, `${p}litry`, `${p}litrów`, `${p}litra`);
const hertz = (p) => o(`${p}herc`, `${p}herce`, `${p}herców`, `${p}herca`);
const tail = (u, t) => [`${u[0]} ${t}`, `${u[1]} ${t}`, `${u[2]} ${t}`, u[3], `${u[4]} ${t}`];
const adj = (u, one, few, many, ofOne) => [`${u[0]} ${one}`, `${u[1]} ${few}`, `${u[2]} ${many}`, u[3], `${u[4]} ${ofOne}`];
const SECOND = o("sekunda", "sekundy", "sekund", "sekundy", "f"), MINUTE = o("minuta", "minuty", "minut", "minuty", "f"), HOUR = o("godzina", "godziny", "godzin", "godziny", "f");
const DEGREE = o("stopień", "stopnie", "stopni", "stopnia");
const square = (u) => adj(u, "kwadratowy", "kwadratowe", "kwadratowych", "kwadratowego");
const UNITS = {
  "km/h": tail(metre("kilo"), "na godzinę"), "m/s": tail(metre(""), "na sekundę"), "km²": square(metre("kilo")), "m²": square(metre("")), "m2": square(metre("")), "m³": adj(metre(""), "sześcienny", "sześcienne", "sześciennych", "sześciennego"),
  "km": metre("kilo"), "cm": metre("centy"), "mm": metre("mili"), "m": metre(""), "kg": gram("kilo"), "mg": gram("mili"), "g": gram(""), "t": o("tona", "tony", "ton", "tony", "f"), "ml": litre("mili"), "l": litre(""), "L": litre(""),
  "kB": byte("kilo"), "KB": byte("kilo"), "MB": byte("mega"), "GB": byte("giga"), "TB": byte("tera"), "Mbps": tail(masc("megabit"), "na sekundę"), "Mb/s": tail(masc("megabit"), "na sekundę"), "Mbit/s": tail(masc("megabit"), "na sekundę"),
  "Hz": hertz(""), "kHz": hertz("kilo"), "MHz": hertz("mega"), "GHz": hertz("giga"), "W": watt(""), "kW": watt("kilo"), "kWh": o("kilowatogodzina", "kilowatogodziny", "kilowatogodzin", "kilowatogodziny", "f"), "V": masc("wolt"), "mAh": o("miliamperogodzina", "miliamperogodziny", "miliamperogodzin", "miliamperogodziny", "f"),
  "ms": o("milisekunda", "milisekundy", "milisekund", "milisekundy", "f"), "sek.": SECOND, "sek": SECOND, "s": SECOND, "min.": MINUTE, "min": MINUTE, "godz.": HOUR, "godz": HOUR, "h": HOUR,
  "szt.": o("sztuka", "sztuki", "sztuk", "sztuki", "f"), "os.": o("osoba", "osoby", "osób", "osoby", "f"), "px": o("piksel", "piksele", "pikseli", "piksela"), "pkt": o("punkt", "punkty", "punktów", "punktu"),
  "°C": tail(DEGREE, "Celsjusza"), "° C": tail(DEGREE, "Celsjusza"), "°F": tail(DEGREE, "Fahrenheita"), "°": DEGREE, "%": flat("procent", "m"), "‰": flat("promila", "m"),
};
const ZL = o("złoty", "złote", "złotych", "złotego"), EURO = flat("euro"), DOLLAR = o("dolar", "dolary", "dolarów", "dolara");
const CENT = o("cent", "centy", "centów", "centa"), GROSZ = o("grosz", "grosze", "groszy", "grosza");
const CURRENCY = { "zł": ZL, "PLN": ZL, "€": EURO, "EUR": EURO, "euro": EURO, "US$": DOLLAR, "$": DOLLAR, "USD": DOLLAR, "£": o("funt", "funty", "funtów", "funta"), "GBP": o("funt", "funty", "funtów", "funta"), "CHF": o("frank szwajcarski", "franki szwajcarskie", "franków szwajcarskich", "franka szwajcarskiego"), "¥": o("jen", "jeny", "jenów", "jena") };
UNITS.gr = GROSZ;
const THOUSAND = o("tysiąc", "tysiące", "tysięcy", "tysiąca"), MILLION = o("milion", "miliony", "milionów", "miliona"), MILLIARD = o("miliard", "miliardy", "miliardów", "miliarda");
const SCALE = { "tys.": THOUSAND, "tys": THOUSAND, "mln": MILLION, "mln.": MILLION, "mld": MILLIARD, "mld.": MILLIARD };

const ABBR = abbreviations([
  ["[Nn]p\\.", "!na przykład"], ["itd\\.", "i tak dalej"], ["itp\\.", "i tym podobne"], ["m\\.~in\\.", "!między innymi"], ["tj\\.", "!to jest"], ["tzn\\.", "!to znaczy"], ["tzw\\.", "!tak zwany"], ["[Oo]k\\.", "!około"],
  ["wg(?!\\p{L})", "według"], ["ul\\.", "!ulica"], ["al\\.(?=\\s+\\p{Lu})", "!aleja"], ["[Nn]r(?!\\p{L})", "!numer"], ["str\\.(?=\\s*\\d)", "!strona"], ["s\\.(?=\\s*\\d)", "!strona"], ["rozdz\\.(?=\\s*\\d)", "!rozdział"], ["rys\\.(?=\\s*\\d)", "!rysunek"], ["art\\.(?=\\s*\\d)", "!artykuł"], ["ust\\.(?=\\s*\\d)", "!ustęp"],
  ["[Pp]rof\\.", "!profesor"], ["[Dd]r(?!\\p{L})", "!doktor"], ["[Mm]gr(?!\\p{L})", "!magister"], ["[Ii]nż\\.", "!inżynier"], ["św\\.(?=\\s+\\p{Lu})", "!święty"], ["im\\.(?=\\s+\\p{Lu})", "!imienia"],
  ["p\\.~n\\.~e\\.", "przed naszą erą"], ["n\\.~e\\.", "naszej ery"], ["[Tt]el\\.", "!telefon"], ["[Zz]ob\\.", "!zobacz"], ["[Pp]or\\.", "!porównaj"], ["ds\\.", "!do spraw"], ["ws\\.", "!w sprawie"], ["ew\\.", "!ewentualnie"],
  ["maks\\.|max\\.", "!maksymalnie"], ["(?<!\\d\\s?)min\\.(?=\\s*\\d)", "!minimum"], ["pt\\.(?=\\s*\")", "!pod tytułem"], ["ub\\.~r\\.", "ubiegłego roku"], ["br\\.", "bieżącego roku"], ["vs\\.?(?!\\p{L})", "!kontra"], ["pow\\.(?=\\s*\\d)", "!powyżej"],
]);

const unitRe = anyOf(Object.keys(UNITS)), curRe = anyOf(Object.keys(CURRENCY)), scaleRe = anyOf(Object.keys(SCALE));

// Швы диапазона: по второму видно, что число справа тоже в родительном
const SEAM = "\u0003", SEAM_GEN = "\u0002";
const GENITIVE = re(`(?:(?<!${L})(?:do|od|z|ze|bez|około|koło|blisko|powyżej|poniżej|oprócz|prócz|dla|wśród|spośród|zamiast|w ciągu|w przeciągu|rzędu|więcej od|mniej od)\\s+|${SEAM_GEN})$`, "iu");
const isGenitive = (lead) => GENITIVE.test(lead);

/** Мужские личные: с ними число всегда в родительном, «pięciu użytkowników». */
const VIRILE = /^(?:użytkowników|klientów|czytelników|autorów|mężczyzn|uczniów|studentów|pracowników|ludzi|programistów|gości|odwiedzających|subskrybentów|obserwujących|graczy|lekarzy|nauczycieli|mieszkańców|zawodników|twórców|redaktorów|widzów|słuchaczy|uczestników|blogerów|chłopców|członków|ekspertów|specjalistów|kandydatów|właścicieli|partnerów|sprzedawców|dostawców|wydawców|administratorów|współpracowników|panów|braci|synów|kolegów|przyjaciół|żołnierzy|kierowców|turystów|pacjentów|rodziców|obywateli|Polaków)$/;
/** Женский род слышен только у двойки: «dwie strony». Мужские с тем же концом сюда не входят. */
const FEMININE = /^(?:stron[yi]|minuty|godziny|sekundy|osoby|książki|metody|kobiety|litery|noce|części|rzeczy|firmy|wtyczki|paczki|próbki|linie|kategorie|galerie|historie|sesje|\p{L}*[csz]je|\p{L}*ości|marki|usługi|ceny|grupy|kolumny|tabele|kopie|ścieżki|nazwy|zmiany|zasady|próby|drogi|szkoły|gry|rady|sprawy|zalety|wady|różnice|tablice|stacje|ikony|karty|kropki|platformy|bazy|zakładki|grafiki|listy|domeny|poprawki|nowości|córki|siostry|dziewczyny|łyżki|łyżeczki|szklanki|warstwy|pary|rundy|ręce|nogi|kawy|dekady|doby|lekcje|frazy|formy|klasy|role|sieci|odpowiedzi|wiadomości|płyty|piosenki|raty|tony|kwoty|krople)$/u;

/** Падеж и род голого числа по словам вокруг. */
function shape(n, lead, rest) {
  const [, a = "", b = ""] = /^\s+(\p{L}+)(?:\s+(\p{L}+))?/u.exec(rest) || [];
  const noun = /(?:ych|ich|ymi|imi|ym|im)$/.test(a) && b ? b : a;
  if (n === 1) {
    const gen = isGenitive(lead);
    if (/ę$/.test(a)) return ["ins", "f"];                                   // «przez 1 minutę» — «jedną»
    if (/(?<!\p{L})(?:w|na|po|przy)\s+$/iu.test(lead) && /[ue]$/.test(a)) return ["ins", "m"];   // «w 1 miejscu»
    if (gen) return ["gen", /[yi]$/.test(a) ? "f" : "m"];
    return ["nom", /a$/.test(a) ? "f" : /[oe]$/.test(a) ? "n" : "m"];
  }
  const g = FEMININE.test(a) || FEMININE.test(b) || /(?:cjami|sjami|zjami|stronami|minutami|godzinami|osobami|wtyczkami|książkami)$/.test(noun) ? "f" : "m";
  if (/ach$/.test(noun) && !/^dach$/.test(noun)) return ["gen", g];          // w pięciu krokach
  if (/(?:ami|[źć]mi)$/.test(noun)) return ["ins", g];
  if (/om$/.test(noun) && noun.length > 4) return ["dat", g];
  if (VIRILE.test(noun) || isGenitive(lead)) return ["gen", g];
  return ["nom", g];
}

/** Дробь словами. «2,5» — «dwa i pół», «1,5» — «półtora». */
function fraction(p, g, kase = "nom") {
  if (p.fraction === "5" && !p.dot) {
    if (!+p.whole) return "pół";
    if (+p.whole === 1) return g === "f" ? "półtorej" : "półtora";
    return `${cardinal(p.whole, kase, g)} i pół`;
  }
  const f = p.fraction;
  return `${cardinal(p.whole)} ${p.dot ? "kropka" : "przecinek"} ${f.length <= 2 && !f.startsWith("0") ? cardinal(f) : digits(f)}`;
}

/** Число и слово за ним, в родительном или именительном. */
function counted(raw, [one, few, many, g, ofOne], gen = false) {
  const p = parse(raw), kase = gen ? "gen" : "nom";
  if (p.fraction && +p.fraction) return `${fraction(p, g, kase)} ${ofOne}`;
  const n = Number(p.whole), form = pluralForm(n);
  return `${cardinal(n, kase, g)} ${form === 0 ? (gen ? ofOne : one) : gen || form === 2 ? many : few}`;
}

function money(raw, key, gen) {
  const cur = CURRENCY[key], p = parse(raw);
  if (p.fraction.length !== 2) return counted(raw, cur, gen);
  const cents = +p.fraction ? counted(String(+p.fraction), cur === ZL ? GROSZ : CENT, gen) : "";
  if (!+p.whole && cents) return cents;
  return `${counted(p.whole, cur, gen)}${cents ? ` ${cents}` : ""}`;
}

const fullYear = (y) => (y.length === 2 ? Number(y) + (Number(y) < 70 ? 2000 : 1900) : Number(y));
const valid = (d, mo) => +d >= 1 && +d <= 31 && +mo >= 1 && +mo <= 12;
const date = (d, mo, y) => `${ordinal(d, "m.gen")} ${MONTHS[mo - 1]}${y ? ` ${ordinal(y, "m.gen")} roku` : ""}`;

/** Род и падеж порядкового по слову после него: «3. edycja», «na 5. miejscu». */
function ordinalForm(noun, lead) {
  const inside = /(?<!\p{L})(?:w|we|na|po|przy|o)\s+$/iu.test(lead);
  if (/^(?:miejsca|dnia|piętra|miesiąca|tygodnia|etapu|rozdziału|roku|wieku)$/.test(noun) && !(inside && /u$/.test(noun))) return "m.gen";
  if (/a$/.test(noun)) return "f.nom";
  if (/[ęą]$/.test(noun)) return "f.acc";
  if (/[iy]$/.test(noun)) return "f.gen";
  if (/em$/.test(noun)) return "m.loc";
  if (/u$/.test(noun)) return inside ? "m.loc" : "m.gen";
  if (/[oe]$/.test(noun)) return inside && /[^cj]e$/.test(noun) ? "f.gen" : "n.nom";
  return "m.nom";
}

const HOURS = "([01]?\\d|2[0-4])";
/** Час — порядковое женского рода: «o piętnastej trzydzieści». */
function clock(h, min, lead) {
  const form = /(?<!\p{L})(?:o|od|do|po|około|koło|godzin(?:ie|y))\s+$/iu.test(lead) ? "f.gen" : /(?<!\p{L})(?:na|przed|między|godzin[ęą])\s+$/iu.test(lead) ? "f.acc" : "f.nom";
  return hour(h, min, form);
}
function hour(h, min, form) {
  const m = +min ? ` ${+min < 10 ? "zero " : ""}${cardinal(min)}` : +h ? "" : " zero zero";
  return (+h ? ordinal(+h, form) : "zero") + m;
}

export function normalizePl(text) {
  let s = expand(open(text, W), ABBR);
  const before = (str, at) => str.slice(Math.max(0, at - 40), at);

  // Века и римские цифры: «w XXI wieku», «II wojna światowa», «Jan Paweł II»
  s = s.replace(re(`(?<![${L}\\d])([XVI]+)\\s*(wiek${L}*|w\\.)`), (x, n, w, at, str) => {
    if (!roman(n)) return x;
    const inside = /(?<!\p{L})(?:w|we|po)\s+$/iu.test(before(str, at));
    const form = w === "wiek" ? "m.nom" : inside || w === "wiekiem" ? "m.loc" : "m.gen";
    return `${ordinal(roman(n), form)} ${w === "w." ? `wieku${endDot(str, at + x.length)}` : w}`;
  });
  s = s.replace(re(`(?<![${L}\\d]|\\p{Lu}{2}\\s)([XVI]{2,})(?![${L}\\d]|\\s\\p{Lu}{2})(?=(?:\\s+(\\p{Ll}{3,}))?)`), (x, n, noun, at, str) =>
    (roman(n) ? ordinal(roman(n), noun ? ordinalForm(noun, before(str, at)) : "m.nom") : x));

  // Даты: 2026-10-03, 03.10.2026 r., «3 października 2026»
  s = s.replace(/(?<![\d.,/-])(\d{4})-(\d{2})-(\d{2})(?![\d-])(?:\s*(?:r\.|roku)(?!\p{L}))?/gu, (x, y, mo, d, at, str) => (valid(d, mo) ? date(+d, +mo, +y) + (x.endsWith(".") ? endDot(str, at + x.length) : "") : x));
  s = s.replace(/(?<![\d.,/-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/-]|[.,]\d)(?:\s*(?:r\.|roku)(?!\p{L}))?/gu, (x, d, sep, mo, y, at, str) =>
    ((sep !== "/" && y.length === 2) || !valid(d, mo) ? x : date(+d, +mo, fullYear(y)) + (x.endsWith(".") ? endDot(str, at + x.length) : "")));
  s = s.replace(/(?<![\d.,/])(\d{2})([./])(\d{2})(?![\d/]|[.,]\d)(?!\s?(?:%|zł|€|\$))/g, (x, d, sep, mo) => (/^0/.test(x) && valid(d, mo) ? date(+d, +mo) : x));
  s = s.replace(re(`${START}(\\d{1,2})\\s?[-–—]\\s?(\\d{1,2})(\\s+${MONTH_RE}${END})`), (x, a, b, mo) => `${ordinal(+a, "m.gen")} do ${ordinal(+b, "m.gen")}${mo}`);
  s = s.replace(re(`${START}(\\d{1,2})\\.?(\\s+${MONTH_RE}${END})`, "giu"), (x, d, mo) => (+d >= 1 && +d <= 31 ? ordinal(+d, "m.gen") + mo : x));

  // Годы. «r.» раскрываем вместе с годом: сам по себе он слишком короткий
  const YEAR_WORD = `(?:\\s*(r\\.)|\\s+(roku)${END})`;
  const yearWord = (r, x, at, str) => ` roku${r ? endDot(str, at + x.length) : ""}`;
  s = s.replace(re(`(?<!${L})(${MONTH_ANY}\\s+)${YEAR}(?!\\d|[.,]\\d)${YEAR_WORD}?`, "giu"), (x, mo, y, r, w, at, str) => `${mo}${ordinal(+y, "m.gen")}${r || w ? yearWord(r, x, at, str) : ""}`);
  s = s.replace(re(`${START}${YEAR}${YEAR_WORD}`), (x, y, r, w, at, str) => {
    const lead = before(str, at);
    return ordinal(+y, /(?<!\p{L})(?:w|we|po)\s+$/iu.test(lead) ? "m.loc" : "m.gen") + yearWord(r, x, at, str);
  });
  s = s.replace(re(`(?<!${L})(w\\s+)?(roku|rok|rokiem)\\s+${YEAR}(?!\\d|[.,]\\d)`, "giu"), (x, w = "", word, y) =>
    `${w}${word} ${ordinal(+y, /^rok$/i.test(word) ? "m.nom" : w || /em$/i.test(word) ? "m.loc" : "m.gen")}`);
  s = s.replace(re(`${START}${YEAR}(\\s+(rok|rokiem)${END})`), (x, y, t, word) => ordinal(+y, word === "rok" ? "m.nom" : "m.loc") + t);
  s = s.replace(re(`(?<!${L})((w|od|do|z|przed|po)\\s+)(19\\d\\d|20[0-4]\\d)(?=\\s*(?:[,;:!?)]|\\.(?!\\d)|$)|\\s+(?:i|oraz|do|a)\\s)`, "giu"), (x, lead, p, y) =>
    (/000$/.test(y) ? x : lead + ordinal(+y, /^(?:od|do|z)$/i.test(p) ? "m.gen" : "m.loc")));
  s = s.replace(/(?<![\d.,])(1[1-9]\d\d|20\d\d)\s?[-–—]\s?(1[1-9]\d\d|20\d\d)(?![\d-]|[.,]\d)/g, (x, a, b) => `${cardinal(a)} do ${cardinal(b)}`);
  s = s.replace(re(`(?<!${L})(lata|latach|lat)\\s+'?([2-9]0)(?:\\.|-(?:te|tych)${END})`, "giu"), (x, w, n, at, str) =>
    `${w} ${ordinal(+n, /^lata$/i.test(w) ? "pl.nom" : "pl.gen")}${x.endsWith(".") ? endDot(str, at + x.length) : ""}`);

  // Телефоны по цифре
  const byDigit = (x) => (x.trim().startsWith("+") ? "plus " : "") + (x.match(/\d+/g) || []).map(digits).join(", ");
  s = s.replace(re(`(?<![${L}])((?:telefon(?:u|em)?|komórka|whatsapp|zadzwoń)(?:\\s+(?:pod|na))?\\s*:?\\s*)(\\+?\\d[\\d ()/-]{5,}\\d)`, "giu"), (x, lead, n) => lead + byDigit(n));
  s = s.replace(/(?<![\p{L}\d.,])\+\d{1,3}[ ()/-]{0,2}\d{1,4}(?:[ ()/-]{1,2}\d{2,4})+(?!\d)/gu, byDigit);

  // Время. «godz.» склоняем по предлогу: «o godzinie», «od godziny»
  s = s.replace(re(`(?<!${L})(?:(o|w|od|do|po|około|przed)\\s+)?godz\\.?(?=\\s*\\d)`, "giu"), (x, p = "") =>
    (p ? `${p} ` : "") + (/^o$/i.test(p) ? "godzinie" : /^w$/i.test(p) ? "godzinach" : /^przed$/i.test(p) ? "godziną" : p ? "godziny" : /^\d/.test(x) ? x : "godzina"));
  s = s.replace(re(`(?<!${L})((?:godzin${L}+|o)\\s+)${HOURS}\\.([0-5]\\d)(?!\\d|[.,]\\d|\\s?(?:${curRe}|${unitRe}))`, "giu"), "$1$2:$3");
  s = s.replace(/(?<![\d:.,])(\d{1,2}):([0-5]\d):([0-5]\d)(?![\d:])/g, (x, h, min, sec) => [counted(String(+h), HOUR), counted(String(+min), MINUTE), counted(String(+sec), SECOND)].join(" "));
  s = s.replace(re(`(?<![${L}\\d:.,])${HOURS}:([0-5]\\d)\\s?[-–—]\\s?${HOURS}:([0-5]\\d)(?![\\d:])`), (x, h1, m1, h2, m2, at, str) =>
    `${/(?<!\p{L})od\s+$/iu.test(before(str, at)) ? "" : "od "}${hour(h1, m1, "f.gen")} do ${hour(h2, m2, "f.gen")}`);
  s = s.replace(re(`(?<![${L}\\d:.,])${HOURS}:([0-5]\\d)(?![\\d:])`), (x, h, min, at, str) => clock(h, min, before(str, at)));
  s = s.replace(re(`(?<!${L})((?:godzina|(?:o|od|do|po|około|przed|na)\\s+godzin(?:ie|y|ę|ą))\\s+)${HOURS}(?![\\d:]|[.,]\\d|\\s*(?:min|sek))`, "giu"), (x, lead, h) => lead + clock(h, 0, lead));
  s = s.replace(/(?<![\d:.,])(\d{1,3}):(\d{1,3})(?![\d:])/g, (x, a, b) => `${cardinal(a)} do ${cardinal(b, "gen")}`);

  // Порядковые: «5-ty», «3-cia», «3. edycja», «na 5. miejscu»
  const SUFFIX = { y: "m.nom", i: "m.nom", a: "f.nom", e: "n.nom", ego: "m.gen", ej: "f.gen", ym: "m.loc", im: "m.loc", "ą": "f.acc" };
  s = s.replace(re(`${START}(\\d{1,4})-(?:t|sz|g|c|m)i?(ego|ej|ym|im|y|i|a|e|ą)${END}`), (x, n, e) => ordinal(+n, SUFFIX[e]));
  s = s.replace(re(`${START}(\\d{1,3})\\.(?=\\s+(\\p{Ll}{3,}))`), (x, n, noun, at, str) => ordinal(+n, ordinalForm(noun, before(str, at))));
  // «24-godzinny», «10-lecie»
  s = s.replace(re(`${START}(\\d{1,3})-(?=\\p{Ll}{3,})`), (x, n) => (+n ? prefix(+n) : x));

  s = s.replace(/(^|[\s("])[-−–](?=\d)/g, "$1minus ").replace(/\s*±\s*/g, " plus minus ");

  // Умножение раньше диапазонов и единиц: «10 x 15 cm» — размер, «3x» — кратность
  s = s.replace(re(`(\\d+)\\s*[×x]\\s*(?=(\\d+)(\\s?(?:${unitRe}))?)`), (x, a, b, u) => `${a} ${u || (+a >= 100 && +b >= 100) ? "na" : "razy"} `).replace(re(`(\\d)\\s?[×x]${END}`), "$1 razy");

  // Диапазон. Предлог не вставляем: «pięć-dziesięć minut»
  s = s.replace(re(`(?<![${L}\\d.,/-])(${NUM})\\s?[-–—]\\s?(${NUM})(?![\\d-]|[.,/]\\d)`), (x, a, b, at, str) => {
    const lead = before(str, at), rest = str.slice(at + x.length);
    const symbol = re(`^\\s?(${curRe}|${scaleRe}|${unitRe})`, "u").exec(rest)?.[1];
    const word = CURRENCY[symbol] ?? SCALE[symbol] ?? UNITS[symbol];
    const p = parse(a);
    const [kase, g] = word ? [isGenitive(lead) ? "gen" : "nom", word[3]] : shape(5, lead, rest);
    return `${p.fraction ? fraction(p, g, kase) : cardinal(p.whole, kase, g)}${kase === "gen" ? SEAM_GEN : SEAM}${b}`;
  });

  // Деньги и крупные числа. Родительный — по предлогу слева
  const gen = (str, at) => isGenitive(before(str, at));
  const big = (n, scale, c, g) => `${counted(n, SCALE[scale], g)}${c ? ` ${CURRENCY[c][2]}` : ""}`;
  s = s.replace(re(`(?<![${L}\\d])(US\\$|\\$|€|£|¥)\\s?(${NUM})(?:\\s?(${scaleRe}))?`), (x, c, n, scale, at, str) => (scale ? big(n, scale, c, gen(str, at)) : money(n, c, gen(str, at))));
  s = s.replace(re(`${START}(${NUM})\\s?(${scaleRe})(?:\\s?(${curRe}))?`), (x, n, scale, c, at, str) => big(n, scale, c, gen(str, at)) + (!c && scale.endsWith(".") ? endDot(str, at + x.length) : ""));
  s = s.replace(re(`${START}(${NUM})\\s?(${curRe})`), (x, n, c, at, str) => money(n, c, gen(str, at)));
  s = s.replace(re(`${START}(${NUM})[kK]${END}`), (x, n) => cardinal(Math.round(valueOf(parse(n)) * 1000)));

  // Единицы. «w 90% przypadków» — предложный, он звучит как родительный
  s = s.replace(re(`${START}(${NUM})\\s?(${unitRe})`), (x, n, u, at, str) => {
    const lead = before(str, at);
    return counted(n, UNITS[u], isGenitive(lead) || (u === "%" && /(?<!\p{L})w\s+$/iu.test(lead))) + (u.endsWith(".") ? endDot(str, at + x.length) : "");
  });

  // Дроби и версии
  const HALF = { "½": "pół", "¼": "jedna czwarta", "¾": "trzy czwarte", "1/2": "jedna druga", "1/4": "jedna czwarta", "3/4": "trzy czwarte", "1/3": "jedna trzecia", "2/3": "dwie trzecie" };
  s = s.replace(/(\d)\s?([½¼¾])/g, "$1 i $2").replace(/[½¼¾]/g, (c) => HALF[c]);
  s = s.replace(/(?<![\d/.,])(1\/2|1\/4|3\/4|1\/3|2\/3)(?![\d/])/g, (x) => HALF[x]);
  s = s.replace(/(?<![\d/.,])(\d{1,4})\/(\d{1,4})(?![\d/])/g, "$1 na $2");
  const plain = (raw, kase, g) => {
    const p = parse(raw);
    if (p.fraction) return fraction(p, g, kase);
    return p.whole.length > 1 && p.whole.startsWith("0") ? digits(p.whole) : cardinal(p.whole, kase, g);
  };
  s = s.replace(re(`(?<![${L}\\d.,])\\d+(?:\\.\\d+){2,}(?!\\d)`), (x) =>
    (re(`^(?:${GROUPED})$`).test(x) ? plain(x) : x.split(".").map((p) => plain(p)).join(" kropka ")));

  s = s.replace(re(`(?<![${L}\\d.,])(${NUM})(?![\\d${L}])`), (x, n, at, str) => plain(n, ...shape(valueOf(parse(n)), before(str, at), str.slice(at + x.length))));
  // Буквы вплотную к цифрам: «MP3», «H2O»
  s = s.replace(/(\p{L})(\d+)/gu, (x, c, n) => `${c} ${plain(n)}`).replace(/(\d+)(\p{L})/gu, (x, n, c) => `${plain(n)} ${c}`);
  s = s.replace(/\d+/g, (x) => ` ${plain(x)} `).replace(/[\u0002\u0003]/g, "-");
  return close(s, W);
}
