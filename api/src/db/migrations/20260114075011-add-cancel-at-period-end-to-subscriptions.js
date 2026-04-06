'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('subscriptions', 'cancel_at_period_end', {
    type: Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: false
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('subscriptions', 'cancel_at_period_end');
}
