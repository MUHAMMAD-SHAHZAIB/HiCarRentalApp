export type Nullable<T> = T | null;

export type SortOrder = 'asc' | 'desc';

export interface HealthStatusPayload {
  name: string;
  status: 'ok';
  timestamp: string;
  uptime: number;
}
