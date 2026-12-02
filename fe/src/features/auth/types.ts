export type User = { id: string; email: string };

export type Session = { user: User; accessToken: string };

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export type Credentials = { email: string; password: string };

export type CredentialsMode = 'login' | 'register';

export type CredentialErrors = Partial<Record<keyof Credentials, string>>;
