/** Countries with their own helplines. Everyone else gets the general message. */
export const COUNTRIES = ["AR", "AU", "BR", "CA", "CL", "CO", "ES", "GB", "IE", "MX", "NZ", "PE", "PT", "US"] as const;
export type Country = (typeof COUNTRIES)[number];

/** Each entry is a full time zone name, or a group of them when it ends in "/". */
const TIME_ZONES: Record<Country, string[]> = {
  AR: ["America/Argentina/", "America/Buenos_Aires", "America/Catamarca", "America/Cordoba", "America/Jujuy", "America/Mendoza"],
  AU: ["Australia/", "Antarctica/Macquarie"],
  BR: [
    "America/Araguaina", "America/Bahia", "America/Belem", "America/Boa_Vista", "America/Campo_Grande", "America/Cuiaba",
    "America/Eirunepe", "America/Fortaleza", "America/Maceio", "America/Manaus", "America/Noronha", "America/Porto_Velho",
    "America/Recife", "America/Rio_Branco", "America/Santarem", "America/Sao_Paulo",
  ],
  CA: [
    "America/Atikokan", "America/Blanc-Sablon", "America/Cambridge_Bay", "America/Coral_Harbour", "America/Creston",
    "America/Dawson", "America/Dawson_Creek", "America/Edmonton", "America/Fort_Nelson", "America/Glace_Bay",
    "America/Goose_Bay", "America/Halifax", "America/Inuvik", "America/Iqaluit", "America/Moncton", "America/Montreal",
    "America/Rankin_Inlet", "America/Regina", "America/Resolute", "America/St_Johns", "America/Swift_Current",
    "America/Toronto", "America/Vancouver", "America/Whitehorse", "America/Winnipeg",
  ],
  CL: ["America/Coyhaique", "America/Punta_Arenas", "America/Santiago", "Pacific/Easter"],
  CO: ["America/Bogota"],
  ES: ["Africa/Ceuta", "Atlantic/Canary", "Europe/Madrid"],
  GB: ["Europe/London"],
  IE: ["Europe/Dublin"],
  MX: [
    "America/Bahia_Banderas", "America/Cancun", "America/Chihuahua", "America/Ciudad_Juarez", "America/Hermosillo",
    "America/Matamoros", "America/Mazatlan", "America/Merida", "America/Mexico_City", "America/Monterrey",
    "America/Ojinaga", "America/Tijuana",
  ],
  NZ: ["Pacific/Auckland", "Pacific/Chatham"],
  PE: ["America/Lima"],
  PT: ["Atlantic/Azores", "Atlantic/Madeira", "Europe/Lisbon"],
  US: [
    "America/Indiana/", "America/Kentucky/", "America/North_Dakota/", "America/Adak", "America/Anchorage", "America/Boise",
    "America/Chicago", "America/Denver", "America/Detroit", "America/Indianapolis", "America/Juneau",
    "America/Los_Angeles", "America/Louisville", "America/Menominee", "America/Metlakatla", "America/New_York",
    "America/Nome", "America/Phoenix", "America/Sitka", "America/Yakutat", "Pacific/Honolulu",
  ],
};

/**
 * Where the visitor probably is. The time zone comes first: it says where the device is, a VPN
 * does not change it, and it never leaves the browser. The language only says where someone may
 * be from, so it counts only when the time zone says nothing. Undefined means "we don't know",
 * which is better than sending someone in danger to a number that does not work there.
 */
export function guessCountry(timeZone: string | undefined, languages: readonly string[]): Country | undefined {
  if (timeZone?.includes("/") && !timeZone.startsWith("Etc/")) {
    return COUNTRIES.find((country) =>
      TIME_ZONES[country].some((zone) => (zone.endsWith("/") ? timeZone.startsWith(zone) : timeZone === zone)),
    );
  }
  // "pt" alone is only the language: it must not become PT, the country.
  return languages.map((language) => language.split("-").slice(1).at(-1)?.toUpperCase()).find(isCountry);
}

export function isCountry(value: string | undefined): value is Country {
  return COUNTRIES.some((country) => country === value);
}
