import { groupEventsByDay } from "./googleEvents";

const days = [10, 11, 12, 13].map((day) => new Date(2026, 0, day));
const build = (id: string, start: string, end: string, isAllDay = false) => ({
  id,
  title: id,
  start,
  end,
  isAllDay,
  url: "https://calendar.google.com",
});
const ids = (byDay: ReturnType<typeof groupEventsByDay>, date: string) =>
  byDay.get(date)?.map(({ id }) => id);

describe("groupEventsByDay", () => {
  it("leaves the end date of all-day events out", () => {
    const byDay = groupEventsByDay(
      [build("trip", "2026-01-10", "2026-01-12", true)],
      days
    );
    expect([...byDay.keys()]).toEqual(["2026-01-10", "2026-01-11"]);
  });

  it("does not place an event that ends at midnight on the next day", () => {
    const byDay = groupEventsByDay(
      [build("late", "2026-01-10T20:00:00", "2026-01-11T00:00:00")],
      days
    );
    expect([...byDay.keys()]).toEqual(["2026-01-10"]);
  });

  it("places an event overnight, and one without a length", () => {
    const byDay = groupEventsByDay(
      [
        build("night", "2026-01-11T22:00:00", "2026-01-12T02:00:00"),
        build("moment", "2026-01-13T00:00:00", "2026-01-13T00:00:00"),
      ],
      days
    );
    expect(ids(byDay, "2026-01-11")).toEqual(["night"]);
    expect(ids(byDay, "2026-01-12")).toEqual(["night"]);
    expect(ids(byDay, "2026-01-13")).toEqual(["moment"]);
  });

  it("puts all-day events first, and drops days that are not shown", () => {
    const byDay = groupEventsByDay(
      [
        build("call", "2026-01-10T09:00:00", "2026-01-10T10:00:00"),
        build("holiday", "2026-01-05", "2026-01-11", true),
      ],
      days
    );
    expect(ids(byDay, "2026-01-10")).toEqual(["holiday", "call"]);
    expect(byDay.size).toEqual(1);
  });
});
