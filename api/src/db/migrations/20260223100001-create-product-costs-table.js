export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('product_costs', {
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
    shopify_variant_id: {
      type: Sequelize.STRING,
      allowNull: false
    },
    cost_per_unit: {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: false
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

  await queryInterface.addConstraint('product_costs', {
    fields: ['store_id', 'shopify_variant_id'],
    type: 'unique',
    name: 'unique_product_costs_store_variant'
  });

  await queryInterface.addIndex('product_costs', ['store_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('product_costs');
}
