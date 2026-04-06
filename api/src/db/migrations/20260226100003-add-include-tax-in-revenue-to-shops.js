/** Store setting: include tax in revenue (default false for tax-remitting merchants). */
export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('shops', 'include_tax_in_revenue', {
    type: Sequelize.BOOLEAN,
    allowNull: false,
    defaultValue: false
  });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('shops', 'include_tax_in_revenue');
}
