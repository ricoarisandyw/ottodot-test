'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';

export function Navbar() {
  const { data: session, status } = useSession();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <Link href="/" className="brand-link">
            <span style={{ fontSize: '1.4rem' }}>🌟</span>
            <span>Ottodot Booking</span>
            <span className="brand-badge">Trial Engine</span>
          </Link>

          <nav style={{ display: 'flex', gap: '0.75rem', marginLeft: '0.5rem' }}>
            <Link href="/booking" className="btn btn-outline btn-sm">
              📅 Browse Classes
            </Link>
            {session?.user && (
              <>
                <Link href="/payment" className="btn btn-outline btn-sm">
                  💳 Payment Simulator
                </Link>
                {session.user.role === 'ADMIN' && (
                  <Link href="/admin/roster" className="btn btn-outline btn-sm" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
                    👑 Admin Roster
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        <div className="nav-links">
          {status === 'loading' ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loading...</span>
          ) : session?.user ? (
            <div className="nav-user">
              <div className="user-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="user-name">{session.user.name}</span>
                  <span className={`badge ${session.user.role === 'ADMIN' ? 'badge-admin' : 'badge-parent'}`}>
                    {session.user.role === 'ADMIN' ? '👑 ADMIN' : '👨‍👧 PARENT'}
                  </span>
                </div>
                <span className="user-email">{session.user.email}</span>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="btn btn-secondary btn-sm"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link href="/login" className="btn btn-secondary btn-sm">
                Log In
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
