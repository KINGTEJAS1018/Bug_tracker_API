const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Bug Tracker REST API',
      version: '1.0.0',
      description:
        'Backend REST API with JWT authentication, role-based access control, and relational data modeling using Express, MongoDB & Mongoose.'
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}`,
        description: 'Local development server'
      }
    ],
    tags: [
      { name: 'Auth', description: 'Core — Authentication (2 endpoints)' },
      { name: 'Users', description: 'Core — Users (1 endpoint)' },
      { name: 'Profile', description: 'Core — One-to-One Profile (2 endpoints)' },
      { name: 'Projects', description: 'Core — Projects (5 endpoints)' },
      { name: 'Bugs', description: 'Core — Bugs (5 endpoints)' },
      { name: 'Project Members', description: 'Bonus — Project Members (3 endpoints)' },
      { name: 'Tags', description: 'Bonus — Tags (2 endpoints)' },
      { name: 'Comments', description: 'Bonus — Bug Comments (3 endpoints)' }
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
        UserRegister: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', minLength: 2, example: 'Alice Dev' },
            email: { type: 'string', format: 'email', example: 'alice@example.com' },
            password: { type: 'string', minLength: 8, example: 'Password123!' },
            role: {
              type: 'string',
              enum: ['admin', 'developer', 'reporter'],
              default: 'reporter',
              example: 'reporter'
            }
          }
        },
        UserLogin: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'alice@example.com' },
            password: { type: 'string', example: 'Password123!' }
          }
        },
        ProfileUpdate: {
          type: 'object',
          properties: {
            bio: { type: 'string', example: 'Full-stack developer' },
            avatar: { type: 'string', example: 'https://example.com/avatar.png' },
            github: { type: 'string', example: 'https://github.com/alice' }
          }
        },
        ProjectCreate: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 3, example: 'Core Platform' },
            description: { type: 'string', example: 'Main backend services' }
          }
        },
        ProjectUpdate: {
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 3, example: 'Core Platform v2' },
            description: { type: 'string', example: 'Updated overview' }
          }
        },
        BugCreate: {
          type: 'object',
          required: ['title'],
          properties: {
            title: { type: 'string', minLength: 5, example: 'Login button unresponsive on Safari' },
            description: { type: 'string', example: '1. Open /login on Safari. 2. Click Submit.' },
            status: {
              type: 'string',
              enum: ['open', 'in-progress', 'resolved', 'closed'],
              default: 'open'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'critical'],
              default: 'medium'
            },
            assignedTo: { type: 'string', nullable: true, example: '65f1a2b3c4d5e6f7a8b9c0d1' },
            tags: {
              type: 'array',
              items: { type: 'string' },
              example: ['65f1a2b3c4d5e6f7a8b9c0d2']
            }
          }
        },
        BugUpdate: {
          type: 'object',
          properties: {
            title: { type: 'string', minLength: 5, example: 'Updated bug title' },
            description: { type: 'string', example: 'Updated steps to reproduce' },
            status: {
              type: 'string',
              enum: ['open', 'in-progress', 'resolved', 'closed'],
              example: 'in-progress'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'critical'],
              example: 'high'
            },
            assignedTo: { type: 'string', nullable: true, example: '65f1a2b3c4d5e6f7a8b9c0d1' },
            tags: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        },
        MemberAdd: {
          type: 'object',
          required: ['userId'],
          properties: {
            userId: { type: 'string', example: '65f1a2b3c4d5e6f7a8b9c0d1' }
          }
        },
        TagCreate: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Critical' },
            color: { type: 'string', example: '#ef4444' }
          }
        },
        CommentCreate: {
          type: 'object',
          required: ['content'],
          properties: {
            content: { type: 'string', example: 'Reproduced this issue on Safari 17.' }
          }
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object' }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Resource not found' }
          }
        },
        ValidationErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Validation failed' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string', example: 'title' },
                  message: { type: 'string', example: 'Bug title must be at least 5 characters long' }
                }
              }
            }
          }
        }
      }
    }
  },
  apis: [
    path.join(__dirname, '../routes/authRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/userRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/profileRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/projectRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/bugRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/tagRoutes.js').replace(/\\/g, '/'),
    path.join(__dirname, '../routes/commentRoutes.js').replace(/\\/g, '/')
  ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
