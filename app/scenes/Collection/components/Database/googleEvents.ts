import { addDays } from "date-fns";
import { toISODate } from "@shared/utils/date";
import type { GoogleCalendarEvent } from "@shared/utils/GoogleCalendarUtils";

/**
 * Places events on the days they are on, in the time zone of this device.
 *
 * @param events the events, by start time.
 * @param days the days to place events on, in order.
 * @returns the events for each day, by ISO date.
 */
export function groupEventsByDay(
  events: GoogleCalendarEvent[],
  days: Date[]
): Map<string, GoogleCalendarEvent[]> {
  const byDay = new Map<string, GoogleCalendarEvent[]>();
  const dates = days.map(toISODate);

  for (const event of events) {
    const first = event.isAllDay
      ? event.start
      : toISODate(new Date(event.start));

    // The end is the first moment after the event, so it is not on that day.
    const last = event.isAllDay
      ? toISODate(addDays(new Date(`${event.end}T00:00:00`), -1))
      : toISODate(new Date(new Date(event.end).getTime() - 1));

    for (const date of dates) {
      if (date === first || (date > first && date <= last)) {
        byDay.set(date, [...(byDay.get(date) ?? []), event]);
      }
    }
  }

  // Events that take the whole day come first, as in Google Calendar.
  for (const [date, list] of byDay) {
    byDay.set(date, [
      ...list.filter((event) => event.isAllDay),
      ...list.filter((event) => !event.isAllDay),
    ]);
  }
  return byDay;
}
