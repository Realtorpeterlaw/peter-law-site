// Single source of truth for the illustrative default mortgage rate shown by every calculator
// (Mortgage, BUY, BUY Condo Calc., Refinance, Rent vs Buy) and for the date printed next to it.
// To refresh: change DEFAULT_RATE_PCT and AS_OF together, rebuild. Nothing else to touch.
export const SITE_RATES = {
  DEFAULT_RATE_PCT: 4.50, // illustrative 5-year fixed, insured. Checked Dec 28, 2026: lowest published insured rates ~4.36–4.49% (Dec 24–27), big banks ~4.84–5.24%; 4.50 still fits, so only the date moved
  AS_OF: {
    iso: '2026-12-28',
    en: 'December 28, 2026',
    zh: '2026 年 12 月 28 日',
    fr: '28 décembre 2026',
  },
  HINT: {
    en: 'Illustrative 5-year fixed, as of December 28, 2026. Your lender sets your actual rate.',
    zh: '示例 5 年固定利率，截至 2026 年 12 月 28 日；实际利率以您的贷款机构为准。',
    fr: 'Taux fixe 5 ans indicatif, en date du 28 décembre 2026; votre prêteur fixe votre taux réel.',
  },
};
// Kept for the calculator disclaimers that already print the date.
export const RATE_DEFAULTS_AS_OF = SITE_RATES.AS_OF;
