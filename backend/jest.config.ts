import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  setupFiles: ["<rootDir>/tests/setup/env.ts"],
  clearMocks: true,
  collectCoverageFrom: [
    "src/modules/events/event.service.ts",
    "src/modules/events/event.controller.ts",
    "src/middlewares/**/*.ts",
    "src/utils/**/*.ts"
  ]
};

export default config;
