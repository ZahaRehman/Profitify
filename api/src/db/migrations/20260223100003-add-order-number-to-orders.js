export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('orders', 'order_number', {
    type: Sequelize.STRING,
    allowNull: true
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('orders', 'order_number');
}
