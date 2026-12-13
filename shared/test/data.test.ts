import { describe, expect, it } from "vitest";
import { TEAM_IDS, claim, createRoom, join, start } from "../src/index.js";
import { auctionSeason, gameData, statsByName } from "../src/data.js";
import { serverGameData } from "../src/serverData.js";
import { T0, seq } from "./helpers.js";

describe("generated game data", () => {
  it("loads the IPL 2027 shortlist and the three presets", () => {
    expect(auctionSeason).toBe(2027);
    expect(gameData.lots).toHaveLength(282);
    expect(gameData.presets.quick.lots).toHaveLength(16);
    expect(gameData.presets.capped.lots).toHaveLength(76);
    expect(gameData.presets.full.lots).toHaveLength(282);
    expect(serverGameData.market).toEqual({});
    const ids = new Set(gameData.lots.map((l) => l.id));
    for (const p of Object.values(gameData.presets)) for (const id of p.lots) expect(ids.has(id)).toBe(true);
  });

  it("starts a real retained game with the pre-auction purses and squads", () => {
    const s = createRoom("r1");
    join(s, { id: "u1", name: "One" });
    claim(s, "u1", "MI");
    start(s, "u1", gameData, T0, seq(0.5));
    expect(TEAM_IDS.every((t) => s.teams[t].purse > 0)).toBe(true);
    expect(s.teams.MI.purse).toBe(3025);
    expect(s.teams.MI.squad).toHaveLength(16);
    expect(s.teams.GT.purse).toBe(905);
    expect(s.teams.GT.squad).toContainEqual(expect.objectContaining({ name: "Suryansh Shedge", price: 100 }));
    expect(s.teams.PBKS.purse).toBe(1760);
    expect(s.teams.PBKS.squad).toContainEqual(expect.objectContaining({ name: "Gurnoor Singh Brar", price: 130 }));
    expect(s.queue).toHaveLength(16);
  });

  it("has stats in the spec's shape", () => {
    const kohli = statsByName.get("Virat Kohli")!;
    expect(kohli.last).toMatchObject({ team: "RCB", m: 16, runs: 675 });
    expect(kohli.ipl).toMatchObject({ runs: 9336, hs: "113*" });
    expect(kohli.t20?.asof).toBe("2026-11-04");
  });
});
