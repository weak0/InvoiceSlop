const ONES = [
  '',
  'jeden',
  'dwa',
  'trzy',
  'cztery',
  'pięć',
  'sześć',
  'siedem',
  'osiem',
  'dziewięć',
];

const TEENS = [
  'dziesięć',
  'jedenaście',
  'dwanaście',
  'trzynaście',
  'czternaście',
  'piętnaście',
  'szesnaście',
  'siedemnaście',
  'osiemnaście',
  'dziewiętnaście',
];

const TENS = [
  '',
  'dziesięć',
  'dwadzieścia',
  'trzydzieści',
  'czterdzieści',
  'pięćdziesiąt',
  'sześćdziesiąt',
  'siedemdziesiąt',
  'osiemdziesiąt',
  'dziewięćdziesiąt',
];

const HUNDREDS = [
  '',
  'sto',
  'dwieście',
  'trzysta',
  'czterysta',
  'pięćset',
  'sześćset',
  'siedemset',
  'osiemset',
  'dziewięćset',
];

interface GroupForms {
  singular: string;
  plural234: string;
  pluralOthers: string;
}

const GROUPS: GroupForms[] = [
  { singular: '', plural234: '', pluralOthers: '' },
  { singular: 'tysiąc', plural234: 'tysiące', pluralOthers: 'tysięcy' },
  { singular: 'milion', plural234: 'miliony', pluralOthers: 'milionów' },
  { singular: 'miliard', plural234: 'miliardy', pluralOthers: 'miliardów' },
];

function getPolishPluralForm(n: number, forms: GroupForms): string {
  if (n === 1) return forms.singular;
  const lastTwo = n % 100;
  const lastDigit = n % 10;
  if (lastTwo >= 12 && lastTwo <= 14) {
    return forms.pluralOthers;
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return forms.plural234;
  }
  return forms.pluralOthers;
}

function convertThreeDigits(num: number): string {
  const h = Math.floor(num / 100);
  const remainder = num % 100;
  const t = Math.floor(remainder / 10);
  const o = remainder % 10;

  const words: string[] = [];
  if (h > 0) words.push(HUNDREDS[h]);

  if (remainder >= 10 && remainder < 20) {
    words.push(TEENS[remainder - 10]);
  } else {
    if (t > 0) words.push(TENS[t]);
    if (o > 0) words.push(ONES[o]);
  }

  return words.join(' ');
}

function integerToPolishWords(value: number): string {
  const n = Math.floor(Math.abs(value));
  if (n === 0) return 'zero';

  const parts: string[] = [];
  let temp = n;
  let groupIndex = 0;

  while (temp > 0 && groupIndex < GROUPS.length) {
    const chunk = temp % 1000;
    if (chunk > 0) {
      const chunkWords = convertThreeDigits(chunk);
      const groupName = groupIndex > 0 ? getPolishPluralForm(chunk, GROUPS[groupIndex]) : '';
      parts.unshift([chunkWords, groupName].filter(Boolean).join(' '));
    }
    temp = Math.floor(temp / 1000);
    groupIndex++;
  }

  return parts.join(' ').trim();
}

export function amountToPolishWords(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const totalCents = Math.round(safeAmount * 100);
  const zloty = Math.floor(totalCents / 100);
  const grosze = totalCents % 100;

  const zlotyWords = integerToPolishWords(zloty);
  const groszeFormatted = String(grosze).padStart(2, '0');

  return `${zlotyWords} PLN ${groszeFormatted}/100`;
}
