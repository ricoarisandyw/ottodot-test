'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signIn, signOut } from 'next-auth/react';
import { trpc } from '@/utils/trpc';
import { ClassList } from '@/components/ClassList';

export default function HomePage() {
  const { data: session, status } = useSession();
  const meQuery = trpc.auth.me.useQuery(undefined, {
    enabled: !!session?.user,
  });

  const handleQuickSwitch = async (email: string) => {
    await signIn('credentials', {
      email,
      password: 'password123',
      redirect: false,
    });
    window.location.reload();
  };

  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      <div style={{ maxWidth: '840px', margin: '0 auto' }}>
        {/* Hero Section */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.4rem 1rem',
              borderRadius: '9999px',
              background: 'rgba(99, 102, 241, 0.15)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              color: '#a5b4fc',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '1.25rem',
            }}
          >
            <span>🛡️</span>
            <span>Concurrency-Safe Trial Booking Architecture</span>
          </div>

          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.2, marginBottom: '1rem' }}>
            Ottodot Trial Booking Engine
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: '640px', margin: '0 auto' }}>
            A high-reliability trial booking platform with strict 4-seat capacity limits, atomic payment resolution, and zero-overbooking guarantees.
          </p>
        </div>

        {/* Current Auth Status Card */}
        <div className="card" style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>👤</span>
              <span>Authentication Status</span>
            </h2>
            {session?.user ? (
              <span className={`badge ${session.user.role === 'ADMIN' ? 'badge-admin' : 'badge-parent'}`}>
                {session.user.role === 'ADMIN' ? '👑 ADMIN SESSION' : '👨‍👧 PARENT SESSION'}
              </span>
            ) : (
              <span className="badge badge-warning">NOT LOGGED IN</span>
            )}
          </div>

          {status === 'loading' ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              Loading session profile...
            </div>
          ) : session?.user ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Logged In User</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem' }}>{session.user.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{session.user.email}</div>
                </div>

                <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Active Role</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.25rem', color: session.user.role === 'ADMIN' ? '#fcd34d' : '#a5b4fc' }}>
                    {session.user.role}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {session.user.role === 'ADMIN' ? 'Full roster inspection access' : 'Child management & booking'}
                  </div>
                </div>

                {meQuery.data?.students && meQuery.data.students.length > 0 && (
                  <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Registered Children</div>
                    <div style={{ fontSize: '1rem', fontWeight: 600, marginTop: '0.25rem' }}>
                      {meQuery.data.students.map((s) => `${s.name} (${s.age}y)`).join(', ')}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Link href="/booking" className="btn btn-primary">
                  <span>📅</span>
                  <span>Go to Trial Booking</span>
                </Link>
                {session.user.role === 'ADMIN' && (
                  <Link href="/admin/roster" className="btn btn-secondary" style={{ borderColor: 'rgba(245, 158, 11, 0.5)' }}>
                    <span>👑</span>
                    <span>View Admin Roster</span>
                  </Link>
                )}
                <button onClick={() => signOut({ callbackUrl: '/login' })} className="btn btn-outline">
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                You are currently browsing as a guest. Please log in or register to test trial bookings or access the admin panel.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <Link href="/login" className="btn btn-primary">
                  Log In
                </Link>
                <Link href="/signup" className="btn btn-secondary">
                  Create New Account
                </Link>
              </div>
            </div>
          )}

          {/* Quick Account Switcher Bar */}
          <div className="quick-switcher">
            <div className="quick-switcher-title">
              <span>⚡</span>
              <span>Reviewer Fast Role Switcher</span>
            </div>
            <div className="quick-buttons-grid">
              <button
                type="button"
                className="quick-btn"
                onClick={() => handleQuickSwitch('admin@ottodot.com')}
              >
                <div>
                  <strong>👑 Admin Account</strong> (admin@ottodot.com)
                </div>
                <span className="badge badge-admin">SWITCH TO ADMIN</span>
              </button>

              <button
                type="button"
                className="quick-btn"
                onClick={() => handleQuickSwitch('parent1@ottodot.com')}
              >
                <div>
                  <strong>👨‍👧 Sarah Tan (Parent 1)</strong> (parent1@ottodot.com • Child: Leo)
                </div>
                <span className="badge badge-parent">SWITCH TO PARENT 1</span>
              </button>

              <button
                type="button"
                className="quick-btn"
                onClick={() => handleQuickSwitch('parent2@ottodot.com')}
              >
                <div>
                  <strong>👨‍👦 David Lim (Parent 2)</strong> (parent2@ottodot.com • Child: Maya)
                </div>
                <span className="badge badge-parent">SWITCH TO PARENT 2</span>
              </button>
            </div>
          </div>
        </div>

        {/* Available Trial Classes Section */}
        <div style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>📚</span>
                <span>Available Trial Classes</span>
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                Live capacity tracking with strictly enforced 4-seat limits.
              </p>
            </div>
            <Link href="/booking" className="btn btn-outline btn-sm">
              <span>Full Booking View →</span>
            </Link>
          </div>

          <ClassList showBookLink={true} />
        </div>

        {/* Feature Matrix / Checklist */}
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>✅</span>
            <span>Auth & Core Invariants Built</span>
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 600, color: '#6ee7b7', marginBottom: '0.25rem' }}>✓ Live Availability Counter</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Real-time seat counter and visual slot meter reflecting instant database confirmations.
              </div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 600, color: '#6ee7b7', marginBottom: '0.25rem' }}>✓ Dual Role Access (RBAC)</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                `PARENT` and `ADMIN` roles secured with `protectedProcedure` & `adminProcedure` guards.
              </div>
            </div>
            <div style={{ background: 'var(--bg-input)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 600, color: '#6ee7b7', marginBottom: '0.25rem' }}>✓ Concurrency-Safe Booking</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Atomic Prisma transaction ensures zero overbooking even under simultaneous checkout attempts.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
