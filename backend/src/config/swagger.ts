import swaggerJSDoc from "swagger-jsdoc";
import { join } from "node:path";

const routeExtension = __filename.endsWith(".js") ? ".js" : ".ts";
const routeFiles = [
  "admin/admin.routes",
  "auth/auth.routes",
  "bookings/booking.routes",
  "events/event.routes"
];

export const openApiSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Event Booking System API",
      version: "1.0.0",
      description: "Event management, authentication, booking, and admin APIs."
    },
    servers: [{ url: "/" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      },
      responses: {
        ApiError: {
          description: "Consistent error response",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ApiError" }
            }
          }
        }
      },
      schemas: {
        ApiSuccess: {
          type: "object",
          required: ["success", "message", "data"],
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object", additionalProperties: true }
          }
        },
        RegisterRequest: {
          type: "object",
          required: ["name", "email", "password"],
          properties: {
            name: { type: "string", minLength: 2, maxLength: 120 },
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 8, maxLength: 72 }
          }
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 1, maxLength: 72 }
          }
        },
        CreateEventRequest: {
          type: "object",
          required: ["eventCode", "title", "description", "location", "eventDate", "totalSeats", "availableSeats", "ticketPrice"],
          properties: {
            eventCode: { type: "string", example: "CONF-2027" },
            title: { type: "string", example: "Developer Conference" },
            description: { type: "string", example: "A conference for software developers." },
            location: { type: "string", example: "Bengaluru, India" },
            eventDate: { type: "string", format: "date-time", example: "2027-10-12T09:00:00+05:30" },
            totalSeats: { type: "integer", minimum: 1, example: 300 },
            availableSeats: { type: "integer", minimum: 1, example: 300 },
            ticketPrice: { type: "number", minimum: 0, example: 1499.5 }
          }
        },
        UpdateEventRequest: {
          type: "object",
          minProperties: 1,
          properties: {
            title: { type: "string", minLength: 2, maxLength: 200 },
            description: { type: "string", minLength: 1, maxLength: 10000 },
            location: { type: "string", minLength: 2, maxLength: 255 },
            eventDate: { type: "string", format: "date-time" },
            totalSeats: { type: "integer", minimum: 1 },
            availableSeats: { type: "integer", minimum: 0 },
            ticketPrice: { type: "number", minimum: 0 }
          }
        },
        CreateBookingRequest: {
          type: "object",
          required: ["eventId", "numberOfTickets"],
          properties: {
            eventId: { type: "string", format: "uuid" },
            numberOfTickets: { type: "integer", minimum: 1 }
          }
        },
        ApiError: {
          type: "object",
          required: ["success", "error"],
          properties: {
            success: { type: "boolean", example: false },
            error: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                details: { type: "array", items: { type: "object" } }
              }
            }
          }
        }
      }
    }
  },
  apis: routeFiles.map((route) =>
    join(__dirname, "../modules", `${route}${routeExtension}`)
  )
});
