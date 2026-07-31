import { Router } from "express";
import bcrypt from "bcryptjs";
import db from "../db/client.js";
import { createAccessToken } from "../lib/auth.js";
import { ApiError } from "../lib/errors/ApiError.js";
import { successResponse } from "../utils/api-response-utils.js";

const router = Router();

function getCredentials(body: unknown): { email: string; password: string; role: string | undefined } {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    typeof (body as Record<string, unknown>).email !== "string" ||
    typeof (body as Record<string, unknown>).password !== "string"
  ) {
    throw new ApiError(
      "Email and password are required",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  const { email, password, role } = body as Record<string, unknown>;

  if (!email || !password || (role !== undefined && typeof role !== "string")) {
    throw new ApiError(
      "Invalid registration credentials",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  return { email: email as string, password: password as string, role: role as string | undefined };
}

router.post("/register", async (request, response, next) => {
  try {
    const { email, password, role } = getCredentials(request.body);
    const existingUser = await db("users").where({ email }).first();

    if (existingUser) {
      throw new ApiError("Email is already registered", 400, "ERR_INVALID_REQUEST");
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    console.log("1");
    const [user] = await db("users")
      .insert({
        email,
        password: hashedPassword,
        role: role ?? "user",
      })
      .returning(["id", "email", "role"]);


    console.log("2");
    response.status(201).send(
      successResponse("User registered successfully", user),
    );
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const { email, password } = getCredentials(request.body);
    const user = await db("users").where({ email }).first();

    if (
      !user ||
      typeof user.password !== "string" ||
      !user.password.startsWith("$2") ||
      !(await bcrypt.compare(password, user.password))
    ) {
      throw new ApiError(
        "User is not registered or credentials are invalid",
        401,
        "ERR_UNAUTHORIZED",
      );
    }

    const token = createAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    response.send(successResponse("Logged in successfully", { token }));
  } catch (error) {
    console.error(error);
    next(error);
  }
});

export default router;
