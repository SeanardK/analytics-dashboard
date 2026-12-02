import { useRef, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import type { CredentialErrors, Credentials, CredentialsMode } from '@/features/auth/types';
import { PASSWORD_MAX, PASSWORD_MIN, validateCredentials } from '@/features/auth/utils/validate-credentials';
import { ApiError } from '@/lib/api-error';

export type CredentialsFormProps = {
  mode: CredentialsMode;
  submitLabel: string;
  onSubmit: (values: Credentials) => Promise<void>;
};

function fieldErrorsFrom(error: ApiError): CredentialErrors {
  const errors: CredentialErrors = {};
  for (const detail of error.details) {
    if (detail.path === 'email') errors.email ??= detail.message;
    if (detail.path === 'password') errors.password ??= detail.message;
  }
  return errors;
}

export function CredentialsForm({ mode, submitLabel, onSubmit }: CredentialsFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Credentials>({ email: '', password: '' });
  const [errors, setErrors] = useState<CredentialErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function focusFirstInvalid() {
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found = validateCredentials(values, mode);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      focusFirstInvalid();
      return;
    }
    setPending(true);
    try {
      await onSubmit({ email: values.email.trim(), password: values.password });
    } catch (error) {
      if (error instanceof ApiError) {
        const fromServer = fieldErrorsFrom(error);
        setErrors(fromServer);
        setFormError(Object.keys(fromServer).length > 0 ? null : error.message);
        if (Object.keys(fromServer).length > 0) focusFirstInvalid();
      } else {
        setFormError('Something went wrong. Try again.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <TextField
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={values.email}
        error={errors.email}
        onChange={(event) => setValues({ ...values, email: event.target.value })}
      />
      <TextField
        label="Password"
        type="password"
        name="password"
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        hint={mode === 'register' ? `${PASSWORD_MIN} to ${PASSWORD_MAX} characters.` : undefined}
        value={values.password}
        error={errors.password}
        onChange={(event) => setValues({ ...values, password: event.target.value })}
      />
      <Button type="submit" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
