export interface SyncedCollection {
  /** The ID of the collection. */
  id: string;
  /** The date property that places pages on the calendar, otherwise the first. */
  propertyId?: string;
}

declare module "@shared/types" {
  interface LinkedAccountIntegrationSettings {
    googleCalendar?: {
      /** The name of the main calendar, which is the email address by default. */
      account: string;
      /** The ID of the calendar that Notefy created for pages, once it exists. */
      calendarId?: string;
      /** The collections whose pages are added to that calendar. */
      collections: SyncedCollection[];
    };
  }
}
