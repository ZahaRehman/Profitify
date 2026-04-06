export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('order_costs', 'cogs_source', {
    type: Sequelize.STRING,
    allowNull: true
  });
  await queryInterface.addColumn('order_costs', 'shipping_cost_source', {
    type: Sequelize.STRING,
    allowNull: true
  });
  await queryInterface.addColumn('order_costs', 'pod_order_id', {
    type: Sequelize.STRING,
    allowNull: true
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('order_costs', 'cogs_source');
  await queryInterface.removeColumn('order_costs', 'shipping_cost_source');
  await queryInterface.removeColumn('order_costs', 'pod_order_id');
}
