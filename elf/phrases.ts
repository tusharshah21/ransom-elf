// NIBS's set phrases: the same every time, so they are recorded in advance (scripts/voice.mjs, web/public/voice) and need no waiting. Nothing a visitor said is in them.
import { FAMILIES } from './archive.ts';

/** Played right after the phone goes down, while he thinks. Neutral ones fit anything. The others need to know the excuse. */
export const HUMS: Record<string, string> = {
  hmm: 'Hmm.', check: 'Let me check the file.', tut: 'Tut. Tut. Tut.', sigh: 'Haah. Right.', moment: 'One moment.', oh: 'Oh dear.',
  tired: 'Tired.', weather: 'The weather.', work: 'Work.', animal: 'An animal.', kit: 'Equipment.', later: 'Tomorrow.', people: 'Company.', bribe: 'An offer.', authority: 'Very official.', guilt: 'Oh, my heart.',
};
export const NEUTRAL = ['hmm', 'check', 'tut', 'sigh', 'moment', 'oh'];
export const KEY = ["And I don't even have the key.", "They don't trust me."];
export const classic = (n: number) => 'Ah. A classic Number ' + n + '.';

/** What the visitor promised. The demand is always one of these sentences, so he cannot invent another task. */
export const PROMISES = {
  run: { card: 'go for a run', demands: ['Shoes on. Go for the run.', 'The run. Today. Off you go.', 'One run. That is the price.'] },
  language: { card: 'learn a language', demands: ['Ten minutes of the language. Go.', 'The language. Out loud. Today.', 'One lesson. That is the price.'] },
  scroll: { card: 'stop scrolling in bed', demands: ['The phone sleeps in the kitchen tonight.', 'Phone down. Lights off. Tonight.', 'No scrolling in bed. That is the price.'] },
  any: { card: 'do the thing', demands: ['Now do the thing you promised.', 'You promised. Today, please.', 'One promise. That is the price.'] },
};
/** The three cards on offer. */
export const CARDS = ['run', 'language', 'scroll'] as const;
export type PromiseId = keyof typeof PROMISES;
export const demand = (id: PromiseId, turn: number) => PROMISES[id].demands[turn % 3];

/** Everything he says in the room that is not an answer. */
export const SAY = {
  photo: 'I have your photo.', nokey: "I don't even have the key. They don't trust me.", pick: 'What did you promise this year? Pick a card.',
  run: 'A run. Lovely. I shall watch from here, with cocoa.', language: 'A language. Soon there will be excuses in two of them.', scroll: 'No scrolling in bed. That thumb will need a hobby.',
  idle1: 'Tick. Tock. Felt hands, real deadline.', idle2: 'I can hear it not being done.', idle3: 'The hostage says hello. The hostage also says hurry. Cocoa is very hot.', idle4: 'One excuse. Two excuses. I am running out of fingers.', idle5: 'Go on, ring me. I do love a story.',
  once: 'Yes, yes, you did it. Once was plenty.', late: 'Too late for proof. The last day is the last day.', good1: 'You did it? On purpose? Disgusting. Well done. I hate it.', good2: 'No. No! I had a whole poster planned.', good3: 'Proper proof, with a stamp. I need to sit in the dark for a bit.',
  warn: 'That is all your coal. Twenty four hours. Then your friend may open the envelope. I do not decide that. Nobody down here does.', coal1: 'No proof by midnight. One lump of coal. I polished it.', coal2: 'Another day, another lump. We could heat the house.', coal3: 'Coal! I love this job.', kept: 'Midnight, and you kept your word. I had such plans.', unsure: 'Nobody could be sure about that day, so it does not count against you. Rules. Ugh.',
  tuesday: 'I tried that on Tuesday.', released: 'Take it. Take the photo. I knitted it a scarf. The scarf stays on.', looking: 'Oh. Oh, they are actually looking. I feel strange.', witness: 'There it is. The full tree. I see it every day and I am never ready.',
};
/** Every phrase with the name of its recording. */
export const SET: [file: string, text: string][] = [...Object.entries(HUMS), ...FAMILIES.map((_, i): [string, string] => ['type' + (i + 1), classic(i + 1)]), ...KEY.map((t, i): [string, string] => ['key' + i, t]), ...Object.entries(PROMISES).flatMap(([id, p]) => p.demands.map((t, i): [string, string] => ['ask-' + id + i, t])), ...Object.entries(SAY).map(([k, t]): [string, string] => ['say-' + k, t])];
export const fileOf = (text: string) => SET.find(([, t]) => t === text)?.[0];
