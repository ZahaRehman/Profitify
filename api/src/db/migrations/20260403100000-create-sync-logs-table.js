export default {
  up: async (queryInterface, Sequelize) => {
    const table = await queryInterface.describeTable('sync_logs').catch(() => null);
    if (table) return;

    await queryInterface.createTable('sync_logs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      job_name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      finished_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false
      },
      summary: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      error_message: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('sync_logs', ['job_name']);
    await queryInterface.addIndex('sync_logs', ['created_at']);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('sync_logs');
  }
};
