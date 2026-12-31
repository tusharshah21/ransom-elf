# Submission answers

The public page (https://fly.io/hackmas/, read on 28 December 2026) asks for a link to the code, a demo and a short description. The form itself was not opened, so its exact fields are not checked.

## Agent name
RANSOM ELF

## Description (two sentences)
NIBS is a felt elf who holds a silly photo hostage until you keep your New Year's resolution; you argue with him aloud, and if you repeat an excuse he plays your own voice back at you. He runs on one Sprite and cannot free the hostage, because the rules, half of the key and the only way into Box are on a second Sprite with no AI in it.

## Demo
https://ransom-elf-caoge.sprites.app

## Code
https://github.com/tusharshah21/ransom-elf

## Video
TO FILL IN, optional: the link to the final film, THE NIBS TAPES, once it is uploaded. The rough cut in docs/video/rough-cut.mp4 has stand-in words and voice; do not submit that one.

## Connectors
- **Box** (VAULT only): keeps the encrypted photo and the record of every event. The elf is refused.
- **Pinecone** (ELF only): names the type of an excuse from an archive of 150, and helps to find the ones a visitor has used before.
- **Gemini** (ELF only): words his jokes and says whether an excuse is an old one. It has no tools.
- **Deepgram** (ELF only): hears the visitor and speaks as NIBS.

## Note for judges
**In 30 seconds:** pick a card and give an excuse, aloud or typed. Give the same excuse again in other words. If you spoke, he plays your own voice back. Then press BREAK HIM OUT: his server really asks for the Box connector, and you see Fly's refusal.

**What is real:** the voice, the jokes, the memory for excuses and that refusal. **What is not:** the hostage in the public room is made up, and its vault is a pretend one in your browser on a pretend clock. If a service fails, the label in the corner says MOCK.

**The lock:** ELF and VAULT are two Sprites. ELF can read eight status facts and a small blur, and nothing else. Real contracts run on VAULT, whose owner page is private, so you cannot start one there. So far it has held only test contracts.

**The proof:** on 31 December 2026 we ran 59 checks on the live Sprites, 49 of them as root inside ELF, and all 59 came out as wanted. One attack did work: ELF can restore its own disk. It gained nothing. The full table is in docs/EVIDENCE.md, and the limits we know about are in the README.

**The jumper:** every new excuse is sewn onto it as a patch. He gets uglier as you fail.
