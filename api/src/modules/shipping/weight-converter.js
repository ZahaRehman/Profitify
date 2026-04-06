/**
 * Utility to normalize Shopify weights for shipping labels
 */
const CONVERSION_FACTORS = {
    'GRAMS': 1,
    'KILOGRAMS': 1000,
    'OUNCES': 28.3495,
    'POUNDS': 453.592
};

/**
 * Converts any Shopify weight to a target unit
 * @param {number} value - The weight value
 * @param {string} unit - The unit (GRAMS, KILOGRAMS, OUNCES, POUNDS)
 * @param {string} targetUnit - Default is 'GRAMS'
 * @returns {number} Normalized weight
 */
export const convertWeight = (value, unit, targetUnit = 'GRAMS') => {
    const normalizedUnit = (unit || 'GRAMS').toUpperCase();
    const normalizedTarget = targetUnit.toUpperCase();

    if (!CONVERSION_FACTORS[normalizedUnit] || !CONVERSION_FACTORS[normalizedTarget]) {
        return value;
    }

    // Convert to grams first (base unit)
    const grams = value * CONVERSION_FACTORS[normalizedUnit];

    // Convert from grams to target
    return parseFloat((grams / CONVERSION_FACTORS[normalizedTarget]).toFixed(4));
};

/**
 * Common label totals
 */
export const getOrderWeightTotals = (lineItems) => {
    const totalGrams = lineItems.reduce((sum, item) => {
        return sum + (convertWeight(item.weight, item.weight_unit, 'GRAMS') * item.quantity);
    }, 0);

    return {
        grams: parseFloat(totalGrams.toFixed(2)),
        kilograms: parseFloat((totalGrams / 1000).toFixed(3)),
        pounds: parseFloat((totalGrams / 453.592).toFixed(2)),
        ounces: parseFloat((totalGrams / 28.3495).toFixed(2))
    };
};
