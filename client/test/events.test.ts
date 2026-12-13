import { BID_MS, RESULT_MS, claim, createRoom, join, snapshot, start, bid, advance, type RoomState } from "@auction/shared";
import { gameData } from "@auction/shared/data";
import { describe, expect, it } from "vitest";
import { auctionEvents, clockEvent } from "../src/room/events";

const seq = () => 0.5;

function room(): RoomState {
  const s = createRoom("T");
  join(s, { id: "a", name: "A" });
  join(s, { id: "b", name: "B" });
  claim(s, "a", "KKR");
  claim(s, "b", "CSK");
  return s;
}

describe("auction events", () => {
  it("announces the first lot when the auction starts", () => {
    const s = room();
    const before = snapshot(s, 0);
    start(s, "a", gameData, 0, seq);
    const [e] = auctionEvents(before, snapshot(s, 0), 1);
    expect(e).toMatchObject({ type: "start", lot: { name: "Daryl Mitchell" } });
    expect(e!.line).toBe("Welcome to the auction. Lot 1. Daryl Mitchell, Batter, overseas. Base price, 2 crore.");
    expect(e!.clips).toEqual(["welcome", "name-2027-2", "role-batter-overseas", "base-price", "amount-200"]);
  });

  it("calls each bid and flags when you've been outbid", () => {
    const s = room();
    start(s, "a", gameData, 0, seq);
    const s0 = snapshot(s, 0);
    bid(s, "a", "KKR", 200, 10);
    const s1 = snapshot(s, 10);
    expect(auctionEvents(s0, s1, 1)).toEqual([
      expect.objectContaining({ type: "bid", teamId: "KKR", amount: 200, outbidMe: false, line: "2 crore, Kolkata." }),
    ]);
    bid(s, "b", "CSK", 220, 20);
    const [e] = auctionEvents(s1, snapshot(s, 20), 1);
    expect(e).toMatchObject({
      type: "bid", teamId: "CSK", outbidMe: true, line: "2 crore 20 lakh, Chennai.", clips: ["amount-220", "city-csk"],
    });
  });

  it("sells, then announces the next lot", () => {
    const s = room();
    start(s, "a", gameData, 0, seq);
    bid(s, "a", "KKR", 200, 10);
    const live = snapshot(s, 10);
    const soldAt = 10 + BID_MS;
    advance(s, soldAt, seq); // the bid clock runs out
    const sold = snapshot(s, soldAt);
    expect(auctionEvents(live, sold, 1)).toEqual([expect.objectContaining({
      type: "sold", teamId: "KKR", amount: 200, line: "Sold! Daryl Mitchell, to Kolkata Knight Riders, for 2 crore.",
      clips: ["sold", "name-2027-2", "to-kkr", "amount-200"],
    })]);
    advance(s, soldAt + RESULT_MS, seq); // after the result pause
    expect(auctionEvents(sold, snapshot(s, soldAt + RESULT_MS), 1)[0]).toMatchObject({ type: "lot", lot: { name: "Jake Fraser-McGurk" } });
  });

  it("turns clock calls into going once / twice", () => {
    expect(clockEvent("open")).toBeNull();
    expect(clockEvent("once")).toEqual({ type: "once", line: "Going once.", clips: ["going-once"] });
    expect(clockEvent("twice")).toEqual({ type: "twice", line: "Going twice.", clips: ["going-twice"] });
  });
});
