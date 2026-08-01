import type { OpenAPIV3 } from "openapi-types";

const swaggerDocument: OpenAPIV3.Document = {
  openapi: "3.0.3",
  info: {
    title: "FRE Project API",
    version: "1.0.0",
    description: "API documentation for the FRE Project backend.",
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ApiResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          data: {},
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          error: { type: "string" },
        },
      },
      Credentials: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          role: { type: "string", example: "user" },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        summary: "Get API welcome response",
        responses: {
          "200": { description: "Success" },
        },
      },
    },
    "/health": {
      get: {
        summary: "Check server health",
        responses: {
          "200": { description: "Health status" },
        },
      },
    },
    "/auth/register": {
      post: {
        summary: "Register a user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Credentials" },
            },
          },
        },
        responses: {
          "201": { description: "User created" },
          "400": { description: "Invalid request or existing email" },
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Log in",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true,
              },
              example: {
                email: "user@example.com",
                password: "password123",
              },
            },
          },
        },
        responses: {
          "200": { description: "JWT access token returned" },
          "401": { description: "Invalid credentials" },
        },
      },
    },
    "/{resource}": {
      get: {
        summary: "Read a resource collection",
        parameters: [
          {
            name: "resource",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "users",
          },
          {
            name: "query",
            in: "query",
            required: false,
            schema: {
              type: "object",
              additionalProperties: true,
            },
            example: {
              "_page": 1,
              "_limit": 10,
              "_sort": "id",
              "_order": "asc",
            },
          }

        ],
        responses: {
          "200": { description: "Resource collection" },
        },
      },
      post: {
        summary: "Create a resource record",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "resource",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true,
              },
              example: {},
            },
          },
        },
        responses: {
          "201": { description: "Record created" },
          "401": { description: "Authentication required" },
        },
      },
    },
    "/{resource}/{id}": {
      put: {
        summary: "Replace a resource record",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "resource",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true,
              },
              example: {},
            },
          },
        },
        responses: {
          "200": { description: "Record replaced" },
          "401": { description: "Authentication required" },
        },
      },
      patch: {
        summary: "Partially update a resource record",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "resource",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true,
              },
              example: {},
            },
          },
        },
        responses: {
          "200": { description: "Record updated" },
          "401": { description: "Authentication required" },
        },
      },
      delete: {
        summary: "Delete a resource record",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "resource",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          "200": { description: "Record deleted" },
          "401": { description: "Authentication required" },
          "403": { description: "Admin role required" },
        },
      },
    },
  },
};

export default swaggerDocument;
