/** Add order_date to order_costs for date-range queries and daily aggregation. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('order_costs', 'order_date', {
    type: Sequelize.DATEONLY,
    allowNull: true
  });
  await queryInterface.addIndex('order_costs', ['store_id', 'order_date'], {
    name: 'idx_order_costs_store_order_date'
  });
}

export async function down(queryInterface) {
  await queryInterface.removeIndex('order_costs', 'idx_order_costs_store_order_date');
  await queryInterface.removeColumn('order_costs', 'order_date');
}
