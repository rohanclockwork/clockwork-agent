// 30 Dec: pack prices go up after midnight on 31 December 2026 (India time). Figures in facts.md are {{p:variant}} (price) and {{per:variant:tubes}} (price per tube),
// filled from the live shop on every rebuild, so the chat never quotes a price the shop does not charge.
export const CUT = 1798655400000; // 31 Dec 2026, 00:00 IST
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
export function fillPrices(text, catalogue) {
  const price = new Map(catalogue.flatMap(p => p.variants.map(v => [String(v.id), v.price])));
  return text.replace(/\{\{(p|per):(\d+)(?::(\d))?\}\}/g, (_, k, id, n) => (price.has(id) ? inr(k === 'per' ? price.get(id) / +n : price.get(id)) : 'the price on the product page'));
}
const RULES = 'Say it once, only when prices, packs or offers come up. Never hurry anyone: no "last chance", "hurry" or "don\'t miss out". Do not say the FIRST5 code ends. Orders already placed keep their price.';
export function priceNote(now = Date.now()) {
  if (now < CUT) return `Prices (today only): our preview pack prices end tonight at midnight, India time. If the shopper asks about prices, packs, value, offers or whether prices are changing, say so plainly. From tomorrow: Enamel Reserve 2 tubes ₹1,899, 3 tubes ₹2,799, 4 tubes ₹3,699 (today ₹1,749, ₹2,499, ₹3,249). Daily, Super Sensitive and Gum Care 3 tubes ₹1,899, 4 tubes ₹2,499 (today ₹1,849, ₹2,399). One tube of anything and the 2-tube packs of Daily, Super Sensitive and Gum Care stay the same. ${RULES}`;
  if (now < CUT + 15 * 864e5) return `Prices: our preview pack prices ended at midnight on 30 December 2026, so some 2, 3 and 4 tube packs cost a little more now. Single tubes did not change, and a pack still costs less per tube. Mention this only if the shopper asks why a price changed. Quote today's prices only, from the catalogue. ${RULES}`;
  return '';
}
