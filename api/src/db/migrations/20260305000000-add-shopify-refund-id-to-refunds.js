export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn(
    'refunds',
    'shopify_refund_id',
    {
      type: Sequelize.BIGINT,
      allowNull: true
    }
  );
  await queryInterface.addIndex('refunds', ['shopify_refund_id'], {
    unique: true,
    name: 'refunds_shopify_refund_id_unique'
  });
}

export async function down(queryInterface) {
  await queryInterface.removeIndex('refunds', 'refunds_shopify_refund_id_unique');
  await queryInterface.removeColumn('refunds', 'shopify_refund_id');
}
