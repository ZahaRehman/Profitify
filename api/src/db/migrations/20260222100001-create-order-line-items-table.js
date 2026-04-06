export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('order_line_items', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    order_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    shopify_line_item_id: {
      type: Sequelize.STRING,
      allowNull: false
    },
    sku: {
      type: Sequelize.STRING,
      allowNull: true
    },
    quantity: {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    price: {
      type: Sequelize.DECIMAL(12, 2),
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

  await queryInterface.addConstraint('order_line_items', {
    fields: ['order_id', 'shopify_line_item_id'],
    type: 'unique',
    name: 'unique_order_shopify_line_item'
  });

  await queryInterface.addIndex('order_line_items', ['order_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('order_line_items');
}
