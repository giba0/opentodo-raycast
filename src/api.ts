import { getPreferenceValues } from "@raycast/api";

export type Preferences = { serverUrl: string; apiToken: string };
export type Task = {
  id: string;
  title: string;
  description?: string;
  project_id?: string;
  due?: unknown;
  priority?: number;
  estimate_minutes?: number | null;
  completed_at?: string | null;
  deleted_at?: string | null;
};
export type Project = {
  id: string;
  name: string;
  color?: string;
  description?: string;
  archived?: boolean;
  deleted_at?: string | null;
};

export function preferences(): Preferences {
  const value = getPreferenceValues<Preferences>();
  if (!value.serverUrl || !value.apiToken)
    throw new Error(
      "Configure o servidor e o token nas preferências da extensão.",
    );
  return { ...value, serverUrl: value.serverUrl.replace(/\/+$/, "") };
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const { serverUrl, apiToken } = preferences();
  const response = await fetch(`${serverUrl}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!response.ok) {
    let message = `OpenTodo respondeu ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { message?: string; code?: string };
      };
      message = body.error?.message ?? body.error?.code ?? message;
    } catch {
      /* use status */
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
