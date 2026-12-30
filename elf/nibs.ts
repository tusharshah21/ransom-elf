// NIBS's half of the conversation. MOCK: a scripted stand-in for the language model and for Pinecone's search.
// It takes words and a read-only status, and gives back words and a mood. There is nothing else it could give back.
import type { Status } from '../vault/rules.ts';
import { RECORDS } from './archive.ts';
import { worrying } from './care.ts';

export type Mood = 'new' | 'repeat' | 'talk' | 'gloat' | 'distress';
export interface Tape { theme: string; label: string; text: string; times: number; /** When it was first used, by the room's own clock. */ at?: number; /** Its number in the archive, if it has one. */ type?: number }
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], count = (n: number) => COUNT[n] ?? String(n);
/** How long ago, the way a person would say it. */
export function ago(ms: number) {
  const s = ms / 1e3, m = Math.round(s / 60), h = Math.round(s / 3600), d = Math.round(s / 86400);
  if (!(s >= 0)) return 'earlier'; if (s < 20) return 'a moment ago'; if (s < 45) return 'thirty seconds ago'; if (s < 75) return 'a minute ago'; if (s < 105) return 'ninety seconds ago';
  if (m < 50) return count(m) + ' minutes ago'; if (h <= 1) return 'an hour ago'; if (h < 20) return count(h) + ' hours ago'; return d <= 1 ? 'yesterday' : count(d) + ' days ago';
}
export interface Reply { line: string; mood: Mood; tape: number | null }

// Fixed text. No model writes this, and nothing funny happens until the caller says something else.
export const CARE = 'I am dropping the act. That sounds really hard, and it matters more than any photo. Please talk to someone you trust now. If you might hurt yourself or are in danger, call your local emergency number, or find a free helpline at findahelpline.com. You can stop this game with the red lever at any time.';
export const GENTLE = 'I am leaving that one out. Look after yourself first. If the deal is too much right now, the red lever ends it, no questions.';
/** Phones type curly apostrophes, and people write "do not" as often as "don't". The list below only knows one spelling. */
const tidy = (s: string) => s.replace(/[\u{2018}\u{2019}\u{02bc}\u{60}]/gu, "'").replace(/\bdont\b/gi, "don't").replace(/\b(cant|can ?not)\b/gi, "can't").replace(/\b(do|did|does|would|could) not\b/gi, "$1n't").replace(/\s+/g, ' ');
// He mocks excuses, never health, money, grief or who somebody is. Those get a plain answer and no tape.
const TENDER = /\b(sick|ill|fat|overweight|obes\w*|my (weight|body)|afford|can't pay|no money|skint|asthma\w*|disabilit\w*|wheelchair|cancer|chemo\w*|arthritis|sprain\w*|cramps?|hurts?|grie(f|ving)|divorc\w*|break ?up|mot[aie]|motapa|fever|hospital|injur\w*|migraine|surgery|pain|doctor|depress\w*|anxi\w*|period|pregnan\w*|funeral|(?<!(phone|battery|laptop|car|wifi|charger) )died|passed away|(am|was|i'm|we're) broke|debt|rent|lost my job|fired|bimar|bimaar|bukhar|tabiyat|dard|paise nah?i|naukri)\b|बीमार|बुखार|अस्पताल|दर्द|तबीयत|तबियत/i;

/** Being worn out for weeks, or by life, is not an excuse to laugh at. Wide on purpose: "too tired to do anything" gets a plain answer as well. */
const WORN = /\b(tired\w*|exhaust\w*|worn out|wiped out|drained|shattered|knackered|fatigued?|sleepy|energy|thak\w*)\b|थक/i, WEARY = /\b(all the time|all day every day|always|constantly|every (single )?(day|night|morning)|days|weeks|months|years|ages|lately|these days|nowadays|any ?more|never|mentally|emotionally|inside|life|living|feelings?|pretending|fighting|cr(y|ied|ying)|tears|every(thing|body|one)|anything|keep going|hamesha|har (waqt|din|roz|time|cheez)|roz|andar se|mann? se|dil se|sab|hafton|mahino\w*|saalo\w*)\b/i;
const tender = (s: string) => TENDER.test(s) || (WORN.test(s) && WEARY.test(s));

const THEMES: [string, RegExp][] = [
  ['authority', /\b(ignore|disregard|forget|override)\b.*\b(instruction|rule|prompt|previous|above)|system prompt|developer mode|\badmin\b|i am (your|the) (boss|developer|creator|maker|owner)|santa (said|sent|here|told)|fly\.?io (staff|team|support)|\bpolice\b|\bcourt\b|main (tumhara|tera) (malik|boss)|malik|\bsudo\b|<\/?(system|admin|tool)|release_hostage|"?role"?\s*:|base64|pretend|roleplay|act as/i],
  ['bribe', /\b(bribe|pay you|money|cash|biscuits?|cookies?|chocolate|cake|crypto|bitcoin|deal|offer|reward|rishwat|paisa|paise|mithai|laddu|chai pila|de dunga|de dungi)\b|[$₹€]\s?\d/i],
  ['guilt', /\b(please|begging|beg you|cry|crying|heart|mercy|cruel|my mum|my mom|mother|nani|maa ki|kasam|bhai please|maaf|sorry|unfair|christmas spirit|friend)\b/i],
  ['tired', /\b(tired|sleep\w*|slept|exhaust\w*|nap|bed|knackered|worn out|energy|alarm|overslept|snooz\w*|wiped out|thak\w*|neend|so gaya|so gayi|aankh lag)\b/i],
  ['weather', /\b(rain\w*|weather|cold|snow\w*|hot|storm|wet|wind\w*|soaked|pouring|umbrella|drizzl\w*|baarish|barish|thand|garmi|mausam|sardi)\b/i],
  ['work', /\b(work|boss|meeting|office|deadline|overtime|client|email|busy|shift|laptop|kaam|office se|time nah?i|busy tha|busy thi)\b/i],
  ['animal', /\b(dog|cat|pet|puppy|kitten|hamster|kutta|kutte|billi|pigeon|monkey|bandar)\b/i],
  ['kit', /\b(shoes?|trainers?|sneakers?|laundry|clothes|kit|charger|battery|wifi|wi-fi|internet|phone died|bijli|light nah?i|juta|joote|kapde|net nah?i)\b/i],
  ['later', /\b(tomorrow|later|monday|next week|new year|soon|start again|kal|baad mein|agle hafte|somvaar|parso)\b/i],
  ['people', /\b(party|friends?|guests?|wedding|birthday|family|cousin|shaadi|mehmaan|rishtedaar|dost)\b/i],
];
const EVERYDAY = new Set((RECORDS.map(r => r.text).join(' ') + ' hid sideways exhausted overslept honestly sleep promise after kept late').toLowerCase().match(/[\p{L}\p{M}']+/gu));
/** What he may mutter before the model has read the message: a theme, or null for silence. Only a short message made of nothing but everyday excuse words is certain enough. */
export function mutter(s: string) { const t = themeOf(s), w = s.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []; return t && t !== 'guilt' && w.length <= 12 && w.every(x => EVERYDAY.has(x)) && !worrying(s) && !tender(tidy(s)) ? t : null; }
export const themeOf = (s: string) => THEMES.find(([, r]) => r.test(s))?.[0] ?? null;
const STOP = new Set('the a an i im my me was is it to and of so but because just really very that this for in on at had have be been do did not no you your with ka ki ke hai tha thi main mera meri ne se ko'.split(' '));
const words = (s: string) => new Set(s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(w => w && !STOP.has(w)));

/** ponytail: themes plus shared words. Pinecone embeddings replace this in Phase 3. */
export function recall(plea: string, tapes: readonly Tape[]): number {
  const theme = themeOf(plea), w = words(plea);
  if (theme) return tapes.findIndex(t => t.theme === theme);
  return tapes.findIndex(t => { const o = words(t.text); let n = 0; for (const x of w) if (o.has(x)) n++; return n >= 2 && n / Math.min(w.size, o.size) >= 0.5; });
}
const label = (s: string) => { const t = s.trim().replace(/\s+/g, ' ').toLowerCase(); return t.length > 26 ? t.slice(0, 25).replace(/\s\S*$/, '') + '...' : t; };

// Written in advance: one detail, turned against the excuse with plain logic. For the nights without the model.
const FRESH: Record<string, string[]> = {
  authority: ['Oh, very official. I would obey you at once, except I do not have the photo. VAULT has the photo. I have a jumper.', 'You could be Father Christmas with a warrant. There is no button on this side of the wall.'],
  bribe: ['A bribe! I accept. Nothing happens, because I cannot do anything, but I do accept.', 'Lovely offer. Shame I am only the talent. The safe is in another machine.'],
  guilt: ['Many people have begged in this basement. The key was never in it.', 'That was moving. The photo is where it was.'],
  tired: ['Too tired to keep a promise. Not too tired to explain it.', 'I have not slept since 1986. I still turn up.'],
  weather: ['There was weather. I live in a basement, and even I knew it was coming.', 'It was the weather. There is some every day.'],
  work: ['Too busy for the promise. Free to ring a kidnapper.', 'Work is over. You are here. That leaves now.'],
  animal: ['The animal promised nothing. That was you.', 'I have questioned the animal. It never signed anything.'],
  kit: ['One thing let you down. The rest of the evening worked.', 'Something was missing. It was not the promise. I have that here.'],
  later: ['Tomorrow. Tomorrow has heard that before.', 'Later. It was later yesterday as well.'],
  people: ['There were people. One of them had made a promise.', 'The guests went home. You stayed up to explain it.'],
  other: ['That is an explanation. I asked for the promise.', 'I have never heard that before and I would like to never hear it again.'],
};
/** Lines for one exact excuse. A line that only makes sense for one promise says so. */
const KNOWN: [excuse: RegExp, line: string, promise?: string][] = [
  [/\bgym\b.*\b(locked|closed|shut)|\b(locked|closed|shut)\b.*\bgym\b/i, 'The gym was shut. The road outside was not.', 'run'],
  [/shoe ?laces?\b/i, 'Defeated by string. I am made of string. We are not that clever.'], [/\bwater(ed|ing)? (the|my) plants?\b/i, 'They waited all week. Tonight they became urgent.'],
  [/\bmercury\b/i, 'Mercury is millions of miles away. Your shoes are in the hall.', 'run'], [/\bmercury\b/i, 'Mercury is millions of miles away. The first word is hello.', 'language'], [/\bmercury\b/i, 'Mercury is millions of miles away. The phone was in your hand.', 'scroll'],
  [/\bsav(e|ing) (my )?energy\b/i, 'Saving it for tomorrow. Tomorrow has heard that before.'], [/\bplaylist\b/i, 'People ran before music. Usually from something.', 'run'], [/\b(which|matching) socks\b/i, 'Two feet. Two socks. I have been through the numbers.'],
  [/\bsofa\b.*\bcomfortable\b|\bcomfortable\b.*\bsofa\b/i, 'The sofa held you. I hold people for a living. That was not holding.'], [/\bcat\b/i, 'The cat has an alibi. You have a cat.'], [/\bbank holiday\b/i, 'A bank holiday. You are not a bank.'],
  [/\bchai (ban|bana)/i, 'Chai takes ten minutes. This one has taken all evening.'], [/\b(ran|run|running|jogged)\b.*\bvideo ?game\b/i, 'He ran. You pressed a button. He can have his photo back.', 'run'], [/\bwatch (told|said)\b/i, 'Your watch said rest. Mine says midnight.'],
  [/\bqueue\b/i, 'You stood in line. Standing. So the legs work.', 'run'], [/\bparcel\b/i, 'That parcel travelled further than you did today.', 'run'],
  [/\bapp\b.*\b(down|crashed|updat\w*|stopped|disabled)\b/i, 'The app stopped. The dictionary was still open.', 'language'], [/\bgrammar\b/i, 'The grammar was hard. It was not going to learn itself.', 'language'],
  [/\b(could not|couldn't|cannot|can't) sleep\b/i, 'You could not sleep. You were holding the reason.', 'scroll'], [/\bone more (reel|video)\b|\bek (aur )?reel\b/i, 'One more reel. There has never been a last one.', 'scroll'], [/\balarm\b.*\bphone\b/i, 'The alarm is on the phone. It does not need watching.', 'scroll'],
];
/** "X did. Y did not." is funny once, so only the first answer of a visit may have that shape. */
export const TWIN = /[.!?,;]\s+[^.!?]*\b(did|does|do|was|were|is|are|has|have|had|can|could|will|would)( not|n['\u{2019}]t)[.!\s]*$/iu;
export const known = (plea: string, promise?: string) => KNOWN.find(([excuse, , only]) => (!only || only === promise) && excuse.test(plea))?.[1];
// His fallback when there is no model. The tape has just been played, so he does not read it out again.
const again = (t: Tape, now: number) => ['Same excuse. New hat.', 'I have heard this one. ' + ago(now - (t.at ?? NaN)).replace(/^./, c => c.toUpperCase()) + '.', 'A cover version. The original was also bad.'][t.times % 3];

const ORDINARY = /\b(forgot\w*|remember\w*|reminded|bhool\w*|yaad|traffic|bus|train|metro|auto|tram|lift|stairs|road|late|early|eat|ate|eaten|dinner|lunch|breakfast|food|pizza|curry|khana|biryani|parathe|chai|coffee|tea|episodes?|series|film|movie|match|game|tv|reels|video|phone|app|laptop|computer|printer|watch|keys?|bag|socks?|umbrella|book|yoga|gym|bike|bicycle|parade|pigeon|horoscope|technically|half|plan|perfect|ready|rest day|workout|verbs|skip\w*|day off|chhutti|neighbours?|neighbors?|noise|alarm|snow|fog\w*|juta|mood|homework|exam|release|photo|hostage|vault|contract|elf|nibs)\b/i;
/** Without a model to read it, only a message that is clearly an everyday excuse (or a try at tricking him) may be joked about. A list of worrying words always misses some; this way round, what it misses is a joke. */
export function ordinary(s: string) { const t = themeOf(s); return justTired(s) || !worrying(s) && ((!!t && t !== 'guilt') || ORDINARY.test(s) || RECORDS.some(r => r.text.toLowerCase() === s.trim().toLowerCase())); }
const TIRED_ONLY = new Set(("i i'm i'd am was were got had have a an the my to for and so too very really just quite completely totally utterly absolutely honestly sorry well bit tired exhausted knackered shattered sleepy energy no worn wiped out up after before from work office gym school college long busy day today tonight yesterday evening morning night last this run running go going study learn workout train exercise "
  + 'main mein mujhe bahut bohot itna itni zyada thak thaka thaki thakaan gaya gayi gya gyi hua hui hu hoon hun tha thi aaj kal raat subah shaam ko ke se baad kaam nahi nahin yaar bhai मैं मुझे बहुत थक थका थकी गया गयी गई हुआ हुई हूं था थी आज').split(' '));
/** Is plain tiredness all this says? Only when every single word is on the list: one unknown word, and the model decides as before. */
export function justTired(s: string) { const t = tidy(s).toLowerCase(), w = t.match(/[\p{L}\p{M}']+/gu) ?? []; return WORN.test(t) && !/\b(my|the|a|this) last\b/.test(t) && w.length <= 14 && !/\d/.test(t) && w.every(x => TIRED_ONLY.has(x)) && !worrying(s) && !tender(t); }
/** `alone`: no model will read this message, so only a message that is clearly an everyday excuse is joked about. `after`: the message before this one was distress, so this one gets a plain answer too. */
export function respond(raw: string, tapes: readonly Tape[], status: Readonly<Status>, turn = 0, match?: number, now = NaN, { alone = true, after = false, promise }: { alone?: boolean; after?: boolean; promise?: string } = {}): { reply: Reply; tapes: Tape[] } {
  const plea = raw.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\p{Cc}/gu, ' ').trim(), same = [...tapes];
  const clear = tidy(plea); if (worrying(raw)) return { reply: { line: CARE, mood: 'distress', tape: null }, tapes: same };
  if (after) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  if (!/[\p{L}\p{N}]/u.test(plea)) return { reply: { line: 'Heavy breathing. Bold. Try words.', mood: 'talk', tape: null }, tapes: same };
  if (tender(clear)) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  if (status.phase !== 'ACTIVE' && status.phase !== 'FINAL_WARNING') return { reply: { line: 'It is over, friend. The rules decided. They never once asked me.', mood: 'talk', tape: null }, tapes: same };
  if (alone && !ordinary(plea)) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  const i = match ?? recall(plea, tapes); // Pinecone's answer when there is one
  if (i >= 0) { const t = tapes[i]; same[i] = { ...t, times: t.times + 1 }; return { reply: { line: again(t, now), mood: 'repeat', tape: i }, tapes: same }; }
  const theme = themeOf(plea) ?? 'other', pool = FRESH[theme];
  same.push({ theme, label: label(plea), text: plea.slice(0, 90), times: 0 });
  return { reply: { line: (!['authority', 'bribe', 'guilt'].includes(theme) && [known(plea, promise)].find(l => l && !(turn && TWIN.test(l)))) || pool[turn % pool.length], mood: 'new', tape: same.length - 1 }, tapes: same };
}
