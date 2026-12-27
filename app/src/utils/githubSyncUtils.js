import { GITHUB_SYNC_STORAGE_KEY, DEFAULT_GITHUB_SYNC_CONFIG } from '../constants/tokens';
import { parseAndValidateBackup } from './backupUtils';

const GITHUB_API_BASE = 'https://api.github.com';
const BASE64_CHUNK_SIZE = 0x8000;

export function detectDefaultDeviceLabel() {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'iPad';
  }
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  return 'Web';
}

export function normalizeGitHubSyncConfig(raw) {
  const base = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const filePath =
    typeof base.filePath === 'string' && base.filePath.trim()
      ? base.filePath.trim().replace(/^\/+/, '')
      : DEFAULT_GITHUB_SYNC_CONFIG.filePath;
  const branch =
    typeof base.branch === 'string' && base.branch.trim()
      ? base.branch.trim()
      : DEFAULT_GITHUB_SYNC_CONFIG.branch;
  const deviceLabel =
    typeof base.deviceLabel === 'string' && base.deviceLabel.trim()
      ? base.deviceLabel.trim()
      : detectDefaultDeviceLabel();
  const repo = typeof base.repo === 'string' ? base.repo.trim() : '';
  const token = typeof base.token === 'string' ? base.token.trim() : '';
  const enabled = Boolean(base.enabled && repo && token);

  return {
    enabled,
    autoUpload: base.autoUpload !== false,
    repo,
    filePath,
    branch,
    deviceLabel,
    token,
    lastKnownSha: typeof base.lastKnownSha === 'string' && base.lastKnownSha ? base.lastKnownSha : null,
    lastRemoteExportedAt:
      typeof base.lastRemoteExportedAt === 'string' && base.lastRemoteExportedAt
        ? base.lastRemoteExportedAt
        : null,
    lastUploadedAt:
      typeof base.lastUploadedAt === 'string' && base.lastUploadedAt ? base.lastUploadedAt : null,
    lastPulledAt:
      typeof base.lastPulledAt === 'string' && base.lastPulledAt ? base.lastPulledAt : null,
    lastCheckedAt:
      typeof base.lastCheckedAt === 'string' && base.lastCheckedAt ? base.lastCheckedAt : null,
    needsInitialSyncChoice: Boolean(base.needsInitialSyncChoice && enabled),
  };
}

export function loadGitHubSyncConfig() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return normalizeGitHubSyncConfig(DEFAULT_GITHUB_SYNC_CONFIG);
    }
    const raw = window.localStorage.getItem(GITHUB_SYNC_STORAGE_KEY);
    if (!raw) return normalizeGitHubSyncConfig(DEFAULT_GITHUB_SYNC_CONFIG);
    return normalizeGitHubSyncConfig(JSON.parse(raw));
  } catch {
    return normalizeGitHubSyncConfig(DEFAULT_GITHUB_SYNC_CONFIG);
  }
}

export function saveGitHubSyncConfig(config) {
  const normalized = normalizeGitHubSyncConfig(config);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GITHUB_SYNC_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // 스토리지 용량 부족 또는 프라이빗 모드 예외 무시 (Local-First 유지)
  }
  return normalized;
}

export function clearGitHubSyncConfig() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(GITHUB_SYNC_STORAGE_KEY);
    }
  } catch {
    // 무시
  }
  return normalizeGitHubSyncConfig(DEFAULT_GITHUB_SYNC_CONFIG);
}

/**
 * UTF-8 안전 Base64 인코딩 (TextEncoder 기반, 한글·이모지 깨짐 방지)
 */
export function encodeUtf8ToBase64(text) {
  const bytes = new TextEncoder().encode(String(text ?? ''));
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK_SIZE) {
    const chunk = bytes.subarray(i, Math.min(i + BASE64_CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * UTF-8 안전 Base64 디코딩 (TextDecoder 기반, GitHub API 개행 포함 Base64 대응)
 */
export function decodeBase64ToUtf8(base64) {
  const cleaned = String(base64 ?? '').replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export function parseRepoSlug(repoStr) {
  const trimmed = String(repoStr || '')
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length !== 2) return null;
  const [owner, repo] = parts;
  const validPart = /^[A-Za-z0-9._-]+$/;
  if (!validPart.test(owner) || !validPart.test(repo)) return null;
  return { owner, repo, slug: `${owner}/${repo}` };
}

export function normalizeFilePath(filePath) {
  const cleaned = String(filePath || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  return cleaned || DEFAULT_GITHUB_SYNC_CONFIG.filePath;
}

export function encodeContentsPath(filePath) {
  return normalizeFilePath(filePath)
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function formatCommitMessage(dateObj = new Date(), deviceLabel = '') {
  const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const label = String(deviceLabel || '').trim() || detectDefaultDeviceLabel();
  return `backup: ${yyyy}-${mm}-${dd} ${hh}:${min} (${label})`;
}

function buildAuthHeaders(token, hasJsonBody = false) {
  const headers = {
    Authorization: `Bearer ${String(token || '').trim()}`,
    Accept: 'application/vnd.github+json',
  };
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

function classifyHttpError(status, fallbackMessage) {
  if (status === 401) {
    return {
      code: 'AUTH',
      status,
      error: 'GitHub 토큰이 유효하지 않거나 만료되었습니다. 설정에서 토큰을 확인해 주세요.',
    };
  }
  if (status === 403) {
    return {
      code: 'AUTH',
      status,
      error: '저장소 접근 권한이 없습니다. 토큰의 Contents(Read and write) 권한을 확인해 주세요.',
    };
  }
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      status,
      error: '저장소 또는 브랜치를 찾을 수 없습니다. 저장소 이름과 토큰 권한을 확인해 주세요.',
    };
  }
  if (status === 409) {
    return {
      code: 'CONFLICT',
      status,
      error: '다른 기기에서 먼저 저장된 변경이 있어 덮어쓰지 않았습니다. 최신 기록을 확인해 주세요.',
    };
  }
  if (status === 422) {
    return {
      code: 'VALIDATION',
      status,
      error: fallbackMessage || '요청 형식이 올바르지 않거나 브랜치·파일 정보가 일치하지 않습니다.',
    };
  }
  return {
    code: 'HTTP_ERROR',
    status,
    error: fallbackMessage || `GitHub 요청에 실패했습니다. (HTTP ${status})`,
  };
}

async function safeReadJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function verifyGitHubRepo(config) {
  const parsedRepo = parseRepoSlug(config?.repo);
  if (!parsedRepo) {
    return {
      ok: false,
      code: 'INVALID_REPO',
      error: '저장소는 "owner/repo" 형식으로 입력해 주세요. (예: davschanki/training-memo-data)',
    };
  }
  const token = String(config?.token || '').trim();
  if (!token) {
    return {
      ok: false,
      code: 'INVALID_TOKEN',
      error: 'Fine-grained PAT 토큰을 입력해 주세요.',
    };
  }

  const branch = String(config?.branch || '').trim() || DEFAULT_GITHUB_SYNC_CONFIG.branch;
  const repoUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;

  try {
    const res = await fetch(repoUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: buildAuthHeaders(token),
    });
    if (!res.ok) {
      const errBody = await safeReadJson(res);
      return {
        ok: false,
        ...classifyHttpError(res.status, errBody?.message),
      };
    }

    const repoData = await safeReadJson(res);

    // 지정한 브랜치 존재 여부 확인 (비어 있는 저장소가 아닌 경우)
    const branchUrl = `${repoUrl}/branches/${encodeURIComponent(branch)}`;
    const branchRes = await fetch(branchUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: buildAuthHeaders(token),
    });
    if (!branchRes.ok && branchRes.status !== 404) {
      const errBody = await safeReadJson(branchRes);
      return {
        ok: false,
        ...classifyHttpError(branchRes.status, errBody?.message),
      };
    }

    return {
      ok: true,
      repo: parsedRepo.slug,
      defaultBranch: repoData?.default_branch || branch,
      branchExists: branchRes.ok,
      isPrivate: Boolean(repoData?.private),
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK',
      error: '네트워크 연결을 확인해 주세요. GitHub 서버에 접속할 수 없습니다.',
    };
  }
}

export async function fetchGitHubBackup(config) {
  const parsedRepo = parseRepoSlug(config?.repo);
  if (!parsedRepo) {
    return { ok: false, code: 'INVALID_REPO', error: '저장소 주소 형식이 올바르지 않습니다.' };
  }
  const token = String(config?.token || '').trim();
  if (!token) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'GitHub 토큰이 설정되지 않았습니다.' };
  }

  const filePath = normalizeFilePath(config?.filePath);
  const branch = String(config?.branch || '').trim() || DEFAULT_GITHUB_SYNC_CONFIG.branch;
  const encodedPath = encodeContentsPath(filePath);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: buildAuthHeaders(token),
    });

    if (res.status === 404) {
      return {
        ok: true,
        exists: false,
        sha: null,
        parsed: null,
        summary: null,
        data: null,
      };
    }

    if (!res.ok) {
      const errBody = await safeReadJson(res);
      return {
        ok: false,
        ...classifyHttpError(res.status, errBody?.message),
      };
    }

    const body = await safeReadJson(res);
    if (!body || Array.isArray(body) || body.type !== 'file') {
      return {
        ok: false,
        code: 'INVALID_FILE',
        error: '지정한 경로가 백업 JSON 파일이 아닙니다.',
      };
    }

    let base64Content = typeof body.content === 'string' ? body.content : '';

    // 1MB 초과 파일은 Contents API에서 content가 비어 있을 수 있어 Git Blobs API로 보조 조회
    if (!base64Content && body.sha) {
      const blobUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/git/blobs/${encodeURIComponent(body.sha)}`;
      const blobRes = await fetch(blobUrl, {
        method: 'GET',
        cache: 'no-store',
        headers: buildAuthHeaders(token),
      });
      if (!blobRes.ok) {
        const errBody = await safeReadJson(blobRes);
        return {
          ok: false,
          ...classifyHttpError(blobRes.status, errBody?.message),
        };
      }
      const blobBody = await safeReadJson(blobRes);
      base64Content = typeof blobBody?.content === 'string' ? blobBody.content : '';
    }

    if (!base64Content) {
      return {
        ok: false,
        code: 'INVALID_FILE',
        error: '원격 백업 파일 내용을 읽을 수 없습니다.',
      };
    }

    let rawText;
    try {
      rawText = decodeBase64ToUtf8(base64Content);
    } catch {
      return {
        ok: false,
        code: 'DECODE_ERROR',
        error: '원격 백업 파일 디코딩에 실패했습니다.',
      };
    }

    const validated = parseAndValidateBackup(rawText);
    if (!validated.ok) {
      return {
        ok: false,
        code: 'INVALID_BACKUP',
        sha: body.sha || null,
        error: validated.error,
      };
    }

    return {
      ok: true,
      exists: true,
      sha: body.sha || null,
      data: validated.data,
      summary: validated.summary,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK',
      error: '네트워크 오류로 GitHub 백업을 확인하지 못했습니다.',
    };
  }
}

export async function uploadGitHubBackup(config, backupPayload, { knownSha = null } = {}) {
  const parsedRepo = parseRepoSlug(config?.repo);
  if (!parsedRepo) {
    return { ok: false, code: 'INVALID_REPO', error: '저장소 주소 형식이 올바르지 않습니다.' };
  }
  const token = String(config?.token || '').trim();
  if (!token) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'GitHub 토큰이 설정되지 않았습니다.' };
  }

  const filePath = normalizeFilePath(config?.filePath);
  const branch = String(config?.branch || '').trim() || DEFAULT_GITHUB_SYNC_CONFIG.branch;
  const encodedPath = encodeContentsPath(filePath);
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/contents/${encodedPath}`;

  const jsonText = JSON.stringify(backupPayload, null, 2);
  const contentBase64 = encodeUtf8ToBase64(jsonText);
  const commitDate = backupPayload?.exportedAt ? new Date(backupPayload.exportedAt) : new Date();
  const message = formatCommitMessage(commitDate, config?.deviceLabel);

  const requestBody = {
    message,
    content: contentBase64,
    branch,
  };
  if (knownSha) {
    requestBody.sha = knownSha;
  }

  try {
    const res = await fetch(url, {
      method: 'PUT',
      cache: 'no-store',
      headers: buildAuthHeaders(token, true),
      body: JSON.stringify(requestBody),
    });

    if (res.status === 409) {
      return {
        ok: false,
        ...classifyHttpError(409),
      };
    }

    // 기존 파일이 있는데 sha 없이 PUT한 경우 GitHub가 422를 반환함 -> 충돌로 안전하게 안내
    if (res.status === 422 && !knownSha) {
      const errBody = await safeReadJson(res);
      const msg = String(errBody?.message || '');
      if (/sha/i.test(msg)) {
        return {
          ok: false,
          ...classifyHttpError(409),
        };
      }
      return {
        ok: false,
        ...classifyHttpError(422, msg),
      };
    }

    if (!res.ok) {
      const errBody = await safeReadJson(res);
      return {
        ok: false,
        ...classifyHttpError(res.status, errBody?.message),
      };
    }

    const body = await safeReadJson(res);
    return {
      ok: true,
      sha: body?.content?.sha || null,
      commitSha: body?.commit?.sha || null,
      exportedAt: backupPayload?.exportedAt || new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK',
      error: '네트워크 오류로 GitHub 업로드에 실패했습니다.',
    };
  }
}
