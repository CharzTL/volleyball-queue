import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  addTeam,
  emptyCourt,
  findNameProblem,
  moveTeam,
  recordWin,
  removeTeam,
  setWins,
  type Court,
  type PlayingTeam,
} from "./rules.ts";

// Tests write courts the way the spec does: "A(1) v B(0) | C, D".
// "empty" is an empty playing place and "nobody" is an empty queue.

function readPlace(text: string): PlayingTeam | null {
  if (text === "empty") return null;
  const match = text.match(/^(.+)\(([01])\)$/);
  if (!match) throw new Error(`Cannot read "${text}"`);
  return { name: match[1], wins: match[2] === "1" ? 1 : 0 };
}

function read(text: string): Court {
  const [playing, queue] = text.split(" | ");
  const [top, bottom] = playing.split(" v ");
  return {
    top: readPlace(top),
    bottom: readPlace(bottom),
    waiting: queue === "nobody" ? [] : queue.split(", "),
  };
}

function show(court: Court): string {
  const place = (team: PlayingTeam | null) => (team ? `${team.name}(${team.wins})` : "empty");
  return `${place(court.top)} v ${place(court.bottom)} | ${court.waiting.join(", ") || "nobody"}`;
}

describe("worked examples from the spec", () => {
  const examples = [
    ["A(0) v B(0) | C, D, E", "A", "A(1) v C(0) | D, E, B"],
    ["A(1) v B(0) | C, D, E", "A", "C(0) v D(0) | E, A, B"],
    ["A(1) v B(0) | C, D, E", "B", "C(0) v B(1) | D, E, A"],
    ["A(0) v B(0) | C", "A", "A(1) v C(0) | B"],
    ["A(1) v B(0) | C", "A", "C(0) v A(0) | B"],
    ["A(0) v B(0) | nobody", "A", "A(1) v B(0) | nobody"],
    ["A(1) v B(0) | nobody", "A", "A(0) v B(0) | nobody"],
    ["A(1) v B(0) | nobody", "B", "A(0) v B(1) | nobody"],
  ];
  for (const [before, winner, after] of examples) {
    test(`${before}, ${winner} wins: ${after}`, () => {
      assert.equal(show(recordWin(read(before), winner)), after);
    });
  }
});

describe("recording a win", () => {
  test("a bottom team that wins its second game goes off ahead of the loser", () => {
    assert.equal(show(recordWin(read("A(0) v B(1) | C, D, E"), "B")), "C(0) v D(0) | E, B, A");
  });

  test("is refused when only one team is on court", () => {
    assert.throws(() => recordWin(read("A(0) v empty | nobody"), "A"), /two teams/);
  });

  test("is refused for a team that is waiting", () => {
    assert.throws(() => recordWin(read("A(0) v B(0) | C"), "C"), /not playing/);
  });
});

describe("adding a team", () => {
  test("the first two teams go straight on and the third waits", () => {
    let court = addTeam(emptyCourt, "A");
    assert.equal(show(court), "A(0) v empty | nobody");
    court = addTeam(court, "B");
    assert.equal(show(court), "A(0) v B(0) | nobody");
    court = addTeam(court, "C");
    assert.equal(show(court), "A(0) v B(0) | C");
  });

  test("joins the back of the queue", () => {
    assert.equal(show(addTeam(read("A(1) v B(0) | C, D"), "E")), "A(1) v B(0) | C, D, E");
  });

  test("fills an empty top place without moving the team already on court", () => {
    assert.equal(show(addTeam(read("empty v B(1) | nobody"), "C")), "C(0) v B(1) | nobody");
  });

  test("trims spaces around the name", () => {
    assert.equal(show(addTeam(emptyCourt, "  Net Gains ")), "Net Gains(0) v empty | nobody");
  });

  test("refuses a blank name", () => {
    assert.throws(() => addTeam(emptyCourt, "   "), /Enter a team name/);
  });

  test("allows 20 characters and refuses 21", () => {
    assert.equal(findNameProblem(emptyCourt, "x".repeat(20)), null);
    assert.match(findNameProblem(emptyCourt, "x".repeat(21)) ?? "", /20 characters/);
  });

  test("refuses a name already playing or waiting on this court", () => {
    const court = read("A(0) v B(0) | C");
    for (const name of ["A", "B", " C "]) {
      assert.throws(() => addTeam(court, name), /already on this court/);
    }
  });

  test("treats capitals and small letters as the same name", () => {
    const court = read("Net Gains(0) v B(0) | nobody");
    assert.match(findNameProblem(court, "net gains") ?? "", /already on this court/);
  });
});

describe("removing a team", () => {
  test("the first waiting team replaces a playing team, and the other keeps its win", () => {
    assert.equal(show(removeTeam(read("A(1) v B(0) | C, D"), "B")), "A(1) v C(0) | D");
    assert.equal(show(removeTeam(read("A(0) v B(1) | C, D"), "A")), "C(0) v B(1) | D");
  });

  test("a waiting team leaves and the rest keep their order", () => {
    assert.equal(show(removeTeam(read("A(1) v B(0) | C, D, E"), "D")), "A(1) v B(0) | C, E");
  });

  test("the place stays empty when nobody is waiting", () => {
    assert.equal(show(removeTeam(read("A(0) v B(1) | nobody"), "A")), "empty v B(1) | nobody");
  });

  test("a team that is already gone changes nothing", () => {
    assert.equal(show(removeTeam(read("A(1) v B(0) | C"), "Z")), "A(1) v B(0) | C");
  });
});

describe("moving a team in Modify", () => {
  const moves: [string, string, string, number, string][] = [
    ["waiting teams change order", "A(1) v B(0) | C, D, E", "E", 2, "A(1) v B(0) | E, C, D"],
    ["to the very back", "A(1) v B(0) | C, D, E", "C", 4, "A(1) v B(0) | D, E, C"],
    ["playing teams swap and keep their wins", "A(1) v B(0) | C", "A", 1, "B(0) v A(1) | C"],
    ["a team moved into waiting loses its win", "A(1) v B(0) | C, D", "A", 2, "B(0) v C(0) | A, D"],
    ["a team moved onto the court starts at 0", "A(0) v B(1) | C, D", "D", 0, "D(0) v A(0) | B, C"],
    ["the team that stays on keeps its win", "A(1) v B(0) | C, D", "C", 1, "A(1) v C(0) | B, D"],
    ["a team alone stays where it is", "empty v B(1) | nobody", "B", 0, "empty v B(1) | nobody"],
  ];
  for (const [title, before, name, position, after] of moves) {
    test(title, () => {
      assert.equal(show(moveTeam(read(before), name, position)), after);
    });
  }
});

describe("setting wins in Modify", () => {
  test("setting one team to 1 sets the other to 0", () => {
    assert.equal(show(setWins(read("A(1) v B(0) | C"), "B", 1)), "A(0) v B(1) | C");
  });

  test("setting a team to 0 leaves the other alone", () => {
    assert.equal(show(setWins(read("A(1) v B(0) | C"), "A", 0)), "A(0) v B(0) | C");
    assert.equal(show(setWins(read("A(1) v B(0) | C"), "B", 0)), "A(1) v B(0) | C");
  });

  test("works for a team alone on court", () => {
    assert.equal(show(setWins(read("A(0) v empty | nobody"), "A", 1)), "A(1) v empty | nobody");
  });

  test("is refused for a waiting team", () => {
    assert.throws(() => setWins(read("A(0) v B(0) | C"), "C", 1), /not playing/);
  });
});

test("the always-true rules hold through 5,000 random changes of every kind", () => {
  // A fixed starting number gives the same "random" steps on every run,
  // so a failure can be repeated.
  let seed = 1;
  const random = (below: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const names = (court: Court) =>
    [court.top?.name, court.bottom?.name, ...court.waiting].filter((name) => name !== undefined);

  let court = emptyCourt;
  let expected: string[] = [];

  for (let step = 0; step < 5000; step++) {
    const before = show(court);
    const action = random(6);
    let after = court;

    if (action === 0 && expected.length < 8) {
      after = addTeam(court, `T${step}`);
      expected.push(`T${step}`);
    } else if (action === 1 && expected.length > 0) {
      const leaving = expected[random(expected.length)];
      after = removeTeam(court, leaving);
      expected = expected.filter((name) => name !== leaving);
    } else if (action === 2 && expected.length > 0) {
      after = moveTeam(court, expected[random(expected.length)], random(expected.length));
    } else if (action === 3 && court.top) {
      after = setWins(court, court.top.name, random(2) === 0 ? 0 : 1);
    } else if (court.top && court.bottom) {
      after = recordWin(court, random(2) === 0 ? court.top.name : court.bottom.name);
    }

    const story = `step ${step}: ${before} became ${show(after)}`;
    assert.equal(show(court), before, `the original court was changed at ${story}`);
    assert.deepEqual(names(after).sort(), [...expected].sort(), `team lost or duplicated at ${story}`);
    assert.ok(!(after.top?.wins === 1 && after.bottom?.wins === 1), `both have 1 win at ${story}`);
    assert.ok(
      after.waiting.length === 0 || (after.top && after.bottom),
      `someone waits beside an empty place at ${story}`,
    );
    court = after;
  }
});
