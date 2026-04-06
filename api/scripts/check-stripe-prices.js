import dotenv from 'dotenv';
import Stripe from 'stripe';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkPrices() {
    try {
        console.log('Checking available prices in your Stripe account...');
        const prices = await stripe.prices.list({ limit: 10, active: true });

        if (prices.data.length === 0) {
            console.log('No active prices found in this Stripe account.');
        } else {
            console.log('Found active prices:');
            prices.data.forEach(price => {
                console.log(`- ID: ${price.id} | Amount: ${price.unit_amount / 100} ${price.currency.toUpperCase()} | Recurring: ${price.recurring?.interval}`);
            });
        }

        // Try to retrieve the specific one the user mentioned
        try {
            const targetPrice = await stripe.prices.retrieve('price_1SnU1HF1tEBx7xbP6b7quma');
            console.log('\n✅ Your Price ID price_1SnU1HF1tEBx7xbP6b7quma exists and counts as valid!');
        } catch (e) {
            console.log('\n❌ Your Price ID price_1SnU1HF1tEBx7xbP6b7quma was NOT found by this API Key.');
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

checkPrices();
