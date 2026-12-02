import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { getAccessToken } from '@/lib/access-token';
import { DEMO_USER, errorBody, sessionBody, signedInHandlers, signedOutHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

describe('auth flow', () => {
  it('restores a session from the refresh cookie and keeps the token in memory', async () => {
    server.use(...signedInHandlers);
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboards' })).toBeInTheDocument();
    expect(screen.getByText(DEMO_USER.email)).toBeInTheDocument();
    expect(getAccessToken()).toBe('token-1');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('sends a guest to sign in and returns to the page they wanted', async () => {
    server.use(...signedOutHandlers);
    server.use(http.post('/api/auth/login', () => HttpResponse.json(sessionBody())));
    const router = renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'demo@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'demo-password-123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboards' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows the server message for wrong credentials in an alert', async () => {
    server.use(...signedOutHandlers);
    server.use(http.post('/api/auth/login', () => HttpResponse.json(errorBody('UNAUTHENTICATED', 'Wrong email or password.'), { status: 401 })));
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'demo@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.');
    expect(getAccessToken()).toBeNull();
  });

  it('blocks an empty submit, names the problems, and focuses the first one', async () => {
    server.use(...signedOutHandlers);
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Enter your email address.');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    await waitFor(() => expect(email).toHaveFocus());
  });

  it('registers, then signs the new user in', async () => {
    server.use(...signedOutHandlers);
    server.use(
      http.post('/api/auth/register', () => HttpResponse.json({ user: DEMO_USER }, { status: 201 })),
      http.post('/api/auth/login', () => HttpResponse.json(sessionBody())),
    );
    renderApp('/register');
    await userEvent.type(await screen.findByLabelText('Email'), 'demo@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'demo-password-123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboards' })).toBeInTheDocument();
  });

  it('shows a taken email under the field', async () => {
    server.use(...signedOutHandlers);
    server.use(http.post('/api/auth/register', () => HttpResponse.json(errorBody('CONFLICT', 'That email is already registered.'), { status: 409 })));
    renderApp('/register');
    await userEvent.type(await screen.findByLabelText('Email'), 'demo@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'demo-password-123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That email is already registered.');
  });

  it('signs out and returns to sign in', async () => {
    server.use(...signedInHandlers);
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it('keeps a signed in user away from the sign in page', async () => {
    server.use(...signedInHandlers);
    const router = renderApp('/login');
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboards' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows a not found page for unknown addresses', async () => {
    server.use(...signedOutHandlers);
    renderApp('/nowhere');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
