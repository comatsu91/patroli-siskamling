import type { ConditionSummaryData, StatusFilterValue } from '../types/patrol';

interface StatusFilterProps {
  activeFilter: StatusFilterValue;
  summary: ConditionSummaryData;
  onChangeFilter: (filter: StatusFilterValue) => void;
}

interface FilterOption {
  value: StatusFilterValue;
  label: string;
  tone: 'neutral' | 'safe' | 'warning' | 'danger';
}

const FILTER_OPTIONS: readonly FilterOption[] = [
  { value: 'semua', label: 'Semua', tone: 'neutral' },
  { value: 'aman', label: 'Aman', tone: 'safe' },
  { value: 'perlu_perhatian', label: 'Perlu Perhatian', tone: 'warning' },
  { value: 'insiden', label: 'Insiden', tone: 'danger' }
];

export function StatusFilter({
  activeFilter,
  summary,
  onChangeFilter
}: StatusFilterProps) {
  const counts: Record<StatusFilterValue, number> = {
    semua: summary.total,
    aman: summary.aman,
    perlu_perhatian: summary.perluPerhatian,
    insiden: summary.insiden
  };

  return (
    <div className="filter-bar" role="group" aria-label="Filter status keamanan">
      {FILTER_OPTIONS.map((option) => {
        const isActive = activeFilter === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            data-testid={`filter-${option.value}`}
            className={`filter-pill filter-pill--${option.tone} ${
              isActive ? 'filter-pill--active' : ''
            }`}
            onClick={() => onChangeFilter(option.value)}
          >
            <span>{option.label}</span>
            <span className="filter-pill__count">{counts[option.value]}</span>
          </button>
        );
      })}
    </div>
  );
}
