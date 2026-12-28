import { IntegrationService } from "@shared/types";
import { Hook, PluginManager } from "@server/utils/PluginManager";
import config from "../plugin.json";
import router from "./api/googleCalendar";
import env from "./env";
import GoogleCalendarProcessor from "./processors/GoogleCalendarProcessor";
import GoogleCalendarSyncTask from "./tasks/GoogleCalendarSyncTask";
import { uninstall } from "./uninstall";

PluginManager.add({
  type: Hook.IntegrationSettings,
  value: {
    service: IntegrationService.GoogleCalendar,
    keys: ["googleCalendar"],
  },
});

const enabled =
  !!env.GOOGLE_CALENDAR_CLIENT_ID && !!env.GOOGLE_CALENDAR_CLIENT_SECRET;

if (enabled) {
  PluginManager.add([
    {
      ...config,
      type: Hook.API,
      value: router,
    },
    {
      type: Hook.Processor,
      value: GoogleCalendarProcessor,
    },
    {
      type: Hook.Task,
      value: GoogleCalendarSyncTask,
    },
    {
      type: Hook.Uninstall,
      value: uninstall,
    },
  ]);
}
