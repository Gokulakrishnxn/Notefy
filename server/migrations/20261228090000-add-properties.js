"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "documents",
        "properties",
        { type: Sequelize.JSONB, allowNull: true },
        { transaction }
      );
      await queryInterface.addColumn(
        "collections",
        "propertySchema",
        { type: Sequelize.JSONB, allowNull: true },
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn("collections", "propertySchema", {
        transaction,
      });
      await queryInterface.removeColumn("documents", "properties", {
        transaction,
      });
    });
  },
};
