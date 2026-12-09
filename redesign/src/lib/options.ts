// Option lists for the application profile. Country codes are ISO 3166 alpha-3, as iris-api stores them.
export const COUNTRIES: [string, string][] = ([
  ["ARG", "Argentina"], ["AUS", "Australia"], ["AUT", "Austria"], ["BEL", "Belgium"], ["BRA", "Brazil"], ["CAN", "Canada"],
  ["CHL", "Chile"], ["CHN", "China"], ["COL", "Colombia"], ["CZE", "Czechia"], ["DNK", "Denmark"], ["EGY", "Egypt"],
  ["EST", "Estonia"], ["ETH", "Ethiopia"], ["FIN", "Finland"], ["FRA", "France"], ["DEU", "Germany"], ["GHA", "Ghana"],
  ["GRC", "Greece"], ["HKG", "Hong Kong"], ["HUN", "Hungary"], ["IND", "India"], ["IDN", "Indonesia"], ["IRL", "Ireland"],
  ["ISR", "Israel"], ["ITA", "Italy"], ["JPN", "Japan"], ["KEN", "Kenya"], ["MYS", "Malaysia"], ["MEX", "Mexico"],
  ["MAR", "Morocco"], ["NLD", "Netherlands"], ["NZL", "New Zealand"], ["NGA", "Nigeria"], ["NOR", "Norway"], ["PAK", "Pakistan"],
  ["PER", "Peru"], ["PHL", "Philippines"], ["POL", "Poland"], ["PRT", "Portugal"], ["ROU", "Romania"], ["RWA", "Rwanda"],
  ["SAU", "Saudi Arabia"], ["SEN", "Senegal"], ["SGP", "Singapore"], ["ZAF", "South Africa"], ["KOR", "South Korea"], ["ESP", "Spain"],
  ["SWE", "Sweden"], ["CHE", "Switzerland"], ["TWN", "Taiwan"], ["TZA", "Tanzania"], ["THA", "Thailand"], ["TUR", "Türkiye"],
  ["UGA", "Uganda"], ["UKR", "Ukraine"], ["ARE", "United Arab Emirates"], ["GBR", "United Kingdom"], ["USA", "United States"],
  ["VNM", "Vietnam"], ["ZMB", "Zambia"], ["ZWE", "Zimbabwe"],
] as [string, string][]).sort((a, b) => a[1].localeCompare(b[1]));
export const countryName = (code: string) => COUNTRIES.find(([c]) => c === code)?.[1] ?? code;

export const GENDERS = [["female", "Female"], ["male", "Male"], ["non_binary", "Non-binary"], ["prefer_not_to_say", "Prefer not to say"]] as const;
export const ETHNICITIES = [
  ["black", "Black or African"], ["east_asian", "East Asian"], ["hispanic", "Hispanic or Latino"], ["middle_eastern", "Middle Eastern or North African"],
  ["south_asian", "South Asian"], ["southeast_asian", "Southeast Asian"], ["white", "White"], ["mixed", "Two or more"], ["prefer_not_to_say", "Prefer not to say"],
] as const;
export const ARRANGEMENTS = [["remote", "Remote"], ["hybrid", "Hybrid"], ["in_office", "In office"]] as const;
export const PROFICIENCY = [
  ["native_bilingual", "Native or bilingual"], ["full_professional", "Full professional"], ["professional_working", "Professional working"],
  ["limited_working", "Limited working"], ["elementary", "Elementary"],
] as const;
export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NGN", "KES", "ZAR", "GHS", "INR", "SGD", "AED", "JPY", "CHF", "SEK", "BRL", "MXN"];
