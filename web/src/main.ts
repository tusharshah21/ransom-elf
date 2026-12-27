import { nibs, prop, renderer, room, run } from './stage.ts';
room.setNote('We have your photo. Do the thing or everyone sees the tree.');
room.setDays(['KEPT', 'MISSED', 'OPEN', 'OPEN', 'OPEN', 'OPEN', 'OPEN'], 2, 1, 3);
room.setBurn(0.3); nibs.setDate('28 DEC');
['dog ate my trainers', 'too tired', 'it was raining sideways', 'work ran late'].forEach(t => room.addTape(t)); [0, 1, 2, 3].forEach(i => nibs.addPatch(i));
prop(room.parts.phone, 'Hold to plead', null);
run(() => 0);
Object.assign(window, { nibs, room, renderer });
