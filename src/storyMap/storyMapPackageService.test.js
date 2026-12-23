/*
 * Copyright © 2026 Technology Matters
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see https://www.gnu.org/licenses/.
 */

import { getAuthHeaders } from 'terraso-client-shared/account/auth';
import { UNAUTHENTICATED } from 'terraso-client-shared/account/authConstants';

import { downloadBlob } from 'terraso-web-client/common/fileUtils';
import en from 'terraso-web-client/localization/locales/en-US.json';
import es from 'terraso-web-client/localization/locales/es-ES.json';
import {
  exportStoryMap,
  importStoryMap,
  PACKAGE_ERROR_CODES,
} from 'terraso-web-client/storyMap/storyMapService';

jest.mock('terraso-client-shared/terrasoApi/api');
jest.mock('terraso-client-shared/account/auth', () => ({
  getAuthHeaders: jest.fn(),
}));
jest.mock('terraso-client-shared/config', () => ({
  ...jest.requireActual('terraso-client-shared/config'),
  getAPIConfig: () => ({ terrasoAPIURL: 'https://api.example.test' }),
}));
jest.mock('terraso-web-client/common/fileUtils', () => ({
  downloadBlob: jest.fn(),
}));

const errorResponse = (status, code) => ({
  ok: false,
  status,
  json: () =>
    Promise.resolve({
      errors: [{ message: [{ code, context: { model: 'StoryMap' } }] }],
    }),
});

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
  getAuthHeaders.mockResolvedValue({ Authorization: 'Bearer abc' });
});

test('exportStoryMap requests the package with the user credentials and saves it', async () => {
  const blob = new Blob(['zip']);
  global.fetch.mockResolvedValue({
    ok: true,
    blob: () => Promise.resolve(blob),
    headers: {
      get: () => 'attachment; filename="my-story.terraso-story-map.zip"',
    },
  });

  const result = await exportStoryMap({ storyMap: { id: 'abc', slug: 'x' } });

  expect(global.fetch).toHaveBeenCalledWith(
    'https://api.example.test/story-map/export/abc/',
    { headers: { Authorization: 'Bearer abc' } }
  );
  expect(downloadBlob).toHaveBeenCalledWith(
    blob,
    'my-story.terraso-story-map.zip'
  );
  expect(result).toEqual({
    id: 'abc',
    fileName: 'my-story.terraso-story-map.zip',
  });
});

test('exportStoryMap names the file from the slug when the server gives no name', async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    blob: () => Promise.resolve(new Blob(['zip'])),
    headers: { get: () => null },
  });

  await exportStoryMap({ storyMap: { id: 'abc', slug: 'my-story' } });

  expect(downloadBlob).toHaveBeenCalledWith(
    expect.any(Blob),
    'my-story.terraso-story-map.zip'
  );
});

test('exportStoryMap rejects with a translatable key and saves nothing on a server error', async () => {
  global.fetch.mockResolvedValue(errorResponse(409, 'layer_unavailable'));

  await expect(exportStoryMap({ storyMap: { id: 'abc' } })).rejects.toEqual([
    'storyMap.package_error.layer_unavailable',
  ]);
  expect(downloadBlob).not.toHaveBeenCalled();
});

test('importStoryMap posts the package as multipart form data and returns the new story map', async () => {
  const created = { id: 'new-id', slug: 'new-slug', story_map_id: 'abc123' };
  global.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(created),
  });
  const file = new File(['zip'], 'story.zip', { type: 'application/zip' });

  const result = await importStoryMap({ file, title: 'Copy' });

  expect(result).toEqual(created);
  const [url, init] = global.fetch.mock.calls[0];
  expect(url).toBe('https://api.example.test/story-map/import/');
  expect(init.method).toBe('POST');
  expect(init.headers).toEqual({ Authorization: 'Bearer abc' });
  expect(init.body.get('file').name).toBe('story.zip');
  expect(init.body.get('publish')).toBe('false');
  expect(init.body.get('title')).toBe('Copy');
});

test.each([
  ['unsupported_version', 'storyMap.package_error.unsupported_version'],
  ['not_a_zip', 'storyMap.package_error.not_a_zip'],
  ['something_new', 'storyMap.package_error.unknown'],
])('importStoryMap maps the server error %s', async (code, key) => {
  global.fetch.mockResolvedValue(errorResponse(400, code));

  await expect(
    importStoryMap({ file: new File(['x'], 'x.zip') })
  ).rejects.toEqual([key]);
});

test('importStoryMap treats an unreadable error body as unknown', async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    status: 502,
    json: () => Promise.reject(new Error('not json')),
  });

  await expect(
    importStoryMap({ file: new File(['x'], 'x.zip') })
  ).rejects.toEqual(['storyMap.package_error.unknown']);
});

test.each([
  ['exportStoryMap', () => exportStoryMap({ storyMap: { id: 'abc' } })],
  ['importStoryMap', () => importStoryMap({ file: new File(['x'], 'x.zip') })],
])(
  '%s reports an expired sign-in so the token is refreshed and the request retried',
  async (_name, call) => {
    global.fetch.mockResolvedValue({ ok: false, status: 401 });

    await expect(call()).rejects.toEqual(UNAUTHENTICATED);
  }
);

test('importStoryMap reports a failed request', async () => {
  global.fetch.mockRejectedValue(new TypeError('network'));

  await expect(
    importStoryMap({ file: new File(['x'], 'x.zip') })
  ).rejects.toEqual(['terraso_api.error_request_response']);
});

test.each([
  ['en-US', en],
  ['es-ES', es],
])('%s translates every package error the server can send', (_name, locale) => {
  const messages = locale.storyMap.package_error;
  [...PACKAGE_ERROR_CODES, 'unknown'].forEach(code => {
    expect(messages[code]).toEqual(expect.any(String));
  });
});
