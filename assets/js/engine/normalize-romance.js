// Испанская, французская, итальянская и португальская нормализация:
// числа, даты, деньги, время, единицы и сокращения словами.
//
// Правила одни на четыре языка, различаются таблицы. Порядок не случаен
// и повторяет немецкий: сокращения раньше всего, потом даты, время, деньги,
// единицы, и только в конце голые числа.
//
// Род существительного угадываем по окончанию, и только там, где он слышен:
// «doscientas páginas», «vinte e uma pessoas». Не узнали — мужской.

import { cardinal, decimal, digits, ordinal, roman } from "./words-romance.js?ver=0.8.0";

const L = "\\p{L}";
const START = `(?<![${L}\\d.,])`;
const re = (src, flags = "gu") => new RegExp(src, flags);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const anyOf = (list) => [...list].sort((a, b) => b.length - a.length)
  .map((u) => esc(u) + (/\p{L}$/u.test(u) ? `(?![${L}\\d])` : "")).join("|");

/** [единственное, множественное, род] */
const m = (one, many) => [one, many ?? one, "m"];
const f = (one, many) => [one, many ?? one, "f"];

/**
 * Имена единиц. Приставка и корень пишутся слитно во всех четырёх языках,
 * поэтому таблица собирается, а не переписывается четыре раза.
 */
function units(w) {
  const { kilo, mega, giga, tera, mili, centi, per, square, cubic, s } = w;
  const p = (pre, [one, many, g]) => [pre + one, pre + many, g];
  const plus = ([one, many, g], tail, tails = tail) => [`${one} ${tail}`, `${many} ${tails}`, g];
  return {
    "km/h": plus(w.kilometre, `${per} ${w.hour[0]}`), "m/s": plus(w.metre, `${per} ${w.second[0]}`),
    "km²": plus(w.kilometre, square, square + s), "m²": plus(w.metre, square, square + s), "m³": plus(w.metre, cubic, cubic + s),
    "km": w.kilometre, "cm": w.centimetre, "mm": w.millimetre, "m": w.metre,
    "kg": w.kilogram, "mg": p(mili, w.gram), "g": w.gram, "t": w.ton, "ml": p(mili, w.litre), "mL": p(mili, w.litre), "l": w.litre, "L": w.litre,
    "kB": p(kilo, w.byte), "KB": p(kilo, w.byte), "MB": p(mega, w.byte), "GB": p(giga, w.byte), "TB": p(tera, w.byte),
    "Ko": p(kilo, w.byte), "Mo": p(mega, w.byte), "Go": p(giga, w.byte), "To": p(tera, w.byte),
    "Mbps": plus(p(mega, w.bit), `${per} ${w.second[0]}`), "Mbit/s": plus(p(mega, w.bit), `${per} ${w.second[0]}`), "Gbps": plus(p(giga, w.bit), `${per} ${w.second[0]}`),
    "Hz": w.hertz, "kHz": p(kilo, w.hertz), "MHz": p(mega, w.hertz), "GHz": p(giga, w.hertz),
    "W": w.watt, "kW": p(kilo, w.watt), "kWh": w.kwh, "V": w.volt, "mAh": w.mah,
    "ms": p(mili, w.second), "s": w.second, "min": w.minute, "min.": w.minute, "h": w.hour, "hs": w.hour, "hrs": w.hour, "px": w.pixel,
    "°C": plus(w.degree, "Celsius"), "° C": plus(w.degree, "Celsius"), "ºC": plus(w.degree, "Celsius"),
    "°F": plus(w.degree, "Fahrenheit"), "° F": plus(w.degree, "Fahrenheit"), "°": w.degree,
    "%": w.percent, "‰": w.permille,
  };
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const names = (s) => Object.fromEntries(s.split(" ").map((w, i) => [LETTERS[i], w.replace(/_/g, " ")]));

const euro = { es: m("euro", "euros"), fr: m("euro", "euros"), it: m("euro"), pt: m("euro", "euros") };

/**
 * Сокращения. «~» — пробел, которого может не быть. «!» перед словом значит,
 * что после него всегда идёт имя или номер и фразу оно не кончает.
 */
const RULES = {
  es: {
    months: "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
    alias: { setiembre: 9 }, of: " de ", first: "primero", century: /(siglos?\s+)([XVI]+)(?![\p{L}\d])/gu,
    and: "y", plus: "más", minus: "menos", times: "por", equals: "igual a", about: "aproximadamente", to: "a", ratio: "de", dot: "punto", at: "arroba",
    more: "mayor que", less: "menor que", cents: " con ", number: "número",
    units: units({ kilo: "kilo", mega: "mega", giga: "giga", tera: "tera", mili: "mili", centi: "centi", per: "por", square: "cuadrado", cubic: "cúbico", s: "s",
      kilometre: m("kilómetro", "kilómetros"), centimetre: m("centímetro", "centímetros"), millimetre: m("milímetro", "milímetros"), metre: m("metro", "metros"),
      kilogram: m("kilogramo", "kilogramos"), gram: m("gramo", "gramos"), ton: f("tonelada", "toneladas"), litre: m("litro", "litros"),
      byte: m("byte", "bytes"), bit: m("bit", "bits"), hertz: m("hercio", "hercios"), watt: m("vatio", "vatios"), volt: m("voltio", "voltios"),
      kwh: m("kilovatio hora", "kilovatios hora"), mah: m("miliamperio hora", "miliamperios hora"), second: m("segundo", "segundos"), minute: m("minuto", "minutos"),
      hour: f("hora", "horas"), pixel: m("píxel", "píxeles"), degree: m("grado", "grados"), percent: m("por ciento"), permille: m("por mil") }),
    currency: { "US$": m("dólar", "dólares"), "$": m("dólar", "dólares"), "USD": m("dólar", "dólares"), "€": euro.es, "EUR": euro.es, "£": f("libra", "libras"), "¥": m("yen", "yenes") },
    coin: { "€": "céntimo", "EUR": "céntimo", "": "centavo" },
    scale: { "M": ["millón", "millones", 1e6], "millón": ["millón", "millones"], "millones": ["millón", "millones"], "mil millones": ["mil millones", "mil millones"] }, thousand: ["k", "K", "mil"],
    letters: names("a be ce de e efe ge hache i jota ka ele eme ene o pe cu erre ese te u uve uve_doble equis ye zeta"),
    spelled: ["URL", "USB", "CPU", "GPU", "IA", "UE"],
    abbr: [["p\\.~ej\\.", "!por ejemplo"], ["etc\\.", "etcétera"], ["Sra\\.", "!señora"], ["Sr\\.", "!señor"], ["Dra\\.", "!doctora"], ["Dr\\.", "!doctor"], ["Prof\\.", "!profesor"],
      ["Uds\\.", "ustedes"], ["Ud\\.", "usted"], ["págs\\.", "!páginas"], ["pág\\.", "!página"], ["núm\\.", "!número"], ["aprox\\.", "aproximadamente"], ["EE\\.~UU\\.", "Estados Unidos"],
      ["a\\.~C\\.", "antes de Cristo"], ["d\\.~C\\.", "después de Cristo"], ["a\\.~m\\.", "a eme"], ["p\\.~m\\.", "pe eme"], ["vs\\.?(?!\\p{L})", "!versus"], ["máx\\.", "!máximo"], ["mín\\.", "!mínimo"],
      ["[Tt]el\\.", "!teléfono"], ["art\\.(?=\\s*\\d)", "!artículo"], ["cap\\.(?=\\s*\\d)", "!capítulo"], ["fig\\.(?=\\s*\\d)", "!figura"], ["Avda?\\.", "!avenida"]],
    feminine: /(?:as?|ci[oó]n(?:es)?|si[oó]n(?:es)?|dad(?:es)?|tad(?:es)?|tud(?:es)?|umbres?)$/,
    masculine: /^(?:días?|mapas?|planetas?|climas?|idiomas?|temas?|problemas?|sistemas?|poemas?|esquemas?|\p{L}*gramas?)$/u,
    known: /^(?:vez|veces|noches?|clases?|partes?|calles?|claves?|fuentes?|im[aá]gen(?:es)?|red(?:es)?|ley(?:es)?|mujer(?:es)?|tardes?|series?|bases?|frases?|voz|voces)$/,
    stop: "de del la las el los y o a en por para que al con sin es son como más menos se su no ni pero desde hasta entre según si ha fue",
    phone: "tel[ée]fono|m[óo]vil|whatsapp|llam[ea]r?(?:nos)?\\s+al",
  },
  fr: {
    months: "janvier février mars avril mai juin juillet août septembre octobre novembre décembre",
    alias: { fevrier: 2, aout: 8, decembre: 12 }, of: " ", first: "premier", century: null,
    and: "et", plus: "plus", minus: "moins", times: "fois", equals: "égale", about: "environ", to: "à", ratio: "sur", dot: "point", at: "arobase",
    more: "supérieur à", less: "inférieur à", cents: " et ", number: "numéro",
    units: units({ kilo: "kilo", mega: "méga", giga: "giga", tera: "téra", mili: "milli", centi: "centi", per: "par", square: "carré", cubic: "cube", s: "s",
      kilometre: m("kilomètre", "kilomètres"), centimetre: m("centimètre", "centimètres"), millimetre: m("millimètre", "millimètres"), metre: m("mètre", "mètres"),
      kilogram: m("kilogramme", "kilogrammes"), gram: m("gramme", "grammes"), ton: f("tonne", "tonnes"), litre: m("litre", "litres"),
      byte: m("octet", "octets"), bit: m("bit", "bits"), hertz: m("hertz"), watt: m("watt", "watts"), volt: m("volt", "volts"),
      kwh: m("kilowattheure", "kilowattheures"), mah: m("milliampère-heure", "milliampères-heures"), second: f("seconde", "secondes"), minute: f("minute", "minutes"),
      hour: f("heure", "heures"), pixel: m("pixel", "pixels"), degree: m("degré", "degrés"), percent: m("pour cent"), permille: m("pour mille") }),
    currency: { "US$": m("dollar", "dollars"), "$": m("dollar", "dollars"), "USD": m("dollar", "dollars"), "€": euro.fr, "EUR": euro.fr, "£": f("livre", "livres"), "¥": m("yen", "yens"), "CHF": m("franc suisse", "francs suisses") },
    coin: { "$": "cent", "US$": "cent", "USD": "cent", "": "centime" }, coinSaid: true,
    scale: { "M": ["million", "millions", 1e6], "Md": ["milliard", "milliards"], "Mds": ["milliard", "milliards"], "million": ["million", "millions"], "millions": ["million", "millions"], "milliard": ["milliard", "milliards"], "milliards": ["milliard", "milliards"] }, thousand: ["k", "K", "mille"],
    letters: names("a bé cé dé e effe gé hache i ji ka elle emme enne o pé ku erre esse té u vé double_vé ixe i_grec zède"),
    spelled: ["URL", "USB", "CPU", "GPU", "IA", "UE", "SEO", "TVA", "API"],
    abbr: [["p\\.~ex\\.", "!par exemple"], ["c\\.?-?à-?d\\.", "!c'est-à-dire"], ["etc\\.", "et cetera"], ["MM\\.(?=\\s+\\p{Lu})", "!messieurs"], ["M\\.(?=\\s+\\p{Lu})", "!monsieur"], ["Mme(?!\\p{L})", "!madame"], ["Mlle(?!\\p{L})", "!mademoiselle"],
      ["Dr\\.?(?=\\s+\\p{Lu})", "!docteur"], ["Pr\\.?(?=\\s+\\p{Lu})", "!professeur"], ["env\\.", "!environ"], ["max\\.", "maximum"], ["min\\.(?=\\s*\\d)", "!minimum"], ["vs\\.?(?!\\p{L})", "!versus"], ["cf\\.", "!voir"],
      ["[Tt]él\\.", "!téléphone"], ["pp?\\.(?=\\s*\\d)", "!page"], ["art\\.(?=\\s*\\d)", "!article"], ["chap\\.(?=\\s*\\d)", "!chapitre"], ["fig\\.(?=\\s*\\d)", "!figure"], ["av\\.~J\\.-C\\.", "avant Jésus-Christ"], ["apr?\\.~J\\.-C\\.", "après Jésus-Christ"]],
    feminine: /(?:tion|sion|ance|ence|ure|ette|ée|ude|ade|ise|esse|elle|enne|erie)s?$/,
    masculine: /^(?:musées?|lycées?|silences?|modèles?)$/,
    known: /^(?:fois|minutes?|heures?|secondes?|semaines?|pages?|personnes?|images?|lignes?|langues?|voix|vidéos?|étapes?|pièces?|femmes?|filles?|vies?|places?|partie?s?|nuits?|tables?|cartes?|règles?|chaînes?|base?s?|clés?|phrases?|entreprises?|marques?|astuces?|raisons?|façons?|villes?|séries?)$/,
    stop: "de des du la le les l et ou à au aux en par pour que qui avec sans est sont comme plus moins se son sa ne ni mais depuis entre selon si a sur dans",
    phone: "téléphone|portable|whatsapp|appelez(?:-nous)?(?:\\s+(?:le|au))?",
  },
  it: {
    months: "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre",
    alias: {}, of: " ", first: "primo", century: null,
    and: "e", plus: "più", minus: "meno", times: "per", equals: "uguale a", about: "circa", to: "a", ratio: "su", dot: "punto", at: "chiocciola",
    more: "maggiore di", less: "minore di", cents: " e ", number: "numero",
    units: units({ kilo: "kilo", mega: "mega", giga: "giga", tera: "tera", mili: "milli", centi: "centi", per: "al", square: "", cubic: "", s: "",
      kilometre: m("chilometro", "chilometri"), centimetre: m("centimetro", "centimetri"), millimetre: m("millimetro", "millimetri"), metre: m("metro", "metri"),
      kilogram: m("chilogrammo", "chilogrammi"), gram: m("grammo", "grammi"), ton: f("tonnellata", "tonnellate"), litre: m("litro", "litri"),
      byte: m("byte"), bit: m("bit"), hertz: m("hertz"), watt: m("watt"), volt: m("volt"),
      kwh: m("chilowattora"), mah: m("milliampere ora"), second: m("secondo", "secondi"), minute: m("minuto", "minuti"),
      hour: f("ora", "ore"), pixel: m("pixel"), degree: m("grado", "gradi"), percent: m("per cento"), permille: m("per mille") }),
    currency: { "US$": m("dollaro", "dollari"), "$": m("dollaro", "dollari"), "USD": m("dollaro", "dollari"), "€": euro.it, "EUR": euro.it, "£": f("sterlina", "sterline"), "¥": m("yen"), "CHF": m("franco svizzero", "franchi svizzeri") },
    coin: { "": "centesimo" },
    scale: { "M": ["milione", "milioni", 1e6], "mln": ["milione", "milioni"], "mld": ["miliardo", "miliardi"], "milione": ["milione", "milioni"], "milioni": ["milione", "milioni"], "miliardo": ["miliardo", "miliardi"], "miliardi": ["miliardo", "miliardi"] }, thousand: ["k", "K", "mila"],
    letters: names("a bi ci di e effe gi acca i i_lunga cappa elle emme enne o pi cu erre esse ti u vu doppia_vu ics ipsilon zeta"),
    spelled: ["URL", "USB", "CPU", "GPU", "IA", "UE"],
    abbr: [["p\\.~es\\.", "!per esempio"], ["ad~es\\.", "!ad esempio"], ["es\\.(?=\\s*:|\\s+\\p{Ll})", "!esempio"], ["ecc\\.", "eccetera"], ["etc\\.", "eccetera"], ["dott\\.ssa", "!dottoressa"], ["[Dd]ott\\.", "!dottor"], ["[Ss]ig\\.ra", "!signora"], ["[Ss]ig\\.", "!signor"],
      ["[Pp]rof\\.ssa", "!professoressa"], ["[Pp]rof\\.", "!professor"], ["[Ii]ng\\.(?=\\s+\\p{Lu})", "!ingegner"], ["[Aa]vv\\.(?=\\s+\\p{Lu})", "!avvocato"], ["pagg\\.", "!pagine"], ["pag\\.", "!pagina"], ["n\\.(?=\\s*\\d)", "!numero"], ["art\\.(?=\\s*\\d)", "!articolo"], ["cap\\.(?=\\s*\\d)", "!capitolo"], ["fig\\.(?=\\s*\\d)", "!figura"],
      ["ca\\.", "!circa"], ["max\\.?(?!\\p{L})", "!massimo"], ["[Tt]el\\.", "!telefono"], ["a\\.~C\\.", "avanti Cristo"], ["d\\.~C\\.", "dopo Cristo"], ["vs\\.?(?!\\p{L})", "!contro"], ["S\\.p\\.A\\.|SpA(?!\\p{L})", "esse pi a"], ["S\\.r\\.l\\.|[Ss]rl(?!\\p{L})", "esse erre elle"]],
    feminine: /(?:a|zione|sione|tà|tù|trice|udine|agine)$/,
    masculine: /^(?:problema|sistema|programma|tema|clima|schema|poema|pianeta|diagramma)$/,
    known: /^(?:parte|notte|rete|classe|chiave|fonte|base|legge|frase|voce|serie|mano|foto|radio|auto|email|e-mail)$/,
    stop: "di del della dei delle il lo la i gli le e o a ad in per da che con senza è sono come più meno si suo sua non né ma tra fra su se ha al alla",
    phone: "telefono|cellulare|whatsapp|chiama(?:re|teci)?(?:\\s+(?:il|al))?",
  },
  pt: {
    months: "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro",
    alias: {}, of: " de ", first: "primeiro", century: /(séculos?\s+)([XVI]+)(?![\p{L}\d])/gu,
    and: "e", plus: "mais", minus: "menos", times: "vezes", equals: "igual a", about: "aproximadamente", to: "a", ratio: "de", dot: "ponto", at: "arroba",
    more: "maior que", less: "menor que", cents: " e ", number: "número",
    units: units({ kilo: "quilo", mega: "mega", giga: "giga", tera: "tera", mili: "mili", centi: "centi", per: "por", square: "quadrado", cubic: "cúbico", s: "s",
      kilometre: m("quilômetro", "quilômetros"), centimetre: m("centímetro", "centímetros"), millimetre: m("milímetro", "milímetros"), metre: m("metro", "metros"),
      kilogram: m("quilograma", "quilogramas"), gram: m("grama", "gramas"), ton: f("tonelada", "toneladas"), litre: m("litro", "litros"),
      byte: m("byte", "bytes"), bit: m("bit", "bits"), hertz: m("hertz"), watt: m("watt", "watts"), volt: m("volt", "volts"),
      kwh: m("quilowatt-hora", "quilowatts-hora"), mah: m("miliampere-hora", "miliamperes-hora"), second: m("segundo", "segundos"), minute: m("minuto", "minutos"),
      hour: f("hora", "horas"), pixel: m("pixel", "pixels"), degree: m("grau", "graus"), percent: m("por cento"), permille: m("por mil") }),
    currency: { "R$": m("real", "reais"), "BRL": m("real", "reais"), "US$": m("dólar", "dólares"), "$": m("dólar", "dólares"), "USD": m("dólar", "dólares"), "€": euro.pt, "EUR": euro.pt, "£": f("libra", "libras"), "¥": m("iene", "ienes") },
    coin: { "": "centavo" }, coinSaid: true,
    scale: { "M": ["milhão", "milhões", 1e6], "mi": ["milhão", "milhões"], "bi": ["bilhão", "bilhões"], "milhão": ["milhão", "milhões"], "milhões": ["milhão", "milhões"], "bilhão": ["bilhão", "bilhões"], "bilhões": ["bilhão", "bilhões"] }, thousand: ["k", "K", "mil"],
    letters: names("á bê cê dê é efe gê agá i jota cá ele eme ene ó pê quê erre esse tê u vê dáblio xis ípsilon zê"),
    spelled: ["URL", "USB", "CPU", "GPU", "IA", "UE", "EUA"],
    abbr: [["p\\.~ex\\.", "!por exemplo"], ["etc\\.", "et cetera"], ["Sra\\.", "!senhora"], ["Sr\\.", "!senhor"], ["Dra\\.", "!doutora"], ["Dr\\.", "!doutor"], ["Profa\\.", "!professora"], ["Prof\\.", "!professor"],
      ["págs\\.", "!páginas"], ["pág\\.", "!página"], ["núm\\.", "!número"], ["aprox\\.", "aproximadamente"], ["a\\.~C\\.", "antes de Cristo"], ["d\\.~C\\.", "depois de Cristo"], ["vs\\.?(?!\\p{L})", "!versus"], ["máx\\.", "!máximo"], ["mín\\.", "!mínimo"],
      ["[Tt]el\\.", "!telefone"], ["art\\.(?=\\s*\\d)", "!artigo"], ["cap\\.(?=\\s*\\d)", "!capítulo"], ["fig\\.(?=\\s*\\d)", "!figura"], ["Av\\.(?=\\s+\\p{Lu})", "!avenida"], ["Ltda\\.", "limitada"]],
    feminine: /(?:as?|ção|ções|são|sões|dades?|agens?|agem)$/,
    masculine: /^(?:dias?|mapas?|planetas?|climas?|idiomas?|temas?|problemas?|sistemas?|poemas?|esquemas?|gramas?|\p{L}*gramas?)$/u,
    known: /^(?:vez|vezes|noites?|partes?|redes?|mulher(?:es)?|chaves?|fontes?|classes?|bases?|frases?|ordem|ordens|mãos?|leis?|séries?|cor|cores|flor|flores|voz|vozes)$/,
    stop: "de do da dos das o a os as e ou em por para que com sem é são como mais menos se seu sua não nem mas desde até entre segundo no na ao à foi",
    phone: "telefone|celular|telemóvel|whatsapp|ligue(?:\\s+para)?",
  },
};
// По-итальянски «al quadrato» у площади не говорят, говорят «metri quadrati»
Object.assign(RULES.it.units, {
  "km/h": m("chilometro all'ora", "chilometri all'ora"),
  "km²": m("chilometro quadrato", "chilometri quadrati"), "m²": m("metro quadrato", "metri quadrati"), "mq": m("metro quadrato", "metri quadrati"), "m³": m("metro cubo", "metri cubi"),
});
// Французские Ko, Mo и Go в остальных языках не единицы, а слова
for (const lang of ["es", "it", "pt"]) for (const u of ["Ko", "Mo", "Go", "To"]) delete RULES[lang].units[u];

for (const r of Object.values(RULES)) {
  r.monthList = r.months.split(" ");
  r.monthIndex = { ...Object.fromEntries(r.monthList.map((w, i) => [w, i + 1])), ...r.alias };
  r.monthRe = Object.keys(r.monthIndex).join("|");
  r.unitRe = anyOf(Object.keys(r.units));
  r.currencyRe = anyOf(Object.keys(r.currency));
  r.scaleRe = anyOf(Object.keys(r.scale));
  r.thousandRe = anyOf(r.thousand);
  r.stopSet = new Set(r.stop.split(" "));
  r.abbrRules = r.abbr.map(([src, word]) => [re(`(?<![${L}\\d])(?:${src.replace(/~/g, " ?")})`), word]);
  r.spelledRe = re(`(?<![${L}\\d])(?:${r.spelled.join("|")})(?![${L}\\d])`);
}

export const ROMANCE = new Set(Object.keys(RULES));

/**
 * Число, как его пишут: 1.234,56 и 12 000, а по-испански ещё и 1,234.56 —
 * так пишут в Мексике. Ноль впереди — дробь, а не разряд: «0.125».
 */
const GROUPED = "[1-9]\\d{0,2}(?:[. ]\\d{3})+(?:,\\d+)?(?![\\d])";
const NUM = {
  es: `${GROUPED}|[1-9]\\d{0,2}(?:,\\d{3})+(?:\\.\\d+)?(?!\\d)|\\d+(?:[.,]\\d+)?`,
  fr: `${GROUPED}|\\d+(?:[.,]\\d+)?`, it: `${GROUPED}|\\d+(?:[.,]\\d+)?`, pt: `${GROUPED}|\\d+(?:[.,]\\d+)?`,
};

function parse(raw, lang) {
  if (/^[1-9]\d{0,2}(?:[. ]\d{3})+(?:,\d+)?$/.test(raw)) {
    const [whole, fraction = ""] = raw.replace(/[. ]/g, "").split(",");
    return { whole, fraction, sign: "," };
  }
  if (lang === "es" && /^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(raw)) {
    const [whole, fraction = ""] = raw.replace(/,/g, "").split(".");
    return { whole, fraction, sign: "." };
  }
  const [whole, fraction = ""] = raw.split(/[.,]/);
  return { whole, fraction, sign: raw.includes(".") ? "." : "," };
}

const valueOf = ({ whole, fraction }) => Number(`${whole}.${fraction || 0}`);

export function normalizeRomance(text, lang) {
  const r = RULES[lang];
  const num = NUM[lang];
  const card = (n, opts) => cardinal(n, lang, opts);
  const YEAR = "(1\\d{3}|20\\d{2})";

  const say = (raw, opts) => {
    const { whole, fraction, sign } = parse(raw, lang);
    if (fraction) return decimal(whole, fraction, lang, sign);
    if (whole.length > 1 && whole.startsWith("0")) return digits(whole, lang);
    return card(whole, opts);
  };
  /** Одна штука. По-французски единственное число до двух: «1,5 million». */
  const single = (p) => (lang === "fr" ? valueOf(p) < 2 : valueOf(p) === 1);
  const counted = (raw, [one, many, g]) => `${say(raw, { g, noun: true })} ${single(parse(raw, lang)) ? one : many}`;
  /** Род и наличие существительного после числа: «doscientas páginas». */
  const agree = (n, next) => {
    const w = (next || "").toLowerCase();
    if (!w || r.stopSet.has(w) || r.monthIndex[w]) return {};
    const isOne = n === 1;
    if (!isOne && (lang === "es" || lang === "pt") && !w.endsWith("s")) return {};
    if (lang === "it" && !isOne) return {};
    const g = r.known.test(w) || (r.feminine.test(w) && !r.masculine.test(w)) ? "f" : "m";
    return { g, noun: true };
  };
  const endDot = (s, i) => (/^\s*$/.test(s.slice(i)) || /^\s+["«“(¿¡]?\p{Lu}/u.test(s.slice(i)) ? "." : "");
  const host = (h) => h.split(".").join(` ${r.dot} `).replace(/[-_]/g, " ");
  const day = (d) => (+d === 1 ? r.first : card(d));
  const date = (d, mo, y) => `${day(d)}${r.of}${r.monthList[mo - 1]}${y ? `${r.of}${card(y)}` : ""}`;
  const valid = (d, mo) => +d >= 1 && +d <= 31 && +mo >= 1 && +mo <= 12;
  const fullYear = (y) => (y.length === 2 ? Number(y) + (Number(y) < 70 ? 2000 : 1900) : Number(y));
  const hour = (h) => card(h, { g: "f" });

  const ENTITIES = {
    amp: ` ${r.and} `, nbsp: " ", lt: ` ${r.less} `, gt: ` ${r.more} `, mdash: " – ", ndash: " – ", hellip: "…", shy: "",
    quot: '"', "#39": "'", apos: "'", laquo: '"', raquo: '"', ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'",
    "#8211": " – ", "#8212": " – ", "#8217": "'", "#8220": '"', "#8221": '"', "#160": " ", "#8239": " ", euro: "€", deg: "°", ordm: "º", ordf: "ª", times: "×",
  };

  let s = text.replace(/&(#?\w+);/g, (x, name) => ENTITIES[name.toLowerCase()] ?? " ");
  s = s.replace(/[\u00ad\u200b]/g, "").replace(/[\u00a0\u2009\u202f]/g, " ").replace(/’/g, "'");
  s = s.replace(/\[\/?[a-z0-9_-]+(?:\s[^\]]*)?\]/gi, " ").replace(/\[\d+\]/g, " ");
  s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ");

  s = s.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (x) => host(x.replace("@", ` ${r.at} `)));
  s = s.replace(/\bhttps?:\/\/(?:www\.)?([^\s/<>"]+)(\/\S*)?/gi, (x, h) => host(h.replace(/[.,;:]$/, "")) + (/[.,;:]$/.test(x) ? x.at(-1) : ""));
  s = s.replace(/\bwww\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi, (x, h) => host(h));

  for (const [rule, word] of r.abbrRules) {
    s = s.replace(rule, (x, ...a) => (word.startsWith("!") ? word.slice(1) : word + (x.endsWith(".") ? endDot(a.at(-1), a.at(-2) + x.length) : "")));
  }

  // «n.º 5», «nº 5», «N° 5»
  s = s.replace(re(`(?<![${L}\\d])[nN]\\.?\\s?[º°o]\\s?(?=\\d)`), `${r.number} `);

  // Века и римские цифры
  if (r.century) s = s.replace(r.century, (x, lead, n) => (roman(n) ? lead + card(roman(n)) : x));
  if (lang === "fr") s = s.replace(re(`(?<![${L}\\d])([XVI]+)(?:e|è|ème|er)(?![${L}\\d])`), (x, n) => (roman(n) ? ordinal(roman(n), "fr") : x));
  if (lang === "it") s = s.replace(re(`(?<![${L}\\d])([XVI]+)(?=\\s+secolo(?!${L}))`), (x, n) => (roman(n) ? ordinal(roman(n), "it") : x));
  // Заголовок заглавными целиком не трогаем: «VI» там может быть словом
  s = s.replace(re(`(?<![${L}\\d]|\\p{Lu}{2}\\s)([XVI]{2,})(?![${L}\\d]|\\s\\p{Lu}{2})`), (x, n) => (roman(n) ? card(roman(n)) : x));

  // Порядковые: «1.º», «2ª», «3er», «1er», «2ème»
  s = s.replace(re(`${START}(\\d{1,3})\\.?([ºª])(?![CF${L}])`), (x, n, e) => ordinal(n, lang, e === "ª" ? "f" : "m"));
  if (lang === "es") s = s.replace(re(`${START}([13])\\.?er(?!${L})`), (x, n) => (n === "1" ? "primer" : "tercer"));
  if (lang === "fr") {
    s = s.replace(re(`${START}1(ers?|res?|ère)(?!${L})`), (x, e) => (e.startsWith("e") ? "premier" : "première") + (e.endsWith("s") ? "s" : ""));
    s = s.replace(re(`${START}(\\d{1,4})(?:e|è|ème|ième|nd|nde)(?!${L})`), (x, n) => (+n ? ordinal(n, "fr") : x));
  }
  if (lang === "it" || lang === "pt") s = s.replace(re(`${START}(\\d{1,2})°(?=\\s\\p{Ll}{3})(?!\\s(?:all|dal|nel|sul))`), (x, n) => (+n && +n <= 20 ? ordinal(n, lang) : x));

  // Телефоны. Французский номер читают парами, остальные по цифре
  if (lang === "fr") s = s.replace(/(?<![\d.,])0\d(?:[ .]\d{2}){4}(?!\d)/g, (x) => x.split(/[ .]/).map((p) => (p.startsWith("0") ? digits(p, "fr") : card(p))).join(", "));
  const byDigit = (x) => (x.trim().startsWith("+") ? `${r.plus} ` : "") + (x.match(/\d+/g) || []).map((p) => digits(p, lang)).join(", ");
  s = s.replace(re(`(?<![${L}])((?:${r.phone})\\s*:?\\s*)(\\+?\\d[\\d ()/-]{5,}\\d)`, "giu"), (x, lead, n) => lead + byDigit(n));
  s = s.replace(/(?<![\p{L}\d.,])\+\d{1,3}[ ()/-]{0,2}\d{1,4}(?:[ ()/-]{1,2}\d{2,4})+(?!\d)/gu, byDigit);

  // Даты: 2026-11-25, 25/11/2026, 25.11.2026, «1 de enero», «1 janvier»
  s = s.replace(/(?<![\d.,/-])(\d{4})-(\d{2})-(\d{2})(?![\d-])/g, (x, y, mo, d) => (valid(d, mo) ? date(+d, +mo, +y) : x));
  s = s.replace(/(?<![\d.,/-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/-]|[.,]\d)/g, (x, d, sep, mo, y) => {
    if (sep !== "/" && y.length === 2) return x;                     // «7.4.12» — версия
    if (valid(d, mo)) return date(+d, +mo, fullYear(y));
    return sep === "/" && valid(mo, d) ? date(+mo, +d, fullYear(y)) : x;   // запись месяцем вперёд
  });
  s = s.replace(/(?<![\d.,/])(\d{2})\/(\d{2})(?![\d/]|[.,]\d)/g, (x, d, mo) => (/^0|\/0/.test(x) && valid(d, mo) ? date(+d, +mo) : x));
  s = s.replace(re(`${START}(?:1|1[º°])(\\s+(?:de\\s+)?(?:${r.monthRe})(?!${L}))`, "giu"), (x, tail) => r.first + tail);

  // Время. Длительность «1:28:52» раньше, «16:9» — не время
  s = s.replace(/(?<![\d:.,])(\d{1,2}):([0-5]\d):([0-5]\d)(?![\d:])/g, (x, h, min, sec) =>
    [counted(String(+h), r.units.h), counted(String(+min), r.units.min), counted(String(+sec), r.units.s)].join(" "));
  const HOUR = "([01]?\\d|2[0-4])";
  const clock = (h, min, hours) => {
    const name = `${hour(+h)} ${+h === 1 || (lang === "fr" && +h === 0) ? r.units.h[0] : r.units.h[1]}`;
    if (lang === "fr") return name + (+min ? ` ${card(+min, { g: "f" })}` : "");
    if (!+min) return hours ? name : hour(+h);
    if (lang === "es") return `${hour(+h)} ${+min < 10 ? "y " : ""}${card(+min)}${hours ? " horas" : ""}`;
    return `${hour(+h)} e ${card(+min)}`;
  };
  s = s.replace(re(`(?<![${L}\\d:.,])${HOUR}:([0-5]\\d)(?![\\d:])(\\s?(?:hs|hrs|h)(?![${L}\\d]))?`), (x, h, min, mark) => clock(h, min, mark));
  s = s.replace(re(`(?<![${L}\\d:.,])${HOUR}\\s?h\\s?([0-5]\\d)(?!\\d)(?:min)?(?!${L})`), (x, h, min) => clock(h, min, true));
  if (lang === "it") s = s.replace(re(`(?<!${L})((?:ore|alle|dalle)\\s+)${HOUR}\\.([0-5]\\d)(?!\\d)`, "giu"), (x, lead, h, min) => lead + clock(h, min));
  s = s.replace(/(?<![\d:.,])(\d{1,3}):(\d{1,3})(?![\d:])/g, (x, a, b) => `${card(a)} ${r.to} ${card(b)}`);

  // Минус вплотную к цифре, и не внутри слова или диапазона
  s = s.replace(/(^|[\s("])[-−–](?=\d)/g, `$1${r.minus} `);
  s = s.replace(/\s*±\s*/g, ` ${r.plus} ${r.minus} `);

  // Диапазон. Итальянцы предлога в нём не говорят: «dieci-dodici persone»
  s = s.replace(re(`(?<![${L}\\d.,/-])(${num})\\s?[-–—]\\s?(${num})(?![\\d-]|[.,/]\\d)`), (x, a, b, ...rest) => {
    if (lang !== "it") return `${a} ${r.to} ${b}`;
    return /^1\d{3}$|^20\d\d$/.test(a) ? `${say(a)}, ${b}` : `${say(a)}-${b}`;
  });

  // Деньги
  const money = (raw, key) => {
    const cur = r.currency[key];
    const p = parse(raw, lang);
    if (p.fraction.length !== 2) return counted(raw, cur);
    const cents = +p.fraction;
    if (!cents) return counted(p.whole, cur);
    const coin = r.coin[key] ?? r.coin[""];
    const coins = cents === 1 ? coin : lang === "it" ? "centesimi" : `${coin}s`;
    if (!+p.whole) return `${card(cents, { noun: true })} ${coins}`;
    return `${counted(p.whole, cur)}${r.cents}${card(cents, { noun: r.coinSaid })}${r.coinSaid ? ` ${coins}` : ""}`;
  };
  const link = lang === "it" ? "di" : "de";
  const big = (raw, scale, key) => {
    const [one, many] = r.scale[scale];
    const p = parse(raw, lang);
    const head = `${say(raw, { noun: true })} ${single(p) ? one : many}`;
    if (!key) return head;
    const cur = r.currency[key][1];
    return `${head} ${lang === "fr" && /^[aeiouy]/.test(cur) ? "d'" : `${link} `}${cur}`;
  };
  const thousands = (raw) => String(Math.round(valueOf(parse(raw, lang)) * 1000));
  s = s.replace(re(`(?<![${L}\\d])(${r.currencyRe})\\s?(${num})(?:\\s?(?:(${r.scaleRe})|(${r.thousandRe})))?`), (x, c, n, scale, k) =>
    scale ? big(n, scale, c) : money(k ? thousands(n) : n, c));
  s = s.replace(re(`${START}(${num})\\s?(?:(${r.scaleRe})|(${r.thousandRe}))\\s?(?:d[ei]\\s)?(${r.currencyRe})`), (x, n, scale, k, c) =>
    scale ? big(n, scale, c) : money(thousands(n), c));
  // «M€» и «k€» пишут слитно, и граница слова между ними не проходит
  s = s.replace(re(`${START}(${num})\\s?(Md|M|k|K)(€|\\$|£)`), (x, n, scale, c) => (/^k$/i.test(scale) ? money(thousands(n), c) : r.scale[scale] ? big(n, scale, c) : x));
  s = s.replace(re(`${START}(${num})\\s?(${r.currencyRe})`), (x, n, c) => money(n, c));
  s = s.replace(re(`${START}(${num})\\s?(${Object.keys(r.scale).filter((k) => k !== "M").map((k) => esc(k)).sort((a, b) => b.length - a.length).join("|")})(?![${L}\\d])`), (x, n, scale) => big(n, scale));
  s = s.replace(re(`${START}(${num})(?:[kK]|\\s(?:${r.thousand.at(-1)}))(?![${L}\\d])`), (x, n) => card(thousands(n)));

  // Единицы
  s = s.replace(re(`${START}(${num})\\s?(${r.unitRe})`), (x, n, u, ...a) =>
    counted(n, r.units[u]) + (u.endsWith(".") ? endDot(a.at(-1), a.at(-2) + x.length) : ""));

  // Дроби, отношения, умножение, версии
  s = s.replace(/(?<![\d/.,])24\/7(?![\d/])/g, { es: "veinticuatro siete", fr: "vingt-quatre heures sur vingt-quatre", it: "ventiquattro ore su ventiquattro", pt: "vinte e quatro horas por dia" }[lang]);
  const HALF = { es: ["medio", "un cuarto", "tres cuartos"], fr: ["un demi", "un quart", "trois quarts"], it: ["mezzo", "un quarto", "tre quarti"], pt: ["meio", "um quarto", "três quartos"] }[lang];
  s = s.replace(/(\d)\s?([½¼¾])/g, (x, n, c) => `${n} ${r.and} ${c}`).replace(/[½¼¾]/g, (c) => HALF["½¼¾".indexOf(c)]);
  s = s.replace(/(?<![\d/.,])(1\/2|1\/4|3\/4)(?![\d/])/g, (x) => HALF[["1/2", "1/4", "3/4"].indexOf(x)]);
  s = s.replace(/(?<![\d/.,])(\d{1,4})\/(\d{1,4})(?![\d/])/g, `$1 ${r.ratio} $2`);
  s = s.replace(/(\d)\s*[×x]\s*(?=\d)/g, `$1 ${r.times} `);
  s = s.replace(re(`(?<![${L}\\d.,])\\d+(?:\\.\\d+){2,}(?![\\d])`), (x) =>
    (re(`^(?:${GROUPED})$`).test(x) ? say(x) : x.split(".").map((p) => (p.length > 1 && p.startsWith("0") ? digits(p, lang) : card(p))).join(` ${r.dot} `)));

  // Голые числа, с родом следующего слова
  s = s.replace(re(`(?<![${L}\\d.,])(${num})(?![\\d${L}])(?=(\\s+(${L}+))?)`), (x, n, tail, next) => {
    const p = parse(n, lang);
    return p.fraction ? say(n) : say(n, agree(Number(p.whole), next));
  });
  // Буквы вплотную к цифрам: «MP3», «H2O»
  s = s.replace(/(\p{L})(\d+)/gu, (x, c, n) => `${c} ${say(n)}`).replace(/(\d+)(\p{L})/gu, (x, n, c) => `${say(n)} ${c}`);
  s = s.replace(/\d+/g, (x) => ` ${say(x)} `);

  const spell = (w) => [...w].map((c) => r.letters[c]).join(" ");
  s = s.replace(r.spelledRe, spell).replace(/(?<![\p{L}\d])[BCDFGHJKLMNPQRSTVWXZ]{2,5}(?![\p{L}\d])/gu, spell);
  s = s.replace(/\s*&\s*/g, ` ${r.and} `).replace(/(\s)\+\s?(?=\S)/g, `$1${r.plus} `).replace(/\s=\s/g, ` ${r.equals} `).replace(/(^|\s)~\s?/g, `$1${r.about} `);
  s = s.replace(/%/g, ` ${r.units["%"][0]}`).replace(/€/g, " euro").replace(/[©®™]/g, " ");
  s = s.replace(/[«»“”„"]/g, '"').replace(/[*_`#|~^]/g, " ");
  return s.replace(/\s+([.,;:!?…])/g, "$1").replace(/"\s+([^"]*?)\s+"/g, '"$1"').replace(/\s+/g, " ").trim();
}
