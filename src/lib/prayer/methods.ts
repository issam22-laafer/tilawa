/** Default Aladhan calculation method per ISO country code (spec 6.7). */
const METHOD_BY_COUNTRY: Record<string, number> = {
  MA: 21,
  DZ: 19,
  TN: 18,
  SA: 4,
  AE: 16,
  KW: 9,
  QA: 10,
  BH: 8,
  OM: 8,
  JO: 23,
  EG: 5,
  TR: 13,
  MY: 17,
  ID: 20,
  SG: 11,
  FR: 12,
  RU: 14,
  PT: 22,
  IR: 7,
  PK: 1,
  IN: 1,
  BD: 1,
  AF: 1,
  US: 2,
  CA: 2,
  GB: 15,
};

const HANAFI_COUNTRIES = new Set(["PK", "IN", "BD", "AF"]);

export const DEFAULT_METHOD = 3; // Muslim World League

export function methodForCountry(cc?: string | null): number {
  return (cc && METHOD_BY_COUNTRY[cc.toUpperCase()]) || DEFAULT_METHOD;
}

/** Aladhan `school`: 0 = Shafi'i/majority, 1 = Hanafi. */
export function schoolForCountry(cc?: string | null): 0 | 1 {
  return cc && HANAFI_COUNTRIES.has(cc.toUpperCase()) ? 1 : 0;
}
