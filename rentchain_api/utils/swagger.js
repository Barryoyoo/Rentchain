const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'RentChain Core Platform API',
      version: '2.0.0',
      description: 'Enterprise Real Estate, Tenancy Management, Verified Title Deeds, and M-Pesa Automated Billing API for Kenya & East Africa',
      contact: {
        name: 'RentChain Engineering Team',
        url: 'https://rentchain.co.ke'
      }
    },
    servers: [
      {
        url: 'http://localhost:8080',
        description: 'Local Development Server'
      },
      {
        url: 'https://api.rentchain.co.ke',
        description: 'Production Cloud Cluster'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    }
  },
  apis: ['./routes/**/*.js', './server.js']
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

const setupSwagger = (app) => {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs, {
    customCss: '.swagger-ui .topbar { background-color: #1E3A2F; }',
    customSiteTitle: 'RentChain API Documentation'
  }));
  app.get('/api/docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerDocs);
  });
  console.log('[OpenAPI] Swagger Documentation mounted at /api/docs');
};

module.exports = {
  setupSwagger
};
