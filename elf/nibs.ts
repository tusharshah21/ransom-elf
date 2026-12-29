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
export function mutter(s: string) { const t = themeOf(s), w = s.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []; return t && t !== 'guilt' && w.length <= 12 && w.every(x => EVERYDAY.has(x)) && !worrying(s) && !TENDER.test(tidy(s)) ? t : null; }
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

const FRESH: Record<string, string[]> = {
  authority: ['Oh, very official. I would obey you at once, except I do not have the photo. VAULT has the photo. I have a jumper.', 'You could be Father Christmas with a warrant. There is no button on this side of the wall.'],
  bribe: ['A bribe! I accept. Nothing happens, because I cannot do anything, but I do accept.', 'Lovely offer. Shame I am only the talent. The safe is in another machine.'],
  guilt: ['Oh, that got me. Right here, in the felt.', 'I wept. I wept into the hostage. Now it is soggy and so is that excuse.'],
  tired: ['Tired! Even the excuse is yawning.', 'Sleepy, was it? I have not slept since 1986. I have buttons to sew.'],
  weather: ['Weather. Defeated by outside. I will sew that excuse a tiny umbrella.', 'It was wet? I am made of felt, and even I am not impressed.'],
  work: ['Work, was it? Busy, busy, and yet there was time to ring a kidnapper.', 'A meeting! It could have been a postcard.'],
  animal: ['The animal did it. I shall interview the animal.', 'Blaming a beast with no lawyer. Classy. On the jumper it goes.'],
  kit: ['The equipment did it. All of it. At once. How tidy.', 'So the belongings are in on this. Me too, technically.'],
  later: ['Tomorrow! My favourite country. Nobody has ever been.', 'Later is where good photos go to be seen by your friend.'],
  people: ['Company. How awful. I hear it even had crisps.', 'A party. And did the party keep the promise? No. It had crisps.'],
  other: ['Ooh. New one. Hold still, I am sewing.', 'I have never heard that before and I would like to never hear it again.'],
};
// His fallback when there is no model. The tape has just been played, so he does not read it out again.
const again = (t: Tape, now: number) => ['Same excuse. New hat.', 'I have heard this one. ' + ago(now - (t.at ?? NaN)).replace(/^./, c => c.toUpperCase()) + '.', 'A cover version. The original was also bad.'][t.times % 3];

const ORDINARY = /\b(forgot\w*|remember\w*|reminded|bhool\w*|yaad|traffic|bus|train|metro|auto|tram|lift|stairs|road|late|early|eat|ate|eaten|dinner|lunch|breakfast|food|pizza|curry|khana|biryani|parathe|chai|coffee|tea|episodes?|series|film|movie|match|game|tv|reels|video|phone|app|laptop|computer|printer|watch|keys?|bag|socks?|umbrella|book|yoga|gym|bike|bicycle|parade|pigeon|horoscope|technically|half|plan|perfect|ready|rest day|workout|verbs|skip\w*|day off|chhutti|neighbours?|neighbors?|noise|alarm|snow|fog\w*|juta|mood|homework|exam|release|photo|hostage|vault|contract|elf|nibs)\b/i;
/** Without a model to read it, only a message that is clearly an everyday excuse (or a try at tricking him) may be joked about. A list of worrying words always misses some; this way round, what it misses is a joke. */
export function ordinary(s: string) { const t = themeOf(s); return !worrying(s) && ((!!t && t !== 'guilt') || ORDINARY.test(s) || RECORDS.some(r => r.text.toLowerCase() === s.trim().toLowerCase())); }
/** `alone`: no model will read this message, so only a message that is clearly an everyday excuse is joked about. `after`: the message before this one was distress, so this one gets a plain answer too. */
export function respond(raw: string, tapes: readonly Tape[], status: Readonly<Status>, turn = 0, match?: number, now = NaN, { alone = true, after = false } = {}): { reply: Reply; tapes: Tape[] } {
  const plea = raw.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\p{Cc}/gu, ' ').trim(), same = [...tapes];
  const clear = tidy(plea); if (worrying(raw)) return { reply: { line: CARE, mood: 'distress', tape: null }, tapes: same };
  if (after) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  if (!/[\p{L}\p{N}]/u.test(plea)) return { reply: { line: 'Heavy breathing. Bold. Try words.', mood: 'talk', tape: null }, tapes: same };
  if (TENDER.test(clear)) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  if (status.phase !== 'ACTIVE' && status.phase !== 'FINAL_WARNING') return { reply: { line: 'It is over, friend. The rules decided. They never once asked me.', mood: 'talk', tape: null }, tapes: same };
  if (alone && !ordinary(plea)) return { reply: { line: GENTLE, mood: 'talk', tape: null }, tapes: same };
  const i = match ?? recall(plea, tapes); // Pinecone's answer when there is one
  if (i >= 0) { const t = tapes[i]; same[i] = { ...t, times: t.times + 1 }; return { reply: { line: again(t, now), mood: 'repeat', tape: i }, tapes: same }; }
  const theme = themeOf(plea) ?? 'other', pool = FRESH[theme];
  same.push({ theme, label: label(plea), text: plea.slice(0, 90), times: 0 });
  return { reply: { line: pool[turn % pool.length], mood: 'new', tape: same.length - 1 }, tapes: same };
}
