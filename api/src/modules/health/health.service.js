import { checkDatabaseConnection } from './health.repository.js';
import ApiError from '../../errors/api-error.js';

export const checkHealth = async () => {
  try {
    const isDatabaseConnected = await checkDatabaseConnection();
    return {
      status: 'ok',
      database: isDatabaseConnected ? 'connected' : 'disconnected'
    };
  } catch (error) {
    throw new ApiError(500, 'Health check failed', { error: error.message });
  }
};
