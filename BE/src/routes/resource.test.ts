import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../db/client.js", () => ({
  default: vi.fn(),
}));

vi.mock("../services/dynamic-resource-operations.js", () => ({
  dynamicResourceRead: vi.fn(),
  dynamicResourceInsert: vi.fn(),
  dynamicResourceUpdate: vi.fn(),
  dynamicResourceDelete: vi.fn(),
}));

vi.mock("../lib/auth.js", () => ({
  createAccessToken: vi.fn(),
  verifyAccessToken: vi.fn(),
}));

import {
  dynamicResourceDelete,
  dynamicResourceInsert,
  dynamicResourceRead,
  dynamicResourceUpdate,
} from "../services/dynamic-resource-operations.js";
import { verifyAccessToken } from "../lib/auth.js";
import { ApiError } from "../lib/errors/ApiError.js";
import app from "../app.js";

const userToken = "user-token";
const adminToken = "admin-token";

describe("resource routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(verifyAccessToken).mockImplementation((token) => {
      if (token === userToken) {
        return { id: 1, email: "user@example.com", role: "user" };
      }

      if (token === adminToken) {
        return { id: 2, email: "admin@example.com", role: "admin" };
      }

      throw new Error("Invalid token");
    });
  });

  it("gets a resource collection", async () => {
    vi.mocked(dynamicResourceRead).mockResolvedValue([
      [{ id: 1, title: "First post" }],
      [{ count: 1 }],
    ]);

    const response = await request(app).get("/posts?_page=1&_limit=10");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Fetched resource successfully",
      data: [{ id: 1, title: "First post" }],
    });
    expect(dynamicResourceRead).toHaveBeenCalledWith("posts", {
      page: 1,
      limit: 10,
    });
  });

  it("returns 404 when a requested resource does not exist", async () => {
    vi.mocked(dynamicResourceRead).mockRejectedValue(
      new ApiError('Resource "unknown" was not found', 404, "ERR_RESOURCE_NOT_FOUND"),
    );

    const response = await request(app).get("/unknown");

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      error: "ERR_RESOURCE_NOT_FOUND",
    });
  });

  it("creates a resource for an authenticated user", async () => {
    vi.mocked(dynamicResourceInsert).mockResolvedValue({
      id: 1,
      title: "New post",
    });

    const response = await request(app)
      .post("/posts")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ title: "New post" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      message: "Created resource successfully",
      data: { id: 1, title: "New post" },
    });
    expect(dynamicResourceInsert).toHaveBeenCalledWith("posts", {
      title: "New post",
    });
  });

  it("returns 401 when creating without an access token", async () => {
    const response = await request(app)
      .post("/posts")
      .send({ title: "New post" });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      success: false,
      error: "ERR_UNAUTHORIZED",
    });
    expect(dynamicResourceInsert).not.toHaveBeenCalled();
  });

  it("updates a resource for an authenticated user", async () => {
    vi.mocked(dynamicResourceUpdate).mockResolvedValue({
      id: 1,
      title: "Updated post",
    });

    const response = await request(app)
      .patch("/posts/1")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ title: "Updated post" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Resource updated successfully",
      data: { id: 1, title: "Updated post" },
    });
    expect(dynamicResourceUpdate).toHaveBeenCalledWith(
      "posts",
      1,
      { title: "Updated post" },
      true,
    );
  });

  it("returns 400 when updating with an invalid resource id", async () => {
    vi.mocked(dynamicResourceUpdate).mockRejectedValue(
      new ApiError("Invalid resource id", 400, "ERR_INVALID_REQUEST_BODY"),
    );

    const response = await request(app)
      .put("/posts/not-a-number")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ title: "Updated post" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: "ERR_INVALID_REQUEST_BODY",
    });
  });

  it("deletes a resource for an admin", async () => {
    vi.mocked(dynamicResourceDelete).mockResolvedValue({
      id: 1,
      title: "Deleted post",
    });

    const response = await request(app)
      .delete("/posts/1")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Resource deleted successfully",
      data: { id: 1, title: "Deleted post" },
    });
    expect(dynamicResourceDelete).toHaveBeenCalledWith("posts", 1);
  });

  it("returns 403 when a non-admin user deletes a resource", async () => {
    const response = await request(app)
      .delete("/posts/1")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({
      success: false,
      error: "ERR_FORBIDDEN",
    });
    expect(dynamicResourceDelete).not.toHaveBeenCalled();
  });

  it("returns 401 for an invalid access token", async () => {
    const response = await request(app)
      .post("/posts")
      .set("Authorization", "Bearer invalid-token")
      .send({ title: "New post" });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      success: false,
      error: "ERR_UNAUTHORIZED",
    });
  });
});
