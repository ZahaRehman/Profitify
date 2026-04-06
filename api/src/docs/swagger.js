import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { authApiDocs } from './swagger/auth-api.js';
import { commonSchemas } from './swagger/schemas/common.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Crowvex API',
      version: '1.0.0',
      description: 'Node.js + Express + PostgreSQL backend API documentation'
    },
    servers: [
      {
        url: process.env.APP_URL 
          ? `${process.env.APP_URL}/api`
          : `http://localhost:${process.env.PORT || 3000}/api`,
        description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        ...commonSchemas
      },
      responses: {}
    },
    paths: {
      ...authApiDocs
    }
  },
  apis: ['./src/docs/swagger/schemas/*.js', './src/docs/swagger/*.js']
};

const specs = swaggerJsdoc(options);

export { swaggerUi, specs };
