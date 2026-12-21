import { useCallback, useState } from 'react';
import { BugFilters } from '../types';

const INITIAL_FILTERS: BugFilters = {
  status: '',
  priority: '',
  assignee: ''
};

export interface UseBugFiltersResult {
  filters: BugFilters;
  setFilter: <K extends keyof BugFilters>(key: K, value: BugFilters[K]) => void;
  clearFilters: () => void;
}

export function useBugFilters(): UseBugFiltersResult {
  const [filters, setFilters] = useState<BugFilters>(INITIAL_FILTERS);

  const setFilter = useCallback(<K extends keyof BugFilters>(key: K, value: BugFilters[K]) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  return { filters, setFilter, clearFilters };
}
