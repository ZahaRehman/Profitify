import dotenv from 'dotenv';
import Stripe from 'stripe';
import fs from 'fs';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkPrices() {
    let output = 'Stripe Account Diagnostic\n=========================\n';
    try {
        const prices = await stripe.prices.list({ limit: 10, active: true });

        output += `Found ${prices.data.length} active prices:\n`;
        prices.data.forEach(price => {
            output += `- ID: ${price.id} | Amount: ${price.unit_amount / 100} ${price.currency.toUpperCase()}\n`;
        });

        try {
            await stripe.prices.retrieve('price_1SnU1HF1tEBx7xbP6b7quma');
            output += '\n✅ price_1SnU1HF1tEBx7xbP6b7quma is VALID for this key.';
        } catch (e) {
            output += '\n❌ price_1SnU1HF1tEBx7xbP6b7quma is INVALID for this key.';
        }

        fs.writeFileSync('stripe_check.txt', output);
    } catch (error) {
        fs.writeFileSync('stripe_check.txt', 'Error: ' + error.message);
    }
}

checkPrices();
