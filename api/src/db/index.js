

import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
  },
  pool: {
    min: 0,
    max: 5,
    acquire: 30000,
    idle: 10000
  },
  logging: false
});

export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    return true;
  } catch (error) {
    throw error;
  }
};

export const beginTransaction = async () => {
  return await sequelize.transaction();
};

export { sequelize };
export default sequelize;
