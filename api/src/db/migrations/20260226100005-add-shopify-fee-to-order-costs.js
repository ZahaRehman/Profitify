/** Add shopify_fee column to order_costs for doc-aligned fee split. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('order_costs', 'shopify_fee', {
    type: Sequelize.DECIMAL(12, 2),
    allowNull: true,
    defaultValue: 0
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('order_costs', 'shopify_fee');
}
