export async function up(queryInterface, Sequelize) {
  await queryInterface.dropTable('canada_post_credentials');
}

export async function down() {
  // Optional: recreate table if rollback is needed. Left empty for simplicity.
}
