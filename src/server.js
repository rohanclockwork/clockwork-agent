// Ask Clockwork: the Clockwork website agent. POST /chat from the site's chat panel; GET /health for Railway.
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { build, knowledge, startRefresh } from './knowledge.js';
import { TOOLS, run } from './tools.js';
import { check, FALLBACK } from './guard.js';
import { redact } from './privacy.js';
import { suggest } from './suggest.js';
import { priceNote, shipDay, shipNote } from './prices.js';
import { COMPLAINT, FOUNDER, answer, asksAmount, note, sorry, shareKind, shareProblems } from './share.js';

const PORT = process.env.PORT || 8080;
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://www.clockworkrituals.com,https://clockworkrituals.com,https://clockworkrituals.myshopify.com').split(',');
const FAST = process.env.MODEL_FAST || 'claude-haiku-5-5';
const DEEP = process.env.MODEL_DEEP || 'claude-sonnet-5-5';
const DAILY_BUDGET = +(process.env.DAILY_BUDGET_USD || 5);
const PER_HOUR = +(process.env.MESSAGES_PER_HOUR || 30);
// USD per million tokens: input, output, cache read, cache write (Anthropic list prices, Nov 2026).
const PRICE = { [FAST]: [0.10, 0.50, 0.01, 0.125], [DEEP]: [2, 10, 0.10, 2.5] };
const BUSY = "I'm having trouble right now. Please write to hello@clockworkrituals.com and our team will help.";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && ORIGINS.includes(o)) { res.set('Access-Control-Allow-Origin', o); res.set('Vary', 'Origin'); res.set('Access-Control-Allow-Headers', 'Content-Type'); res.set('Access-Control-Allow-Methods', 'POST, GET, OPTIONS'); }
  if (req.method === 'OPTIONS') return res.sendStatus(o && ORIGINS.includes(o) ? 204 : 403);
  next();
});

// Per-visitor rate limit and a daily spend cap, both in memory (one Railway instance).
const hits = new Map();
let spend = { day: new Date().toISOString().slice(0, 10), usd: 0 };
function limited(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  arr.push(now); hits.set(ip, arr); return arr.length > PER_HOUR;
}
function addCost(model, u) {
  const today = new Date().toISOString().slice(0, 10); if (spend.day !== today) spend = { day: today, usd: 0 };
  const p = PRICE[model] || PRICE[DEEP];
  spend.usd += ((u.input_tokens || 0) * p[0] + (u.output_tokens || 0) * p[1] + (u.cache_read_input_tokens || 0) * p[2] + (u.cache_creation_input_tokens || 0) * p[3]) / 1e6;
}
const overBudget = () => spend.day === new Date().toISOString().slice(0, 10) && spend.usd >= DAILY_BUDGET;

// 19 Dec: science questions now go to the fast model (signature answers in facts.md); the deep model is kept for safety, health and comparisons.
const DEEP_RE = /\b(safe|safety|side[- ]?effects?|toddler|baby|infant|pregnan\w*|breastfeed\w*|allerg\w*|better than|fang|perfora|bentodent|salt|dente91|aclaim|himalaya|toxic|cancer|swallow\w*)\b/i;

function cleanHistory(msgs) {
  if (!Array.isArray(msgs)) return null;
  const out = msgs.slice(-16).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (out.length && out[0].role !== 'user') out.shift();
  return out.length && out.at(-1).role === 'user' ? out : null;
}

function systemFor(page, memory, extra = '') {
  const ctx = [
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    page?.type ? `The shopper is on: ${String(page.type).slice(0, 40)}${page.handle ? ` (${String(page.handle).slice(0, 80)})` : ''}.` : '',
    Array.isArray(memory) && memory.length ? `What this shopper asked us to remember (from their device): ${memory.slice(0, 10).map(f => String(f).slice(0, 120)).join('; ')}.` : '',
    priceNote(),
    shipNote(),
    extra,
  ].filter(Boolean).join('\n');
  return [
    { type: 'text', text: knowledge().pack, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: ctx || 'No page context.' },
  ];
}

// The chat panel cannot draw tables: turn each row into a list line. Sentences about our own cards or tools are removed.
export function untable(t) {
  const L = String(t || '').split('\n'), out = []; let head = null;
  const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  for (let i = 0; i < L.length; i++) {
    const row = /^\s*\|.*\|\s*$/.test(L[i]);
    if (row && /^\s*\|[\s:|-]+\|\s*$/.test(L[i + 1] || '')) { head = cells(L[i]); i++; continue; }
    if (row && head) { const c = cells(L[i]); out.push(`- **${c[0].replace(/\*\*/g, '')}**: ` + c.slice(1).map((v, k) => (v ? `${head[k + 1] || ''} ${v}`.trim() : '')).filter(Boolean).join('; ')); continue; }
    if (!row) head = null; out.push(L[i]);
  }
  return out.join('\n');
}
const META = /\b(I've|I have|I'll) (put|added|shown|placed|included|show|add|put up)\b[^.!?]*\b(cards?|below|chat)\b|\b(the|my|our) tool (works|gives|suggests|returned|says|uses|picks|only|doesn't|can't)\b|\bcards? (is|are|for [^.!?]*) (shown )?below\b/i;
export const noMeta = t => String(t || '').replace(/^\s*(\[\s*[a-z]+_?[a-z]*\s*:.*\]|\[?(show_products|recommend_bag|search_catalogue)\b.*)\s*$/gm, '').split('\n').map(l => l.split(/(?<=[.!?])\s+/).filter(x => !META.test(x)).join(' ')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
// The chat panel reads a block as a list only when it stands alone, so put a blank line around every list.
// 25 Dec: Oil Pulling is made with nanoXIM·CarePowder, never CarePaste. Correct the name in sentences about the oil.
export function oilForm(t, question = '', handle = '') {
  const OTHER = /\b(toothpastes?|pastes?|mouth ?wash|rinse|daily|enamel|sensitive|gum|kids|all|every|compare|range)\b/i;
  // The product a line belongs to is the last one named; a question only about the oil starts on the oil.
  let oil = !OTHER.test(question) && (/\boil\b/i.test(question) || /oil-pulling/.test(handle));
  const NAME = /\b(Oil Pulling|Mouthwash|toothpastes?|Daily|Enamel Reserve|Super Sensitive|Gum Care|Kids)\b/gi;
  return String(t || '').split(/(?<=[.!?])(?=\s)|(?=\n)/).map(x => {
    const names = [...x.matchAll(NAME)].map(m => /^oil/i.test(m[1]));
    if (names.length) oil = names.at(-1);
    return oil && !names.includes(false) && !/\d\s?%|FLUIDINOVA/.test(x) ? x.replace(/CarePaste/g, 'CarePowder') : x;
  }).join('');
}
const isItem = l => /^\s*([-*]|\d+\.)\s/.test(l);
export function tidyLists(t) {
  const out = []; for (const l of String(t || '').split('\n')) { const prev = out.at(-1); if (prev !== undefined && prev.trim() && l.trim() && isItem(prev) !== isItem(l) && !/^\s{2,}/.test(l)) out.push(''); out.push(l); }
  return out.join('\n');
}
// 24 Dec: text written after a tool call often says the same thing again. Drop later sentences that mostly repeat an earlier one.
const STOP = new Set('a an and are as at be but by can for from if in is it its of on or our so that the their then they this to us we with you your'.split(' '));
const wordsOf = t => new Set(t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)));
export function dropRepeats(first, later) {
  const seen = first.split(/(?<=[.!?])\s+|\n+/).map(wordsOf).filter(w => w.size > 2);
  return later.split(/\n{2,}/).map(par => /^\s*([-*]|\d+\.)\s/m.test(par) ? par : par.split(/(?<=[.!?])\s+/).filter(s => {
    const w = wordsOf(s); if (w.size < 3) return true;
    return !seen.some(e => [...w].filter(x => e.has(x)).length / Math.min(w.size, e.size) >= 0.6);
  }).join(' ')).filter(p => p.trim()).join('\n\n');
}

async function converse(model, system, messages, ctx, plain = false) {
  const msgs = messages.map(m => ({ ...m }));
  // 19 Dec: keep the text written before a tool call too (the model often answers, then shows cards).
  const said = [];
  for (let i = 0; i < 6; i++) {
    // 25 Dec: these models think before they write, and thinking counts towards max_tokens. At 1200 replies were cut mid-word or came back empty.
    const ask = max => client.messages.create({ model, max_tokens: max, output_config: { effort: model === DEEP ? 'medium' : 'low' }, ...(plain ? { thinking: { type: 'disabled' } } : {}), system, tools: TOOLS, messages: msgs });
    let r = await ask(6000); addCost(model, r.usage || {});
    if (r.stop_reason === 'max_tokens') { r = await ask(16000); addCost(model, r.usage || {}); }
    ctx.stops = [...(ctx.stops || []), r.stop_reason]; ctx.out = (ctx.out || 0) + (r.usage?.output_tokens || 0); ctx.think = (ctx.think || 0) + (r.usage?.output_tokens_details?.thinking_tokens || 0);
    ctx.blocks = [...(ctx.blocks || []), r.content.map(b => b.type + ':' + (b.text || b.thinking || JSON.stringify(b.input || '')).length).join(',')];
    const part = r.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    if (r.stop_reason !== 'tool_use') {
      // 20 Dec: if the final text repeats what was said before the tool call, keep only the final text.
      const key = t => t.replace(/\s+/g, ' ').slice(0, 60).toLowerCase();
      const kept = part ? said.filter(x => key(x) !== key(part) && !part.includes(x.slice(0, 80))) : said;
      // A full answer already given before the cards does not need a short second ending.
      const before = kept.join('\n\n'); if (before.length >= 200 && /[.!?]$/.test(before) && part.length < before.length * 0.4) return noMeta(before);
      let text = [...kept, kept.length ? dropRepeats(kept.join('\n\n'), part) : part].filter(Boolean).join('\n\n').trim();
      // Never show a half sentence: anything that did not end on its own is treated as unfinished and asked for again.
      if (r.stop_reason === 'max_tokens') return '';
      return noMeta(text);
    }
    if (part) said.push(part);
    ctx.toolin = (ctx.toolin || 0) + JSON.stringify(r.content.filter(b => b.type === 'tool_use').map(b => b.input)).length; ctx.said = said.join(' ').length;
    msgs.push({ role: 'assistant', content: r.content });
    const results = [];
    for (const b of r.content) if (b.type === 'tool_use') {
      let out; try { out = await run(b.name, b.input || {}, ctx); } catch (e) { out = { error: 'tool failed' }; }
      results.push({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(out).slice(0, 8000) });
    }
    msgs.push({ role: 'user', content: results });
  }
  return said.join('\n\n').trim();
}

app.get('/health', (req, res) => res.json({ ok: true, knowledge_words: knowledge().pack.split(/\s+/).length, products: knowledge().catalogue.length, spend_today_usd: +spend.usd.toFixed(3) }));

// 20 Dec: if the model named products but forgot the cards, show them anyway (benefit answer -> buy in one step).
const NAMED = [[/\bOil[- ]?Pulling\b/i, 67829013643455], [/\bMouthwash\b(?![^.]{0,20}Cinnamon)/i, 67829013676223], [/\bMouthwash\b[^.]{0,20}Cinnamon/i, 67829013708991], [/\bKids\b/, 45143289528511], [/\bEnamel Reserve\b/i, 67823587492031], [/\bSuper Sensitive\b/i, 67823587426495], [/\bGum Care\b/i, 67823587459263], [/\bBold Cinnamon\b/i, 68139517542591], [/\bSpearmint\b(?! (leaf )?oil)/i, 68139517509823], [/\bDaily\b/, 68139516854463]];
// 24 Dec: a reply that is empty or stops at a colon is unfinished; ask for the whole answer once more.
// 25 Dec: a reply that only points at the cards ("Those are the four…") means the answer itself was never written.
const unfinished = t => !t || !t.trim() || (t.length < 260 && /^(those|these|here) (are|is)\b|\b(listed|covered|shown|set out|laid out|compared|outlined)\b[^.!?]{0,60}\b(above|below|earlier)\b/i.test(t.trim()) && !/\n\s*[-*]/.test(t)) || /[:,;]\**\s*$/.test(t.trim());
const BUYQ = /\b(hydroxyapatite|nhap|nano|enamel|toothpaste|paste|remineral\w*|fluoride|nanoxim|carepaste|teeth|tooth|cavit\w*|sensitiv\w*|gum)\b/i;
async function autoCards(reply, ctx, question, handle = '', pitched = false) {
  const KID = /orange|vanilla/i.test(question || '') || (/orange-vanilla/.test(handle) && !/strawberry|watermelon/i.test(question || '')) ? 45143289495743 : 45143289528511;
  const MOUTH = /cinnamon/i.test(question || '') || (/mouthwash-cinnamon/.test(handle) && !/peppermint/i.test(question || '')) ? 67829013708991 : 67829013676223;
  if (!reply) return reply;
  if (/\b(pregnan\w*|breastfeed\w*|allerg\w*)\b/i.test(question || '')) { ctx.cards = []; return reply; }
  // Order, refund and delivery questions are service, not shopping: no product cards. 30 Dec: nor for a complaint, or a question about what our percentage really is.
  if (ctx.quiet || COMPLAINT.test(question || '') || /\b(my|the|an?) (order|parcel|package|refund|return)\b|\brefund|\border (status|number|id)\b|\b(mera|meri) order\b|\b(damaged|leaking|wrong item|talk to (a |an )?(person|human|agent)|complaint)\b/i.test(question || '')) { ctx.cards = []; return reply; }
  // 25 Dec: one card for each product the shopper asked about (up to 4); otherwise the first two the reply names.
  const ASKED = [[/\boil\b/i, 67829013643455], [/\b(mouth ?wash|rinse)\b/i, MOUTH], [/\b(kids?|child(ren)?)\b/i, KID], [/\benamel re[sv]\w*/i, 67823587492031], [/\bsensitive\b/i, 67823587426495], [/\bgum ?care\b/i, 67823587459263], [/^(?!.*mouth).*\bcinnamon\b/i, 68139517542591], [/\bspearmint\b/i, 68139517509823], [/\bdaily\b|^(?!.*mouth).*\bpeppermint\b/i, 68139516854463]];
  const FLAVOURS = new Set([68139517542591, 68139517509823]);
  const asked = ASKED.filter(([re]) => re.test(question || '')).map(([, id]) => id);
  if (ctx.cards.length) {
    // The model showed some cards itself: add any other product or flavour the shopper asked about by name, and put a named flavour first.
    const had = [...ctx.cards], key = c => (FLAVOURS.has(c.variant_id) ? String(c.variant_id) : c.title.split(',')[0]);
    if (asked.length) {
      await run('show_products', { items: asked.map(id => ({ variant_id: id })) }, ctx).catch(() => {});
      const extra = ctx.cards.slice(had.length).filter(c => !had.some(h => key(h) === key(c)));
      ctx.cards = [...extra.filter(c => FLAVOURS.has(c.variant_id)), ...had, ...extra.filter(c => !FLAVOURS.has(c.variant_id))].slice(0, 4);
    }
    // On a Kids or Mouthwash flavour page, show the flavour the shopper is looking at (household bags keep the tool's pick).
    if (!/\badults?\b/i.test(question || '')) for (const [a, b] of [[45143289528511, KID], [67829013676223, MOUTH]]) if (a !== b && ctx.cards.some(c => c.variant_id === a) && !ctx.cards.some(c => c.variant_id === b)) {
      const n = ctx.cards.length; await run('show_products', { items: [{ variant_id: b }] }, ctx).catch(() => {}); const add = ctx.cards.splice(n)[0]; if (add) ctx.cards = ctx.cards.map(c => (c.variant_id === a ? { ...add, quantity: c.quantity } : c));
    }
    return reply;
  }

  const named = NAMED.map(([re, id]) => [id, reply.search(re)]).filter(([id, at]) => at >= 0 && !FLAVOURS.has(id)).sort((x, y) => x[1] - y[1]).map(([id]) => (id === 45143289528511 ? KID : id === 67829013676223 ? MOUTH : id));
  const items = (asked.length ? asked.slice(0, 4) : named.slice(0, 2)).map(id => ({ variant_id: id }));
  if (items.length) { await run('show_products', { items }, ctx).catch(() => {}); return reply; }
  // A product or science answer that ends without a next step: add the two hero pastes and one easy question.
  if (/\?(\s|$)/.test(reply) || !(BUYQ.test(question || '') || /\b(enamel|remineralis\w*|nanoXIM)\b/i.test(reply))) return reply;
  await run('show_products', { items: [{ variant_id: 68139516854463 }, { variant_id: 67823587492031 }] }, ctx).catch(() => {});
  const [d, e] = [ctx.cards.find(c => c.variant_id === 68139516854463), ctx.cards.find(c => c.variant_id === 67823587492031)];
  if (!d || !e) return reply;
  // Once per chat, and never on the end of a doubt or a question about figures: there it reads as a sales pitch.
  if (pitched || /\d\s?%|\b(really|only|true|actual(ly)?|why|enough|prove|proof|tested|study|studies)\b/i.test(question || '')) return reply;
  return `${reply}\n\nTo try it: Daily (₹${d.price}) is our everyday paste for the whole family, and Enamel Reserve (₹${e.price}) has our highest level of nanoXIM·CarePaste, for extra enamel care. Free delivery, cash on delivery, ships ${shipDay()}. Is it just for you, or for the whole family?`;
}

// 25 Dec: Helpful / Not helpful taps. Logged as a question line so the nightly job adds them to the Sheet; personal details are stripped, no IP or visitor ID.
const rateHits = new Map();
app.post('/rate', (req, res) => {
  const o = req.headers.origin; if (!o || !ORIGINS.includes(o)) return res.status(403).json({ error: 'origin' });
  const hour = Math.floor(Date.now() / 3600e3), k = `${hour}:${req.ip}`; if (rateHits.size > 5000) rateHits.clear();
  const n = (rateHits.get(k) || 0) + 1; rateHits.set(k, n); if (n > 40) return res.status(429).json({ ok: false });
  const b = req.body || {}; if (b.rate !== 'up' && b.rate !== 'down') return res.status(400).json({ error: 'rate' });
  const str = (v, m) => redact(typeof v === 'string' ? v.slice(0, 1000) : '', m), pg = b.page || {};
  console.log(JSON.stringify({ evt: 'question', rating: b.rate, q: `RATED ${b.rate === 'up' ? 'HELPFUL' : 'NOT HELPFUL'}: ${str(b.q, 300)}`, page: [pg.type, pg.handle].filter(Boolean).map(x => String(x).slice(0, 80)).join(':') || undefined, a: str(b.a, 300) }));
  res.json({ ok: true });
});

app.post('/chat', async (req, res) => {
  const o = req.headers.origin; if (!o || !ORIGINS.includes(o)) return res.status(403).json({ error: 'origin' });
  if (limited(req.ip)) return res.status(429).json({ reply: "You've sent a lot of messages in a short time. Please try again in a little while." });
  const messages = cleanHistory(req.body?.messages); if (!messages) return res.status(400).json({ error: 'messages' });
  if (overBudget() || !process.env.ANTHROPIC_API_KEY) return res.json({ reply: BUSY, cards: [], actions: [] });

  const model = DEEP_RE.test(messages.at(-1).content) ? DEEP : FAST;
  const ctx = { cart: req.body?.cart, cards: [], actions: [] };
  // 30 Dec: a straight question about the mineral amount gets a straight answer; a complaint gets no sales.
  const asks = messages.filter(m => m.role === 'user').map(m => m.content), last = asks.at(-1), handle = String(req.body?.page?.handle || '');
  const share = shareKind(last, asks.slice(-3, -1).join(' '), handle), upset = COMPLAINT.test(last);
  if (share) share.again = messages.some(m => m.role === 'assistant' && /\b(1\.55|3\.1)%/.test(m.content));
  ctx.quiet = /^(yesno|smaller|exact|doubt|agree|what|enough)$/.test(share?.kind || '') || upset || FOUNDER.test(last);
  const plain = share || upset ? (upset ? sorry(share) : answer(share)) : FALLBACK;
  const system = systemFor(req.body?.page, req.body?.memory, note(share, upset));
  const verify = r => { const v = check(r + ' ' + ctx.cards.map(c => c.note).join(' '), asks.slice(-2).join(' '), !!share || asksAmount(last)); const p = [...shareProblems(r, share, upset), ...v.problems]; return { ok: !p.length, problems: p }; };
  const t0 = Date.now();
  try {
    let reply = await converse(model, system, messages, ctx);
    // A question about the whole range, or a comparison, can't be answered in a line or two.
    const broad = /\b(compare|comparison|difference|vs|versus|all (your |the )?(products?|toothpastes?|range)|every (sku|product)|in detail|everything about|full (list|range))\b/i.test(messages.at(-1).content);
    if (unfinished(reply) || (broad && reply.length < 220)) {
      ctx.retried = true; ctx.first = redact(reply || '', 200);
      const again = await converse(model, system, [...messages, { role: 'assistant', content: reply?.trim() || '...' }, { role: 'user', content: '[Not from the shopper] That reply was empty or stopped before the end. Write the complete answer now, in one message, with any list in full. Do not mention this note.' }], ctx);
      reply = unfinished(again) || (broad && again.length < 220) ? '' : again;
      // Last resort before "Sorry": the fast model answers afresh with thinking off, so every word it writes is the answer.
      if (!reply) { const third = await converse(FAST, system, messages, ctx, true); reply = unfinished(third) ? (unfinished(again) ? '' : again) : third; }
    }
    let verdict = verify(reply);
    let guarded = 'pass';
    if (!verdict.ok) {
      ctx.cards = [];
      const why = verdict.problems.map(p => `"${p.sentence}" (${p.why})`).join('; ');
      reply = await converse(model, system, [...messages, { role: 'assistant', content: reply || '...' }, { role: 'user', content: `[Claims check, not from the shopper] Your last reply broke the claims rules: ${why}. Rewrite the whole reply within the rules. Do not mention this check.` }], ctx);
      if (unfinished(reply)) reply = plain;
      verdict = verify(reply);
      guarded = verdict.ok ? 'rewritten' : 'blocked';
      if (!verdict.ok) { reply = plain; ctx.cards = []; }
    }
    if (guarded !== 'blocked') reply = await autoCards(reply, ctx, messages.at(-1).content, String(req.body?.page?.handle || ''), messages.some(m => m.role === 'assistant' && /To try it:/.test(m.content)));
    console.log(JSON.stringify({ evt: 'chat', model, ms: Date.now() - t0, guarded, stops: ctx.stops, out: ctx.out, think: ctx.think, said: ctx.said, blocks: ctx.blocks, first: ctx.first, toolin: ctx.toolin, retried: ctx.retried, problems: guarded === 'pass' ? undefined : verdict.problems.map(p => p.why), turns: messages.length, cards: ctx.cards.length, actions: ctx.actions.map(a => a.type), spend_today: +spend.usd.toFixed(3) }));
    // 18 Dec: what shoppers ask, with personal details stripped (see privacy.js). No IP, device or visitor ID.
    const pg = req.body?.page || {};
    console.log(JSON.stringify({ evt: 'question', q: redact(messages.at(-1).content), turn: Math.ceil(messages.length / 2), page: [pg.type, pg.handle].filter(Boolean).map(s => String(s).slice(0, 80)).join(':') || undefined, model: model === DEEP ? 'deep' : 'fast', guarded, products: ctx.cards.map(c => c.title).slice(0, 4), actions: ctx.actions.map(a => a.type), a: redact(reply, 300) }));
    reply = oilForm(reply, messages.at(-1).content, String(req.body?.page?.handle || ''));
    reply = tidyLists(untable(reply));
    res.json({ reply: reply || "Sorry, I couldn't answer that one. Please write to hello@clockworkrituals.com and our team will help.", cards: ctx.cards, actions: ctx.actions, suggestions: upset || FOUNDER.test(last) ? [] : suggest(reply, messages.filter(m => m.role === 'user').map(m => m.content), String(req.body?.page?.handle || '')), model: model === DEEP ? 'deep' : 'fast' });
  } catch (e) {
    console.error(JSON.stringify({ evt: 'chat_error', status: e.status, message: String(e.message).slice(0, 200) }));
    res.json({ reply: BUSY, cards: [], actions: [] });
  }
});

await build().catch(e => console.error('initial build failed', e));
startRefresh(1);   // 27 Nov: re-read the live shop every hour (products, prices, stock, guides, policies)
app.listen(PORT, () => console.log(JSON.stringify({ evt: 'listening', port: PORT, fast: FAST, deep: DEEP })));
