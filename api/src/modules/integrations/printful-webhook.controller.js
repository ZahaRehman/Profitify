import { processWebhook } from './printful-webhook.service.js';
import logger from '../../utils/logger.js';

export async function handlePrintfulWebhook(req, res) {
  const rawBody = req.body;

  logger.info('Printful webhook received', {
    hasBody: !!rawBody,
    bodyLength: rawBody?.length ?? 0
  });

  try {
    await processWebhook(rawBody);
    res.status(200).send();
  } catch (err) {
    logger.error({ err: err?.message }, 'Printful webhook handler error');
    res.status(500).send();
  }
}
