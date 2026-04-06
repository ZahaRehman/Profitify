export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('oauth_sessions', {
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
    state: {
      type: Sequelize.STRING,
      allowNull: false,
      unique: true
    },
    shop_domain: {
      type: Sequelize.STRING,
      allowNull: false
    },
    expires_at: {
      type: Sequelize.DATE,
      allowNull: false
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    }
  });

  // Index on state for fast lookups during callback
  await queryInterface.addIndex('oauth_sessions', ['state']);
  
  // Index on expires_at for cleanup queries
  await queryInterface.addIndex('oauth_sessions', ['expires_at']);
  
  // Index on user_id
  await queryInterface.addIndex('oauth_sessions', ['user_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('oauth_sessions');
}

