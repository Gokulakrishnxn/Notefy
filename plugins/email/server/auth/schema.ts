import { z } from "zod";
import { Client } from "@shared/types";
import { UserValidation } from "@shared/validations";
import { BaseSchema } from "@server/routes/api/schema";

export const EmailSchema = BaseSchema.extend({
  body: z.object({
    email: z.email(),
    client: z.enum(Client).prefault(Client.Web),
    preferOTP: z.boolean().prefault(false),
  }),
});

export type EmailReq = z.infer<typeof EmailSchema>;

const callbackDataSchema = z
  .object({
    token: z.string().optional(),
    code: z.string().optional(),
    email: z.email().optional(),
    client: z.enum(Client).optional(),
    follow: z.string().prefault(""),
  })
  .refine(
    (data: { code?: string; email?: string; token?: string }) =>
      !(data.code && !data.email) && !(data.email && !data.code && !data.token),
    {
      error: "Both code and email must be provided together",
    }
  );

export const EmailCallbackSchema = BaseSchema.extend({
  query: callbackDataSchema,
  body: callbackDataSchema,
});

export type EmailCallbackReq = z.infer<typeof EmailCallbackSchema>;

const newPassword = z
  .string()
  .min(UserValidation.minPasswordLength)
  .max(UserValidation.maxPasswordLength);

export const PasswordSchema = BaseSchema.extend({
  body: z.object({
    email: z.email(),
    password: z.string().min(1).max(UserValidation.maxPasswordLength),
  }),
});

export type PasswordReq = z.infer<typeof PasswordSchema>;

export const PasswordForgotSchema = BaseSchema.extend({
  body: z.object({
    email: z.email(),
  }),
});

export type PasswordForgotReq = z.infer<typeof PasswordForgotSchema>;

export const PasswordResetSchema = BaseSchema.extend({
  body: z.object({
    /** The token from the email, not named "token" as that is a session */
    resetToken: z.string(),
    password: newPassword,
  }),
});

export type PasswordResetReq = z.infer<typeof PasswordResetSchema>;
