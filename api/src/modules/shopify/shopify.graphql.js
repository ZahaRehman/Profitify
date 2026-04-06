/**
 * Shopify GraphQL query and mutation strings.
 */

export const ORDERS_QUERY = `
  query getOrders($first: Int!) {
    orders(first: $first, sortKey: CREATED_AT, reverse: true) {
      edges {
        node {
          id
          name
          createdAt
          updatedAt
          cancelledAt
          closedAt
          displayFinancialStatus
          displayFulfillmentStatus
          confirmed
          email
          phone
          note
          tags
          totalPriceSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          subtotalPriceSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          totalShippingPriceSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          totalTaxSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          customer {
            id
            firstName
            lastName
            email
            phone
            createdAt
          }
          shippingAddress {
            firstName
            lastName
            address1
            address2
            city
            province
            country
            zip
            phone
          }
          billingAddress {
            firstName
            lastName
            address1
            address2
            city
            province
            country
            zip
            phone
          }
          lineItems(first: 50) {
            edges {
              node {
                id
                title
                quantity
                variantTitle
                sku
                vendor
                requiresShipping
                taxable
                originalUnitPriceSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                discountedUnitPriceSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                product {
                  id
                  title
                }
                variant {
                  id
                  title
                  sku
                }
              }
            }
          }
          fulfillments {
            id
            status
            trackingInfo {
              company
              number
              url
            }
            createdAt
            updatedAt
          }
        }
      }
    }
  }
`;

export const CUSTOMERS_QUERY = `
  query getCustomers($first: Int!) {
    customers(first: $first) {
      edges {
        node {
          id
          firstName
          lastName
          email
          phone
          createdAt
        }
      }
    }
  }
`;

export const PRODUCTS_QUERY = `
  query getProducts($first: Int!) {
    products(first: $first, sortKey: CREATED_AT, reverse: true) {
      edges {
        node {
          id
          title
          descriptionHtml
          vendor
          productType
          createdAt
          updatedAt
          publishedAt
          status
          tags
          totalInventory
          featuredImage {
            url
            altText
          }
          priceRangeV2 {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                price
                sku
                inventoryQuantity
                availableForSale
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
      }
    }
  }
`;

export const PRODUCT_WEIGHTS_QUERY = `
  query getProductWeights($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        sku
        title
        inventoryItem {
          measurement {
            weight {
              value
              unit
            }
          }
        }
        product {
          id
          title
        }
      }
    }
  }
`;

/** Variant display names only (product + variant title) for profit/by-product enrichment. */
export const VARIANT_DISPLAY_NAMES_QUERY = `
  query getVariantDisplayNames($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        product {
          id
          title
        }
      }
    }
  }
`;

export const ORDER_TRANSACTION_FEES_QUERY = `
  query getOrderTransactionFees($id: ID!) {
    order(id: $id) {
      transactions {
        fees {
          amount {
            amount
          }
        }
      }
    }
  }
`;

export const WEBHOOK_SUBSCRIPTION_MUTATION = `
  mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
    webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
      webhookSubscription {
        id
        callbackUrl
        format
        topic
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const LIST_WEBHOOKS_QUERY = `
  query {
    webhookSubscriptions(first: 50) {
      edges {
        node {
          id
          callbackUrl
          format
          topic
        }
      }
    }
  }
`;
