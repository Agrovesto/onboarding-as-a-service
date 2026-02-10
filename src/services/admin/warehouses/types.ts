export interface ApiResponse<T> {
  code: string;
  succeeded: boolean;
  message: string;
  data: T;
}
