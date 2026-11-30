import type { NewResourceItem, StudyResource } from '../types/resource';
import {
  buildTelegramPostUrl,
  normalizeChannelHandle,
  normalizeResource,
} from '../utils/vaultLogic';

export interface FetchVaultResult {
  resources: StudyResource[];
}

export async function fetchVaultResources(
  apiUrl: string,
  signal?: AbortSignal
): Promise<FetchVaultResult> {
  const response = await fetch(apiUrl, {
    method: 'GET',
    signal,
  });

  if (!response.ok) {
    throw new Error(`API returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    status?: string;
    data?: unknown;
    message?: string;
    error?: string;
  };

  if (payload.status && payload.status !== 'success') {
    throw new Error(payload.message || payload.error || 'Failed to load resources.');
  }

  const rawList = Array.isArray(payload.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : [];

  const resources = rawList.map((item, idx) =>
    normalizeResource((item ?? {}) as Record<string, unknown>, idx)
  );

  return { resources };
}

export async function saveVaultResource(
  apiUrl: string,
  password: string,
  item: NewResourceItem
): Promise<{ message: string }> {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      password,
      item,
    }),
  });

  if (!response.ok) {
    throw new Error(`Google Sheets API responded with HTTP ${response.status}`);
  }

  const rawText = await response.text();
  let parsed: { status?: string; message?: string; error?: string } = {};
  try {
    parsed = JSON.parse(rawText) as {
      status?: string;
      message?: string;
      error?: string;
    };
  } catch {
    // Some GAS deployments return plain text on success
    if (rawText.toLowerCase().includes('error') || rawText.toLowerCase().includes('unauthorized')) {
      throw new Error(rawText.slice(0, 160));
    }
    return { message: 'Resource saved to DU Study Vault.' };
  }

  if (parsed.status && parsed.status !== 'success') {
    throw new Error(
      parsed.message || parsed.error || 'Failed to save resource. Verify your Admin Password.'
    );
  }

  return {
    message: parsed.message || 'Resource saved successfully to Google Sheets.',
  };
}

export async function uploadDocumentToTelegram(params: {
  botToken: string;
  channelUsername: string;
  file: File;
  caption: string;
}): Promise<{ messageId: number; postUrl: string }> {
  const token = params.botToken.trim();
  const { chatId } = normalizeChannelHandle(params.channelUsername);

  const formData = new FormData();
  formData.append('chat_id', chatId);
  formData.append('document', params.file);
  formData.append('caption', params.caption);

  const endpoint = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendDocument`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    description?: string;
    result?: { message_id?: number };
  };

  if (!response.ok || !payload.ok || !payload.result?.message_id) {
    throw new Error(
      payload.description ||
        `Telegram upload failed (HTTP ${response.status}). Check Bot Token & channel admin permissions.`
    );
  }

  const messageId = payload.result.message_id;
  const postUrl = buildTelegramPostUrl(params.channelUsername, messageId);

  return { messageId, postUrl };
}
