import sequelize from '../../db/index.js';

export const checkDatabaseConnection = async (transaction = null) => {
  try {
    await sequelize.query('SELECT 1', { transaction });
    return true;
  } catch (error) {
    throw error;
  }
};
