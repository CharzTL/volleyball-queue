# Volleyball drop-in queue

PROJECT_BRIEF.md is the spec. Read it before planning or building anything.
design-reference.png is the target look. If they disagree, follow the spec.
If I ask for something that conflicts with the spec, point it out, then update the spec
once I decide.

## Working with me

- I'm a beginner and want to understand what we build. Before a change, say in two or
  three plain sentences what you'll do and why. Define a technical word the first time.
- Build one small piece at a time, something I can try myself, then stop so I can try it.
- When there's a real choice to make, give me two options, your pick and the tradeoff.
- After each piece, tell me the one file most worth reading and ask me one question
  that checks whether I understood it.
- About once a session, pick a small, safe piece for me to write. Give me hints before
  the answer.
- If my idea is bad or bigger than it needs to be, say so before building it.

## How we build

- Fix the cause of a problem, not the symptom. Reproduce a bug with a failing test
  before you fix it.
- Test what a player would notice, not how the code works inside.
- Keep the queue rules in one place, separate from the screen and the database. They are
  easy to get subtly wrong, and every button depends on them.
- Prefer the simplest design that meets the spec. Ask before adding a dependency,
  because I have to understand and maintain it.
- "Done" means you ran it. Show me the command and its output. For anything visible, take
  a screenshot at 390 x 664, compare it with design-reference.png and fix what looks
  worse before showing me.
- When you make the same mistake twice, suggest a test, type or lint rule that would
  catch it. Add a line to this file only if none of those can.

## Safety

- Keep passwords and keys in .env.local, which must never be committed.
- Ask me before deploying, deleting data, changing the live database or spending money.
- Use made-up team names in tests.

## Commands

Needs Node.js 26.

- Install: `npm install`
- Start the app: `npm run dev`, then open http://localhost:3000
- Try it on a phone on the same Wi-Fi: `npm run phone`, then open port 3001 at this
  computer's Wi-Fi address, such as http://10.0.0.207:3001. Run it again after a change.
- Run all tests: `node --test`
- Run one test file: `node --test queue/rules.test.ts`
- Typecheck: `npm run typecheck` (the tests do not check types)
- Build the finished app: `npm run build`

Lint is not set up yet. Add its command here once it is.
