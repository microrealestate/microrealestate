import { useEnv } from '@microrealestate/commonui/providers/EnvProvider';
import {
  compareVersions,
  isNewerVersion,
  parseVersion,
  RELEASES_API_URL
} from '@microrealestate/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

const APP_RELEASE =
  parseVersion(process.env.NEXT_PUBLIC_RELEASE_VERSION)?.version ?? null;

export type ReleaseNotes = { version: string; html: string };

type GitHubRelease = {
  tag_name?: string;
  body_html?: string;
  draft?: boolean;
  prerelease?: boolean;
};

const CACHE_KEY = 'mre-releases';
const CACHE_MS = 12 * 60 * 60 * 1000;

function readCache(): ReleaseNotes[] | null {
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE_KEY) || 'null');
    return cached &&
      Date.now() - cached.checkedAt < CACHE_MS &&
      Array.isArray(cached.releases) &&
      cached.releases.every(
        (release: unknown) =>
          typeof (release as ReleaseNotes)?.version === 'string' &&
          typeof (release as ReleaseNotes)?.html === 'string'
      )
      ? cached.releases
      : null;
  } catch {
    return null;
  }
}

function writeCache(releases: ReleaseNotes[]) {
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ checkedAt: Date.now(), releases })
    );
  } catch {}
}

async function fetchReleases(): Promise<ReleaseNotes[]> {
  const cached = readCache();
  if (cached) {
    return cached;
  }
  const response = await fetch(RELEASES_API_URL, {
    headers: { Accept: 'application/vnd.github.html+json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer'
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const payload: GitHubRelease[] = await response.json();
  const releases = payload
    .flatMap((release) => {
      const parsed = parseVersion(release.tag_name);
      return parsed && !release.draft && !release.prerelease
        ? [{ parsed, html: release.body_html ?? '' }]
        : [];
    })
    .sort((a, b) => compareVersions(b.parsed, a.parsed))
    .map(({ parsed, html }) => ({ version: parsed.version, html }));
  writeCache(releases);
  return releases;
}

export default function useNewReleases(): ReleaseNotes[] {
  const demoMode = useEnv('DEMO_MODE') === 'true';
  const { data } = useQuery({
    queryKey: ['releases'],
    queryFn: fetchReleases,
    enabled: !!APP_RELEASE && !demoMode,
    staleTime: CACHE_MS,
    retry: false,
    refetchOnWindowFocus: false
  });
  return useMemo(
    () =>
      (data ?? []).filter((release) =>
        isNewerVersion(release.version, APP_RELEASE)
      ),
    [data]
  );
}
