/** Add file_digitization_cost so POD expenses (e.g. Printify/Printful file digitization) are stored and subtracted from profit. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('order_costs', 'file_digitization_cost', {
    type: Sequelize.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('order_costs', 'file_digitization_cost');
}
