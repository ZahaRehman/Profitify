import dotenv from 'dotenv';
import { subscribeWebhooksGraphQL, listWebhooksGraphQL } from '../src/utils/subscribe-webhooks-graphql.js';
import logger from '../src/utils/logger.js';

dotenv.config();

const shopDomain = process.argv[2];
const accessToken = process.argv[3];

if (!shopDomain || !accessToken) {
  console.error('Usage: node scripts/subscribe-webhooks.js <shop-domain> <access-token>');
  console.error('Example: node scripts/subscribe-webhooks.js my-store.myshopify.com shpat_xxxxx');
  process.exit(1);
}

async function main() {
  console.log(`\n🔔 Subscribing GDPR webhooks for ${shopDomain}...\n`);

  // List existing webhooks first
  try {
    const existingWebhooks = await listWebhooksGraphQL(shopDomain, accessToken);
    console.log(`📋 Found ${existingWebhooks.length} existing webhook(s)`);
    if (existingWebhooks.length > 0) {
      existingWebhooks.forEach(wh => {
        console.log(`   - ${wh.topic} → ${wh.callbackUrl}`);
      });
    }
  } catch (error) {
    console.log('⚠️  Could not list existing webhooks (continuing anyway)');
  }

  // Subscribe to GDPR webhooks using GraphQL
  const results = await subscribeWebhooksGraphQL(shopDomain, accessToken);

  console.log('\n📊 Results:');
  results.forEach(result => {
    if (result.success) {
      console.log(`   ✅ ${result.topic} - ${result.message || 'Subscribed'}`);
    } else {
      console.log(`   ❌ ${result.topic} - ${result.error?.message || 'Failed'}`);
    }
  });

  const successCount = results.filter(r => r.success).length;
  console.log(`\n✅ Successfully subscribed ${successCount}/3 GDPR webhooks\n`);

  if (successCount === 3) {
    console.log('🎉 All GDPR compliance webhooks are now configured!');
    console.log('   Run the automated checks in Shopify Partner Dashboard to verify.\n');
  }
}

main().catch(error => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});

