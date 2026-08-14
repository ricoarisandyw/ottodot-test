'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('registered') === 'true') {
      setSuccessMsg('Account registered successfully! You can now log in.');
    }
  }, [searchParams]);

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/');
    }
  }, [status, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await signIn('credentials', {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError('Invalid email or password. Please check your credentials.');
      } else if (res?.ok) {
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (quickEmail: string) => {
    setEmail(quickEmail);
    setPassword('password123');
    setError(null);
    setIsLoading(true);

    try {
      const res = await signIn('credentials', {
        email: quickEmail,
        password: 'password123',
        redirect: false,
      });

      if (res?.error) {
        setError(res.error);
      } else if (res?.ok) {
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      setError('Quick login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to your Ottodot account</p>
        </div>

        {successMsg && (
          <div className="alert alert-success">
            <span>✅</span>
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="e.g. parent1@ottodot.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            style={{ marginTop: '0.5rem' }}
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Don&apos;t have an account?{' '}
          <Link href="/signup" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Sign up here
          </Link>
        </p>

        {/* ⚡ Quick Demo Switcher Section */}
        <div className="quick-switcher">
          <div className="quick-switcher-title">
            <span>⚡</span>
            <span>1-Click Test Account Login</span>
          </div>
          <div className="quick-buttons-grid">
            <button
              type="button"
              className="quick-btn"
              onClick={() => handleQuickLogin('admin@ottodot.com')}
              disabled={isLoading}
            >
              <div>
                <strong>👑 Admin Account</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>admin@ottodot.com</div>
              </div>
              <span className="badge badge-admin">ADMIN</span>
            </button>

            <button
              type="button"
              className="quick-btn"
              onClick={() => handleQuickLogin('parent1@ottodot.com')}
              disabled={isLoading}
            >
              <div>
                <strong>👨‍👧 Sarah Tan (Parent 1)</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>parent1@ottodot.com • Child: Leo</div>
              </div>
              <span className="badge badge-parent">PARENT</span>
            </button>

            <button
              type="button"
              className="quick-btn"
              onClick={() => handleQuickLogin('parent2@ottodot.com')}
              disabled={isLoading}
            >
              <div>
                <strong>👨‍👦 David Lim (Parent 2)</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>parent2@ottodot.com • Child: Maya</div>
              </div>
              <span className="badge badge-parent">PARENT</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="auth-wrapper"><div className="auth-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading login...</div></div>}>
      <LoginForm />
    </Suspense>
  );
}
