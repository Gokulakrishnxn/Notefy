import { z } from "zod";
import { EnvFileEnvironment } from "@shared/types";
import { EnvFileValidation } from "@shared/validations";
import { zodIdType } from "@server/utils/zod";
import { BaseSchema } from "../schema";

const name = z
  .string()
  .regex(EnvFileValidation.nameRegex)
  .max(EnvFileValidation.maxNameLength);

const content = z.string().max(EnvFileValidation.maxContentLength);

export const EnvFilesListSchema = BaseSchema.extend({
  body: z.object({
    /** The collection to list the env files of. */
    collectionId: zodIdType(),
  }),
});

export type EnvFilesListReq = z.infer<typeof EnvFilesListSchema>;

export const EnvFilesInfoSchema = BaseSchema.extend({
  body: z.object({ id: z.uuid() }),
});

export type EnvFilesInfoReq = z.infer<typeof EnvFilesInfoSchema>;

export const EnvFilesCreateSchema = BaseSchema.extend({
  body: z.object({
    collectionId: zodIdType(),
    name,
    environment: z.enum(EnvFileEnvironment),
    content: content.prefault(""),
  }),
});

export type EnvFilesCreateReq = z.infer<typeof EnvFilesCreateSchema>;

export const EnvFilesUpdateSchema = BaseSchema.extend({
  body: z.object({
    id: z.uuid(),
    name: name.optional(),
    environment: z.enum(EnvFileEnvironment).optional(),
    content: content.optional(),
    /** When the edited version was saved, newer changes are not overwritten. */
    lastUpdatedAt: z.coerce.date().optional(),
  }),
});

export type EnvFilesUpdateReq = z.infer<typeof EnvFilesUpdateSchema>;

export const EnvFilesDeleteSchema = BaseSchema.extend({
  body: z.object({ id: z.uuid() }),
});

export type EnvFilesDeleteReq = z.infer<typeof EnvFilesDeleteSchema>;
