// Общее начало и конец нормализации: чистка, адреса, сокращения, буквы.
//
// Сюда вынесено то, что в голландском и польском совпадает до слова.
// Числа, даты и деньги у каждого языка свои и лежат рядом с ним.

export const L = "\\p{L}";
export const START = `(?<![${L}\\d.,])`;
export const END = `(?![${L}\\d])`;
export const re = (src, flags = "gu") => new RegExp(src, flags);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Список слов и знаков для выражения: длинные раньше, буква в конце — с границей. */
export const anyOf = (list) => [...list].sort((a, b) => b.length - a.length)
  .map((u) => esc(u) + (/\p{L}$/u.test(u) ? END : "")).join("|");

/** Число: 1.234,56 и 12 000 и 3.5. Ноль впереди — дробь, а не разряд. */
export const GROUPED = "[1-9]\\d{0,2}(?:[. ]\\d{3})+(?:,\\d+)?(?!\\d)";
export const NUM = `${GROUPED}|\\d+(?:[.,]\\d+)?`;

export function parse(raw) {
  if (re(`^(?:${GROUPED})$`).test(raw)) {
    const [whole, fraction = ""] = raw.replace(/[. ]/g, "").split(",");
    return { whole, fraction, dot: false };
  }
  const [whole, fraction = ""] = raw.split(/[.,]/);
  return { whole, fraction, dot: raw.includes(".") };
}
export const valueOf = ({ whole, fraction }) => Number(`${whole}.${fraction || 0}`);

/** Римское число или 0, если запись неправильная. */
export function roman(s) {
  const V = { I: 1, V: 5, X: 10 };
  let n = 0;
  for (let i = 0; i < s.length; i++) n += V[s[i]] < (V[s[i + 1]] || 0) ? -V[s[i]] : V[s[i]];
  const back = "X".repeat(Math.trunc(n / 10)) + ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n % 10];
  return s && back === s ? n : 0;
}

/** Точка сокращения, если она же и конец предложения. */
export const endDot = (s, i) => (/^\s*$/.test(s.slice(i)) || /^\s+["(]?\p{Lu}/u.test(s.slice(i)) ? "." : "");

/** Сокращения. «~» — пробел, которого может не быть. «!» — фразу не кончает. */
export const abbreviations = (list) => list.map(([src, word]) => [re(`(?<![${L}\\d])(?:${src.replace(/~/g, " ?")})`), word]);
export function expand(s, rules) {
  for (const [rule, word] of rules) {
    s = s.replace(rule, (x, ...a) => (word.startsWith("!") ? word.slice(1) : word + (x.endsWith(".") ? endDot(a.at(-1), a.at(-2) + x.length) : "")));
  }
  return s;
}

/** Мусор, сущности, почта и ссылки. w — слова языка. */
export function open(text, w) {
  const ENTITIES = {
    amp: ` ${w.and} `, nbsp: " ", lt: ` ${w.less} `, gt: ` ${w.more} `, mdash: " – ", ndash: " – ", hellip: "…", shy: "",
    quot: '"', "#39": "'", apos: "'", laquo: '"', raquo: '"', ldquo: '"', rdquo: '"', bdquo: '"', lsquo: "'", rsquo: "'",
    "#8211": " – ", "#8212": " – ", "#8217": "'", "#8220": '"', "#8221": '"', "#8222": '"', "#160": " ", "#8239": " ", euro: "€", deg: "°", times: "×",
  };
  const host = (h) => h.split(".").join(` ${w.dot} `).replace(/[-_]/g, " ");
  let s = text.replace(/&(#?\w+);/g, (x, name) => ENTITIES[name.toLowerCase()] ?? " ");
  s = s.replace(/[\u00ad\u200b]/g, "").replace(/[\u00a0\u2009\u202f]/g, " ").replace(/[’‘]/g, "'").replace(/[«»“”„"]/g, '"');
  s = s.replace(/\[\/?[a-z0-9_-]+(?:\s[^\]]*)?\]/gi, " ").replace(/\[\d+\]/g, " ");
  s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ");
  s = s.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (x) => host(x.replace("@", ` ${w.at} `)));
  s = s.replace(/\bhttps?:\/\/(?:www\.)?([^\s/<>"]+)(\/\S*)?/gi, (x, h) => host(h.replace(/[.,;:]$/, "")) + (/[.,;:]$/.test(x) ? x.at(-1) : ""));
  return s.replace(/\bwww\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi, (x, h) => host(h));
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const letters = (s) => Object.fromEntries(s.split(" ").map((x, i) => [LETTERS[i], x.replace(/_/g, " ")]));

/** Аббревиатуры по буквам, оставшиеся знаки и лишние пробелы. */
export function close(s, w) {
  const spell = (x) => [...x.toUpperCase()].map((c) => w.letters[c]).join(" ");
  s = s.replace(re(`(?<![${L}\\d])(?:${w.spelled.join("|")})${END}`), spell).replace(/(?<![\p{L}\d])[BCDFGHJKLMNPQRSTVWXZ]{2,5}(?![\p{L}\d])/gu, spell);
  s = s.replace(/\s*&\s*/g, ` ${w.and} `).replace(/(\s)\+\s?(?=\S)/g, `$1${w.plus} `).replace(/\+(?=\s|[.,;:!?)]|$)/g, ` ${w.plus}`);
  s = s.replace(/\s=\s/g, ` ${w.equals} `).replace(/(^|\s)~\s?/g, `$1${w.about} `);
  s = s.replace(/%/g, " procent").replace(/€/g, " euro").replace(/[©®™]/g, " ").replace(/[*_`#|~^]/g, " ");
  return s.replace(/\s+([.,;:!?…])/g, "$1").replace(/"\s+([^"]*?)\s+"/g, '"$1"').replace(/\s+/g, " ").trim();
}
