/** Create monthly_expenses table for Layer 2 business profit (ad spend, etc.). */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('monthly_expenses', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      store_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'shops', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      month: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        comment: 'First day of month e.g. 2026-02-01'
      },
      category: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      label: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: true,
        defaultValue: 'USD'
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
  await queryInterface.addIndex('monthly_expenses', ['store_id', 'month'], {
    name: 'idx_monthly_expenses_store_month'
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable('monthly_expenses');
}
