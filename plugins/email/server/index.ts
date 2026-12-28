import Router from "@koa/router";
import env from "@server/env";
import { Hook, PluginManager } from "@server/utils/PluginManager";
import config from "../plugin.json";
import api from "./api/password";
import email from "./auth/email";
import password from "./auth/password";
import { PasswordResetEmail } from "./email/templates/PasswordResetEmail";

const enabled = !!(env.SMTP_HOST || env.SMTP_SERVICE) || env.isDevelopment;

if (enabled) {
  const router = new Router();
  router.use(email.routes());
  router.use(password.routes());

  PluginManager.add([
    {
      ...config,
      type: Hook.AuthProvider,
      value: { router, id: config.id },
    },
    {
      ...config,
      type: Hook.API,
      value: api,
    },
    {
      type: Hook.EmailTemplate,
      value: PasswordResetEmail,
    },
  ]);
}
