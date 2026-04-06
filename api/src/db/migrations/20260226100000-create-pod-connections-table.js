export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('pod_connections', {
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
    provider: {
      type: Sequelize.STRING,
      allowNull: false
    },
    api_key: {
      type: Sequelize.TEXT,
      allowNull: false
    },
    printify_shop_id: {
      type: Sequelize.STRING,
      allowNull: true
    },
    is_active: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    last_synced_at: {
      type: Sequelize.DATE,
      allowNull: true
    },
    sync_status: {
      type: Sequelize.STRING,
      allowNull: true
    },
    sync_error_message: {
      type: Sequelize.TEXT,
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

  await queryInterface.addConstraint('pod_connections', {
    fields: ['store_id', 'provider'],
    type: 'unique',
    name: 'unique_pod_connections_store_provider'
  });

  await queryInterface.addIndex('pod_connections', ['store_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('pod_connections');
}
