# Why the elf cannot let him go

People talk computer programs into breaking their own rules all the time. Sooner or later, somebody may talk this elf into it too. So we built him in a way where it does not matter.

## Two computers and a locked cupboard

**The elf** lives on one computer. He listens, he talks, he mocks your excuse. Nothing on that computer can give a photo back.

**VAULT** is a second computer. It has no elf, no microphone and no sense of humour. It counts the days by fixed rules, and those rules alone decide when a photo goes back.

**The cupboard** is a storage service called Box. In a real contract the photo is kept there, scrambled. Fly.io, the company that runs both computers, checks who is asking before anybody gets near the cupboard. VAULT is on the list. The elf is not.

The elf may ask VAULT two questions: how is the contract going, and what does the photo look like as a blur, at most 12 squares wide. He cannot tell VAULT to do anything.

## What the bolt cutters do

When you use them, the elf's computer really goes to the cupboard and asks to be let in. Fly.io looks at who is asking and answers **403**, which is computer language for "no, you are not allowed". The words after it say why: the elf's computer does not carry VAULT's label.

It is the same request every time, and nothing you type is sent with it. On the paper slip we cover up one private number that belongs to our storage connection. You see REFUSED only if Fly.io really said those words. If no answer comes, we tell you that no answer came. If a different answer ever comes, the cutters are locked away and a warning goes into the elf's log.

## We also let a burglar in

On 31 December 2026 we pretended that somebody had taken over the elf's computer completely. We made a test contract and ran 59 checks. 49 of them ran from inside the elf's computer, with full control of it. They tried to call VAULT's private pages, copy VAULT, switch it off, and find a photo or a key on the elf's disk. The other 10 checked that our tests were fair, that nothing had changed afterwards, and what an old backup of VAULT could do. All 59 came out the way we wanted. Eight more tries, such as giving the elf VAULT's label, went to addresses that do not exist inside his computer. They prove nothing, so we do not count them.

**One thing did work.** The burglar could turn the elf's own computer back to an earlier copy of itself. It gained nothing: there is no photo and no key in the old copy either, and VAULT did not change.

## The key is cut in half

In a real contract your photo is scrambled in your own browser before it goes anywhere. The key is cut in two. VAULT keeps one half. The other half exists only in the link you give to one friend, and it is never sent to our computers. One half opens nothing.

If you miss too many days, you get a last 24 hours. After that your friend, and only your friend, may open the photo. If you keep your word, or you quit, VAULT destroys its half.

## What we do not promise

- If you quit at a moment when the cupboard cannot be reached, and somebody with our own Fly.io login then turns VAULT back to an old copy, the contract could come back to life. The photo still needs your friend's half of the key, and quitting again ends it.
- Somebody who has your friend's link, an old copy of VAULT and the scrambled file could open the photo, even after you quit. VAULT deletes its old copies before a contract starts and warns you if one appears.
- After you quit, the scrambled file stays in Box until you delete it. With VAULT's half of the key gone, it cannot be read.
- You have to trust the page that scrambles your photo. We run it, and a dishonest owner could change it. That is true of every website that does this.
- If somebody took over the elf's computer, he could lie to you on screen. So only ever give a photo to VAULT's own address, never to the elf.
- Your friend can take a picture of their screen, like anybody who is ever shown anything.

The hostage in the public room is made up, and there is no real photo of him. The days, the misses and the endings there are a demo that runs in your own browser, so every visitor gets their own. The lock the bolt cutters try is the real one.

[Back to the basement](/)
