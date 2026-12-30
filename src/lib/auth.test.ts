import { authErrorMessage, isValidEmail, looksLikeLaunchCollegeEmail } from '@/lib/auth';

jest.mock('@/lib/supabase', () => ({
  requireSupabaseClient: () => {
    throw new Error('unused in this test');
  },
  getSupabaseClient: () => null,
}));

describe('auth helpers', () => {
  it('checks college email shape', () => {
    expect(isValidEmail('aanya.rao.dev@dsce.edu.in')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(looksLikeLaunchCollegeEmail('aanya.rao.dev@dsce.edu.in')).toBe(true);
    expect(looksLikeLaunchCollegeEmail('aanya.rao.dev@students.zoomies.test', true)).toBe(true);
    expect(looksLikeLaunchCollegeEmail('aanya.rao.dev@students.zoomies.test', false)).toBe(false);
    expect(looksLikeLaunchCollegeEmail('aanya@gmail.com')).toBe(false);
  });

  it('turns credential failures into a short message', () => {
    expect(authErrorMessage(new Error('Invalid login credentials'))).toMatch(/match/i);
    expect(authErrorMessage(new Error('Email not confirmed'))).toMatch(/confirm/i);
    expect(authErrorMessage(new Error('Supabase is not configured. Add X'))).toMatch(
      /sample rides/i,
    );
    expect(authErrorMessage(new Error('Could not find the table public.x'))).toMatch(
      /not ready|isn’t ready/i,
    );
  });
});
