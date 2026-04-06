import PodConnection from '../../db/models/pod-connection-model.js';
import { encrypt, decrypt } from '../../utils/encryption.js';

export const PROVIDER_PRINTIFY = 'printify';
export const PROVIDER_PRINTFUL = 'printful';

/**
 * Get connection by store and provider. Returns row without decrypted api_key for safe serialization.
 */
export async function getByStoreAndProvider(storeId, provider) {
  return await PodConnection.findOne({
    where: { store_id: storeId, provider }
  });
}

/**
 * Get connection with decrypted api_key (for sync only). Do not expose to API response.
 */
export async function getByStoreAndProviderWithKey(storeId, provider) {
  const row = await PodConnection.findOne({
    where: { store_id: storeId, provider, is_active: true }
  });
  if (!row) return null;
  const decryptedKey = decrypt(row.api_key);
  return { ...row.toJSON(), decryptedApiKey: decryptedKey };
}

export async function getByPrintifyShopIdWithKey(printifyShopId) {
  const row = await PodConnection.findOne({
    where: { printify_shop_id: String(printifyShopId), provider: PROVIDER_PRINTIFY, is_active: true }
  });
  if (!row) return null;
  const decryptedKey = decrypt(row.api_key);
  return { ...row.toJSON(), decryptedApiKey: decryptedKey };
}

export async function getByPrintfulStoreIdWithKey(printfulStoreId) {
  const row = await PodConnection.findOne({
    where: { printful_store_id: String(printfulStoreId), provider: PROVIDER_PRINTFUL, is_active: true }
  });
  if (!row) return null;
  const decryptedKey = decrypt(row.api_key);
  return { ...row.toJSON(), decryptedApiKey: decryptedKey };
}

/**
 * Create or update Printful connection. apiKey is plain; will be stored encrypted.
 */
export async function upsertPrintful(storeId, apiKey, printfulStoreId) {
  const encryptedKey = encrypt(apiKey);
  const [row, created] = await PodConnection.findOrCreate({
    where: { store_id: storeId, provider: PROVIDER_PRINTFUL },
    defaults: {
      store_id: storeId,
      provider: PROVIDER_PRINTFUL,
      api_key: encryptedKey,
      printful_store_id: printfulStoreId,
      is_active: true,
      sync_status: 'idle',
      sync_error_message: null
    }
  });
  if (!created) {
    row.api_key = encryptedKey;
    row.printful_store_id = printfulStoreId;
    row.is_active = true;
    row.sync_status = 'idle';
    row.sync_error_message = null;
    await row.save();
  }
  return row;
}

/**
 * Create or update Printify connection. apiKey is plain; will be stored encrypted.
 */
export async function upsertPrintify(storeId, apiKey, printifyShopId) {
  const encryptedKey = encrypt(apiKey);
  const [row, created] = await PodConnection.findOrCreate({
    where: { store_id: storeId, provider: PROVIDER_PRINTIFY },
    defaults: {
      store_id: storeId,
      provider: PROVIDER_PRINTIFY,
      api_key: encryptedKey,
      printify_shop_id: printifyShopId,
      is_active: true,
      sync_status: 'idle',
      sync_error_message: null
    }
  });
  if (!created) {
    row.api_key = encryptedKey;
    row.printify_shop_id = printifyShopId;
    row.is_active = true;
    row.sync_status = 'idle';
    row.sync_error_message = null;
    await row.save();
  }
  return row;
}

/**
 * Update sync status fields.
 */
export async function updateSyncStatus(connectionId, { last_synced_at, sync_status, sync_error_message }) {
  const row = await PodConnection.findByPk(connectionId);
  if (!row) return null;
  if (last_synced_at !== undefined) row.last_synced_at = last_synced_at;
  if (sync_status !== undefined) row.sync_status = sync_status;
  if (sync_error_message !== undefined) row.sync_error_message = sync_error_message;
  await row.save();
  return row;
}

/**
 * Disconnect: delete the connection for store + provider.
 */
export async function disconnect(storeId, provider) {
  const deleted = await PodConnection.destroy({
    where: { store_id: storeId, provider }
  });
  return deleted > 0;
}

export default {
  getByStoreAndProvider,
  getByStoreAndProviderWithKey,
  getByPrintifyShopIdWithKey,
  getByPrintfulStoreIdWithKey,
  upsertPrintify,
  upsertPrintful,
  updateSyncStatus,
  disconnect,
  PROVIDER_PRINTIFY,
  PROVIDER_PRINTFUL
};
