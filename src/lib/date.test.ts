import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, dueLabel, fmtDate, parseDate, relativeTime, startOfWeek, toDateStr, todayStr } from "./date";

// Freeze time: Wednesday, December 16, 2026, 12:00 local.
const NOW = new Date(2026, 11, 16, 12, 0, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("toDateStr / parseDate", () => {
  it("formats with zero padding", () => {
    expect(toDateStr(new Date(2026, 2, 5))).toBe("2026-03-05");
  });

  it("round-trips a date", () => {
    const d = parseDate("2026-12-16");
    expect(toDateStr(d)).toBe("2026-12-16");
    expect(d.getDay()).toBe(3); // Wednesday
  });

  it("addDays crosses month and year boundaries", () => {
    expect(toDateStr(addDays(new Date(2026, 11, 31), 1))).toBe("2027-01-01");
    expect(toDateStr(addDays(new Date(2028, 1, 28), 1))).toBe("2028-02-29"); // leap year
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the same week", () => {
    // Wednesday Dec 16, 2026 -> Monday Dec 14
    expect(toDateStr(startOfWeek(new Date(2026, 11, 16)))).toBe("2026-12-14");
  });

  it("maps Sunday to the previous Monday", () => {
    // Sunday Dec 20, 2026 -> Monday Dec 14
    expect(toDateStr(startOfWeek(new Date(2026, 11, 20)))).toBe("2026-12-14");
  });

  it("crosses a month boundary", () => {
    // Friday Aug 1, 2025 -> Monday Jul 28
    expect(toDateStr(startOfWeek(new Date(2025, 7, 1)))).toBe("2025-07-28");
  });
});

describe("dueLabel", () => {
  it("labels today and tomorrow", () => {
    expect(dueLabel("2026-12-16")).toEqual({ text: "Today", overdue: false });
    expect(dueLabel("2026-12-17")).toEqual({ text: "Tomorrow", overdue: false });
  });

  it("flags past dates as overdue", () => {
    const { text, overdue } = dueLabel("2026-12-14");
    expect(overdue).toBe(true);
    expect(text).toBe("Mon, Dec 14");
  });

  it("labels future dates without overdue", () => {
    const { text, overdue } = dueLabel("2026-12-23");
    expect(overdue).toBe(false);
    expect(text).toBe("Wed, Dec 23");
  });
});

describe("fmtDate", () => {
  it("formats as 'Day, Mon D'", () => {
    expect(fmtDate("2026-01-01")).toBe("Thu, Jan 1");
  });
});

describe("relativeTime", () => {
  const at = (msAgo: number) => new Date(NOW.getTime() - msAgo).toISOString();

  it("buckets into just now / minutes / hours / days", () => {
    expect(relativeTime(at(30_000))).toBe("just now");
    expect(relativeTime(at(5 * 60_000))).toBe("5m ago");
    expect(relativeTime(at(3 * 3_600_000))).toBe("3h ago");
    expect(relativeTime(at(2 * 86_400_000))).toBe("2d ago");
  });

  it("falls back to a calendar date beyond a week", () => {
    expect(relativeTime(at(30 * 86_400_000))).toBe("Nov 16");
  });
});

describe("todayStr", () => {
  it("matches the frozen clock", () => {
    expect(todayStr()).toBe("2026-12-16");
  });
});
