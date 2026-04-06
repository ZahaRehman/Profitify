export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('pod_connections', 'printful_store_id', {
    type: Sequelize.STRING,
    allowNull: true
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('pod_connections', 'printful_store_id');
}
