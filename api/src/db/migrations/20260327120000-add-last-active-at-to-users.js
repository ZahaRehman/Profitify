/** Track merchant last successful login for admin "Last active" column. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('users', 'last_active_at', {
    type: Sequelize.DATE,
    allowNull: true,
    field: 'last_active_at'
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('users', 'last_active_at');
}
