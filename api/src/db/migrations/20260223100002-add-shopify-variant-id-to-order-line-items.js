export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn(
    'order_line_items',
    'shopify_variant_id',
    {
      type: Sequelize.STRING,
      allowNull: true
    }
  );
  await queryInterface.addIndex('order_line_items', ['shopify_variant_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('order_line_items', 'shopify_variant_id');
}
