export interface User {
  id: number;
  username: string;
  highScore: number;
}

interface ApiErrorBody {
  error?: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error) message = body.error;
    } catch {
      // response had no JSON body; keep the generic message
    }
    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function signup(username: string, password: string): Promise<User> {
  const { user } = await request<{ user: User }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return user;
}

export async function login(username: string, password: string): Promise<User> {
  const { user } = await request<{ user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return user;
}

export async function logout(): Promise<void> {
  await request<void>('/api/auth/logout', { method: 'POST' });
}

export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const { user } = await request<{ user: User }>('/api/auth/me');
    return user;
  } catch {
    return null;
  }
}

export async function submitScore(score: number): Promise<User> {
  const { user } = await request<{ user: User }>('/api/scores', {
    method: 'POST',
    body: JSON.stringify({ score }),
  });
  return user;
}
