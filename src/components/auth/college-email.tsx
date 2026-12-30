import { Field, Text } from '@/components/ui';
import { APP } from '@/constants/config';
import { isValidEmail, looksLikeLaunchCollegeEmail } from '@/lib/auth';

/** "1ds24cs001" is enough. The college part is filled in unless a full address was typed. */
export function fullEmail(typed: string): string {
  const value = typed.trim().toLowerCase();
  return !value || value.includes('@') ? value : `${value}@${APP.college.domain}`;
}

export function emailProblem(typed: string): string | undefined {
  const email = fullEmail(typed);
  if (!email) return 'Enter your college email';
  if (!isValidEmail(email)) return 'That doesn’t look like an email address';
  if (!looksLikeLaunchCollegeEmail(email)) return `Use your @${APP.college.domain} address`;
  return undefined;
}

export function CollegeEmailField({
  value,
  onChange,
  error,
  hint,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
}) {
  return (
    <Field
      label="College email"
      value={value}
      onChangeText={onChange}
      placeholder="Your USN or name"
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="emailAddress"
      icon="mail-outline"
      error={error}
      hint={hint}
      right={
        value.includes('@') ? null : (
          <Text variant="small" color="muted">
            @{APP.college.domain}
          </Text>
        )
      }
    />
  );
}
