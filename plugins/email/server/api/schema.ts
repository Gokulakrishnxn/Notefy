import { z } from "zod";
import { UserValidation } from "@shared/validations";
import { BaseSchema } from "@server/routes/api/schema";

export const PasswordUpdateSchema = BaseSchema.extend({
  body: z.object({
    /** The current password, required if the user has one */
    currentPassword: z
      .string()
      .max(UserValidation.maxPasswordLength)
      .optional(),
    /** The new password */
    password: z
      .string()
      .min(UserValidation.minPasswordLength)
      .max(UserValidation.maxPasswordLength),
  }),
});

export type PasswordUpdateReq = z.infer<typeof PasswordUpdateSchema>;
