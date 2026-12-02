import { describe, expect, it } from "vitest";
import {
  dayRange,
  formatDateLabel,
  formatMonthLabel,
  monthRange,
  nextMonthKey,
  parseDateKey,
  parseMonthKey,
  toDateKey,
} from "./postDates";

describe("parseDateKey(URL の ?date=)", () => {
  it("正しい日付はそのまま返す", () => {
    expect(parseDateKey("2026-11-28")).toBe("2026-11-28");
    expect(parseDateKey("2028-02-29")).toBe("2028-02-29"); // うるう年
  });

  it.each([
    ["2026-02-31"],
    ["2026-13-01"],
    ["2026-2-1"],
    ["all"],
    [""],
    [undefined],
    [["2026-11-28"]],
  ])("%s は null", (value) => {
    expect(parseDateKey(value)).toBeNull();
  });
});

describe("parseMonthKey(URL の ?month=)", () => {
  it("正しい月はそのまま返す", () => {
    expect(parseMonthKey("2026-11")).toBe("2026-11");
  });

  it.each([["2026-00"], ["2026-13"], ["2026-1"], ["2026-11-28"], [undefined]])(
    "%s は null",
    (value) => {
      expect(parseMonthKey(value)).toBeNull();
    },
  );
});

describe("月の計算", () => {
  it("12月の次は翌年の1月", () => {
    expect(nextMonthKey("2026-12")).toBe("2027-01");
    expect(nextMonthKey("2026-09")).toBe("2026-10");
  });

  it("月の範囲は日本時間の1日 0時から翌月1日 0時まで", () => {
    const { start, end } = monthRange("2026-12");
    expect(start.toISOString()).toBe("2026-11-30T15:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-31T15:00:00.000Z");
  });
});

describe("日の計算(日本時間)", () => {
  it("日の範囲は日本時間の 0時から24時間", () => {
    const { start, end } = dayRange("2026-11-28");
    expect(start.toISOString()).toBe("2026-11-27T15:00:00.000Z");
    expect(end.toISOString()).toBe("2026-11-28T15:00:00.000Z");
  });

  it("UTC では前の日でも、日本時間の日付で数える", () => {
    expect(toDateKey(new Date("2026-11-27T15:30:00Z"))).toBe("2026-11-28");
  });
});

describe("表示用の文字", () => {
  it("日付と月", () => {
    expect(formatDateLabel("2026-11-28")).toBe("2026/11/28(土)");
    expect(formatMonthLabel("2026-01")).toBe("2026年1月");
  });
});
