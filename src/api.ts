import { getPreferenceValues } from "@raycast/api";

export type Preferences = {
  serverUrl: string;
  apiToken: string;
  agentApiToken?: string;
};
export type TokenKind = "user" | "agent";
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

export function preferences(tokenKind: TokenKind = "user"): {
  serverUrl: string;
  apiToken: string;
} {
  const value = getPreferenceValues<Preferences>();
  const apiToken = tokenKind === "agent" ? value.agentApiToken : value.apiToken;
  if (!value.serverUrl || !apiToken)
    throw new Error(
      tokenKind === "agent"
        ? "Set a separate OpenTodo Agent API Token in the extension preferences."
        : "Set your OpenTodo server URL and API token in the extension preferences.",
    );
  return { serverUrl: value.serverUrl.replace(/\/+$/, ""), apiToken };
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  tokenKind: TokenKind = "user",
): Promise<T> {
  const { serverUrl, apiToken } = preferences(tokenKind);
  const response = await fetch(`${serverUrl}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!response.ok) {
    let message = `OpenTodo returned ${response.status} for ${path}`;
    try {
      const body = (await response.json()) as {
        error?: { message?: string; code?: string };
      };
      message = `${body.error?.message ?? body.error?.code ?? message} (${response.status} ${path})`;
      if (response.status === 401) {
        message +=
          ". Check the API token passed to this command in Raycast preferences.";
      } else if (response.status === 403 && tokenKind === "agent") {
        message +=
          ". OpenTodo must allow assistant writes for both the server owner and your account.";
      }
    } catch {
      /* use status */
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
