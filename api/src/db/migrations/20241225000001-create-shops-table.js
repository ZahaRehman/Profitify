export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('shops', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    shop_domain: {
      type: Sequelize.STRING,
      allowNull: false
    },
    access_token: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    scopes: {
      type: Sequelize.STRING,
      allowNull: false
    },
    is_active: {
      type: Sequelize.BOOLEAN,
      defaultValue: true
    },
    installed_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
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

  // Composite unique constraint - one user can have one entry per shop domain
  await queryInterface.addConstraint('shops', {
    fields: ['user_id', 'shop_domain'],
    type: 'unique',
    name: 'unique_user_shop'
  });

  // Index on user_id for fast lookups
  await queryInterface.addIndex('shops', ['user_id']);
  
  // Index on shop_domain for lookups
  await queryInterface.addIndex('shops', ['shop_domain']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('shops');
}

