// Normalize an Egyptian phone number to international format for wa.me links.
// "01025634680" / "+20 102 563 4680" / "201025634680" -> "201025634680"
export function waNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  const local = digits.replace(/^20/, '').replace(/^0+/, '');
  return `20${local}`;
}
