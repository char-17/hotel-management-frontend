/* Canonical User interface — matches the backend User entity. All other files import from here. */
export interface User {
  id?: number;
  firstName: string;
  lastName: string;
  username: string;
  password?: string;
  /* Optional: many accounts (the built-in admin among them) have no gender or birth date */
  gender: string | null;
  role: number;
  email: string;
  dateOfBirth: string | null;
}

/* The roles the API knows, by the number it stores; the user screen had a bare number to type */
export const USER_ROLES = [
  { value: 1, name: 'Admin' },
  { value: 2, name: 'Manager' },
  { value: 3, name: 'Staff' },
  { value: 4, name: 'Client' },
] as const;

/* What an account added on the user screen starts as */
export const DEFAULT_NEW_USER_ROLE = 3;

/* The same choices as the sign-up form */
export const GENDERS = [
  { value: 'male', name: 'Male' },
  { value: 'female', name: 'Female' },
] as const;
