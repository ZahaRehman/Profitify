export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('orders', 'total_shipping', {
    type: Sequelize.DECIMAL(12, 2),
    allowNull: true
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('orders', 'total_shipping');
}
