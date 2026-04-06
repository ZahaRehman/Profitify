
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export default {
    up: async (queryInterface, Sequelize) => {
        const hashedPassword = await bcrypt.hash('admin123', 10);

        return queryInterface.bulkInsert('users', [{
            id: uuidv4(),
            name: 'Platform Admin',
            email: 'admin@crowvex.com',
            password_hash: hashedPassword,
            role: 'ADMIN',
            is_active: true,
            subscription_status: 'active',
            created_at: new Date(),
            updated_at: new Date()
        }]);
    },

    down: async (queryInterface, Sequelize) => {
        return queryInterface.bulkDelete('users', { role: 'ADMIN' }, {});
    }
};
