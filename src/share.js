// 30 Dec (Rohan): one short, simple answer about our 10% or 20%, then FLUIDINOVA's website or hello@ for more.
// The mineral figure (about 1.55% in Daily, 3.1% in Enamel Reserve) is never volunteered. If the shopper names a figure, agree or correct it, then the study.
// It must never say "Yes" to "is it 10% hydroxyapatite?": the percentage is of nanoXIM·CarePaste, the ingredient.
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

export function shareKind(question, before = '', handle = '') {
  const q = String(question || ''), all = `${before} ${q}`;
  if (/\b(each|every|all|variants?|range)\b/i.test(q) && !COMPLAINT.test(q)) return null; // a question about the whole range: the facts list every product
  if (OTHER.test(q) || (!/\b(daily|enamel|peppermint|sensitive|gum|toothpaste)\b/i.test(q) && /kids|mouthwash|oil-pulling/.test(handle))) return null;
  const er = !/(?<![\d.])1\.5\d?\s?(%|per)/i.test(q) && (/\benamel re[sv]\w*|\b20\s?(%|per ?cent)/i.test(q) || (/enamel-reserve/.test(handle) && !/\b(daily|peppermint|sensitive|gum)\b/i.test(q)) || (/\benamel re[sv]\w*/i.test(before) && !/\b(daily|peppermint)\b/i.test(q)));
  if (/\b(enough|do anything|too little|so little|make (a|any) difference)\b/i.test(q) && (HAP.test(all) || SHARE_NO.test(q) || TEN.test(q)) && !/\btubes?\b/i.test(q)) return { kind: 'enough', er, little: /\b(too|so) little\b/i.test(q) };
  if (SHARE_NO.test(q) && (HAP.test(all) || /carepaste|nanoxim|calculat|enough|\bdaily\b|enamel re[sv]/i.test(all))) return { kind: 'agree', er, right: (er ? /(?<![\d.])(3|3\.1|15\.5)\s?(%|per)/i : /(?<![\d.])(1\.5\d?|1\.6|15\.5)\s?(%|per|g\b)/i).test(q) };
  if (DOUBT.test(q) && !COMPLAINT.test(q) && !/\b(work|works|amazon|blinkit|packag\w*|order|website|site)\b/i.test(q) && (HAP.test(all) || TEN.test(all) || /nanoxim|carepaste/i.test(all))) return { kind: 'doubt', er };
  const both = /\b(daily|10\s?(%|per ?cent))/i.test(q) && /\b(enamel re[sv]\w*|20\s?(%|per ?cent))/i.test(q);
  if (both && (HAP.test(q) || /nanoxim|carepaste|percent|%/i.test(q)) && !COMPLAINT.test(q) && !/\b(study|trial|better|which|should i|for me|price|cost|another|other|brands?)\b/i.test(q)) return { kind: HAP.test(q) ? 'yesno' : 'what', er: false, both };
  // A follow-up may leave the mineral unnamed ("how much exactly then?"), but only a short one, and never one about the recipe.
  const about = HAP.test(q) || (q.trim().split(/\s+/).length <= 6 && HAP.test(before));
  if (EXACT.test(q) && about && !/\b(formul\w*|recipe|ingredients?|tubes?\b.*\bneed|toothpaste should)\b/i.test(q) && !/\b(does|do|did)\b[^?]*\bwork\b|\bcost|\bprice/i.test(q)) return { kind: 'exact', er };
  if (TEN.test(q) && HAP.test(q) && !COMPLAINT.test(q) && !/\b(another|other|brands?|sells?|study|trial|vs|versus|compare\w*|difference|different|bought)\b/i.test(q)) return { kind: /\b(less|lower|smaller|imply|implies|not really|only)\b/i.test(q) ? 'smaller' : 'yesno', er };
  if (/\bwhat\b/i.test(q) && TEN.test(q) && /nanoxim|carepaste|powered by|(the|your|this) (10|20)/i.test(q) && !COMPLAINT.test(q) && !/\b(do|study|vs)\b/i.test(q)) return { kind: 'what', er };
  return null;
}

const pct = s => (s.er ? '20%' : '10%'), name = s => (s.er ? 'Enamel Reserve' : 'Daily');
export const FOUNDER = /\b(founder|owner|ceo|rohan)\b/i;
const MORE = "You can read about it on FLUIDINOVA's website, https://www.fluidinova.com, or write to us at hello@clockworkrituals.com.";
export const STUDY_LINE = 'In a 2025 lab study, a toothpaste with 20% nanoXIM (3.1% nHAp) helped remineralise enamel nearly twice as much as one with 10% nHAp: 39.8% against 21.7%.';
export const KIND_LINE = "The kind of nHAp matters too. Europe's safety committee cleared nHAp for toothpaste when it is rod-shaped and uncoated, and its opinion does not cover needle-shaped nHAp. So with any toothpaste, ask who makes the nHAp and what shape it is. Ours is made by FLUIDINOVA, rod-shaped and uncoated.";
export const STAND = "We work with FLUIDINOVA and follow their guidance on the form and the amount. We could have used another nHAp powder and printed a bigger number on the tube. But if we can't be sure it is the kind Europe's safety committee has reviewed, we won't ask you to brush with it. We stand by what we use.";
const HELP = 'Shall I help you find the right one for your teeth?';
export function answer(s) {
  if (s.kind === 'enough') return `${s.little ? 'It is not too little.' : 'Yes.'} We didn't pick ${pct(s)} on our own. We follow the science: lab and clinical studies have been done on nanoXIM, and FLUIDINOVA, who make it, told us ${s.er ? 'higher-end toothpastes use 10% to 20%' : 'most toothpastes use 5% to 10%'} nanoXIM·CarePaste, so ${name(s)} is at the top of that range.\n\nThat is why we use nanoXIM and not a powder we have no studies on. We only want to give you what has been studied. ${HELP}`;
  if (s.kind === 'agree') return `${s.right ? "Yes, that's right." : 'Here are the right figures.'} Daily has about 1.55% nano-hydroxyapatite and Enamel Reserve about 3.1%, because nanoXIM·CarePaste is mostly water.\n\nWe don't chase the biggest nHAp number. We follow the studies. ${STUDY_LINE} Enamel Reserve is made at that 20% level.\n\n${KIND_LINE}\n\n${MORE} ${HELP}`;
  const what = s.both ? 'Daily has 10% nanoXIM·CarePaste. Enamel Reserve has 20%, twice as much.' : `${name(s)} has ${pct(s)} nanoXIM·CarePaste.`;
  // Asked straight out for the mineral itself: say it is less than the figure on the tube, with no number.
  const less = s.kind === 'what' ? '' : ` The paste is mostly water, so the nano-hydroxyapatite itself is less than ${s.both ? 'those figures' : pct(s)}.`;
  // Pressed again after that answer: only the short point, never the same paragraphs twice.
  if (s.again && s.kind !== 'what') return `Less than ${pct(s)}. The ${pct(s)} is the paste, and most of that paste is water, so the mineral is a smaller part of it.\n\nFLUIDINOVA explains nanoXIM on its website, https://www.fluidinova.com, and our team is happy to talk it through with you: hello@clockworkrituals.com.`;
  // Someone who doubts us or presses for the amount: the plain fact, why we chose it, and where to check.
  if (s.kind === 'doubt' || s.kind === 'exact') return `${s.kind === 'doubt' ? "It's a fair question, and here is the simple answer. " : "I'm glad you asked. "}${what} It is a paste made by FLUIDINOVA in Portugal, and it is mostly water, so the nano-hydroxyapatite itself is less than ${pct(s)}.\n\n${STAND}\n\n${MORE} ${HELP}`;
  return `${what}\n\nnanoXIM·CarePaste is a paste made by FLUIDINOVA in Portugal. It carries nano-hydroxyapatite, the mineral your enamel is made of.${less}\n\n${MORE} ${HELP}`;
}
export const sorry = s => `${s && s.kind !== 'enough' ? (s.kind === 'agree' ? answer(s).split('\n\n')[0] : answer({ er: s.er, kind: 'yesno' }).split('\n\n').slice(0, 2).join(' ')) + '\n\n' : ''}I'm sorry we weren't clear about that. We stand by what we use, and we want you to feel sure about it too. Please write to hello@clockworkrituals.com and our team will read it and reply to you.`;
export function note(s, upset) {
  if (!s && !upset) return '';
  const out = [];
  if (s && upset) out.push(`Give this answer, in these words or very close to them, with the blank line between the paragraphs:\n<<<\n${sorry(s)}\n>>>`);
  else if (s) out.push(`Give this answer, in these words or very close to them, and nothing more. Keep the short paragraphs and the blank lines between them:\n<<<\n${answer(s)}\n>>>\nDo not add other figures, particle sizes, prices or a product pitch. Never answer "Yes" to whether it is ${pct(s)} hydroxyapatite.`);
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
  if (s?.kind === 'agree') {
    if (!/1\.55\s?%|3\.1\s?%/.test(r)) add(`the shopper named a figure: agree or correct it plainly. Say: "${answer(s).replace(/\n+/g, ' ')}"`);
  } else if (s && s.kind !== 'enough') {
    if (/^\W*yes\b/i.test(r) && s.kind === 'yesno') add(`must not say "Yes": the ${pct(s)} is of nanoXIM·CarePaste, not of hydroxyapatite. Say: "${answer(s).replace(/\n+/g, ' ')}"`);
    if ((!s.again && !/nanoXIM/.test(r)) || !r.includes(pct(s))) add(`say what the ${pct(s)} is: "${answer(s).replace(/\n+/g, ' ')}"`);
    if (s.kind !== 'what' && !upset && !/\b(less than|smaller|lower)\b/i.test(r)) add(`say that the hydroxyapatite itself is less than ${pct(s)}, with no number`);
  }
  return out;
}
