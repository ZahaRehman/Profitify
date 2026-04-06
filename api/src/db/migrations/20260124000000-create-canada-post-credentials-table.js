export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('canada_post_credentials', {
    id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: Sequelize.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE'
    },
    api_username: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    api_password: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    customer_number: {
      type: Sequelize.STRING(10),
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

  await queryInterface.addIndex('canada_post_credentials', ['user_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('canada_post_credentials');
}
