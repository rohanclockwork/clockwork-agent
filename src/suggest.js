// 25 Dec: up to three tappable follow-ups under each reply. Chosen by topic, with no extra model call. Anything already asked is left out.
const POOLS = [
  [/\b(order|parcel|refund|return|damaged|leaking|complaint|tracking)\b/i, []],
  [/\b(pregnan\w*|breastfeed\w*|allerg\w*|bleed\w*|swollen|swallow\w*)\b/i, ['What are the ingredients?']],
  [/\bkids?\b|\bchild|\btoddler/i, ['Which flavours do you have for kids?', 'From what age can my child use it?', 'Which pack suits my household?']],
  [/\bmouth ?wash|\brinse/i, ['How do I use the mouthwash?', 'Can I use it with my toothpaste?', 'What does nanoXIM do in a mouthwash?']],
  [/\boil pull|\boil\b/i, ['How do I oil pull?', 'Can I use it with my toothpaste?', 'What does nanoXIM do in oil pulling?']],
  [/\bsensitiv/i, ['What is in Super Sensitive?', 'Super Sensitive or Enamel Reserve?', 'Which pack suits my household?']],
  [/\bgum ?care|\bgums?\b/i, ['What is in Gum Care?', 'Which toothpaste is right for me?', 'Which pack suits my household?']],
  [/\bnano|\bhydroxy|\bnhap|\bfluoride|\benamel|\bsafe|%|\bxylitol|\bingredient/i, ['What does nanoXIM do for my teeth?', 'Daily or Enamel Reserve?', 'Is nano-hydroxyapatite safe?', 'What does xylitol do?']],
  [/\bprice|\bpack|\bcost|\boffer|\bdiscount|\bcode|\bdeliver|\bcash on/i, ['Which pack is the best value?', 'When will it ship?', 'How does cash on delivery work?']],
];
const DEFAULT = ['Which toothpaste is right for me?', 'What does nanoXIM do for my teeth?', 'Which pack suits my household?'];
const key = q => new Set(q.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !['what', 'does', 'which', 'your', 'with', 'have', 'from', 'will', 'much', 'clockwork'].includes(w)));
export function suggest(reply, asked, handle = '') {
  if (!reply) return [];
  const q = asked.at(-1) || '', out = [], done0 = [];
  const pool = (POOLS.find(([re]) => re.test(q)) || POOLS.find(([re]) => re.test(handle.replace(/-/g, ' '))) || [null, DEFAULT])[1];
  if (!pool.length) return [];
  if (/\b(use|using|swish|how long)\b/i.test(q)) done0.push('How do I use the mouthwash?', 'How do I oil pull?');
  // The reply ends by asking who it is for: let them answer with a tap.
  if (/\b(just (for )?you|for you)\b[^?]*\b(family|household|home)\b[^?]*\?\s*$/i.test(reply)) out.push('Just for me', 'For the whole family');
  const done = asked.map(key);
  for (const s of pool.length === 1 ? pool : [...pool, ...DEFAULT]) {
    if (out.length >= 3) break;
    const k = key(s);
    if (out.includes(s) || done0.includes(s) || done.some(d => k.size && [...k].filter(w => d.has(w)).length / k.size >= 0.6)) continue;
    out.push(s);
  }
  return out.slice(0, 3);
}
