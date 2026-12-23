// The queue rules for one court. See "Queue rules" in PROJECT_BRIEF.md.
// Every function returns a new court and leaves the one it was given unchanged.

export type PlayingTeam = { name: string; wins: 0 | 1 };

export type Court = {
  top: PlayingTeam | null;
  bottom: PlayingTeam | null;
  waiting: string[]; // Front of the queue first. Only names: waiting teams have no wins.
};

export const emptyCourt: Court = { top: null, bottom: null, waiting: [] };

const MAX_NAME_LENGTH = 20;

export function recordWin(court: Court, winnerName: string): Court {
  const { top, bottom, waiting } = court;
  if (!top || !bottom) throw new Error("A win needs two teams on court.");
  if (winnerName !== top.name && winnerName !== bottom.name) {
    throw new Error(`${winnerName} is not playing.`);
  }

  const topWon = winnerName === top.name;
  const winner = topWon ? top : bottom;
  const loser = topWon ? bottom : top;

  // Second win in a row: both go off, the winner ahead of the loser.
  if (winner.wins === 1) {
    return fillEmptyPlaces({
      top: null,
      bottom: null,
      waiting: [...waiting, winner.name, loser.name],
    });
  }

  // First win: the winner keeps its place and the loser goes to the back.
  const stayingOn: PlayingTeam = { name: winner.name, wins: 1 };
  return fillEmptyPlaces({
    top: topWon ? stayingOn : null,
    bottom: topWon ? null : stayingOn,
    waiting: [...waiting, loser.name],
  });
}

export function addTeam(court: Court, name: string): Court {
  const problem = findNameProblem(court, name);
  if (problem) throw new Error(problem);
  return fillEmptyPlaces({ ...court, waiting: [...court.waiting, name.trim()] });
}

/** Removing a team that is already gone changes nothing. */
export function removeTeam(court: Court, name: string): Court {
  return fillEmptyPlaces({
    top: court.top?.name === name ? null : court.top,
    bottom: court.bottom?.name === name ? null : court.bottom,
    waiting: court.waiting.filter((team) => team !== name),
  });
}

/**
 * Moves a team to a new position: 0 is the top place, 1 the bottom place, and 2 the
 * front of the queue. Only a team that was playing and still is keeps its wins.
 */
export function moveTeam(court: Court, name: string, position: number): Court {
  const names = allNames(court);
  if (!names.includes(name)) throw new Error(`${name} is not on this court.`);
  // A team alone has nowhere else to go.
  if (names.length < 2) return court;

  const others = names.filter((other) => other !== name);
  const [top, bottom, ...waiting] = [
    ...others.slice(0, position),
    name,
    ...others.slice(position),
  ];
  const place = (team: string): PlayingTeam => ({ name: team, wins: winsOf(court, team) });
  return { top: place(top), bottom: place(bottom), waiting };
}

/** Sets a playing team's wins. Giving one team a win takes away the other's. */
export function setWins(court: Court, name: string, wins: 0 | 1): Court {
  if (court.top?.name !== name && court.bottom?.name !== name) {
    throw new Error(`${name} is not playing.`);
  }
  const update = (team: PlayingTeam | null): PlayingTeam | null => {
    if (team?.name === name) return { name, wins };
    return team && wins === 1 ? { name: team.name, wins: 0 } : team;
  };
  return { ...court, top: update(court.top), bottom: update(court.bottom) };
}

/** Says what is wrong with a new team's name, or returns null if it is fine. */
export function findNameProblem(court: Court, name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter a team name.";
  // Spreading into an array counts an emoji such as 🏐 as one character, not two.
  if ([...trimmed].length > MAX_NAME_LENGTH) {
    return `Use ${MAX_NAME_LENGTH} characters or fewer.`;
  }
  if (allNames(court).some((existing) => isSameName(existing, trimmed))) {
    return "That name is already on this court.";
  }
  return null;
}

function isSameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

function allNames(court: Court): string[] {
  const playing = [court.top, court.bottom].filter((team) => team !== null);
  return [...playing.map((team) => team.name), ...court.waiting];
}

function winsOf(court: Court, name: string): 0 | 1 {
  return [court.top, court.bottom].find((team) => team?.name === name)?.wins ?? 0;
}

/** Moves teams from the front of the queue into empty places, top place first. */
function fillEmptyPlaces(court: Court): Court {
  const waiting = [...court.waiting];
  const nextTeam = (): PlayingTeam | null => {
    const name = waiting.shift();
    return name === undefined ? null : { name, wins: 0 };
  };
  const top = court.top ?? nextTeam();
  const bottom = court.bottom ?? nextTeam();
  return { top, bottom, waiting };
}
