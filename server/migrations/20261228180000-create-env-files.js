"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "env_files",
        {
          id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
          name: { type: Sequelize.STRING, allowNull: false },
          environment: { type: Sequelize.STRING, allowNull: false },
          content: { type: Sequelize.BLOB, allowNull: false },
          collectionId: {
            type: Sequelize.UUID,
            allowNull: false,
            onDelete: "cascade",
            references: { model: "collections" },
          },
          teamId: {
            type: Sequelize.UUID,
            allowNull: false,
            onDelete: "cascade",
            references: { model: "teams" },
          },
          createdById: {
            type: Sequelize.UUID,
            allowNull: true,
            onDelete: "set null",
            references: { model: "users" },
          },
          createdAt: { type: Sequelize.DATE, allowNull: false },
          updatedAt: { type: Sequelize.DATE, allowNull: false },
        },
        { transaction }
      );
      await queryInterface.addIndex("env_files", ["collectionId", "name"], {
        unique: true,
        transaction,
      });
      await queryInterface.addIndex("env_files", ["teamId"], { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("env_files");
  },
};
