export async function up(queryInterface, Sequelize) {
  await queryInterface.addColumn('canada_post_credentials', 'sender_name', {
    type: Sequelize.TEXT,
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_company', {
    type: Sequelize.TEXT,
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_phone', {
    type: Sequelize.TEXT,
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_address', {
    type: Sequelize.TEXT,
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_city', {
    type: Sequelize.TEXT,
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_province', {
    type: Sequelize.STRING(2),
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'sender_postal_code', {
    type: Sequelize.STRING(10),
    allowNull: true
  });

  await queryInterface.addColumn('canada_post_credentials', 'environment', {
    type: Sequelize.STRING(20),
    allowNull: false,
    defaultValue: 'sandbox'
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.removeColumn('canada_post_credentials', 'sender_name');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_company');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_phone');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_address');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_city');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_province');
  await queryInterface.removeColumn('canada_post_credentials', 'sender_postal_code');
  await queryInterface.removeColumn('canada_post_credentials', 'environment');
}
