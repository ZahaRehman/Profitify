import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { swaggerUi, specs } from './docs/swagger.js';
import errorHandler from './middlewares/error-handler.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import shopifyRoutes from './modules/shopify/shopify.routes.js';
import webhookRoutes from './modules/shopify/webhook.routes.js';
import subscriptionRoutes from './modules/billing/subscription.routes.js';
import stripeWebhookRoutes from './modules/billing/stripe-webhook.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import ApiError from './errors/api-error.js';

const app = express();

app.use(helmet());

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map(s => s.trim())
  : ['http://localhost:5173', 'http://localhost:5174'];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Shopify-Access-Token', 'X-Shopify-Hmac-Sha256'],
  credentials: true
};

app.use(cors(corsOptions));

app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);
app.use('/api/stripe/webhooks', express.raw({ type: 'application/json' }), stripeWebhookRoutes);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/shopify', shopifyRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res, next) => {
  next(new ApiError(404, 'Route not found'));
});

app.use(errorHandler);

export default app;
