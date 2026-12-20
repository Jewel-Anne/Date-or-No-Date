import { describe, expect, it } from "vitest";
import { applyAction, buildLayout, GameRuleError, remainingOthers, secureShuffle, toPlayerView } from "@/lib/game-engine";
import type { Play } from "@/lib/types";

const IDEAS = Array.from({ length: 10 }, (_, i) => `Idea ${i + 1}`);

function newPlay(): Play {
  return {
    id: "play",
    game_id: "game",
    player_id: "player",
    status: "choosing",
    chosen_number: null,
    eliminated: [],
    final_pair: null,
    swapped: null,
    final_number: null,
    result_idea: null,
    other_idea: null,
    events: [],
    step: 0,
    started_at: new Date().toISOString(),
    finished_at: null,
  };
}

function step(play: Play, patch: Partial<Play>): Play {
  return { ...play, ...patch, step: play.step + 1 };
}

/** Plays a full game: choose `chosen`, open everything except `keepSealed`. */
function playTo(chosen: number, keepSealed: number) {
  let play = step(newPlay(), applyAction(newPlay(), IDEAS, { type: "choose", number: chosen }, 0));
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    if (n === chosen || n === keepSealed) continue;
    play = step(play, applyAction(play, IDEAS, { type: "eliminate", number: n }, 1000));
  }
  return play;
}

describe("secureShuffle", () => {
  it("keeps every item exactly once", () => {
    const shuffled = secureShuffle(IDEAS);
    expect(shuffled).toHaveLength(10);
    expect([...shuffled].sort()).toEqual([...IDEAS].sort());
  });

  it("does not mutate its input", () => {
    const copy = [...IDEAS];
    secureShuffle(IDEAS);
    expect(IDEAS).toEqual(copy);
  });
});

describe("buildLayout", () => {
  it("keeps placement in fixed mode", () => {
    expect(buildLayout(IDEAS, "fixed")).toEqual(IDEAS);
  });
});

describe("applyAction", () => {
  it("moves to the deciding stage with two unlabeled ideas left", () => {
    const play = playTo(4, 9);
    expect(play.status).toBe("deciding");
    expect(remainingOthers(play)).toEqual([9]);
    expect([...play.final_pair!].sort()).toEqual(["Idea 4", "Idea 9"]);
  });

  it("gives the chosen envelope when keeping", () => {
    const play = playTo(4, 9);
    const done = step(play, applyAction(play, IDEAS, { type: "decide", swap: false }, 2000));
    expect(done.status).toBe("finished");
    expect(done.final_number).toBe(4);
    expect(done.result_idea).toBe("Idea 4");
    expect(done.other_idea).toBe("Idea 9");
  });

  it("gives the other envelope when swapping", () => {
    const play = playTo(4, 9);
    const done = step(play, applyAction(play, IDEAS, { type: "decide", swap: true }, 2000));
    expect(done.final_number).toBe(9);
    expect(done.result_idea).toBe("Idea 9");
    expect(done.swapped).toBe(true);
  });

  it("rejects opening the chosen or an already opened envelope", () => {
    let play = step(newPlay(), applyAction(newPlay(), IDEAS, { type: "choose", number: 1 }, 0));
    expect(() => applyAction(play, IDEAS, { type: "eliminate", number: 1 }, 0)).toThrow(GameRuleError);
    play = step(play, applyAction(play, IDEAS, { type: "eliminate", number: 2 }, 0));
    expect(() => applyAction(play, IDEAS, { type: "eliminate", number: 2 }, 0)).toThrow(GameRuleError);
  });

  it("rejects moves out of order", () => {
    expect(() => applyAction(newPlay(), IDEAS, { type: "eliminate", number: 2 }, 0)).toThrow(GameRuleError);
    expect(() => applyAction(newPlay(), IDEAS, { type: "decide", swap: true }, 0)).toThrow(GameRuleError);
    const done = playTo(1, 2);
    const finished = step(done, applyAction(done, IDEAS, { type: "decide", swap: false }, 0));
    expect(() => applyAction(finished, IDEAS, { type: "decide", swap: true }, 0)).toThrow(GameRuleError);
  });
});

describe("toPlayerView", () => {
  it("never reveals sealed envelopes", () => {
    const play = playTo(4, 9);
    const view = toPlayerView(play);
    expect(view.eliminated.map((e) => e.number)).not.toContain(4);
    expect(view.eliminated.map((e) => e.number)).not.toContain(9);
    expect(view.result).toBeNull();
  });
});
