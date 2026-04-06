import dotenv from 'dotenv';
import Stripe from 'stripe';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function createProductAndPrice() {
    try {
        console.log('Creating Crowvex subscription product...');

        const product = await stripe.products.create({
            name: 'Crowvex Monthly Subscription',
            description: 'Monthly subscription for Crowvex app access',
            metadata: {
                app: 'crowvex'
            }
        });

        console.log('✅ Product created:', product.id);

        const price = await stripe.prices.create({
            product: product.id,
            unit_amount: 1900,
            currency: 'cad',
            recurring: {
                interval: 'month'
            },
            metadata: {
                app: 'crowvex'
            }
        });

        console.log('✅ Price created:', price.id);
        console.log('\n📋 Add this to your api/.env file:');
        console.log(`STRIPE_PRICE_ID=${price.id}`);
        console.log('\n💰 Price details:');
        console.log(`   Amount: $${price.unit_amount / 100} ${price.currency.toUpperCase()}`);
        console.log(`   Interval: ${price.recurring.interval}`);

    } catch (error) {
        console.error('❌ Error creating product/price:', error.message);
        process.exit(1);
    }
}

createProductAndPrice();
