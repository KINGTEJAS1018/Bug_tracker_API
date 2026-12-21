import axios from 'axios';
import { ApiErrorResponse } from '../types';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message || fallback;
  }

  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: ApiErrorResponse }).data;
    if (data?.message) {
      return data.message;
    }
  }

  return fallback;
}
