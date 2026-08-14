'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/utils/trpc';

interface ClassListProps {
  onSelectClass?: (classId: string) => void;
  selectedClassId?: string | null;
  actionButtonLabel?: string;
  showBookLink?: boolean;
}

export function ClassList({
  onSelectClass,
  selectedClassId,
  actionButtonLabel = 'Book This Class',
  showBookLink = true,
}: ClassListProps) {
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fetch class list with polling for real-time seat availability updates
  const { data: classes, isLoading, error, refetch } = trpc.class.list.useQuery(undefined, {
    refetchInterval: 5000,
  });

  // Extract unique subjects for filter tabs
  const subjects = ['ALL', ...Array.from(new Set(classes?.map((c) => c.subject) || []))];

  // Filter classes based on selected subject and search
  const filteredClasses = classes?.filter((c) => {
    const matchesSubject = selectedSubject === 'ALL' || c.subject.toLowerCase() === selectedSubject.toLowerCase();
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  const formatSchedule = (startIso: string, endIso: string) => {
    const start = new Date(startIso);
    const end = new Date(endIso);

    const dateStr = start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    const startTimeStr = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const endTimeStr = end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return {
      dateStr,
      timeStr: `${startTimeStr} - ${endTimeStr}`,
    };
  };

  return (
    <div>
      {/* Header Controls: Filters & Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        {/* Subject Filter Tabs */}
        <div className="filter-tabs" style={{ marginBottom: 0 }}>
          {subjects.map((subj) => (
            <button
              key={subj}
              onClick={() => setSelectedSubject(subj)}
              className={`filter-tab-btn ${selectedSubject === subj ? 'active' : ''}`}
            >
              {subj === 'ALL' ? '🌟 All Subjects' : subj}
            </button>
          ))}
        </div>

        {/* Search & Refresh */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search classes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input"
            style={{ width: '220px', padding: '0.45rem 0.8rem', fontSize: '0.85rem' }}
          />
          <button
            onClick={() => refetch()}
            className="btn btn-secondary btn-sm"
            title="Refresh availability"
          >
            🔄
          </button>
        </div>
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>⏳</div>
          <p>Loading available trial classes & live capacity...</p>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span>⚠️</span>
          <span>Failed to load classes: {error.message}</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredClasses && filteredClasses.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>📚</div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem' }}>No trial classes found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {searchQuery || selectedSubject !== 'ALL'
              ? 'Try resetting the filter or search query.'
              : 'There are currently no scheduled trial classes.'}
          </p>
        </div>
      )}

      {/* Class Cards Grid */}
      <div className="class-grid">
        {filteredClasses?.map((trialClass) => {
          const { dateStr, timeStr } = formatSchedule(trialClass.startTime, trialClass.endTime);
          const isSelected = selectedClassId === trialClass.id;
          const isFull = trialClass.isFull || trialClass.remainingSeats <= 0;
          const isLowAvailability = !isFull && trialClass.remainingSeats === 1;

          // Determine status pill style
          let statusPillClass = 'available';
          let statusPillText = `${trialClass.remainingSeats} Seats Available`;
          if (isFull) {
            statusPillClass = 'full';
            statusPillText = 'Sold Out / Full';
          } else if (isLowAvailability) {
            statusPillClass = 'low';
            statusPillText = 'Only 1 Seat Left!';
          }

          return (
            <div
              key={trialClass.id}
              className={`class-card ${isFull ? 'is-full' : ''}`}
              style={{
                borderColor: isSelected ? 'var(--primary)' : undefined,
                boxShadow: isSelected ? '0 0 0 2px var(--primary), var(--shadow-lg)' : undefined,
              }}
            >
              <div>
                {/* Header: Subject & Date */}
                <div className="class-card-header">
                  <span className="class-subject-badge">{trialClass.subject}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    📅 {dateStr}
                  </span>
                </div>

                {/* Class Title */}
                <h3 className="class-title">{trialClass.title}</h3>

                {/* Time & Capacity Details */}
                <div className="class-schedule-info">
                  <div className="class-schedule-item">
                    <span>⏰</span>
                    <span>{timeStr}</span>
                  </div>
                  <div className="class-schedule-item">
                    <span>👥</span>
                    <span>Max Group Size: <strong>{trialClass.maxCapacity} students</strong></span>
                  </div>
                </div>

                {/* Availability Counter Box */}
                <div className="availability-box">
                  <div className="availability-header">
                    <div className="availability-count-text">
                      <span>{isFull ? '🔴' : isLowAvailability ? '🟡' : '🟢'}</span>
                      <span>
                        {trialClass.confirmedCount} / {trialClass.maxCapacity} Booked
                      </span>
                    </div>
                    <span className={`availability-status-pill ${statusPillClass}`}>
                      {statusPillText}
                    </span>
                  </div>

                  {/* Visual 4-slot Seat Meter */}
                  <div className="seat-visualizer" title={`${trialClass.remainingSeats} of ${trialClass.maxCapacity} seats available`}>
                    {Array.from({ length: trialClass.maxCapacity }).map((_, index) => {
                      const isSeatBooked = index < trialClass.confirmedCount;
                      return (
                        <div
                          key={index}
                          className={`seat-slot ${
                            isSeatBooked ? (isFull ? 'booked is-full-slot' : 'booked') : 'vacant'
                          }`}
                          title={`Seat ${index + 1}: ${isSeatBooked ? 'Occupied' : 'Available'}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action / Booking Area */}
              <div>
                {onSelectClass ? (
                  <button
                    type="button"
                    onClick={() => !isFull && onSelectClass(trialClass.id)}
                    disabled={isFull}
                    className={`btn btn-block ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {isFull ? '🔒 Class Full' : isSelected ? '✓ Selected' : actionButtonLabel}
                  </button>
                ) : showBookLink ? (
                  <Link
                    href={`/booking?classId=${trialClass.id}`}
                    className={`btn btn-block ${isFull ? 'btn-secondary' : 'btn-primary'}`}
                    style={isFull ? { pointerEvents: 'none', opacity: 0.6 } : undefined}
                  >
                    {isFull ? '🔒 Class Full' : '📅 Book Trial Slot ($25)'}
                  </Link>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
