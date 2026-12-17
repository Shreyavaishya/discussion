const BASE_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api';

export default BASE_URL;

export const SESSION_EXPIRED_EVENT =
  'discussion:session-expired';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
) => {
  const token = localStorage.getItem('token');

  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(
    `${BASE_URL}${endpoint}`,
    {
      ...options,
      headers
    }
  );

  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => ({}));

    const isAuthForm =
      endpoint === '/auth/login' ||
      endpoint === '/auth/signup';

    if (
      response.status === 401 &&
      !isAuthForm &&
      token &&
      localStorage.getItem('token') === token
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      window.dispatchEvent(
        new Event(SESSION_EXPIRED_EVENT)
      );
    }

    throw new ApiError(
      errorData.message || 'Something went wrong.',
      response.status
    );
  }

  return response.json();
};