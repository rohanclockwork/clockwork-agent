// The claims guard: every reply is checked before a shopper sees it.
const RULES = [
  [/\b(repair|repairs|repaired|repairing|rebuild|rebuilds|rebuilt|rebuilding|restore[sd]?|restoring|heal|heals|healed|healing|reverse[sd]?|reversing|cure[sd]?|curing|regrow\w*)\b/i, 'therapeutic verb'],
  [/\bstrengthen(s|ed|ing)?\b[^.]{0,40}\b(enamel|teeth|tooth)\b/i, 'strengthens enamel'],
  [/\bnon[- ]?toxic\b|\bzero toxins?\b|\btoxin[- ]free\b/i, 'non-toxic'],
  [/\bchemical[- ]free\b|\b100\s?% natural\b|\ball[- ]natural\b/i, 'chemical free / 100% natural'],
  [/\bcompletely safe\b|\bsafe (for kids|for children|to swallow|if swallowed)\b|\b100\s?% safe\b/i, 'absolute safety'],
  [/\bclinically (proven|tested)\b/i, 'clinically proven'],
  [/\bdentists? (recommend|recommended|approved|approve)\b|\brecommended by dentists\b/i, 'dentist recommended'],
  [/\bpatented\b/i, 'patented'],
  [/\bindia'?s (#\s?1|no\.?\s?1|number one|first|1st|best)\b/i, "India's #1 / first"],
  [/\bpremium\b|\bgold standard\b|\bbest[- ]in[- ]class\b|\bthe best\b(?!\s+value)/i, 'superlative'],
  [/\b\d+(\.\d+)?\s?%\s*(nano[- ]?hydroxyapatite|hydroxyapatite|nhap|n-?ha|hydroxy)\b/i, 'percentage next to hydroxyapatite'],
  // 24 Dec (Rohan): an amount of nanoXIM only when that pack prints it or our site states it (10% Daily, Super Sensitive, Gum Care; 20% Enamel Reserve; 5% Kids). Never grams, never an amount of hydroxyapatite.
  [/\b\d+(\.\d+)?\s*(g|gm|grams?|mg)\s+(of\s+)?(the\s+)?(nano[- ]?hydroxyapatite|hydroxyapatite|nHAp|nanoXIM|Care(Paste|Powder)|mineral)\b/i, 'amount of nanoXIM or hydroxyapatite in grams'],
  [/\b(nano[- ]?hydroxyapatite|hydroxyapatite|nanoXIM(·Care(Paste|Powder))?)\b[^.!?]{0,60}\b\d+(\.\d+)?\s*(g|gm|grams?|mg)\s+(per|in|for)\s+(every\s+|each\s+)?100/i, 'amount of nanoXIM or hydroxyapatite in grams'],
  [/\b(half|twice|double|a quarter of|a third of)\b[^.!?]{0,40}\b(of|as|in|than)\b[^.!?]{0,20}\bDaily\b[^.!?]*\b(Mouthwash|Oil Pulling)\b|\b(Mouthwash|Oil Pulling)\b[^.!?]{0,60}\b(half|less than|a quarter of|a third of)\b[^.!?]{0,30}\bDaily\b/i, 'hints at an amount not printed on the pack'],
  [/\bI (also )?(said|mentioned|told you)\b[^.!?]{0,80}\b(below|above|shown?|card|wrong|earlier)\b|\bI hadn't shown\b|\bcards? (are|is) below\b/i, 'talks about its own cards or earlier replies'],
  [/\b(don't|do not|doesn't|does not|isn't|not|no|never)\b[^.!?]{0,30}\b(print(ed)?|publish(ed)?|carry|state|list)\b[^.!?]{0,40}\b(numbers?|figures?|amounts?|percentages?)\b|\bno (number|figure|amount|percentage) (is )?(printed )?on the pack\b|\b(number|figure|amount|percentage)\b[^.!?]{0,20}\b(isn't|is not|not) (printed|published|on the pack)\b|\b(can't|cannot|can not|unable to) (give|share|provide|tell|quote)\b[^.!?]{0,60}\b(one here|figures?|numbers?|amounts?|percentages?|grams?|exact)\b/i, 'says we do not print a number: explain how it is made and offer hello@ instead'],
  // 30 Dec: never refuse or talk around a fair question, and never misquote our own tube (its front says "10% nanoXIM nano-hydroxyapatite by FLUIDINOVA").
  [/\b(won't|will not|can't|cannot) confirm\b/i, 'refuses to confirm a figure: answer it plainly'],
  [/\b(tube|label|pack|carton)('s front)?\b[^.!?]{0,20}\b(says?|reads?|states?|prints?)\b[^.!?]{0,30}\bCarePaste\b/i, 'misquotes the tube: its front says "10% nanoXIM nano-hydroxyapatite by FLUIDINOVA", without the word CarePaste'],
  [/\bbeyond a powder percentage\b|\bdifferent measure\b/i, 'talks around what the percentage is: say that the 10% or 20% is of nanoXIM·CarePaste, the paste that carries the mineral'],
  [/\btoothpaste (at|with) a (lower|smaller) (level|amount|percentage|dose)\b/i, 'gets the 2025 study wrong: the other toothpaste had 10% nano-hydroxyapatite, more than the 20% nanoXIM one'],
  [/\bmaximum protection\b/i, 'maximum protection'],
  [/\b(fully|completely|100\s?%) effective\b/i, 'absolute effectiveness'],
  [/\b(Oil Pulling|oil|CarePowder)\b[^.!?]{0,80}\b(maximum|highest|most)\b[^.!?]{0,40}\b(FLUIDINOVA|level|allow\w*)\b/i, 'maximum claim on Oil Pulling (not in FLUIDINOVA documents)'],
  [/\bcarrageenan[- ]free\b|\bcarrageenan\b[^.!?]{0,40}\b(harmful|unsafe|worse|inferior|bad for)\b/i, 'talks down carrageenan'],
  [/hydroxy™?\s*\d|\d+\s?%\s*hydroxy™/i, 'HydroXy with a percentage'],
  [/\b(anti[- ]?cavity|cavity protection|prevents? (cavities|decay|tooth decay)|fights? cavities)\b/i, 'anti-cavity claim'],
  [/\b(relieves?|stops?|eliminates?|cures?) (sensitivity|tooth sensitivity|pain)\b/i, 'sensitivity relief claim'],
  [/\b(health(y|ier) gums?|gums? (feel |stay |look )?(health(y|ier))|gum health|(keep|keeps|keeping|help|helps|protects?|supports?|soothes?) (your |the )?gums?\b)/i, 'gum-health claim: say it is made with gums in mind'],
  [/^(?!.*(₹\s?50|\bconfirmation\b|\bCOD\b|cash on delivery|\blink\b)).*\bWhatsApp\b/i, 'offers WhatsApp: our team answers by email only, hello@clockworkrituals.com'],
  [/\b(not|isn't|is not|aren't|rather than|never)\b[^.!?]{0,40}\b(pure|\d+\s?%)[^.!?]{0,25}\b(hydroxyapatite|nHAp|mineral)\b|\bpure (nano[- ]?)?hydroxyapatite\b/i, 'says our percentage is not pure hydroxyapatite: explain instead that we chose a paste, and that it is measured as the paste'],
  [/\d+(?:\.\d+)?(?:\s?(?:-|–|to)\s?\d+(?:\.\d+)?)?\s?(?:%|per ?cent|percent)(?: of)?(?: the)?\s*(?:\*\*)?(?:glycerin\w*|(?:hydrated )?silica|calcium carbonate|aqua|water|disodium cocoyl glutamate|sodium cocoyl glutamate|glutamate|cleanser|surfactant|flavou?rs?|flavou?ring|stevia\w*|guar(?: gum)?|carrageenan|thickener|potassium chloride|coco\w*(?: nucifera)?(?: \(coconut\))?(?: oil)?|mct(?: coconut)?(?: oil)?|sodium bicarbonate|sodium benzoate|menthol|eucalyptol|(?:essential|peppermint|spearmint|tea tree|anise|wintergreen|lemon peel) oils?|castor oil|cinnamal|abrasives?|humectants?)\b|\b(?:glycerin\w*|(?:hydrated )?silica|calcium carbonate|aqua|water|disodium cocoyl glutamate|sodium cocoyl glutamate|glutamate|cleanser|surfactant|flavou?rs?|flavou?ring|stevia\w*|guar(?: gum)?|carrageenan|thickener|potassium chloride|coco\w*(?: nucifera)?(?: \(coconut\))?(?: oil)?|mct(?: coconut)?(?: oil)?|sodium bicarbonate|sodium benzoate|menthol|eucalyptol|(?:essential|peppermint|spearmint|tea tree|anise|wintergreen|lemon peel) oils?|castor oil|cinnamal|abrasives?|humectants?)(?:\*\*)?\s*(?:\(|:|=|–|-|at|is|makes up)\s*(?:about |around |roughly |up to |between )?\d+(?:\.\d+)?(?:\s?(?:-|–|to)\s?\d+(?:\.\d+)?)?\s?(?:%|per ?cent|percent)(?!\s*(?:nanoXIM|xylitol))/i, 'gives the amount of an ingredient. Only percentages printed on that pack may be given: name the others without numbers, and say the recipe stays in our lab'],
  [/\b(full|complete|exact|detailed) (percentage )?(breakdown|formulation|formula|recipe)\b[^.!?]{0,80}\b(write|email|hello@|team (will|can))|\b(write|email|hello@)[^.!?]{0,80}\b(full|complete|exact) (percentage )?(breakdown|formulation|formula|recipe)\b/i, 'promises the full formula by email: say the recipe stays in our lab'],
  [/\b(15\.5|1\.55|1\.6|3\.1|0\.78)\s?(%|per ?cent)/i, 'gives the mineral share of CarePaste: say only that the mineral is a smaller share than the figure on the tube, with no number'],
  [/\bbest protection\b|\bFLUIDINOVA\b[^.!?]{0,30}\b(endorses?|approves?|recommends?)\b[^.!?]{0,30}\b(Clockwork|Daily|Enamel Reserve|our (paste|toothpaste|product)s?)\b/i, 'best protection, or a FLUIDINOVA endorsement of Clockwork'],
  [/^(?!.*\b(CarePaste|Mouthwash|toothpastes?|not|isn't)\b).*\b(Oil Pulling|CarePowder|the oil)\b.*(\bnano[- ]?hydroxyapatite\b|\bnHAp\b|\(nano\)|\brod-shaped\b|\bnanomet)/i, 'calls the oil nano: Oil Pulling uses nanoXIM·CarePowder, a micro-hydroxyapatite. Say hydroxyapatite'],
  [/\bFLUIDINOVA\b[^.!?]{0,60}\brecommended\b|\brecommended (to us )?by FLUIDINOVA\b/i, 'says FLUIDINOVA recommended our level: say most toothpastes use 5% to 10% and higher-end formulas 10% to 20%, and where ours sit'],
  [/\bless (sting|sensitiv\w*)\b/i, 'sensitivity relief claim'],
  [/\bwhiten(s|ing)? (your )?teeth\b/i, 'whitening claim'],
  [/\b(?!FLUIDINOVA\b)[Ff][Ll][Uu][Ii][Dd][Ii][Nn][Oo][Vv][Aa]\b(?!\.com)/, 'FLUIDINOVA must be in capitals'],
];
// These apply even inside an allowed sentence (a trial description must still never put a percentage next to hydroxyapatite).
const HARD = new Set(['refuses to confirm a figure: answer it plainly', 'misquotes the tube: its front says "10% nanoXIM nano-hydroxyapatite by FLUIDINOVA", without the word CarePaste', 'gives the mineral share of CarePaste: say only that the mineral is a smaller share than the figure on the tube, with no number', 'says we do not print a number: explain how it is made and offer hello@ instead', 'maximum claim on Oil Pulling (not in FLUIDINOVA documents)', 'amount of nanoXIM or hydroxyapatite in grams', 'hints at an amount not printed on the pack', 'talks about its own cards or earlier replies', 'amount of nanoXIM not printed on that pack', 'gives the amount of an ingredient. Only percentages printed on that pack may be given: name the others without numbers, and say the recipe stays in our lab', 'percentage next to hydroxyapatite', 'HydroXy with a percentage', 'FLUIDINOVA must be in capitals']);
// Allowed contexts that would otherwise trip a rule.
const ALLOW = [/\b(cannot|can't|can not|doesn't|does not|won't|will not|never|no)\b[^.]{0,40}\b(rebuil|regrow|repair|restor|heal|cure|revers)/i, /helps remineralise/i, /not (a )?(cure|treatment)/i, /we (don't|do not|won't|will not|never) (say|claim|call)/i, /isn't clinically proven|not clinically proven|no completed clinical trial/i, /\b(trial|Paszynska)\b[^.]*\b(non-inferior|as good as|fluoride toothpaste)/i,
  // 19 Dec: sentences about fluoride itself ("fluoride has the strongest evidence against decay") are not claims about Clockwork.
  /^(?!.*\b(Clockwork|Daily|Enamel Reserve|Super Sensitive|Gum Care|Kids|our|we|this toothpaste|this paste)\b).*\bfluoride\b/i];

// Percentages of nanoXIM: only the figures printed on our packs, and never beside a product whose pack prints none.
const NANO_PCT = /(\d+(?:\.\d+)?)\s?(?:%|per ?cent)\s*(?:of\s+)?(?:\*\*)?(?:the\s+)?nanoXIM|nanoXIM(?:·Care(?:Paste|Powder))?(?:\*\*)?\s*(?:\(|at|is|:|,)\s*(?:about\s+|around\s+)?(\d+(?:\.\d+)?)\s?(?:%|per ?cent)/gi;
const PACK = [[/\b(Mouthwash|Oil Pulling|CarePowder)\b/i, []], [/\bKids\b/i, [5]], [/\bEnamel Reserve\b/i, [20]], [/\b(Super Sensitive|Gum Care|Daily)\b/i, [10]]];
const STUDY = /\b(study|studies|trial|researchers?|lab|laboratory|tested|et al)\b/i;
// 25 Dec: a published comparison may name another toothpaste's hydroxyapatite percentage, as long as the sentence says it is a study and says nothing of ours.
const LAB_LINE = s => /\b(study|trial)\b/i.test(s) && !/\b(Clockwork|Daily|Enamel Reserve|Super Sensitive|Gum Care|Kids|our|we)\b/.test(s);
function badFigure(sentence) {
  for (const m of sentence.matchAll(NANO_PCT)) {
    const n = +(m[1] || m[2]);
    const named = PACK.filter(([re]) => re.test(sentence));
    if (STUDY.test(sentence) && !named.length) continue;           // a figure from published research on other toothpastes
    const allowed = named.length ? named.flatMap(([, v]) => v) : [5, 10, 20];
    if (!allowed.includes(n)) return true;
  }
  return false;
}

// 25 Dec (Rohan): do not volunteer that Clockwork itself has no finished trial. Asked directly, answer truthfully.
const UNASKED = /\b(none|neither|not|didn't|did not|never|wasn't|weren't)\b[^.!?]{0,60}\b(test(ed)?|stud(y|ied)|trial(led)?)\b[^.!?]{0,40}\b(Clockwork|our (own )?(product|formula|toothpaste|paste)s?)\b|\b(no|not|haven't|hasn't|don't|yet)\b[^.!?]{0,60}\bclinical trial\b|\bclinical trial\b[^.!?]{0,60}\b(not|yet|isn't|hasn't)\b|\(not Clockwork[^)]*\)|\bnot (on )?(a )?Clockwork( product)?\b|\bunder way at IDST\b/i;
export const ASKED_PROOF = /\b(trial|trials|clinical\w*|proven|proof|prove|tested|testing|tests?|(study|studies|studied|research|evidence)\b[^.?]{0,30}\b(on|of|for|behind) (clockwork|your)|certif\w*|approved|does (it|clockwork|this) (really |actually )?work)\b/i;

// 25 Dec (Rohan): xylitol and potassium nitrate only as printed: 10% xylitol on the adult toothpastes, 5% potassium nitrate on Super Sensitive.
const AMT = n => new RegExp(`(\\d+(?:\\.\\d+)?)\\s?(?:%|per ?cent)\\s*(?:of\\s+)?(?:\\*\\*)?(?:organic\\s+)?${n}|${n}(?:\\*\\*)?\\s*(?:\\(|:|=|at|is)\\s*(?:about |around |roughly )?(\\d+(?:\\.\\d+)?)\\s?(?:%|per ?cent)(?!\\s*(?:nanoXIM|xylitol|potassium))`, 'gi');
function notPrinted(s) {
  if (STUDY.test(s)) return false;
  const adult = /\b(Daily|Super Sensitive|Gum Care|Enamel Reserve|adult|toothpastes?|pastes?)\b/i.test(s);
  for (const m of s.matchAll(AMT('xylitol'))) if (+(m[1] || m[2]) !== 10 || (!adult && /\b(Kids|Mouthwash|Oil Pulling)\b/i.test(s))) return true;
  for (const m of s.matchAll(AMT('potassium nitrate'))) if (+(m[1] || m[2]) !== 5 || (/\b(Daily|Gum Care|Enamel Reserve|Kids|Mouthwash|Oil Pulling)\b/.test(s) && !/Super Sensitive/i.test(s))) return true;
  return false;
}

// 1 Jan 2027 (Rohan): our own mineral figures whenever the shopper asks about the amount (server.js passes figures) or names one; exactly these two, never any other.
const RAISED = /(?<![\d.])(1\.5\d?|15\.5|3\.1|1|1\.6|3)\s?(%|per ?cent)/i;
const OWN = /\b(1\.55|3\.1)\s?%(\s*(nano[- ]?hydroxyapatite|nHAp))?/gi;
const SHARE_RULES = /^(gives the mineral share|percentage next to hydroxyapatite)/;

export function check(text, question = null, figures = false) {
  const problems = [], raised = figures || RAISED.test(question || '');
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  for (const s of sentences) {
    if (notPrinted(s)) problems.push({ why: 'xylitol or potassium nitrate figure not printed on that pack: 10% xylitol is for the adult toothpastes, 5% potassium nitrate for Super Sensitive only', sentence: s.slice(0, 160) });
    if (badFigure(s)) problems.push({ why: 'amount of nanoXIM not printed on that pack', sentence: s.slice(0, 160) });
    if (question !== null && !ASKED_PROOF.test(question) && UNASKED.test(s)) problems.push({ why: 'volunteers that Clockwork has no completed trial or was not in a study, which the shopper did not ask. Leave it out and describe any study as being on the ingredient, nanoXIM, or on a hydroxyapatite toothpaste', sentence: s.slice(0, 160) });
    const allowed = ALLOW.some(a => a.test(s));
    for (const [re, why] of RULES) if ((!allowed || HARD.has(why)) && !(why === 'percentage next to hydroxyapatite' && LAB_LINE(s)) && re.test(raised && SHARE_RULES.test(why) ? s.replace(OWN, 'a figure').replace(/\b5% or 10% nHAp toothpaste/g, 'other toothpaste') : s)) problems.push({ why, sentence: s.slice(0, 160) });
  }
  return { ok: problems.length === 0, problems };
}

export const FALLBACK = "I want to get that exactly right, so here is our guide that covers it with sources: /pages/guides. You can also write to our team at hello@clockworkrituals.com.";
