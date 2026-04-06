/** Add subtotal_price and total_tax to orders for revenue (exclude tax) calculation. */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('orders', 'subtotal_price', {
    type: Sequelize.DECIMAL(12, 2),
    allowNull: true
  });
  await queryInterface.addColumn('orders', 'total_tax', {
    type: Sequelize.DECIMAL(12, 2),
    allowNull: true
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('orders', 'subtotal_price');
  await queryInterface.removeColumn('orders', 'total_tax');
}
