/**
 * Shared text normalization utilities for geographic hierarchy & hospital records.
 * Preserves original raw strings in DB while ensuring dependent dropdowns
 * cleanly deduplicate case/whitespace variants (e.g. "TAMIL NADU" vs "Tamil Nadu").
 */

const KNOWN_CANONICAL_NAMES: Record<string, string> = {
  "andhra pradesh": "Andhra Pradesh",
  "arunachal pradesh": "Arunachal Pradesh",
  "assam": "Assam",
  "bihar": "Bihar",
  "chandigarh": "Chandigarh",
  "chhattisgarh": "Chhattisgarh",
  "chattisgarh": "Chhattisgarh",
  "dadra and nagar haveli": "Dadra and Nagar Haveli",
  "daman and diu": "Daman and Diu",
  "delhi": "Delhi",
  "goa": "Goa",
  "gujarat": "Gujarat",
  "haryana": "Haryana",
  "himachal pradesh": "Himachal Pradesh",
  "jammu and kashmir": "Jammu and Kashmir",
  "jharkhand": "Jharkhand",
  "karnataka": "Karnataka",
  "kerala": "Kerala",
  "ladakh": "Ladakh",
  "lakshadweep": "Lakshadweep",
  "madhya pradesh": "Madhya Pradesh",
  "maharashtra": "Maharashtra",
  "manipur": "Manipur",
  "meghalaya": "Meghalaya",
  "mizoram": "Mizoram",
  "nagaland": "Nagaland",
  "noida": "Noida",
  "odisha": "Odisha",
  "pondicherry": "Pondicherry",
  "puducherry": "Puducherry",
  "punjab": "Punjab",
  "rajasthan": "Rajasthan",
  "sikkim": "Sikkim",
  "tamil nadu": "Tamil Nadu",
  "telangana": "Telangana",
  "tripura": "Tripura",
  "uttar pradesh": "Uttar Pradesh",
  "uttarakhand": "Uttarakhand",
  "west bengal": "West Bengal",
};

const LOWERCASE_CONNECTORS = new Set(["and", "of", "the", "in", "on", "at"]);

export function cleanWhitespace(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\u00a0/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeGeoKey(value: unknown): string {
  const cleaned = cleanWhitespace(value).toLowerCase();
  return cleaned;
}

export function normalizeStateKey(value: unknown): string {
  const cleaned = normalizeGeoKey(value);
  if (cleaned === "chattisgarh") return "chhattisgarh";
  return cleaned;
}

export function toDisplayGeoName(value: unknown): string {
  const cleaned = cleanWhitespace(value);
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  if (KNOWN_CANONICAL_NAMES[lower]) {
    return KNOWN_CANONICAL_NAMES[lower];
  }
  // If string is ALL CAPS or all lowercase, apply clean Title Case
  const isAllUpper = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned);
  const isAllLower = cleaned === cleaned.toLowerCase() && /[a-z]/.test(cleaned);
  if (!isAllUpper && !isAllLower) {
    return cleaned;
  }
  return cleaned
    .split(" ")
    .map((word, index) => {
      if (!word) return "";
      const lw = word.toLowerCase();
      if (index > 0 && LOWERCASE_CONNECTORS.has(lw)) return lw;
      // Handle parenthesized parts like (w) or (e)
      if (word.startsWith("(") && word.length > 1) {
        return "(" + word.slice(1).charAt(0).toUpperCase() + word.slice(2).toLowerCase();
      }
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    })
    .join(" ");
}

export function cleanPincode(value: unknown): string {
  const cleaned = cleanWhitespace(value);
  if (!cleaned) return "";
  return cleaned.replace(/\s+/g, "");
}
