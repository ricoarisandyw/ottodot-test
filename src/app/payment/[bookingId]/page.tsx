'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { trpc } from '@/utils/trpc';

function PaymentPageContent() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const bookingId = params?.bookingId as string;

  const [isProcessing, setIsProcessing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Queries & Mutations
  const utils = trpc.useUtils();
  const { data: booking, isLoading, error: bookingError, refetch } =
    trpc.booking.getStatus.useQuery(
      { bookingId },
      { enabled: !!bookingId && !!session?.user }
    );

  const confirmPaymentMutation = trpc.booking.confirmPayment.useMutation();
  const cancelBookingMutation = trpc.booking.cancel.useMutation();

  // If already confirmed in database
  useEffect(() => {
    if (booking?.status === 'CONFIRMED') {
      setIsSuccess(true);
    }
  }, [booking]);

  const handlePay = async () => {
    if (!bookingId || isProcessing || isCancelling) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const res = await confirmPaymentMutation.mutateAsync({
        bookingId,
      });

      if (res.success) {
        setIsSuccess(true);
        utils.booking.myBookings.invalidate();
        utils.class.list.invalidate();
        refetch();
      } else {
        setErrorMessage(res.message || 'Payment could not be completed.');
        refetch();
      }
    } catch (err: any) {
      setErrorMessage(
        err.message || 'Failed to complete payment. Class may have reached capacity.'
      );
      refetch();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!bookingId || isProcessing || isCancelling) return;
    setIsCancelling(true);
    setErrorMessage(null);

    try {
      await cancelBookingMutation.mutateAsync({
        bookingId,
      });
      utils.booking.myBookings.invalidate();
      utils.class.list.invalidate();
      await refetch();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to cancel payment reservation.');
    } finally {
      setIsCancelling(false);
    }
  };

  if (authStatus === 'loading' || isLoading) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
          Loading payment details...
        </h2>
      </div>
    );
  }

  if (bookingError || !booking) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: '550px', textAlign: 'center' }}>
        <div className="card">
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>⚠️</div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem', color: '#fca5a5' }}>
            Booking Not Found
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {bookingError?.message || "We couldn't find this reservation record."}
          </p>
          <Link href="/booking" className="btn btn-primary">
            ← Back to Trial Classes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '3rem 1.5rem', maxWidth: '620px' }}>
      {/* Breadcrumb */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
          <Link href="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
          <span>/</span>
          <Link href="/booking" style={{ color: 'var(--text-secondary)' }}>Trial Classes</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Payment</span>
        </div>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          {isSuccess
            ? 'Payment Confirmed'
            : booking?.status === 'CANCELLED'
            ? 'Reservation Cancelled'
            : 'Confirm & Pay'}
        </h1>
      </div>

      {/* Main Card */}
      <div className="card">
        {/* CANCELLED STATE */}
        {booking?.status === 'CANCELLED' ? (
          <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '2px solid #ef4444',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                margin: '0 auto 1rem',
                color: '#ef4444',
              }}
            >
              ✕
            </div>

            <span className="badge badge-warning" style={{ marginBottom: '0.5rem' }}>
              RESERVATION CANCELLED
            </span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.3rem' }}>
              Payment Cancelled
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              This payment session was cancelled. You can choose another class or re-book anytime.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link href="/booking" className="btn btn-primary btn-block">
                ← Back to Trial Classes
              </Link>
            </div>
          </div>
        ) : isSuccess ? (
          /* SUCCESS STATE */
          <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '2px solid #10b981',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.8rem',
                margin: '0 auto 1rem',
                color: '#10b981',
              }}
            >
              ✓
            </div>

            <span className="badge badge-success" style={{ marginBottom: '0.5rem' }}>
              SEAT CONFIRMED
            </span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.3rem' }}>
              Payment Successful!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Your trial class reservation is confirmed and locked on the class roster.
            </p>

            {/* Receipt Summary */}
            <div
              style={{
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                textAlign: 'left',
                marginBottom: '1.5rem',
                fontSize: '0.9rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Student</span>
                <strong>{booking.student?.name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Class</span>
                <strong>{booking.trialClass?.title}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Subject</span>
                <span>{booking.trialClass?.subject}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.6rem', borderTop: '1px solid var(--border-color)', fontWeight: 700 }}>
                <span>Amount Paid</span>
                <span style={{ color: '#6ee7b7' }}>$25.00 SGD</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link href="/booking" className="btn btn-primary btn-block">
                📋 View My Bookings
              </Link>
            </div>
          </div>
        ) : (
          /* PAYMENT FORM STATE */
          <div>
            {/* Error / Capacity conflict alert */}
            {errorMessage && (
              <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
                <span>⚠️</span>
                <span style={{ fontSize: '0.85rem' }}>{errorMessage}</span>
              </div>
            )}

            {/* Reservation Summary */}
            <div
              style={{
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                border: '1px solid var(--border-color)',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                Reservation Summary
              </div>
              
              <div style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.2rem' }}>
                {booking.trialClass?.title || 'Trial Class'}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Subject: {booking.trialClass?.subject}
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Enrolled Child:</span>
                  <strong>{booking.student?.name} {booking.student?.age ? `(${booking.student.age} yrs)` : ''}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Schedule:</span>
                  <span>
                    {booking.trialClass?.startTime ? new Date(booking.trialClass.startTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Upcoming'}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Due */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.5rem', padding: '0 0.25rem' }}>
              <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>Total Amount:</span>
              <div>
                <strong style={{ fontSize: '1.6rem', color: '#6ee7b7' }}>$25.00</strong>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginLeft: '0.3rem' }}>SGD</span>
              </div>
            </div>

            {/* Action Buttons: Pay and Cancel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handlePay}
                disabled={isProcessing || isCancelling}
                className="btn btn-primary btn-block"
                style={{ height: '50px', fontSize: '1.05rem', fontWeight: 700 }}
              >
                {isProcessing ? 'Processing Payment...' : '💳 PAY $25.00 SGD'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={isProcessing || isCancelling}
                className="btn btn-outline btn-block"
                style={{ height: '44px', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}
              >
                {isCancelling ? 'Cancelling Payment...' : '✕ Cancel Payment'}
              </button>
            </div>

            <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              🔒 Instant atomic seat confirmation (capped at 4 students per class)
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentSimulationPage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
      <PaymentPageContent />
    </Suspense>
  );
}
