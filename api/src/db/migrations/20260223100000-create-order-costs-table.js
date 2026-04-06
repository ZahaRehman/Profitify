export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('order_costs', {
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
    order_number: {
      type: Sequelize.STRING,
      allowNull: true
    },
    revenue: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true
    },
    cogs_total: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true
    },
    shipping_cost: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0
    },
    payment_fee: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true
    },
    refund_amount: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0
    },
    profit: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true
    },
    status: {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'missing_cost'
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

  await queryInterface.addConstraint('order_costs', {
    fields: ['store_id', 'shopify_order_id'],
    type: 'unique',
    name: 'unique_order_costs_store_shopify_order'
  });

  await queryInterface.addIndex('order_costs', ['store_id']);
  await queryInterface.addIndex('order_costs', ['shopify_order_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('order_costs');
}
