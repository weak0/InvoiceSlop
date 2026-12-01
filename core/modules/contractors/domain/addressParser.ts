export interface ParsedPolishAddress {
  address: string;
  postalCode: string;
  city: string;
}

export function parsePolishAddress(rawAddress: string): ParsedPolishAddress {
  const cleaned = (rawAddress || '').replace(/\r?\n/g, ', ').trim();
  // Match pattern like "UL. MARSZAŁKOWSKA 10/5, 00-001 WARSZAWA" or "00-001 Warszawa, ul. Prosta 1"
  const zipMatch = cleaned.match(/(\d{2}-\d{3})\s+([^,]+)/);
  if (zipMatch) {
    const postalCode = zipMatch[1].trim();
    const city = zipMatch[2].trim();
    const streetPart = cleaned
      .replace(zipMatch[0], '')
      .replace(/^[\s,]+|[\s,]+$/g, '')
      .trim();
    return {
      address: streetPart || cleaned,
      postalCode,
      city,
    };
  }
  return {
    address: cleaned,
    postalCode: '',
    city: '',
  };
}
