/** Track first-time order backfill after OAuth so the client can show a blocking loader. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('shops', 'initial_sync_status', {
    type: Sequelize.STRING(20),
    allowNull: false,
    defaultValue: 'complete',
    field: 'initial_sync_status'
  });
  await queryInterface.addColumn('shops', 'initial_sync_completed_at', {
    type: Sequelize.DATE,
    allowNull: true,
    field: 'initial_sync_completed_at'
  });
  await queryInterface.addColumn('shops', 'initial_sync_error', {
    type: Sequelize.TEXT,
    allowNull: true,
    field: 'initial_sync_error'
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('shops', 'initial_sync_error');
  await queryInterface.removeColumn('shops', 'initial_sync_completed_at');
  await queryInterface.removeColumn('shops', 'initial_sync_status');
}
