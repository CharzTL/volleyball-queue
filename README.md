# Volleyball drop-in queue

A phone-friendly page that shows who's playing, who's next, and lets you add your team at
drop-in volleyball.

**Try it: https://volleyball-queue.vercel.app**

<img src="screenshot.jpg" alt="Two courts side by side, each with two teams playing and a list of teams waiting" width="300">

## How it works

There are two courts, each with its own queue. The winner stays on, for at most two wins in
a row.

- **First win:** the winner stays on, and the loser goes to the back of the queue.
- **Second win in a row:** both teams go off, and the next two teams come on.

Tap **+** to add a team, **+1 win** when a game ends, and **x** to remove a team. **Modify**
lets you reorder teams and fix the win counts.

## Where it's at

This is a test version. Each phone keeps its own teams for now, and refreshing clears them.
The next big step is a live queue that everyone shares.

We're also choosing a design. Add a few teams, then tap the names at the bottom of the page
to compare the five looks.

## Run it yourself

You need [Node.js](https://nodejs.org) 26.

```
npm install
npm run dev
```

Then open http://localhost:3000. To run the tests, use `npm test`.

It's built with Next.js, React and TypeScript. The queue rules are in
[queue/rules.ts](queue/rules.ts), and the full plan is in
[PROJECT_BRIEF.md](PROJECT_BRIEF.md).
