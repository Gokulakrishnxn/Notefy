import { observable } from "mobx";
import type { EnvFileEnvironment } from "@shared/types";
import type EnvFilesStore from "~/stores/EnvFilesStore";
import Collection from "./Collection";
import Model from "./base/Model";
import Field from "./decorators/Field";
import Relation from "./decorators/Relation";

/**
 * A file of environment variables. The content is not part of the model, so that
 * secrets are only in memory while they are on screen.
 */
class EnvFile extends Model {
  static modelName = "EnvFile";

  constructor(fields: Record<string, unknown>, store: EnvFilesStore) {
    super(fields, store);
    this.initialize(fields);
  }

  store: EnvFilesStore;

  /** The file name, for example ".env.production". */
  @observable
  @Field
  name: string;

  /** The environment that the variables are for. */
  @observable
  @Field
  environment: EnvFileEnvironment;

  /** The ID of the collection that the file belongs to. */
  collectionId: string;

  /** The collection that the file belongs to. */
  @Relation(() => Collection, { onDelete: "cascade" })
  collection?: Collection;
}

export default EnvFile;
