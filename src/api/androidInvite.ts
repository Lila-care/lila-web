import { handleResponse } from "./http";

const BASE_URL = import.meta.env.VITE_API_URL;

export interface AndroidInviteRequest {
  name: string;
  email: string;
  phone: string;
  consent: true;
  source: string;
  website?: string;
}

export interface AndroidInviteResponse {
  status: "created";
}

export type AndroidInviteErrorCode = "ANDROID_INVITE_ALREADY_REGISTERED";

/** Public endpoint (no Cognito): plain `fetch`, never `authFetch`. */
export async function requestAndroidInvite(
  payload: AndroidInviteRequest,
): Promise<AndroidInviteResponse> {
  const res = await fetch(`${BASE_URL}/android-invite`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse<AndroidInviteResponse>(res);
}
