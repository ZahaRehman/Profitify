export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('orders', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    store_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'shops',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    shopify_order_id: {
      type: Sequelize.STRING,
      allowNull: false
    },
    total_price: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true
    },
    currency: {
      type: Sequelize.STRING(3),
      allowNull: true
    },
    financial_status: {
      type: Sequelize.STRING,
      allowNull: true
    },
    customer_first_name: {
      type: Sequelize.STRING,
      allowNull: true
    },
    customer_last_name: {
      type: Sequelize.STRING,
      allowNull: true
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  await queryInterface.addConstraint('orders', {
    fields: ['store_id', 'shopify_order_id'],
    type: 'unique',
    name: 'unique_store_shopify_order'
  });

  await queryInterface.addIndex('orders', ['store_id']);
  await queryInterface.addIndex('orders', ['shopify_order_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('orders');
}
