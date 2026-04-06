export async function up(queryInterface, Sequelize) {
  // Make this migration safe to re-run if the schema was already updated.
  const table = await queryInterface.describeTable('orders');

  if (!table.customer_first_name) {
    await queryInterface.addColumn('orders', 'customer_first_name', {
      type: Sequelize.STRING,
      allowNull: true
    });
  }

  if (!table.customer_last_name) {
    await queryInterface.addColumn('orders', 'customer_last_name', {
      type: Sequelize.STRING,
      allowNull: true
    });
  }

  // Sequelize addIndex throws if an index with the same name already exists.
  const indexName = 'idx_orders_store_shopify_order';
  const existingIndex = await queryInterface.sequelize.query(
    `SELECT indexname
     FROM pg_indexes
     WHERE schemaname = 'public' AND indexname = :indexName
     LIMIT 1;`,
    { replacements: { indexName } }
  );

  // pg returns rows for SELECT; when using sequelize.query, the first element is rows.
  const rows = Array.isArray(existingIndex) ? existingIndex[0] : [];
  if (!rows || rows.length === 0) {
    await queryInterface.addIndex('orders', ['store_id', 'shopify_order_id'], {
      name: indexName
    });
  }
}

export async function down(queryInterface) {
  // Best-effort rollback. If schema already differs, avoid failing the down migration.
  const indexName = 'idx_orders_store_shopify_order';
  try {
    await queryInterface.removeIndex('orders', indexName);
  } catch {
    // ignore if index already removed
  }

  try {
    await queryInterface.removeColumn('orders', 'customer_last_name');
  } catch {
    // ignore if column already removed
  }

  try {
    await queryInterface.removeColumn('orders', 'customer_first_name');
  } catch {
    // ignore if column already removed
  }
}
