export const authApiDocs = {
  '/auth/register': {
    post: {
      tags: ['Authentication'],
      summary: 'Register a new merchant user',
      description: 'Create a new merchant account with email and password',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name', 'email', 'password'],
              properties: {
                name: {
                  type: 'string',
                  example: 'John Doe',
                  minLength: 2,
                  maxLength: 100
                },
                email: {
                  type: 'string',
                  format: 'email',
                  example: 'john@example.com'
                },
                password: {
                  type: 'string',
                  format: 'password',
                  example: 'Password123',
                  minLength: 8,
                  description: 'Must contain at least one uppercase, one lowercase, and one number'
                }
              }
            }
          }
        }
      },
      responses: {
        201: {
          description: 'User registered successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: true
                  },
                  message: {
                    type: 'string',
                    example: 'User registered successfully'
                  },
                  data: {
                    type: 'object',
                    properties: {
                      user: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'string',
                            format: 'uuid'
                          },
                          name: {
                            type: 'string'
                          },
                          email: {
                            type: 'string'
                          },
                          role: {
                            type: 'string',
                            example: 'merchant'
                          }
                        }
                      },
                      token: {
                        type: 'string',
                        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                      }
                    }
                  }
                }
              }
            }
          }
        },
        400: {
          description: 'Validation error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        },
        409: {
          description: 'Email already registered',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        }
      }
    }
  },
  '/auth/login': {
    post: {
      tags: ['Authentication'],
      summary: 'Login user',
      description: 'Authenticate user and receive JWT token',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: {
                  type: 'string',
                  format: 'email',
                  example: 'john@example.com'
                },
                password: {
                  type: 'string',
                  format: 'password',
                  example: 'Password123'
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Login successful',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: true
                  },
                  message: {
                    type: 'string',
                    example: 'Login successful'
                  },
                  data: {
                    type: 'object',
                    properties: {
                      user: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'string',
                            format: 'uuid'
                          },
                          name: {
                            type: 'string'
                          },
                          email: {
                            type: 'string'
                          },
                          role: {
                            type: 'string'
                          }
                        }
                      },
                      token: {
                        type: 'string',
                        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: {
          description: 'Invalid credentials',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        },
        403: {
          description: 'Account is not active',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        }
      }
    }
  },
  '/auth/profile': {
    get: {
      tags: ['Authentication'],
      summary: 'Get current user profile',
      description: 'Retrieve authenticated user information',
      security: [
        {
          bearerAuth: []
        }
      ],
      responses: {
        200: {
          description: 'User profile retrieved successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: {
                    type: 'boolean',
                    example: true
                  },
                  data: {
                    type: 'object',
                    properties: {
                      user: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'string',
                            format: 'uuid'
                          },
                          name: {
                            type: 'string'
                          },
                          email: {
                            type: 'string'
                          },
                          role: {
                            type: 'string'
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        401: {
          description: 'Unauthorized',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              }
            }
          }
        }
      }
    }
  }
};

