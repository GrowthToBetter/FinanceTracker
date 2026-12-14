import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email format")
  .max(255);

const registerUserValidation = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: emailSchema,
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(255),
});

const loginUserValidation = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type RegisterUserRequest = z.infer<typeof registerUserValidation>;
export type LoginUserRequest = z.infer<typeof loginUserValidation>;

export { registerUserValidation, loginUserValidation };
