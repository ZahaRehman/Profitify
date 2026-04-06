/** Add shopify_plan and uses_shopify_payments for plan-based fee calculation. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('shops', 'shopify_plan', {
    type: Sequelize.STRING(32),
    allowNull: true,
    defaultValue: 'basic'
  });
  await queryInterface.addColumn('shops', 'uses_shopify_payments', {
    type: Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: true
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('shops', 'shopify_plan');
  await queryInterface.removeColumn('shops', 'uses_shopify_payments');
}
