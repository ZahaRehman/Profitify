/** Store Shopify order `created_at` as a calendar date (not Sequelize row created_at). */
export async function up(queryInterface, Sequelize) {
  // Make this migration safe to re-run.
  const table = await queryInterface.describeTable('orders');

  if (!table.shopify_order_date) {
    await queryInterface.addColumn('orders', 'shopify_order_date', {
      type: Sequelize.DATEONLY,
      allowNull: true
    });
  }

  const indexName = 'idx_orders_store_shopify_order_date';
  const existingIndex = await queryInterface.sequelize.query(
    `SELECT indexname
     FROM pg_indexes
     WHERE schemaname = 'public' AND indexname = :indexName
     LIMIT 1;`,
    { replacements: { indexName } }
  );

  const rows = Array.isArray(existingIndex) ? existingIndex[0] : [];
  if (!rows || rows.length === 0) {
    await queryInterface.addIndex('orders', ['store_id', 'shopify_order_date'], {
      name: indexName
    });
  }
}

export async function down(queryInterface) {
  const indexName = 'idx_orders_store_shopify_order_date';
  try {
    await queryInterface.removeIndex('orders', indexName);
  } catch {
    // ignore if already removed
  }

  try {
    await queryInterface.removeColumn('orders', 'shopify_order_date');
  } catch {
    // ignore if already removed
  }
}
