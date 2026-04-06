import logger from '../../utils/logger.js';
import { processWebhook } from './printify-webhook.service.js';

export async function handlePrintifyWebhook(req, res) {
  const rawBody = req.body;
  const signatureHeader = req.headers['x-pfy-signature'];
  const contentType = req.headers['content-type'];

  logger.info(
    {
      path: '/api/webhooks/printify',
      hasBody: Boolean(rawBody),
      bodyLength: Buffer.isBuffer(rawBody) ? rawBody.length : (rawBody && String(rawBody).length) || 0,
      hasSignature: Boolean(signatureHeader),
      contentType
    },
    'Printify webhook received'
  );

  try {
    await processWebhook(rawBody, signatureHeader);
    res.status(200).send();
  } catch (err) {
    logger.warn({ err: err.message, stack: err.stack }, 'Printify webhook failed');
    res.status(401).send();
  }
}
