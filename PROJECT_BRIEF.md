# Volleyball drop-in queue

This is the spec for version 1. `design-reference.png` shows the intended look.
Lines marked ASSUMED were not confirmed by us. Build them as written, but keep them
easy to change.

## What it is

A mobile-friendly web page for drop-in volleyball. Players see who is on each court,
how many teams are waiting, and add their own team. Everyone's phone shows the same
live queue. It should feel like a simple interactive list with a great interface.

There are two courts. Each has its own separate queue. Both are always on the same screen.

There is no login. Anyone with the link can view and change everything.

## Queue rules

King of the hill, with a maximum of two wins in a row.

The first two teams on a court are playing. Everyone else is waiting, in order.
A team's win count is only ever 0 or 1, because a second win takes both teams off.

When a team wins a game:

1. **The winner had 0 wins:** it stays on and now has 1. The loser goes to the back of
   the queue.
2. **The winner had 1 win:** both teams go off. The winner goes to the back of the queue
   first, then the loser directly behind it.
3. **Then fill the empty places** from the front of the queue. New teams start at 0 wins.

A team that stays on keeps its place on screen (top or bottom), and the new team takes
the empty place. When both go off, the front team takes the top place.

ASSUMED: teams that go off rejoin the queue automatically. A team that is leaving is
removed with its x.

### Worked examples

Use these as the first tests. Format: `top (wins) v bottom (wins) | waiting, in order`.

| Before | Winner | After |
|---|---|---|
| A(0) v B(0) \| C, D, E | A | A(1) v C(0) \| D, E, B |
| A(1) v B(0) \| C, D, E | A | C(0) v D(0) \| E, A, B |
| A(1) v B(0) \| C, D, E | B | C(0) v B(1) \| D, E, A |
| A(0) v B(0) \| C | A | A(1) v C(0) \| B |
| A(1) v B(0) \| C | A | C(0) v A(0) \| B |
| A(0) v B(0) \| nobody | A | A(1) v B(0) \| nobody |
| A(1) v B(0) \| nobody | A | A(0) v B(0) \| nobody |
| A(1) v B(0) \| nobody | B | A(0) v B(1) \| nobody |

### Always true

- Recording a win never loses or duplicates a team.
- Two playing teams never both have 1 win.
- Waiting teams have no wins.
- Nobody is waiting while a playing place is empty.
- Nothing done on one court changes the other.

## Features

Each court has all of these.

**Court name.** "Court 1" or "Court 2" above its teams.

**Add team.** Opens a pop-up with a name field, Create and Cancel.
- The keyboard opens straight away. Joining takes two taps plus typing. The limit is three.
- The team joins the back of that court's queue, or goes straight on if a place is empty.
- ASSUMED: names are 1 to 20 characters after trimming spaces, and a court cannot have
  two teams with the same name. Capitals don't matter: "Net Gains" and "net gains" are
  the same name.

**Wins.** Each playing team shows its win count beside a "+1 win" button. Tapping it
applies the queue rules immediately. It is disabled when only one team is on court.
After a win, that court's "+1 win" buttons are also disabled while the teams slide to
their new places (under half a second), so an accidental double tap counts once. The
pause still applies when reduced motion is on.

**Waiting divider.** Separates playing teams from waiting teams and shows how many are
waiting. It appears only when the court has three or more teams.

**Remove team.** An x at the top left of every team. It opens a confirmation naming the
team, with Remove and Cancel. If a playing team is removed, the first waiting team takes
its place at 0 wins. The other playing team keeps its wins.

**Modify.** One button per court. It opens an editing mode for that court.
- Drag teams into any order, including between playing and waiting. Also provide a way to
  reorder without dragging, for accessibility.
- A finger drags a team by holding anywhere on its card except the buttons, or straight
  away by its dots. A mouse drags straight away.
- Swiping anywhere on the screen, including outside the box, scrolls Modify. The page
  behind stays still.
- Set each playing team's wins to 0 or 1. Setting one to 1 sets the other to 0.
- A team moved into waiting loses its wins. A team moved onto the court starts at 0.
- Done saves everything at once. Cancel changes nothing.

**Drop-in time.** The next session's date and time appear at the top of the page.
Times change weekly and are typed in by us. Do not scrape the gym's website.
- ASSUMED: we edit times directly in the database. There is no admin page.
- The time is only information. The queue works at any hour, so a wrong time never locks
  people out.

**Nightly reset.** Both queues are emptied every night at midnight, Montreal time
(America/Toronto, including daylight saving changes). It must happen even if nobody has
the page open, and a page left open overnight must show the empty courts.

## Many phones at once

- A change on one phone appears on the others within about two seconds, without refreshing.
- Two players may tap "+1 win" for the same game. It must count once. Each tap says which
  game it is for, and the server ignores it if that game is already over. Replacing a
  playing team also ends that game, so a late tap for the old matchup is ignored. The
  team that stayed still keeps its wins. Game numbers are never shown to players.
- Two people adding teams at the same moment must both succeed.
- If the queue changes while someone is in Modify, do not overwrite it on Done. Show the
  latest queue and let them try again.
- Phones send actions such as "this team won this game", never a whole new list. The
  server applies the rules and checks every input, because there is no login.
- If the connection drops, say so and disable the buttons. Never show an old queue as live.

## Design

Simple, clean and compact. It should look like a polished app. People should
understand it from its layout and shapes, with as few words as possible.

Follow `design-reference.png` for layout and feel, then improve on it:

- **The court looks like a court.** The two playing teams sit on a coloured court with a
  net between them, so it is obvious who is playing.
- **Waiting teams are quieter:** plain, smaller rows below the divider.
- **One bright colour** is used only for "+1 win", the most used button.
- Movement explains the rules. When a result is recorded, teams slide to their new
  places in under half a second. Respect the phone's reduced-motion setting.
- Removing is quiet until the confirmation, where it is clearly marked.

Layout:

- Courts sit side by side at every width, including phones. Never use tabs or a court switcher.
- At 390 x 664 (a typical phone with the browser bars showing), both courts fit without
  scrolling with six teams each. Longer queues scroll the page normally.
- It must also work at 360 wide with nothing cut off. Long names wrap to two lines.
- Every tap area is at least 44 x 44, even where the icon looks smaller. The x in the
  reference image needs a larger tap area than drawn.
- Text and buttons are readable in a bright gym. Icon buttons have labels for screen readers.
- Design the empty court too: it should invite someone to add the first team.

## Build order

Stop after each step so we can try it.

1. The queue rules as plain functions with tests, and no interface.
2. One court on screen, working on one device: add, win and remove.
3. Both courts, matching the design, checked at 390 and 360 wide.
4. Modify.
5. Shared live data, tested with two browser windows.
6. Drop-in time and the nightly reset.
7. Put it online and try it at a real drop-in.

## Not in version 1

Accounts, payments, chat, player profiles, statistics, notifications, more courts,
moving a team between courts, website scraping, or a native app.

Ask before adding either of these ideas:
- An Undo button after a win or removal, for accidental taps.
- Protection against someone deliberately messing up the queue.

## Constraints

- Free or nearly free to run.
- Team names are the only thing players enter. Collect no personal information.
- Do not use McGill's name or logo in a way that makes this look official.

## Suggested tech

TypeScript, Next.js, and a hosted Postgres database with live updates, such as Supabase.
Say so before starting if something simpler would meet this spec.
