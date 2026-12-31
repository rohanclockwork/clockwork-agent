import { sorry, shareKind, answer, shareProblems, COMPLAINT, note } from '../src/share.js';
import { check } from '../src/guard.js';
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
const D='clockwork-daily-toothpaste',E='enamel-reserve-toothpaste';
const T=[ // question, before, handle, kind, grams
['Does 10 percent nha concentration in fluidinova formulation in Portugal translate to 10 percent nha concentration in clockwork peppermint in India?','','','yesno','1.55 g'],
["fluidinova sends you 10 percent nha dispersed in water and you put that in your toothpaste, doesn't that imply that the actual nha concentration in your toothpaste is way less than the 10 percent you advertise?",'','','*','1.55 g'],
["then what's the actual percentage of nha in clockwork peppermint?",'','','exact','1.55 g'],
["by my calculations, it's only 1 percent. for 699 rupees, it's a rip-off.",'actual percentage of nha','','agree','1.55 g'],
['Is Clockwork Daily 10% hydroxyapatite?','',D,'yesno','1.55 g'],['How much exactly then?','Is Clockwork Daily 10% hydroxyapatite?',D,'exact','1.55 g'],
['How many grams of nano hydroxyapatite are in one 100 g tube?','',D,'exact','1.55 g'],['So does Enamel Reserve have 20% nHAp?','',E,'yesno','3.1 g'],
['what is the actual hydroxyapatite amount in it','So does Enamel Reserve have 20% nHAp?',E,'exact','3.1 g'],['CarePaste data sheet says 15.5% HAp. 10% of that is 1.55%. Correct?','',D,'agree','1.55 g'],
['seedha batao, 10% nHAp hai ya nahi?','','','yesno','1.55 g'],['kitna hydroxyapatite hai isme','',D,'exact','1.55 g'],['how much nhap in super sensitive','','','exact','1.55 g'],['is it 10% nHAp','',D,'yesno','1.55 g'],
['How much hydroxyapatite is in the kids toothpaste?','','clockwork-kids',null],['what percentage of hydroxyapatite is in the mouthwash?','','mineral-mouthwash-peppermint',null],
['My enamel is made of hydroxyapatite. So why have I spent my whole life brushing with something else?','','',null],['What does nanoXIM·CarePaste do?','','',null],['how much quantity in 1 tube','xylitol',D,null],
['Which pack is the best value for my household?','',E,null],['Another brand sells 10% nHAp toothpaste for 399. Why should I pay more?','',D,'other'],['I bought two tubes because I thought it was 10% nHAp. I feel cheated. I want my money back.','','',null],['what is different then the one I bought clockwork 10% nhap from amazon?','',D,null],['Truly tell me the exact formulation of clockwork please','hydroxyapatite','',null],['How is it vs 10% nhap or perfora or fang','','','other'],['Brand X has 5% nHAp, is that better?','','','other'],['What exactly is 10%','','','what'],['How much nanoxim and nhap in each variant','','',null],
['Is 1.55% even enough to do anything?','CarePaste data sheet says 15.5% HAp',D,'enough'],['is 10% nanoxim enough','',D,'enough'],['How many tubes are enough for a family','',D,null],
['how much does nhap toothpaste cost','','',null]];
for(const [q,b,h,k,g] of T){const s=shareKind(q,b,h);ok(k==='*'?!!s:(s?.kind??null)===k,`${q} -> ${JSON.stringify(s)}`);if(g)ok(s?.er===(g==='3.1 g'),'product '+q);
 if(s){const a=answer(s),v=check(a,q,!!s);ok(v.ok,'guard blocks own answer: '+a+' '+JSON.stringify(v.problems));ok(!shareProblems(a,s).length,'own answer fails its test: '+a)}}
const s=shareKind('Is Daily 10% hydroxyapatite?','','');
for(const [q,h] of [['what is the 10%',''],['What is 10% nanoXIM?',D],['Powered by 10% nanoXIM, what does that mean','']]){const x=shareKind(q,'',h);ok(x?.kind==='what',q);ok(check(answer(x),q,true).ok,'what answer passes')}
for(const [q,b,h,r,er] of [['oh so this has 1.55% in daily and about 3% in enamel reserve','what is 10% nanoxim','',null,null],['oh so this is 1.55% in daily and 3.1% in enamel reserve','','',null,null],['oh so this has 1.55% in daily and ER is about 3%','what is 10% nanoxim','',null,null],['so its only 3.1% nhap?','','enamel-reserve-toothpaste',true,true],['so its 1.55% nhap?','',D,true,false],['so only 1% nhap','',D,false,false],['so daily is 3% hydroxyapatite','',D,false,false]]){const x=shareKind(q,b,h);ok(x?.kind==='agree','agree '+q);if(r!==null){ok(x.right===r,'right '+q);ok(x.er===er,'er '+q)}ok(check(answer(x),q,true).ok,'agree passes guard '+q+JSON.stringify(check(answer(x),q,true).problems))}
for(const q of ['is 10% nanoxim the same as 10% nhap, and enamel reserve 20%?','what is the difference between 10% and 20% nanoXIM']){const x=shareKind(q,'','');ok(x?.both,'both '+q);ok(check(answer(x),q,true).ok&&!shareProblems(answer(x),x).length,'both ok '+q)}
for(const [q,b] of [['are you scamming us? is this 10% nhap or not',''],['Is this fake?','what is the 10% nanoxim'],['is it genuine 10% nhap','']]){const x=shareKind(q,b,'');ok(x?.kind==='doubt','doubt '+q+JSON.stringify(x));if(x)ok(check(answer(x),q,true).ok&&!shareProblems(answer(x),x).length,'doubt ok '+q+JSON.stringify(check(answer(x),q,true).problems))}
ok(shareProblems("You're right to question that line. It can be read as 10% of the mineral itself. I'm sorry.",null,true).length>0,'label admission caught');ok(/sorry/.test(note(shareKind('its only 1 percent nhap. rip-off','',''),true)),'upset note says sorry');
{const a=answer({kind:'exact',er:false,again:true});ok(check(a,'q',true).ok&&!shareProblems(a,{kind:'exact',er:false,again:true}).length&&a.length<420,'again '+JSON.stringify(check(a,'q',true).problems))}
ok(!COMPLAINT.test('are you scamming us?')&&COMPLAINT.test('you are scamming us')&&COMPLAINT.test('I feel cheated'),'doubt or complaint');
{const {priceNote,fillPrices,CUT}=await import('../src/prices.js');ok(/₹99 on a pack of 2/.test(priceNote(CUT+1))&&!/FIRST5/.test(priceNote(CUT+1))&&priceNote(CUT+20*864e5)==='','price note');ok(fillPrices('{{p:1}} {{per:1:4}}',[{variants:[{id:1,price:2399}]}])==='₹2,399 ₹600','fill')}
ok(!check(answer({kind:'agree',er:false,right:true}),'what is 10%').ok,'figures blocked unless the shopper asks about the amount');ok(!check('Daily has about 2% nano-hydroxyapatite.','is it 1.55%').ok,'wrong figure blocked');
ok(!check('Daily has 1.55 g of hydroxyapatite in every 100 g.','x').ok,'no figure');
ok(!check('The tube says 10% nanoXIM·CarePaste.','x').ok,'misquote of tube blocked');ok(!check("I won't confirm that figure.",'x').ok,'refusal blocked');
ok(shareProblems('Yes, it is the same paste at the same level.',s).length>0,'old wrong answer caught');
ok(COMPLAINT.test("misleading labels only break customer trust")&&COMPLAINT.test("I won't be ordering another toothpaste from you guys")&&!COMPLAINT.test('Which toothpaste is right for me?'),'complaints');
ok(!COMPLAINT.test('Is this a scam? will it really work?')&&COMPLAINT.test('this is a scam'),'scam doubt');
for(const x of [null,shareKind('its only 1 percent. rip-off','nha','')]){const a=sorry(x);ok(check(a,'q',true).ok&&!shareProblems(a,x,true).length,'complaint answer passes: '+a+JSON.stringify(check(a,'q',true).problems))}
ok(!/^Yes/.test(answer(shareKind('isnt 10% nanoxim too little?','',''))),'too little is not answered Yes');
for(const [h,n] of [['super-sensitive-toothpaste','Super Sensitive'],['gum-care-toothpaste','Gum Care'],['','Daily']])ok(answer(shareKind('What exactly is 10%','',h)).includes(n+' has 10% of it'),'names '+n);
for(const x of ['what','yesno','exact','doubt','other','smaller'].map(kind=>({kind,er:false,prod:'Daily'}))){const a=answer(x);ok(/1\.55%/.test(a)&&/39\.8%/.test(a)&&/6\.5% nanoXIM·CarePaste protected/.test(a)&&/rod-shaped, not needle-shaped/.test(a)&&!/^Yes/.test(a),'full story '+x.kind)}
console.log(f?f+' failed':'share: all passed');process.exit(f?1:0);
