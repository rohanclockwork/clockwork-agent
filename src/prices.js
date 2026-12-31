// Figures in facts.md are {{p:variant}} (price) and {{per:variant:tubes}} (price per tube),
// filled from the live shop on every rebuild, so the chat never quotes a price the shop does not charge.
export const CUT = 1798655400000; // 31 Dec 2026, 00:00 IST
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
export function fillPrices(text, catalogue) {
  const price = new Map(catalogue.flatMap(p => p.variants.map(v => [String(v.id), v.price])));
  return text.replace(/\{\{(p|per):(\d+)(?::(\d))?\}\}/g, (_, k, id, n) => (price.has(id) ? inr(k === 'per' ? price.get(id) / +n : price.get(id)) : 'the price on the product page'));
}
const RULES = 'Never hurry anyone: no "last chance", "hurry" or "don\'t miss out". Never call the old price an offer or a discount. Orders already placed keep their price.';
// 31 Dec: everything sells at MRP except Daily (₹699) and Kids. Packs of 2, 3 and 4 save more.
export function priceNote(now = Date.now()) {
  if (now < CUT + 15 * 864e5) return `Prices: from 31 December 2026 Super Sensitive, Gum Care, Enamel Reserve, Mineral Mouthwash and Oil Pulling sell at their printed MRP. Clockwork Daily did not change: it is below its MRP. The saving is on packs: ₹99 on a pack of 2, ₹198 on a pack of 3, ₹297 on a pack of 4, now for Mineral Mouthwash and Oil Pulling too. Kids prices did not change. If the shopper asks why the price of one of those products went up, say it in one plain sentence: the launch price has ended and it now sells at the MRP printed on the pack. Then give the pack saving. Quote today's prices only, from the catalogue. ${RULES}`;
  return '';
}

// 1 Jan 2027 (Rohan): these ship on a set day. It switches itself off at midnight IST after 6 January, together with the website's date.
export const SHIP_END = 1799260200000;
export const shipDay = (now = Date.now()) => (now < SHIP_END ? 'on 6 January 2027' : 'early January');
export function shipNote(now = Date.now()) {
  if (now >= SHIP_END) return 'Shipping dates: pre-orders ship early January. Never promise a day.';
  return `Shipping dates: Clockwork Daily Peppermint, Daily Bold Cinnamon Mint, Super Sensitive and Enamel Reserve ship on 6 January 2027. Say "ships on 6 January", never "early January", for these four. Gum Care, Daily Spearmint, Mineral Mouthwash and Oil Pulling ship early January: never give a day for them. Kids ships now. If the shopper has not said what they ordered, give both lines in one short sentence. This is the day it leaves us, not the day it arrives: for arrival, add the usual delivery time from the shipping policy and say it is usual, not promised.`;
}
