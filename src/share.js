// 1 Jan 2027 (Rohan): anyone who asks what our 10% or 20% is gets the whole story, with the mineral figure (1.55% / 3.1% by weight), the lab study and the rod shape.
// This replaces the 30 Dec rule that the figure is never volunteered. It must still never say "Yes" to "is it 10% hydroxyapatite?".
// Kids, Mouthwash and Oil Pulling keep their own rules in facts.md.
const HAP = /\b(hydroxy\w*|n-?hap?|nano[- ]?ha\b|hap|mineral)\b/i;
const EXACT = /\b(how much|how many|actual(ly)?|exact(ly)?|real (amount|number|percentage|figure|share)|true (amount|number|percentage|figure)|what (is|'s|’s)? ?(the )?(percentage|percent|amount|concentration)|percentage of|amount of|concentration of|grams?|gm|kitna|kitni)\b/i;
export const SHARE_NO = /(?<![\d.])(1\.5\d?|15\.5|3\.1|1|1\.6|3)\s?(%|per ?cent|g\b)/i;
const TEN = /\b(10|20|ten|twenty)\s?(%|per ?cent)/i;
const OTHER = /\b(kids?|child(ren)?|mouth ?wash|rinse|oil)\b/i;
const UPSET = /\b(mis-?lead\w*|cheat\w*|false (advert\w*|claim\w*)|rip-?off|scam\w*|fraud\w*|fake|dishonest\w*|lying|liars?|lied|asci|consumer (court|forum|helpline)|legal (action|notice)|sue|complain\w*|money back|broken? (my |customer )?trust|lost (my )?trust|disappoint\w*|(won'?t|will not|never) (be )?(order\w*|buy\w*)( from)?|feel(ing)? (duped|fooled))\b/i;

// "Is this a scam?" is a new shopper's doubt, not a complaint: it needs a reassuring answer, not an apology.
const DOUBT = /^\s*(is|are)\b[^.!]*\b(scam|fake|fraud)\b|\b(is|are|r)\s+(this|it|you|u|we|they|clockwork|that|your)\b[^.!]*\b(scam\w*|fake|fraud\w*|cheat\w*|lying|mis-?lead\w*|fooling|genuine|legit)\b/i;
export const COMPLAINT = { test: q => UPSET.test(q || '') && !(DOUBT.test(q || '') && !/\b(i (feel|bought|paid)|my (money|order))\b/i.test(q)) };

// Which toothpaste the shopper means, so Super Sensitive and Gum Care are named too.
const which = (q, handle) => (/\bsensitive\b/i.test(q) ? 'Super Sensitive' : /\bgum\b/i.test(q) ? 'Gum Care' : /\b(daily|peppermint|spearmint|cinnamon)\b/i.test(q) ? 'Daily' : /super-sensitive/.test(handle) ? 'Super Sensitive' : /gum-care/.test(handle) ? 'Gum Care' : 'Daily');
export function shareKind(question, before = '', handle = '') {
  const s = kindOf(question, before, handle);
  return s ? { ...s, prod: s.er ? 'Enamel Reserve' : which(String(question || ''), handle) } : null;
}
// Any question about the amount of mineral (the whole range too): our own two figures are allowed in the reply.
export const asksAmount = q => HAP.test(q || '') && (EXACT.test(q) || TEN.test(q)) && !/\b(kids?|child(ren)?)\b/i.test(q);
function kindOf(question, before = '', handle = '') {
  const q = String(question || ''), all = `${before} ${q}`;
  if (/\b(each|every|all|variants?|range)\b/i.test(q) && !COMPLAINT.test(q)) return null; // a question about the whole range: the facts list every product
  if (OTHER.test(q) || (!/\b(daily|enamel|peppermint|sensitive|gum|toothpaste)\b/i.test(q) && /kids|mouthwash|oil-pulling/.test(handle))) return null;
  const er = !/(?<![\d.])1\.5\d?\s?(%|per)/i.test(q) && (/\benamel re[sv]\w*|\b20\s?(%|per ?cent)/i.test(q) || (/enamel-reserve/.test(handle) && !/\b(daily|peppermint|sensitive|gum)\b/i.test(q)) || (/\benamel re[sv]\w*/i.test(before) && !/\b(daily|peppermint)\b/i.test(q)));
  if (/\b(enough|do anything|too little|so little|make (a|any) difference)\b/i.test(q) && (HAP.test(all) || SHARE_NO.test(q) || TEN.test(q)) && !/\btubes?\b/i.test(q)) return { kind: 'enough', er, little: /\b(too|so) little\b/i.test(q) };
  if (SHARE_NO.test(q) && (HAP.test(all) || /carepaste|nanoxim|calculat|enough|\bdaily\b|enamel re[sv]/i.test(all))) return { kind: 'agree', er, right: (er ? /(?<![\d.])(3|3\.1|15\.5)\s?(%|per)/i : /(?<![\d.])(1\.5\d?|1\.6|15\.5)\s?(%|per|g\b)/i).test(q) };
  if (DOUBT.test(q) && !COMPLAINT.test(q) && !/\b(work|works|amazon|blinkit|packag\w*|order|website|site)\b/i.test(q) && (HAP.test(all) || TEN.test(all) || /nanoxim|carepaste/i.test(all))) return { kind: 'doubt', er };
  const both = /\b(daily|10\s?(%|per ?cent))/i.test(q) && /\b(enamel re[sv]\w*|20\s?(%|per ?cent))/i.test(q);
  if (both && (HAP.test(q) || /nanoxim|carepaste|percent|%/i.test(q)) && !COMPLAINT.test(q) && !/\b(study|trial|better|which|should i|for me|price|cost|another|other|brands?)\b/i.test(q)) return { kind: HAP.test(q) ? 'yesno' : 'what', er: false, both };
  // Another toothpaste's 5% or 10% nHAp against ours: our own story, never theirs.
  if (/\b\d+\s?(%|per ?cent)/i.test(q) && HAP.test(q) && /\b(another|other|brands?|sells?|better|vs|versus|compare\w*)\b/i.test(q) && !COMPLAINT.test(q) && !/\b(clockwork|study|trial)\b[^?]*\b(amazon|study|trial)\b/i.test(q)) return { kind: 'other', er };
  // A follow-up may leave the mineral unnamed ("how much exactly then?"), but only a short one, and never one about the recipe.
  const about = HAP.test(q) || (q.trim().split(/\s+/).length <= 6 && HAP.test(before));
  if (EXACT.test(q) && about && !/\b(formul\w*|recipe|ingredients?|tubes?\b.*\bneed|toothpaste should)\b/i.test(q) && !/\b(does|do|did)\b[^?]*\bwork\b|\bcost|\bprice/i.test(q)) return { kind: 'exact', er };
  if (TEN.test(q) && HAP.test(q) && !COMPLAINT.test(q) && !/\b(another|other|brands?|sells?|study|trial|vs|versus|compare\w*|difference|different|bought)\b/i.test(q)) return { kind: /\b(less|lower|smaller|imply|implies|not really|only)\b/i.test(q) ? 'smaller' : 'yesno', er };
  if (/\bwhat\b/i.test(q) && TEN.test(q) && /nanoxim|carepaste|powered by|(the|your|this|exactly is|is) (10|20)/i.test(q) && !COMPLAINT.test(q) && !/\b(do|study|vs)\b/i.test(q)) return { kind: 'what', er };
  return null;
}

const pct = s => (s.er ? '20%' : '10%'), name = s => s.prod || (s.er ? 'Enamel Reserve' : 'Daily'), hap = s => (s.er ? '3.1%' : '1.55%');
export const FOUNDER = /\b(founder|owner|ceo|rohan)\b/i;
export const STUDY_LINE = 'In a 2025 lab study, a toothpaste with 20% nanoXIM (3.1% nHAp) helped remineralise enamel nearly twice as much as one with 10% nHAp: 39.8% against 21.7%.';
// Singh et al., Journal of Indian Orthodontic Society, 2017 (teeth with brace brackets, summarised by FLUIDINOVA). Same study as the black card on the product pages.
export const BEST_OF_4 = 'In one lab study, a toothpaste with 6.5% nanoXIM·CarePaste protected enamel better than the three others tested over 31 days of brushing, including another nHAp toothpaste.';
const made = s => (s.both ? 'Daily has 10% of it, which gives about 1.55% nano-hydroxyapatite (nHAp) by weight. Enamel Reserve has 20%, which gives about 3.1%.' : `${name(s)} has ${pct(s)} of it, which gives about ${hap(s)} nano-hydroxyapatite (nHAp) by weight.`);
const BROUGHT = 'We worked with FLUIDINOVA in Portugal to bring nanoXIM·CarePaste to India.';
// 1 Jan 2027, from Rohan's dictation.
function story(s) {
  const open = s.kind === 'yesno' || s.kind === 'doubt' ? `The ${s.both ? '10% and 20% are' : `${pct(s)} is`} nanoXIM·CarePaste, a paste that carries the mineral. ` : s.kind === 'agree' ? (s.right ? "Yes, that's right. " : 'Here are the right figures. ') : '';
  return `${open}${BROUGHT} ${s.kind === 'agree' ? made({ both: true }) : made(s)}\n\nThat number may look small. But the right nHAp matters more to us than a bigger number. ${BEST_OF_4} ${s.both ? 'Daily has 10% and Enamel Reserve has 20%.' : `${name(s)} has ${pct(s)}.`}\n\n${STUDY_LINE} ${s.er ? 'That is the level we use in Enamel Reserve.' : 'That 20% level is what we use in Enamel Reserve.'}\n\nShape matters too. Look for nHAp that is rod-shaped, not needle-shaped. Ours is rod-shaped and uncoated, the kind Europe's safety committee has assessed and cleared for toothpaste.\n\nSo the next time a 5% or 10% nHAp toothpaste looks better, check whether they tell you who makes it, what shape it is and which studies are behind it. We chose science over marketing, and that is why we are clear about our ${s.both ? '10% and 20%' : pct(s)} nanoXIM·CarePaste.`;
}
export function answer(s) {
  if (s.kind === 'enough') return `${s.little ? 'It is not too little.' : 'Yes.'} We didn't pick ${pct(s)} on our own. FLUIDINOVA, who make nanoXIM, told us ${s.er ? 'higher-end toothpastes use 10% to 20%' : 'most toothpastes use 5% to 10%'} nanoXIM·CarePaste, so ${name(s)} is at the top of that range. That gives about ${hap(s)} nano-hydroxyapatite (nHAp) by weight.\n\nThe right nHAp matters more to us than a bigger number. ${BEST_OF_4} ${s.both ? 'Daily has 10% and Enamel Reserve has 20%.' : `${name(s)} has ${pct(s)}.`}\n\n${STUDY_LINE} ${s.er ? 'That is the level we use in Enamel Reserve.' : 'That 20% level is what we use in Enamel Reserve.'}\n\nOurs is rod-shaped and uncoated, the kind Europe's safety committee has assessed and cleared for toothpaste.`;
  // Pressed again after the full answer: only the short point, never the same paragraphs twice.
  if (s.again && s.kind !== 'agree') return `${s.both ? 'About 1.55% nHAp by weight in Daily and about 3.1% in Enamel Reserve.' : `About ${hap(s)} nHAp by weight in ${name(s)}.`} The ${s.both ? '10% and 20% are' : `${pct(s)} is`} nanoXIM·CarePaste, and most of that paste is water.\n\nFLUIDINOVA explains nanoXIM on its website, https://www.fluidinova.com, and our team is happy to talk it through with you: hello@clockworkrituals.com.`;
  return story(s);
}
export const sorry = s => `${s ? `The ${pct(s)} is nanoXIM·CarePaste, made by FLUIDINOVA in Portugal. ${s.kind === 'agree' ? made({ both: true }) : made(s)}\n\n` : ''}I'm sorry we weren't clear about that. We stand by what we use, and we want you to feel sure about it too. Please write to hello@clockworkrituals.com and our team will read it and reply to you.`;
export function note(s, upset) {
  if (!s && !upset) return '';
  const out = [];
  if (s && upset) out.push(`Give this answer, in these words or very close to them, with the blank line between the paragraphs:\n<<<\n${sorry(s)}\n>>>`);
  else if (s) out.push(`Give this answer, in these words or very close to them, and nothing more. Keep every paragraph to the last one, every figure and the blank lines between them. If the shopper wrote in Hindi or Hinglish, say the same in theirs:\n<<<\n${answer(s)}\n>>>\nDo not add other figures, particle sizes, prices or a product pitch. Never answer "Yes" to whether it is ${pct(s)} hydroxyapatite. Never name or judge another brand.`);
  if (upset) out.push('The shopper is unhappy. Follow "If someone is upset with us" in the facts. Show no products and do not sell. Never comment on how our tube or label could be read or understood, and never agree that it is wrong: give the fact, say sorry once, and offer our email.');
  return out.join('\n');
}
const DODGE = /\b(a )?different measure\b|\bbeyond a powder percentage\b|\brecipe (itself )?stays\b|\bfull (recipe|formula) stays\b/i;
// What a reply to such a question must and must not contain.
export function shareProblems(reply, s, upset = false) {
  const r = String(reply || '').trim(), out = [], add = why => out.push({ why, sentence: r.slice(0, 120) });
  if (!s && !upset) return out;
  if (!r) add('empty reply');
  if (DODGE.test(r)) add('talks around the question: leave that out and answer plainly');
  if (upset && /^\W*(yes\b|thank you for (raising|telling|taking))/i.test(r)) add('an unhappy shopper: give the plain fact, then sorry once');
  if (upset && !/\bsorry\b/i.test(r)) add('an unhappy shopper: say sorry once, simply, and give hello@clockworkrituals.com');
  if (upset && /shall i help you|would you like (help|me to)/i.test(r)) add('an unhappy shopper: no selling and no offer to choose a product');
  if (upset && /\b(can|could|may|might) be (read|taken|understood|seen) as\b|right to question (that|the|our) (line|label|tube|claim)|\b(label|tube|wording) (is|was) (wrong|unclear|misleading|confusing)\b/i.test(r)) add('comments on how our label could be read: leave that out, give the fact and say sorry once');
  if (s?.kind === 'enough' && (!/^\W*(yes\b|it is not too little)/i.test(r) || !/\bstud(y|ies|ied)\b/i.test(r) || /\b(can't|cannot|can not) (tell|say|promise|guarantee)|\bguarantee\b/i.test(r))) add(`answer it plainly and warmly: "${answer(s).replace(/\n+/g, ' ')}"`);
  if (s && r.length > 420 && !r.includes('\n')) add('one long block: use short paragraphs with a blank line between them');
  if (s && !r.includes(hap(s))) add(`give the mineral figure plainly, about ${hap(s)} nHAp by weight. Say: "${(upset ? sorry(s) : answer(s)).replace(/\n+/g, ' ')}"`);
  if (s && !upset && !s.again && (!/39\.8/.test(r) || !/6\.5\s?%/.test(r) || !/\brod/i.test(r))) add(`leaves out one of the two lab studies or the rod shape. Say: "${answer(s).replace(/\n+/g, ' ')}"`);
  if (s && !upset && !s.again && s.kind !== 'enough' && !/\b(who makes|kaun bana|science)\b/i.test(r)) add(`stops before the last paragraph (who makes it, what shape, which studies; science over marketing). Say: "${answer(s).replace(/\n+/g, ' ')}"`);
  if (s && s.kind !== 'enough' && s.kind !== 'agree') {
    if (/^\W*yes\b/i.test(r) && s.kind === 'yesno') add(`must not say "Yes": the ${pct(s)} is of nanoXIM·CarePaste, not of hydroxyapatite. Say: "${answer(s).replace(/\n+/g, ' ')}"`);
    if ((!s.again && !/nanoXIM/.test(r)) || !r.includes(pct(s))) add(`say what the ${pct(s)} is: "${answer(s).replace(/\n+/g, ' ')}"`);
  }
  return out;
}
