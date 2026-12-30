import { test, expect } from '@playwright/test';
import {
  API_URL,
  listS3Keys,
  newS3Client,
  transcriptLine,
  uploadFile,
} from './support/transcript-api';

/**
 * The 404s asserted below are read as evidence that the mapping was dropped
 * last, not as the not-found contract itself.
 *
 * Tests create their own throwaway sessions (unique id per attempt) instead
 * of deleting seeded fixtures: other specs read those fixtures from the same
 * shared backend, and CI retries would break on a fixed, already-deleted id.
 */

test.describe('Transcript Delete API (LC-AC5)', () => {
  test('should delete an uploaded session and all its files', async ({ request }) => {
    const sessionId = `delete-e2e-${Date.now()}`;

    await uploadFile(
      request,
      sessionId,
      transcriptLine(sessionId, 'msg-001', 'main transcript to delete', '2026-07-01T00:00:00Z')
    );
    await uploadFile(
      request,
      sessionId,
      transcriptLine('agent-del-1', 'msg-sub-001', 'subagent transcript to delete', '2026-07-01T00:00:01Z'),
      'subagents/agent-del-1.jsonl'
    );

    const before = await request.get(`${API_URL}/api/transcript/session/${sessionId}`);
    expect(before.status()).toBe(200);
    const manifest = await before.json();
    expect(manifest.session_id).toBe(sessionId);
    expect(manifest.main.url).toContain('X-Amz-');
    expect(manifest.subagents.length).toBe(1);

    const del = await request.delete(`${API_URL}/api/transcript/session/${sessionId}`);
    expect(del.status()).toBe(200);
    expect(await del.json()).toEqual({ status: 'deleted', session_id: sessionId });

    const after = await request.get(`${API_URL}/api/transcript/session/${sessionId}`);
    expect(after.status()).toBe(404);

    // The list returns {session_id, created_at} summary objects, not the full
    // records, so match on session_id.
    const list = await request.get(`${API_URL}/api/transcripts`);
    expect(list.status()).toBe(200);
    const listedIds = ((await list.json()) as Array<{ session_id: string }>).map(
      (s) => s.session_id
    );
    expect(listedIds).not.toContain(sessionId);
  });

  test('should remove the session files from S3 storage itself', async ({ request }) => {
    const sessionId = `delete-e2e-s3-${Date.now()}`;

    const mainKey = await uploadFile(
      request,
      sessionId,
      transcriptLine(sessionId, 'msg-001', 'main transcript stored in s3', '2026-07-01T00:00:00Z')
    );
    const subKey = await uploadFile(
      request,
      sessionId,
      transcriptLine('agent-del-s3', 'msg-sub-001', 'subagent stored in s3', '2026-07-01T00:00:01Z'),
      'subagents/agent-del-s3.jsonl'
    );

    // Both keys share the session's Hive directory
    const sessionPrefix = mainKey.slice(0, mainKey.lastIndexOf('/') + 1);
    expect(subKey.startsWith(sessionPrefix)).toBeTruthy();

    const s3 = newS3Client();
    try {
      const before = await listS3Keys(s3, sessionPrefix);
      expect(before).toEqual([mainKey, subKey].sort());

      const del = await request.delete(`${API_URL}/api/transcript/session/${sessionId}`);
      expect(del.status()).toBe(200);

      // The bucket itself holds nothing under the session's directory, proving
      // the objects were deleted from storage rather than merely hidden by the
      // dropped session mapping.
      const after = await listS3Keys(s3, sessionPrefix);
      expect(after).toEqual([]);
    } finally {
      s3.destroy();
    }
  });

  test('should support both /api/transcript and /api/transcripts base paths', async ({ request }) => {
    const sessionId = `delete-e2e-alias-${Date.now()}`;
    await uploadFile(
      request,
      sessionId,
      transcriptLine(sessionId, 'msg-001', 'alias path session', '2026-07-01T00:00:00Z')
    );

    const del = await request.delete(`${API_URL}/api/transcripts/session/${sessionId}`);
    expect(del.status()).toBe(200);

    const after = await request.get(`${API_URL}/api/transcript/session/${sessionId}`);
    expect(after.status()).toBe(404);
  });

  test('should leave other sessions intact after a delete', async ({ request }) => {
    const sessionId = `delete-e2e-isolation-${Date.now()}`;
    await uploadFile(
      request,
      sessionId,
      transcriptLine(sessionId, 'msg-001', 'isolated throwaway session', '2026-07-01T00:00:00Z')
    );

    const del = await request.delete(`${API_URL}/api/transcript/session/${sessionId}`);
    expect(del.status()).toBe(200);

    const seeded = await request.get(`${API_URL}/api/transcript/session/session-abc123`);
    expect(seeded.status()).toBe(200);
    const body = await seeded.json();
    expect(body.session_id).toBe('session-abc123');
  });
});
