export async function up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'subscription_status', {
        type: Sequelize.ENUM('incomplete', 'active', 'canceled', 'past_due'),
        allowNull: false,
        defaultValue: 'incomplete'
    });

    await queryInterface.addColumn('users', 'stripe_customer_id', {
        type: Sequelize.STRING,
        allowNull: true,
        unique: true
    });

    await queryInterface.addIndex('users', ['stripe_customer_id']);
    await queryInterface.addIndex('users', ['subscription_status']);
}

export async function down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('users', ['subscription_status']);
    await queryInterface.removeIndex('users', ['stripe_customer_id']);
    await queryInterface.removeColumn('users', 'stripe_customer_id');
    await queryInterface.removeColumn('users', 'subscription_status');
}
