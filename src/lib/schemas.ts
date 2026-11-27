import { z } from 'zod';

/* ─── Auth ─── */
export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

/* ─── Sub-schemas ─── */
export const missingPersonSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  age: z.coerce.number().min(1, 'Age is required'),
  sex: z.enum(['male', 'female', 'unknown']),
});

export const casualtySchema = z.object({
  condition_id: z.string().uuid('Condition is required'),
  name: z.string().min(1, 'Name is required'),
  age: z.coerce.number().min(1, 'Age is required'),
  sex: z.enum(['male', 'female', 'unknown']),
});

/* ─── Reports ─── */
const headcountField = () => z.coerce.number().int().min(0).default(0);

export const reportSchema = z.object({
  event_id: z.string().uuid('Event is required'),
  cluster_id: z.string().uuid('Cluster is required'),
  unit_id: z.string().optional().nullable(),
  faculty_members: headcountField(),
  admin_members: headcountField(),
  reps_members: headcountField(),
  ra_members: headcountField(),
  students: headcountField(),
  philcare_staff: headcountField(),
  security_personnel: headcountField(),
  construction_workers: headcountField(),
  tenants: headcountField(),
  health_workers: headcountField(),
  non_academic_staff: headcountField(),
  guests: headcountField(),
  damage_condition_id: z.string().uuid().optional().nullable(),
  report_missing_persons: z.array(missingPersonSchema).default([]),
  report_casualties: z.array(casualtySchema).default([]),
});

export const bystanderReportSchema = z.object({
  incident_type_id: z.string().uuid('Please select an incident type'),
  cluster_id: z.string().uuid('Please select a cluster'),
  unit_id: z.string().uuid().optional().nullable(),
  latitude: z.number({ error: 'Please capture your location' }),
  longitude: z.number({ error: 'Please capture your location' }),
  description: z.string().optional(),
  location_description: z.string().optional(),
  damage_condition_id: z.string().uuid().optional().nullable(),
  report_missing_persons: z.array(missingPersonSchema).default([]),
  report_casualties: z.array(casualtySchema).default([]),
});

/* ─── Inferred types ─── */
export type SignInFormData = z.infer<typeof signInSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type UpdatePasswordFormData = z.infer<typeof updatePasswordSchema>;
export type MissingPersonFormData = z.infer<typeof missingPersonSchema>;
export type CasualtyFormData = z.infer<typeof casualtySchema>;
export type ReportFormData = z.infer<typeof reportSchema>;
export type BystanderReportFormData = z.infer<typeof bystanderReportSchema>;
