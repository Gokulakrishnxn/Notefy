import { z } from "zod";
import { Day } from "@shared/utils/time";
import { BaseSchema } from "@server/routes/api/schema";

export const GoogleCalendarCallbackSchema = BaseSchema.extend({
  query: z
    .object({
      code: z.string().nullish(),
      state: z.string(),
      error: z.string().nullish(),
    })
    .refine((query) => !query.code !== !query.error, {
      error: "one of code or error is required",
    }),
});

export type GoogleCalendarCallbackReq = z.infer<
  typeof GoogleCalendarCallbackSchema
>;

export const GoogleCalendarEventsSchema = BaseSchema.extend({
  body: z
    .object({
      /** The start of the period to return events for. */
      from: z.coerce.date(),
      /** The end of the period to return events for. */
      to: z.coerce.date(),
    })
    .refine(
      ({ from, to }) => {
        const length = to.getTime() - from.getTime();
        return length > 0 && length <= 62 * Day.ms;
      },
      { error: "the period must be between 0 and 62 days" }
    ),
});

export type GoogleCalendarEventsReq = z.infer<
  typeof GoogleCalendarEventsSchema
>;

export const GoogleCalendarUpdateSchema = BaseSchema.extend({
  body: z.object({
    /** The collection to change. */
    collectionId: z.uuid(),
    /** Whether pages in the collection are added to Google Calendar. */
    enabled: z.boolean(),
    /** The date property that places pages on the calendar. */
    propertyId: z.string().max(255).optional(),
  }),
});

export type GoogleCalendarUpdateReq = z.infer<
  typeof GoogleCalendarUpdateSchema
>;
