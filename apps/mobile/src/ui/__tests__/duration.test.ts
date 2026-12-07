import { joinHms, secToText, splitSec, textToSec } from "../duration";

describe("duration wheels <-> field text", () => {
  it("splits and joins hours, minutes and seconds", () => {
    expect(splitSec(5265)).toEqual({ h: 1, m: 27, s: 45 });
    expect(splitSec(0)).toEqual({ h: 0, m: 0, s: 0 });
    expect(joinHms({ h: 1, m: 27, s: 45 })).toBe(5265);
  });

  it("reads the field the way that field does", () => {
    expect(textToSec("1:30", "hm")).toBe(5400); // Duration: h:mm
    expect(textToSec("1:30", "ms")).toBe(90); // warm-up: m:ss
    expect(textToSec("1h30", "ms")).toBe(5400);
    expect(textToSec("", "hm")).toBe(0);
    expect(textToSec("ages", "hm")).toBe(0);
  });

  it("writes text the same field reads back unchanged", () => {
    for (const sec of [45, 90, 2700, 3157, 3600, 5265, 5400]) {
      expect(textToSec(secToText(sec, "hm"), "hm")).toBe(sec);
      expect(textToSec(secToText(sec, "ms"), "ms")).toBe(sec);
    }
    expect(secToText(0, "hm")).toBe("");
  });
});
