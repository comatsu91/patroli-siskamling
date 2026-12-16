import { useState, type FormEvent, type RefObject } from 'react';
import type {
  PatrolEntry,
  PatrolFormInput,
  PatrolStatus,
  ValidationErrors
} from '../types/patrol';
import {
  createPatrolEntry,
  STATUS_OPTIONS,
  toLocalDateTimeInputValue,
  validatePatrolInput
} from '../utils/patrol';

interface PatrolFormProps {
  onAddPatrol: (entry: PatrolEntry) => Promise<void> | void;
  firstInputRef?: RefObject<HTMLInputElement>;
}

function createInitialFormState(): PatrolFormInput {
  return {
    patrolAt: toLocalDateTimeInputValue(),
    officerName: '',
    area: '',
    status: 'aman',
    notes: ''
  };
}

export function PatrolForm({ onAddPatrol, firstInputRef }: PatrolFormProps) {
  const [form, setForm] = useState<PatrolFormInput>(createInitialFormState);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleFieldChange = <K extends keyof PatrolFormInput>(
    field: K,
    value: PatrolFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError('');
    }
    if (successMessage) {
      setSuccessMessage('');
    }
  };

  const handleStatusSelect = (status: PatrolStatus) => {
    setForm((prev) => ({ ...prev, status }));
    if (errors.status || errors.notes) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.status;
        delete next.notes;
        return next;
      });
    }
    if (submitError) {
      setSubmitError('');
    }
    if (successMessage) {
      setSuccessMessage('');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validatePatrolInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError('');
      setSuccessMessage('');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const newEntry = createPatrolEntry(form);
      await onAddPatrol(newEntry);
      setForm(createInitialFormState());
      setErrors({});
      setSuccessMessage('Jurnal patroli berhasil disimpan ke daftar.');
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Terjadi kesalahan saat menyimpan jurnal patroli.';
      setSubmitError(message);
      setSuccessMessage('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const requiresNotes =
    form.status === 'perlu_perhatian' || form.status === 'insiden';

  return (
    <section className="card form-card" aria-labelledby="form-heading">
      <div className="card-header">
        <h2 id="form-heading">Form Jurnal Patroli</h2>
        <p className="card-subtitle">
          Catat hasil ronda warga secara terstruktur agar mudah dipantau pengurus RT/RW.
        </p>
      </div>

      {successMessage && (
        <div className="alert alert--success" role="status" data-testid="form-success">
          {successMessage}
        </div>
      )}

      {submitError && (
        <div className="alert alert--error" role="alert" data-testid="form-error">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="patrol-form">
        <div className="form-group">
          <label htmlFor="patrolAt" className="form-label">
            Waktu Patroli <span className="required-mark">*</span>
          </label>
          <input
            ref={firstInputRef}
            id="patrolAt"
            name="patrolAt"
            type="datetime-local"
            className={`form-input ${errors.patrolAt ? 'form-input--error' : ''}`}
            value={form.patrolAt}
            onChange={(e) => handleFieldChange('patrolAt', e.target.value)}
            aria-invalid={Boolean(errors.patrolAt)}
            disabled={isSubmitting}
          />
          {errors.patrolAt && (
            <p className="field-error" role="alert">
              {errors.patrolAt}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="officerName" className="form-label">
            Nama Petugas / Regu Ronda <span className="required-mark">*</span>
          </label>
          <input
            id="officerName"
            name="officerName"
            type="text"
            maxLength={80}
            placeholder="Contoh: Regu Melati / Pak Budi"
            className={`form-input ${errors.officerName ? 'form-input--error' : ''}`}
            value={form.officerName}
            onChange={(e) => handleFieldChange('officerName', e.target.value)}
            aria-invalid={Boolean(errors.officerName)}
            disabled={isSubmitting}
          />
          {errors.officerName && (
            <p className="field-error" role="alert">
              {errors.officerName}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="area" className="form-label">
            Area / Pos / Blok Patroli <span className="required-mark">*</span>
          </label>
          <input
            id="area"
            name="area"
            type="text"
            maxLength={100}
            placeholder="Contoh: Pos Utama & Blok B"
            className={`form-input ${errors.area ? 'form-input--error' : ''}`}
            value={form.area}
            onChange={(e) => handleFieldChange('area', e.target.value)}
            aria-invalid={Boolean(errors.area)}
            disabled={isSubmitting}
          />
          {errors.area && (
            <p className="field-error" role="alert">
              {errors.area}
            </p>
          )}
        </div>

        <div className="form-group">
          <span className="form-label">
            Status Kondisi Keamanan <span className="required-mark">*</span>
          </span>
          <div className="status-selector" role="radiogroup" aria-label="Status Kondisi">
            {STATUS_OPTIONS.map((option) => {
              const isSelected = form.status === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSubmitting}
                  className={`status-option status-option--${option.tone} ${
                    isSelected ? 'status-option--selected' : ''
                  }`}
                  onClick={() => handleStatusSelect(option.value)}
                >
                  <span className="status-option__title">{option.label}</span>
                  <span className="status-option__hint">{option.shortHint}</span>
                </button>
              );
            })}
          </div>
          {errors.status && (
            <p className="field-error" role="alert">
              {errors.status}
            </p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="notes" className="form-label">
            Catatan / Temuan Lapangan{' '}
            {requiresNotes ? (
              <span className="required-mark">*</span>
            ) : (
              <span className="optional-mark">(opsional)</span>
            )}
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={500}
            placeholder={
              requiresNotes
                ? 'Jelaskan temuan/kejadian minimal 10 karakter agar mudah ditindaklanjuti...'
                : 'Contoh: Pagar gerbang terkunci, kondisi jalan sepi dan aman...'
            }
            className={`form-input form-textarea ${errors.notes ? 'form-input--error' : ''}`}
            value={form.notes}
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            aria-invalid={Boolean(errors.notes)}
            disabled={isSubmitting}
          />
          {errors.notes && (
            <p className="field-error" role="alert">
              {errors.notes}
            </p>
          )}
        </div>

        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Menyimpan...' : 'Simpan Jurnal Patroli'}
        </button>
      </form>
    </section>
  );
}
