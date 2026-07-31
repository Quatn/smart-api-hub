import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const first = vi.fn();
  const where = vi.fn(() => ({ first }));
  const returning = vi.fn();
  const insert = vi.fn(() => ({ returning }));
  const db = vi.fn(() => ({
    where,
    insert,
  }));

  return { db, first, where, insert, returning };
});

vi.mock("../db/client.js", () => ({
  default: mocks.db,
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

vi.mock("../lib/auth.js", () => ({
  createAccessToken: vi.fn(),
  verifyAccessToken: vi.fn(),
}));

vi.mock("../lib/auth.js", () => ({
  createAccessToken: vi.fn(),
  verifyAccessToken: vi.fn(),
}));

import bcrypt from "bcryptjs";
import { createAccessToken } from "../lib/auth.js";
import app from "../app.js";

describe("auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /auth/register", () => {
    it("registers a user and returns 201", async () => {
      mocks.first.mockResolvedValue(undefined);
      vi.mocked(
        bcrypt.hash as (password: string, saltRounds: number) => Promise<string>
      ).mockResolvedValue("$2b$hashed-password");
      mocks.returning.mockResolvedValue([
        { id: 1, email: "user@example.com", role: "user" },
      ]);

      const response = await request(app)
        .post("/auth/register")
        .send({ email: "user@example.com", password: "password123" });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        success: true,
        message: "User registered successfully",
        data: { id: 1, email: "user@example.com", role: "user" },
      });
      expect(bcrypt.hash).toHaveBeenCalledWith("password123", 12);
    });

    it("returns 400 when credentials are missing", async () => {
      const response = await request(app)
        .post("/auth/register")
        .send({ email: "user@example.com" });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        success: false,
        error: "ERR_INVALID_REQUEST_BODY",
      });
    });

    it("returns 400 when the email is already registered", async () => {
      mocks.first.mockResolvedValue({ id: 1, email: "user@example.com" });

      const response = await request(app)
        .post("/auth/register")
        .send({ email: "user@example.com", password: "password123" });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        success: false,
        error: "ERR_INVALID_REQUEST",
      });
    });
  });

  describe("POST /auth/login", () => {
    it("logs in a registered user", async () => {
      mocks.first.mockResolvedValue({
        id: 1,
        email: "user@example.com",
        password: "$2b$hashed-password",
        role: "user",
      });
      vi.mocked(
        bcrypt.compare as (password: string, hash: string) => Promise<boolean>
      ).mockResolvedValue(true);
      vi.mocked(createAccessToken).mockReturnValue("access-token");

      const response = await request(app)
        .post("/auth/login")
        .send({ email: "user@example.com", password: "password123" });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: "Logged in successfully",
        data: { token: "access-token" },
      });
      expect(createAccessToken).toHaveBeenCalledWith({
        id: 1,
        email: "user@example.com",
        role: "user",
      });
    });

    it("returns 401 for an unknown user", async () => {
      mocks.first.mockResolvedValue(undefined);

      const response = await request(app)
        .post("/auth/login")
        .send({ email: "unknown@example.com", password: "password123" });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        success: false,
        error: "ERR_UNAUTHORIZED",
      });
    });

    it("returns 400 for an invalid login body", async () => {
      const response = await request(app)
        .post("/auth/login")
        .send({ email: "user@example.com" });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        success: false,
        error: "ERR_INVALID_REQUEST_BODY",
      });
    });
  });
});
