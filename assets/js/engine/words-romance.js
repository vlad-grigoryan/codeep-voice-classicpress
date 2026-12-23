// Испанские, французские, итальянские и португальские числа словами.
//
// В одном файле, потому что устроены они одинаково: сотни, тысячи, миллионы,
// и разница только в словах и в том, чем их склеивают. Причина та же, что
// у немецких: цифры модель читает сама, но ошибается на годах и ценах.
//
// Португальский здесь бразильский: «dezesseis», «bilhão».

/** Больше этого числа читаем по цифре. */
const LIMIT = 1e15;

const ES = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split(" ");
const ES_TENS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const ES_HUNDREDS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

const FR = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf".split(" ");
const FR_TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];

const IT = "zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove".split(" ");
const IT_TENS = ["", "", "venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"];

const PT = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split(" ");
const PT_TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const PT_HUNDREDS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

/**
 * 1…999. `g` — род, `noun` — дальше стоит существительное («un libro», а не
 * «uno libro»), `last` — после числа ничего нет (французское «quatre-vingts»).
 */
const BELOW = {
  es(n, g, noun) {
    if (n === 100) return "cien";
    const h = Math.trunc(n / 100), r = n % 100;
    const out = [];
    if (h) out.push(g === "f" && h > 1 ? ES_HUNDREDS[h].replace(/os$/, "as") : ES_HUNDREDS[h]);
    const one = g === "f" ? "una" : noun ? "un" : "uno";
    if (r === 1) out.push(one);
    else if (r === 21) out.push(g === "f" ? "veintiuna" : noun ? "veintiún" : "veintiuno");
    else if (r && r < 30) out.push(ES[r]);
    else if (r) out.push(ES_TENS[Math.trunc(r / 10)] + (r % 10 ? ` y ${r % 10 === 1 ? one : ES[r % 10]}` : ""));
    return out.join(" ");
  },
  fr(n, g, noun, last = true) {
    const h = Math.trunc(n / 100), r = n % 100;
    const out = [];
    if (h) out.push(h === 1 ? "cent" : `${FR[h]} cent${!r && last ? "s" : ""}`);
    if (r && r < 20) out.push(r === 1 && g === "f" ? "une" : FR[r]);
    else if (r) {
      const t = Math.trunc(r / 10);
      const u = t === 7 || t === 9 ? r % 10 + 10 : r % 10;
      if (!u) out.push(FR_TENS[t] + (t === 8 && last ? "s" : ""));
      else if ((u === 1 || u === 11) && t < 8) out.push(`${FR_TENS[t]} et ${u === 1 && g === "f" ? "une" : FR[u]}`);
      else out.push(`${FR_TENS[t]}-${u === 1 && g === "f" ? "une" : FR[u]}`);
    }
    return out.join(" ");
  },
  it(n, g, noun) {
    if (n === 1) return g === "f" ? "una" : noun ? "un" : "uno";
    const h = Math.trunc(n / 100), r = n % 100;
    let s = h ? `${h === 1 ? "" : IT[h]}cento` : "";
    let tail = "";
    if (r && r < 20) tail = IT[r];
    else if (r) {
      const t = IT_TENS[Math.trunc(r / 10)], u = r % 10;
      tail = u === 1 || u === 8 ? t.slice(0, -1) + IT[u] : t + (u ? IT[u] : "");
    }
    if (h && r >= 80 && r < 90) s = s.slice(0, -1);
    return s + tail;
  },
  pt(n, g) {
    if (n === 100) return "cem";
    const h = Math.trunc(n / 100), r = n % 100;
    const unit = (u) => (g === "f" ? { 1: "uma", 2: "duas" }[u] : null) ?? PT[u];
    const out = [];
    if (h) out.push(g === "f" && h > 1 ? PT_HUNDREDS[h].replace(/os$/, "as") : PT_HUNDREDS[h]);
    if (r && r < 20) out.push(unit(r));
    else if (r) {
      out.push(PT_TENS[Math.trunc(r / 10)]);
      if (r % 10) out.push(unit(r % 10));
    }
    return out.join(" e ");
  },
};

/** Крупные разряды. В испанском миллиард — это «mil millones», своего слова нет. */
const BIG = {
  es: [[1e12, "un billón", "billones"], [1e6, "un millón", "millones"]],
  fr: [[1e12, "un billion", "billions"], [1e9, "un milliard", "milliards"], [1e6, "un million", "millions"]],
  it: [[1e12, "un bilione", "bilioni"], [1e9, "un miliardo", "miliardi"], [1e6, "un milione", "milioni"]],
  pt: [[1e12, "um trilhão", "trilhões"], [1e9, "um bilhão", "bilhões"], [1e6, "um milhão", "milhões"]],
};

/** До миллиона: тысячи и остаток. */
function belowMillion(n, lang, g, noun, last) {
  const k = Math.trunc(n / 1000), r = n % 1000;
  const rest = r ? BELOW[lang](r, g, noun, last) : "";
  if (!k) return rest;
  if (lang === "it") {
    const word = (k === 1 ? "mille" : `${BELOW.it(k, "m").replace(/uno$/, "un")}mila`) + rest;
    return word;
  }
  const mil = lang === "fr" ? "mille" : "mil";
  const head = k === 1 ? mil : `${BELOW[lang](k, g, true, false)} ${mil}`;
  if (!rest) return head;
  const and = lang === "pt" && (r < 100 || r % 100 === 0) ? " e " : " ";
  return head + and + rest;
}

/** 2026 → «dos mil veintiséis», «deux mille vingt-six», «duemilaventisei», «dois mil e vinte e seis». */
export function cardinal(value, lang, { g = "m", noun = false } = {}) {
  let n = Math.trunc(Math.abs(Number(value)));
  if (!Number.isFinite(n) || n >= LIMIT) return digits(String(value), lang);
  if (n === 0) return SMALL[lang][0];
  let out = "";
  for (const [size, single, many] of BIG[lang]) {
    const k = Math.trunc(n / size);
    if (!k) continue;
    n %= size;
    out += `${out ? " " : ""}${k === 1 ? single : `${belowMillion(k, lang, "m", true, true)} ${many}`}`;
  }
  if (n) {
    const simple = (x) => x < 100 || x % 100 === 0;
    const and = out && lang === "pt" && (n < 1000 ? simple(n) : n % 1000 === 0 && simple(n / 1000));
    out += (out ? (and ? " e " : " ") : "") + belowMillion(n, lang, g, noun, true);
  }
  // «ventitré», «centotré»: в конце составного числа «tre» под ударением
  return lang === "it" ? out.replace(/(\p{L})tre$/u, "$1tré") : out;
}

const SMALL = { es: ES, fr: FR, it: IT, pt: PT };

/** По цифре: «0800». */
export function digits(s, lang) {
  return [...String(s)].filter((c) => c >= "0" && c <= "9").map((c) => SMALL[lang][Number(c)]).join(" ");
}

const POINT = {
  es: { ",": "coma", ".": "punto" }, fr: { ",": "virgule", ".": "point" },
  it: { ",": "virgola", ".": "punto" }, pt: { ",": "vírgula", ".": "ponto" },
};

/** Дробь: «3,14» → «tres coma catorce», «3,05» → «tres coma cero cinco». */
export function decimal(whole, fraction, lang, sign = ",") {
  let tail;
  if (fraction.length > 2) tail = digits(fraction, lang);
  else if (/^0+$/.test(fraction)) tail = digits(fraction, lang);
  else tail = (fraction.startsWith("0") ? `${SMALL[lang][0]} ` : "") + cardinal(fraction, lang);
  return `${cardinal(whole, lang)} ${POINT[lang][sign]} ${tail}`;
}

const ORD = {
  es: ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo",
    "decimotercero", "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo", "decimonoveno"],
  it: ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo"],
  pt: ["", "primeiro", "segundo", "terceiro", "quarto", "quinto", "sexto", "sétimo", "oitavo", "nono"],
};
const ORD_TENS = {
  es: ["", "", "vigésimo", "trigésimo", "cuadragésimo", "quincuagésimo", "sexagésimo", "septuagésimo", "octogésimo", "nonagésimo"],
  pt: ["", "décimo", "vigésimo", "trigésimo", "quadragésimo", "quinquagésimo", "sexagésimo", "septuagésimo", "octogésimo", "nonagésimo"],
};

/** Порядковое. Старше сотого по-испански и по-португальски вслух говорят количественным. */
export function ordinal(n, lang, g = "m") {
  n = Math.trunc(Number(n));
  if (!(n > 0)) return cardinal(n, lang);
  if (lang === "fr") {
    if (n === 1) return g === "f" ? "première" : "premier";
    const w = cardinal(n, "fr").replace(/(vingt|cent|million|milliard)s$/, "$1");
    return `${w.replace(/cinq$/, "cinqu").replace(/neuf$/, "neuv").replace(/e$/, "")}ième`;
  }
  let w;
  if (lang === "it") {
    if (n <= 10) w = ORD.it[n];
    else {
      const c = cardinal(n, "it");
      w = /tré$/.test(c) ? c.replace(/tré$/, "treesimo") : /sei$/.test(c) ? `${c}esimo`
        : /mila$/.test(c) ? c.replace(/mila$/, "millesimo") : `${c.slice(0, -1)}esimo`;
    }
  } else {
    if (n > 100) return cardinal(n, lang, { g });
    if (n === 100) w = "centésimo";
    else if (ORD[lang][n]) w = ORD[lang][n];
    else w = [ORD_TENS[lang][Math.trunc(n / 10)], ORD[lang][n % 10]].filter(Boolean).join(" ");
  }
  return g === "f" ? w.replace(/o(?= |$)/g, "a") : w;
}

/** Римское число, либо 0. */
export function roman(s) {
  if (!/^X{0,3}(?:IX|IV|V?I{0,3})$/.test(s) || !s) return 0;
  const v = { I: 1, V: 5, X: 10 };
  return [...s].reduce((sum, c, i, a) => sum + (v[c] < (v[a[i + 1]] || 0) ? -v[c] : v[c]), 0);
}
