
export default {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('shops', 'store_name', {
            type: Sequelize.STRING,
            allowNull: true,
            after: 'shop_domain'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeColumn('shops', 'store_name');
    }
};
