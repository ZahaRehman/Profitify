import { checkHealth } from './health.service.js';
import asyncHandler from '../../utils/async-handler.js';

export const getHealth = asyncHandler(async (req, res) => {
  const healthData = await checkHealth();
  res.status(200).json({
    success: true,
    message: 'Service is healthy',
    data: healthData
  });
});
