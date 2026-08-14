'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { trpc } from '@/lib/trpc';

function AdminRosterContent() {
  const { data: session, status: authStatus } = useSession();
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  // Queries
  const { data: classes, isLoading: classesLoading, refetch: refetchClasses } =
    trpc.class.list.useQuery(undefined, {
      enabled: !!session?.user && session.user.role === 'ADMIN',
    });

  // Auto-select first class once loaded if none selected
  const activeClassId = selectedClassId || (classes && classes.length > 0 ? classes[0].id : null);

  const {
    data: rosterData,
    isLoading: rosterLoading,
    refetch: refetchRoster,
  } = trpc.class.roster.useQuery(
    { classId: activeClassId! },
    { enabled: !!activeClassId && session?.user?.role === 'ADMIN' }
  );

  const handleRefresh = () => {
    refetchClasses();
    if (activeClassId) refetchRoster();
  };

  // Auth Guard
  if (authStatus === 'loading') {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
          Authenticating administrator session...
        </h2>
      </div>
    );
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: '600px', textAlign: 'center' }}>
        <div className="card">
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', color: '#fca5a5' }}>
            Administrator Access Required
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            The class attendance roster is restricted to staff and teacher accounts. Please log in with an administrator account (`admin@ottodot.com`).
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Link href="/login" className="btn btn-primary">
              Log In as Admin
            </Link>
            <Link href="/" className="btn btn-secondary">
              ← Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Summary Metrics
  const totalClasses = classes?.length || 0;
  const totalConfirmed = classes?.reduce((acc, c) => acc + c.confirmedCount, 0) || 0;
  const totalCapacity = classes?.reduce((acc, c) => acc + c.maxCapacity, 0) || 0;

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem' }}>
      {/* Header Breadcrumb & Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            <Link href="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
            <span>/</span>
            <span style={{ color: '#f59e0b', fontWeight: 600 }}>Admin</span>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Class Rosters</span>
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span>👑</span>
            <span>Class Attendance Roster</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.25rem' }}>
            Real-time audit view of confirmed attendees per trial class. Unconfirmed or failed payments are isolated from capacity rosters.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <span>🔄</span>
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.3rem' }}>
            Total Trial Classes
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{totalClasses}</div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.3rem' }}>
            Confirmed Students
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#6ee7b7' }}>
            {totalConfirmed} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>/ {totalCapacity} Max Cap</span>
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.3rem' }}>
            Open Class Capacity
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#93c5fd' }}>
            {totalCapacity - totalConfirmed} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>Seats Open</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Class Selector + Detailed Roster */}
      {classesLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Loading classes and rosters...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '1.75rem', alignItems: 'start' }}>
          {/* Left Column: Class List Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
              Select Trial Class ({classes?.length || 0})
            </div>

            {classes?.map((c) => {
              const isSelected = c.id === activeClassId;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedClassId(c.id)}
                  className="card"
                  style={{
                    padding: '1rem 1.25rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    border: isSelected
                      ? '2px solid #818cf8'
                      : '1px solid var(--border-color)',
                    background: isSelected
                      ? 'rgba(99, 102, 241, 0.12)'
                      : 'var(--bg-surface)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span className="badge badge-parent" style={{ fontSize: '0.7rem' }}>
                      {c.subject}
                    </span>
                    <span
                      className={`badge ${
                        c.isFull
                          ? 'badge-danger'
                          : c.confirmedCount > 0
                          ? 'badge-warning'
                          : 'badge-success'
                      }`}
                      style={{ fontSize: '0.75rem' }}
                    >
                      {c.confirmedCount} / {c.maxCapacity} Booked
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.3rem', color: isSelected ? '#fff' : 'var(--text-primary)' }}>
                    {c.title}
                  </h3>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(c.startTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} • {new Date(c.startTime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Active Class Roster Detail */}
          <div className="card" style={{ minHeight: '400px' }}>
            {rosterLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                Loading roster for selected class...
              </div>
            ) : rosterData ? (
              <div>
                {/* Roster Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                      <span className="badge badge-parent">{rosterData.class.subject}</span>
                      <span className={`badge ${rosterData.class.isFull ? 'badge-danger' : rosterData.class.remainingSeats === 1 ? 'badge-warning' : 'badge-success'}`}>
                        {rosterData.class.confirmedCount} / {rosterData.class.maxCapacity} Confirmed
                      </span>
                    </div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                      {rosterData.class.title}
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Schedule: {new Date(rosterData.class.startTime).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} – {new Date(rosterData.class.endTime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Available Seats
                    </div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: rosterData.class.remainingSeats > 0 ? '#6ee7b7' : '#ef4444' }}>
                      {rosterData.class.remainingSeats}
                    </div>
                  </div>
                </div>

                {/* Attendees Table or Empty State */}
                {rosterData.roster.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                          <th style={{ padding: '0.75rem 0.5rem' }}>#</th>
                          <th style={{ padding: '0.75rem 0.5rem' }}>Student / Child</th>
                          <th style={{ padding: '0.75rem 0.5rem' }}>Age</th>
                          <th style={{ padding: '0.75rem 0.5rem' }}>Parent / Guardian</th>
                          <th style={{ padding: '0.75rem 0.5rem' }}>Contact Email</th>
                          <th style={{ padding: '0.75rem 0.5rem' }}>Confirmed At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rosterData.roster.map((student, idx) => (
                          <tr
                            key={student.bookingId}
                            style={{
                              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                              background: idx % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                            }}
                          >
                            <td style={{ padding: '0.85rem 0.5rem', color: 'var(--text-muted)' }}>{idx + 1}</td>
                            <td style={{ padding: '0.85rem 0.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              👶 {student.studentName}
                            </td>
                            <td style={{ padding: '0.85rem 0.5rem', color: 'var(--text-secondary)' }}>
                              {student.studentAge ? `${student.studentAge} yrs` : '—'}
                            </td>
                            <td style={{ padding: '0.85rem 0.5rem', color: 'var(--text-primary)' }}>
                              {student.parentName}
                            </td>
                            <td style={{ padding: '0.85rem 0.5rem', color: '#818cf8', fontSize: '0.85rem' }}>
                              {student.parentEmail}
                            </td>
                            <td style={{ padding: '0.85rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                              {new Date(student.confirmedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '3rem 1.5rem',
                      background: 'var(--bg-input)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--border-color)',
                    }}
                  >
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>📋</div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                      No Confirmed Attendees Yet (0 / {rosterData.class.maxCapacity})
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '450px', margin: '0 auto' }}>
                      All {rosterData.class.maxCapacity} seats are currently open. Note that any pending or failed payment attempts (such as card declined simulations) are isolated and do not appear on confirmed teacher rosters.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                Select a class on the left to view its roster.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminRosterPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading Admin Roster Dashboard...
        </div>
      }
    >
      <AdminRosterContent />
    </Suspense>
  );
}
