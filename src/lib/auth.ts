import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { APP } from '@/constants/config';
import type { StudentProfile, VerificationStatus } from '@/types/domain';

import { requireSupabaseClient } from './supabase';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** How long the app waits before it will ask Supabase to resend a confirmation email. */
const RESEND_COOLDOWN_MS = 60_000;

/** Last successful/attempted resend per email, so the cooldown survives screen changes. */
const lastResendAt = new Map<string, number>();

interface ProfileRow {
  id: string;
  full_name: string;
  email: string | null;
  college_id: string | null;
  profile_image?: string | null;
  course?: string | null;
  year?: number | null;
  bio?: string | null;
  verification_status: VerificationStatus;
  created_at?: string;
  show_course?: boolean | null;
  show_year?: boolean | null;
}

export function mapProfileRow(row: ProfileRow): StudentProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    collegeId: row.college_id,
    avatarUrl: row.profile_image ?? null,
    course: row.course ?? null,
    year: row.year ?? null,
    bio: row.bio ?? null,
    verificationStatus: row.verification_status,
    createdAt: row.created_at ?? new Date(0).toISOString(),
    showCourse: row.show_course ?? true,
    showYear: row.show_year ?? true,
  };
}

export interface CollegeOption {
  id: string;
  name: string;
  email_domains: string[];
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  collegeId: string;
  /** Which version of the terms they agreed to. Kept with the account. */
  termsVersion: string;
}

export interface SignUpResult {
  email: string;
  needsEmailConfirmation: boolean;
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

const DEV_FIXTURE_DOMAIN = 'students.zoomies.test';

/** Client-side hint only; the database remains the authority on allowed domains. */
export function looksLikeLaunchCollegeEmail(email: string, dev = __DEV__): boolean {
  const domain = emailDomain(email);
  if (domain === APP.college.domain) return true;
  return dev && domain === DEV_FIXTURE_DOMAIN;
}

function emailDomain(email: string): string {
  return email.trim().toLowerCase().split('@')[1] ?? '';
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function markConfirmationSent(email: string): void {
  lastResendAt.set(normalizeEmail(email), Date.now());
}

/**
 * Seconds left before another confirmation email may be requested.
 * Backed by a module-level map so the cooldown is shared by the sign-up,
 * login and pending-verification screens.
 */
export function getResendCooldownSeconds(email: string): number {
  const last = lastResendAt.get(normalizeEmail(email));

  if (!last) {
    return 0;
  }

  return Math.max(0, Math.ceil((last + RESEND_COOLDOWN_MS - Date.now()) / 1000));
}

/** Ask Supabase to send another confirmation email. Enforces the 60s cooldown. */
export async function resendConfirmationEmail(email: string): Promise<void> {
  const normalized = normalizeEmail(email);
  const remaining = getResendCooldownSeconds(normalized);

  if (remaining > 0) {
    throw new Error(`Wait ${remaining} seconds before asking for another email.`);
  }

  const client = requireSupabaseClient();

  // Record the attempt before the request so rapid taps cannot hammer SMTP.
  markConfirmationSent(normalized);

  const { error } = await client.auth.resend({ type: 'signup', email: normalized });

  if (error) {
    throw error;
  }
}

/** Read the signed-in student's profile row (RLS allows a user to read their own). */
export async function fetchMyProfile(userId: string): Promise<StudentProfile | null> {
  const client = requireSupabaseClient();

  const { data, error } = await client
    .from('student_cards')
    .select(
      'id, full_name, email, college_id, profile_image, course, year, bio, verification_status, created_at, show_course, show_year',
    )
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapProfileRow(data as ProfileRow) : null;
}

/** True when Supabase rejected a password login because the email is not confirmed. */
export function isEmailNotConfirmedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.toLowerCase().includes('email not confirmed');
}

/**
 * Resolve the college from the email domain before sign-up. The colleges table
 * is publicly readable for active rows so this works before authentication.
 */
export async function resolveCollegeForEmail(email: string): Promise<CollegeOption> {
  const client = requireSupabaseClient();
  const domain = emailDomain(email);

  if (domain === DEV_FIXTURE_DOMAIN && !__DEV__) {
    throw new Error(`Use your ${APP.college.short} email (@${APP.college.domain}) to sign up.`);
  }

  const { data, error } = await client
    .from('colleges')
    .select('id, name, email_domains')
    .eq('status', 'ACTIVE');

  if (error) {
    throw error;
  }

  const colleges = (data ?? []) as CollegeOption[];
  const match = colleges.find((college) =>
    college.email_domains.some((allowed) => allowed.toLowerCase() === domain),
  );

  if (!match) {
    throw new Error(`Use your ${APP.college.short} email (@${APP.college.domain}) to sign up.`);
  }

  return match;
}

export async function signUpStudent(input: SignUpInput): Promise<SignUpResult> {
  const client = requireSupabaseClient();

  const { data, error } = await client.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        college_id: input.collegeId,
        terms_version: input.termsVersion,
        terms_accepted_at: new Date().toISOString(),
      },
    },
  });

  if (error) {
    throw error;
  }

  if (!data.session) {
    // Starts the resend cooldown as soon as the first email goes out.
    markConfirmationSent(input.email);
  }

  return {
    email: input.email.trim().toLowerCase(),
    needsEmailConfirmation: !data.session,
  };
}

export async function signInStudent(email: string, password: string): Promise<Session> {
  const client = requireSupabaseClient();

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw error;
  }

  if (!data.session) {
    throw new Error('Log in didn’t finish. Try again.');
  }

  return data.session;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
    redirectTo: Linking.createURL('/reset-password'),
  });

  if (error) {
    throw error;
  }
}

/**
 * The reset email opens the app with short-lived tokens in the address. They have to be turned into
 * a session before a new password can be saved. False when the link is missing, used or expired.
 */
export async function openResetLink(url: string | null): Promise<boolean> {
  if (!url) return false;
  const [address = '', hash = ''] = url.split('#');
  const params = new URLSearchParams(hash || address.split('?')[1]);
  const client = requireSupabaseClient();
  const code = params.get('code');
  if (code) return !(await client.auth.exchangeCodeForSession(code)).error;
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) return false;
  return !(await client.auth.setSession({ access_token, refresh_token })).error;
}

export async function updatePassword(password: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.auth.updateUser({ password });

  if (error) {
    throw error;
  }
}

export async function signOutStudent(): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.auth.signOut();

  if (error) {
    throw error;
  }
}

/** Turn Supabase/network failures into copy a student can act on. */
export function authErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (
    lower.includes('could not find the table') ||
    lower.includes('schema cache') ||
    lower.includes('pgrst205')
  ) {
    return 'Zoomies isn’t ready on the server yet. Try again later.';
  }

  if (lower.includes('not configured')) {
    return 'This build isn’t connected to a server, so only the sample rides work.';
  }

  if (lower.includes('auth session missing')) {
    return 'That link has expired. Ask for a new one.';
  }

  if (lower.includes('invalid login credentials')) {
    return 'That email and password don’t match.';
  }

  if (lower.includes('email not confirmed')) {
    return 'Confirm your college email first. The link is in your inbox.';
  }

  if (lower.includes('already confirmed')) {
    return 'That email is already confirmed. You can log in.';
  }

  if (lower.includes('user already registered') || lower.includes('already registered')) {
    return 'You already have an account with this email. Log in instead.';
  }

  if (lower.includes('user not found')) {
    return 'There is no account with that email yet.';
  }

  if (lower.includes('password should be at least')) {
    return 'Use at least 8 characters.';
  }

  if (
    lower.includes('rate limit') ||
    lower.includes('too many') ||
    lower.includes('only request this after')
  ) {
    return 'Too many tries. Wait a minute and try again.';
  }

  if (
    lower.includes('error sending confirmation email') ||
    lower.includes('error sending email') ||
    lower.includes('smtp')
  ) {
    return 'The email didn’t go out. Wait a minute and try again.';
  }

  if (lower.includes('database error saving new user')) {
    return 'Your profile couldn’t be created. Try again in a minute.';
  }

  if (lower.includes('signups not allowed') || lower.includes('signup is disabled')) {
    return 'New sign-ups are paused right now. Try again later.';
  }

  if (lower.includes('failed to fetch') || lower.includes('network request failed')) {
    return 'No connection. Check your internet and try again.';
  }

  return message;
}
