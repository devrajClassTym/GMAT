"use server";

import { cookies } from "next/headers";
import { apiRequest, isRecord } from "../lib/api";
import { AUTH_COOKIE } from "../lib/auth";

export async function authenticate(fields: FormData, register: boolean) {
  const name = String(fields.get("name") ?? "").trim();
  const email = String(fields.get("email") ?? "").trim();
  const password = String(fields.get("password") ?? "");
  if (!email || !password || (register && !name)) {
    return { error: "Please fill in all required fields." };
  }
  if (register && password !== fields.get("confirmPassword")) {
    return { error: "Passwords do not match." };
  }

  let accountCreated = false;
  try {
    if (register) {
      await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      accountCreated = true;
    }
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (
      !isRecord(result) ||
      typeof result.token !== "string" ||
      !result.token
    ) {
      throw new Error("Login did not return a token. Please try again.");
    }
    (await cookies()).set(AUTH_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    return { error: null };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to log in. Please try again.";
    return {
      error: accountCreated
        ? `Your account was created, but automatic login failed. Please log in. ${message}`
        : message,
    };
  }
}
