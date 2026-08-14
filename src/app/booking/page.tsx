'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { trpc } from '@/utils/trpc';
import { ClassList } from '@/components/ClassList';

function BookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialClassId = searchParams.get('classId');

  const { data: session } = useSession();
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [newStudentName, setNewStudentName] = useState<string>('');
  const [newStudentAge, setNewStudentAge] = useState<string>('');
  const [isAddingStudent, setIsAddingStudent] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Queries
  const utils = trpc.useUtils();
  const { data: selectedClassData } = trpc.class.getById.useQuery(
    { classId: selectedClassId! },
    { enabled: !!selectedClassId }
  );

  const { data: students, refetch: refetchStudents } = trpc.student.list.useQuery(undefined, {
    enabled: !!session?.user,
  });

  const { data: myBookings, refetch: refetchBookings } = trpc.booking.myBookings.useQuery(undefined, {
    enabled: !!session?.user,
  });

  // Mutations
  const createStudentMutation = trpc.student.create.useMutation({
    onSuccess: (newStudent) => {
      refetchStudents();
      setSelectedStudentId(newStudent.id);
      setIsAddingStudent(false);
      setNewStudentName('');
      setNewStudentAge('');
    },
    onError: (err) => {
      setStatusMessage({ type: 'error', text: err.message });
    },
  });

  const createBookingMutation = trpc.booking.create.useMutation();

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    createStudentMutation.mutate({
      name: newStudentName.trim(),
      age: newStudentAge ? parseInt(newStudentAge, 10) : undefined,
    });
  };

  const handleBookingAndPayment = async () => {
    if (!selectedClassId || !selectedStudentId) return;
    setStatusMessage(null);

    try {
      // Step 1: Initiate booking with PENDING_PAYMENT
      const booking = await createBookingMutation.mutateAsync({
        trialClassId: selectedClassId,
        studentId: selectedStudentId,
      });

      // Step 2: Route directly to dedicated payment simulation page
      router.push(`/payment/${booking.id}`);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to initiate booking.',
      });
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem' }}>
      {/* Header Breadcrumb & Title */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          <Link href="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Trial Classes</span>
        </div>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
          Available Trial Classes
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
          Explore open slots and real-time availability counters. All trial sessions are strictly capped at 4 students.
        </p>
      </div>

      {/* Main Grid: Class Catalog + Booking Drawer */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedClassId && session?.user ? '1fr 380px' : '1fr', gap: '2rem', alignItems: 'start' }}>
        {/* Left Side: Class Catalog with Live Availability */}
        <div>
          <ClassList
            selectedClassId={selectedClassId}
            onSelectClass={(id) => {
              setSelectedClassId(id);
              setStatusMessage(null);
            }}
            actionButtonLabel="Select to Book"
            showBookLink={false}
          />
        </div>

        {/* Right Side: Booking Panel for Logged-In Parents */}
        {selectedClassId && session?.user && (
          <div className="card" style={{ position: 'sticky', top: '90px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <div>
                <span className="badge badge-parent" style={{ marginBottom: '0.4rem' }}>RESERVATION DESK</span>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  {selectedClassData?.title || 'Selected Class'}
                </h2>
              </div>
              <button
                onClick={() => setSelectedClassId(null)}
                className="btn btn-outline btn-sm"
                title="Deselect class"
              >
                ✕
              </button>
            </div>

            {/* Status Alert */}
            {statusMessage && (
              <div className={`alert ${statusMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                <span>{statusMessage.type === 'success' ? '✅' : '⚠️'}</span>
                <span style={{ fontSize: '0.85rem' }}>{statusMessage.text}</span>
              </div>
            )}

            {/* Selected Class Summary & Seat Count */}
            {selectedClassData && (
              <div className="availability-box" style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Live Capacity Status
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                    {selectedClassData.remainingSeats} Seats Remaining
                  </span>
                  <span className={`badge ${selectedClassData.isFull ? 'badge-danger' : selectedClassData.remainingSeats === 1 ? 'badge-warning' : 'badge-success'}`}>
                    {selectedClassData.confirmedCount} / {selectedClassData.maxCapacity} Booked
                  </span>
                </div>
              </div>
            )}

            {/* Step 1: Select Student */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label className="form-label">1. Select Child / Student</label>
                <button
                  type="button"
                  onClick={() => setIsAddingStudent(!isAddingStudent)}
                  style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
                >
                  {isAddingStudent ? 'Select Existing' : '+ Add New Child'}
                </button>
              </div>

              {isAddingStudent ? (
                <form onSubmit={handleCreateStudent} style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                    <input
                      type="text"
                      placeholder="Child Name (e.g. Leo)"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                    <input
                      type="number"
                      placeholder="Age (e.g. 7)"
                      value={newStudentAge}
                      onChange={(e) => setNewStudentAge(e.target.value)}
                      className="form-input"
                      min={3}
                      max={18}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={createStudentMutation.isPending}
                    className="btn btn-primary btn-sm btn-block"
                  >
                    {createStudentMutation.isPending ? 'Saving...' : 'Save & Select Child'}
                  </button>
                </form>
              ) : (
                <div>
                  {students && students.length > 0 ? (
                    <select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="form-select"
                    >
                      <option value="">-- Choose child --</option>
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} {st.age ? `(${st.age} yrs)` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', padding: '0.5rem 0' }}>
                      No registered children found. Click "+ Add New Child" above.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Payment Simulation Summary */}
            <div style={{ marginBottom: '1.25rem', background: 'var(--bg-input)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Trial Fee:</span>
                <strong style={{ color: '#6ee7b7' }}>$25.00 SGD</strong>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Includes 1 seat reservation and lab materials. You will be redirected to the Payment Simulator.
              </div>
            </div>

            {/* Step 3: Checkout Action */}
            <button
              onClick={handleBookingAndPayment}
              disabled={
                !selectedStudentId ||
                selectedClassData?.isFull ||
                createBookingMutation.isPending
              }
              className="btn btn-primary btn-block"
            >
              {createBookingMutation.isPending ? (
                <span>Creating Reservation...</span>
              ) : selectedClassData?.isFull ? (
                <span>Class Full</span>
              ) : (
                <span>Proceed to Payment Simulation ($25) →</span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Parent Bookings Overview */}
      {session?.user && myBookings && myBookings.length > 0 && (
        <div className="card" style={{ marginTop: '3rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>📋</span>
            <span>Your Trial Bookings</span>
          </h2>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Student</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Trial Class</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Payment</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Date</th>
                  <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600 }}>{b.student?.name || 'Student'}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{b.trialClass ? `${b.trialClass.title} (${b.trialClass.subject})` : b.trialClassId}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className={`badge ${b.status === 'CONFIRMED' ? 'badge-success' : b.status === 'PENDING_PAYMENT' ? 'badge-warning' : 'badge-danger'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      {b.paymentAttempt ? (
                        <span style={{ color: b.paymentAttempt.status === 'SUCCESS' ? '#6ee7b7' : '#fca5a5' }}>
                          ${b.paymentAttempt.amount} • {b.paymentAttempt.status}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Unpaid</span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      {new Date(b.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                      {b.status === 'CONFIRMED' ? (
                        <Link href={`/payment/${b.id}`} className="btn btn-outline btn-sm" style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}>
                          🧾 Receipt
                        </Link>
                      ) : (
                        <Link href={`/payment/${b.id}`} className="btn btn-primary btn-sm" style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}>
                          💳 {b.status === 'PAYMENT_FAILED' ? 'Retry Pay' : 'Pay Now'}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading booking catalog...</div>}>
      <BookingContent />
    </Suspense>
  );
}
