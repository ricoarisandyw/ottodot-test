'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { trpc } from '@/utils/trpc';

function PaymentIndexContent() {
  const { data: session, status } = useSession();
  const { data: myBookings, isLoading } = trpc.booking.myBookings.useQuery(undefined, {
    enabled: !!session?.user,
  });

  return (
    <div className="container" style={{ padding: '3rem 1.5rem', maxWidth: '900px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8', padding: '0.35rem 0.85rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
          <span>💳 CHECKOUT & CONFIRMATION</span>
        </div>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Payment Portal
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '600px', margin: '0 auto' }}>
          Select a pending trial class booking to complete payment and secure your child's seat.
        </p>
      </div>

      {status === 'loading' || isLoading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Loading your reservations...
        </div>
      ) : !session?.user ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔐</div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' }}>Sign In Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Please log in to view your pending trial class reservations and simulate checkout.
          </p>
          <Link href="/login" className="btn btn-primary">
            Log In to Continue
          </Link>
        </div>
      ) : myBookings && myBookings.length > 0 ? (
        <div className="card">
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>📋</span> Active Reservations for Simulation
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {myBookings.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '1rem 1.25rem',
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <strong style={{ fontSize: '1rem' }}>{b.trialClass?.title || 'Trial Class'}</strong>
                    <span className={`badge ${b.status === 'CONFIRMED' ? 'badge-success' : b.status === 'PENDING_PAYMENT' ? 'badge-warning' : 'badge-danger'}`}>
                      {b.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Student: <strong style={{ color: 'var(--text-primary)' }}>{b.student?.name}</strong> • Subject: {b.trialClass?.subject} • Fee: $25.00 SGD
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Link
                    href={`/payment/${b.id}`}
                    className={`btn ${b.status === 'CONFIRMED' ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                  >
                    {b.status === 'CONFIRMED' ? '🧾 View Receipt' : '💳 Pay Now ($25) →'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🎓</div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Active Bookings Found</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            You haven't reserved any trial sessions yet. Browse available classes to initiate a reservation.
          </p>
          <Link href="/booking" className="btn btn-primary">
            Browse Trial Classes & Book →
          </Link>
        </div>
      )}
    </div>
  );
}

export default function PaymentIndexPage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
      <PaymentIndexContent />
    </Suspense>
  );
}
