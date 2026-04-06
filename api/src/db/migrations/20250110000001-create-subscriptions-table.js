export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('subscriptions', {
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
    stripe_subscription_id: {
      type: Sequelize.STRING,
      allowNull: false,
      unique: true
    },
    stripe_customer_id: {
      type: Sequelize.STRING,
      allowNull: false
    },
    stripe_price_id: {
      type: Sequelize.STRING,
      allowNull: false
    },
    status: {
      type: Sequelize.ENUM('active', 'canceled', 'past_due', 'incomplete', 'trialing'),
      allowNull: false,
      defaultValue: 'incomplete'
    },
    current_period_start: {
      type: Sequelize.DATE,
      allowNull: true
    },
    current_period_end: {
      type: Sequelize.DATE,
      allowNull: true
    },
    canceled_at: {
      type: Sequelize.DATE,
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

  await queryInterface.addIndex('subscriptions', ['user_id']);
  await queryInterface.addIndex('subscriptions', ['stripe_subscription_id']);
  await queryInterface.addIndex('subscriptions', ['stripe_customer_id']);
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('subscriptions');
}
