import type {
  InferAttributes,
  InferCreationAttributes,
  SaveOptions,
} from "sequelize";
import { Op } from "sequelize";
import {
  AllowNull,
  BeforeSave,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Is,
  IsIn,
  Table,
} from "sequelize-typescript";
import { EnvFileEnvironment } from "@shared/types";
import { EnvFileValidation } from "@shared/validations";
import { ValidationError } from "@server/errors";
import { LockHelper } from "@server/storage/LockHelper";
import Collection from "./Collection";
import Team from "./Team";
import User from "./User";
import IdModel from "./base/IdModel";
import { SkipChangeset } from "./decorators/Changeset";
import Encrypted from "./decorators/Encrypted";
import Length from "./validators/Length";

/** A file of environment variables that belongs to a collection. */
@Table({ tableName: "env_files", modelName: "env_file" })
class EnvFile extends IdModel<
  InferAttributes<EnvFile>,
  Partial<InferCreationAttributes<EnvFile>>
> {
  static eventNamespace = "envFiles";

  /** The file name, for example ".env.production". */
  @Is(EnvFileValidation.nameRegex)
  @Length({
    max: EnvFileValidation.maxNameLength,
    msg: `name must be ${EnvFileValidation.maxNameLength} characters or less`,
  })
  @Column(DataType.STRING)
  name: string;

  @IsIn([Object.values(EnvFileEnvironment)])
  @Column(DataType.STRING)
  environment: EnvFileEnvironment;

  /** The text of the file. It is left out of events, so that values stay encrypted. */
  @Column(DataType.BLOB)
  @Encrypted
  @SkipChangeset
  content: string;

  // associations

  @BelongsTo(() => Collection, "collectionId")
  collection: Collection;

  @ForeignKey(() => Collection)
  @Column(DataType.UUID)
  collectionId: string;

  @BelongsTo(() => Team, "teamId")
  team: Team;

  @ForeignKey(() => Team)
  @Column(DataType.UUID)
  teamId: string;

  @BelongsTo(() => User, "createdById")
  createdBy: User | null;

  @AllowNull
  @ForeignKey(() => User)
  @Column(DataType.UUID)
  createdById: string | null;

  // hooks

  @BeforeSave
  static async checkLimitAndName(model: EnvFile, options: SaveOptions) {
    const { transaction } = options;
    if (!model.isNewRecord && !model.changed("name")) {
      return;
    }

    // Serialize changes in the collection, otherwise concurrent requests can
    // pass the checks together.
    await LockHelper.acquire(
      model.sequelize,
      `envFiles:${model.collectionId}`,
      transaction
    );

    const others = await this.findAll({
      attributes: ["name"],
      where: {
        collectionId: model.collectionId,
        id: { [Op.ne]: model.id },
      },
      transaction,
    });
    if (others.some(({ name }) => name === model.name)) {
      throw ValidationError(`An env file named ${model.name} already exists`);
    }
    if (others.length >= EnvFileValidation.maxPerCollection) {
      throw ValidationError(
        `A collection cannot have more than ${EnvFileValidation.maxPerCollection} env files`
      );
    }
  }
}

export default EnvFile;
