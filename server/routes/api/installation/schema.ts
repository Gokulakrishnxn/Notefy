import { z } from "zod";
import { TeamValidation, UserValidation } from "@shared/validations";
import { BaseSchema } from "@server/routes/api/schema";

export const InstallationCreateSchema = BaseSchema.extend({
  body: z.object({
    /** Team name */
    teamName: z.string().min(1).max(TeamValidation.maxNameLength),
    /** User name */
    userName: z.string().min(1).max(UserValidation.maxNameLength),
    /** User email */
    userEmail: z.email().max(UserValidation.maxEmailLength),
    /** Password to sign in with, it can also be set later by email */
    password: z
      .string()
      .min(UserValidation.minPasswordLength)
      .max(UserValidation.maxPasswordLength)
      .optional(),
  }),
});

export type InstallationCreateSchemaReq = z.infer<
  typeof InstallationCreateSchema
>;
