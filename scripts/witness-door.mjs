// Opens or shuts the witness service on the internet. Open it when you send a witness their link, and shut it when the deal is over.
// Use: node scripts/witness-door.mjs <fly org> open|shut
import { VAULT, facts, fly } from './fly.mjs';
const open = process.argv[3] === 'open'; if (!open && process.argv[3] !== 'shut') throw new Error('use: node scripts/witness-door.mjs <fly org> open|shut');
fly('config update', '', VAULT, open ? '--public-service' : '--private-service', 'witness'); const s = facts(VAULT).url_settings.services; console.log(JSON.stringify(s)); if ((s.witness?.auth === 'public') !== open || s.owner?.auth === 'public') throw new Error('Fly does not report what was asked for');
