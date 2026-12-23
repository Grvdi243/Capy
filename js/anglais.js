// ============================================================
//  Ce que l'anglais a de particulier : les contractions (« I'm » = « I am ») et les nombres que
//  Scribe écrit en chiffres. Logique pure, testée (tests/anglais.test.mjs, tests/speech.test.mjs).
// ============================================================
// « 's » n'y est que pour les mots où il veut dire « is » : « my sister's name » est une possession
const LONG = {
  "i'm": "I am", "i'll": "I will", "i'd": "I would",
  "you're": "you are", "we're": "we are", "they're": "they are",
  "he's": "he is", "she's": "she is", "it's": "it is", "that's": "that is",
  "what's": "what is", "where's": "where is", "who's": "who is",
  "don't": "do not", "doesn't": "does not", "didn't": "did not",
  "isn't": "is not", "aren't": "are not", "can't": "cannot",
};
const upper = s => s[0].toUpperCase() + s.slice(1);

// Toutes les écritures de la phrase où au moins une contraction est dépliée
export function longForms(t) {
  let out = [""];
  for (const part of t.split(/(\s+)/)) {
    const m = part.match(/^([\p{L}']+)(.*)$/u);
    const long = m && LONG[m[1].toLowerCase()];
    const ways = long ? [part, (/^\p{Lu}/u.test(part) ? upper(long) : long) + m[2]] : [part];
    out = out.flatMap(s => ways.map(w => s + w));
  }
  return out.filter(s => s !== t);
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function inWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  const [unit, name] = n < 1000 ? [100, "hundred"] : [1000, "thousand"];
  return `${inWords(Math.floor(n / unit))} ${name}${n % unit ? ` ${inWords(n % unit)}` : ""}`;
}

// « It's $20 » → « It's twenty dollars », « 3:30 » → « three thirty », « 8:00 » → « eight o'clock »
export const numbersInWords = s => s
  .replace(/(\d),(?=\d{3}\b)/g, "$1")
  .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => `${inWords(+h)} ${+m ? (+m < 10 ? "oh " : "") + inWords(+m) : "o'clock"}`)
  .replace(/\$(\d{1,6})\b/g, (_, n) => `${inWords(+n)} ${+n === 1 ? "dollar" : "dollars"}`)
  .replace(/\b\d{1,6}\b/g, n => inWords(+n));
