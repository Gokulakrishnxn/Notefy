import { createLazyComponent } from "~/components/LazyLoad";
import { Hook, PluginManager } from "~/utils/PluginManager";
import config from "../plugin.json";
import Icon from "./Icon";

PluginManager.add([
  {
    ...config,
    type: Hook.Settings,
    value: {
      group: "Integrations",
      icon: Icon,
      description:
        "Connect your Google Calendar to Notefy to see your events on the calendar of a collection, and add pages with a date to Google Calendar.",
      component: createLazyComponent(() => import("./Settings")),
      enabled: (_team, user) => !user.isGuest && !user.isViewer,
    },
  },
]);
