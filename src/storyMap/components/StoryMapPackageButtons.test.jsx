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

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from 'terraso-web-client/tests/utils';

import StoryMapDownloadButton from 'terraso-web-client/storyMap/components/StoryMapDownloadButton';
import StoryMapUploadButton from 'terraso-web-client/storyMap/components/StoryMapUploadButton';
import * as storyMapService from 'terraso-web-client/storyMap/storyMapService';

jest.mock('terraso-client-shared/terrasoApi/api');

jest.mock('terraso-web-client/storyMap/storyMapService', () => ({
  ...jest.requireActual('terraso-web-client/storyMap/storyMapService'),
  exportStoryMap: jest.fn(),
  importStoryMap: jest.fn(),
}));

const mockNavigate = jest.fn();
jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: () => mockNavigate,
}));

const owner = { id: 'user-1', email: 'owner@example.test' };
const account = { currentUser: { data: owner } };

beforeEach(() => {
  jest.clearAllMocks();
});

test('StoryMapUploadButton: uploads the chosen package and opens the editor', async () => {
  storyMapService.importStoryMap.mockResolvedValue({
    id: 'new-id',
    slug: 'new-slug',
    story_map_id: 'abc123',
  });
  await render(<StoryMapUploadButton />, { account });
  const file = new File(['zip'], 'story.zip', { type: 'application/zip' });

  fireEvent.change(screen.getByTestId('story-map-upload-input'), {
    target: { files: [file] },
  });

  await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
  expect(storyMapService.importStoryMap.mock.calls[0][0]).toEqual({ file });
  expect(mockNavigate).toHaveBeenCalledWith(
    '/tools/story-maps/abc123/new-slug/edit'
  );
});

test('StoryMapUploadButton: stays on the page when the server rejects the package', async () => {
  storyMapService.importStoryMap.mockRejectedValue([
    'storyMap.package_error.not_a_zip',
  ]);
  await render(<StoryMapUploadButton />, { account });

  fireEvent.change(screen.getByTestId('story-map-upload-input'), {
    target: { files: [new File(['x'], 'x.zip')] },
  });

  expect(
    await screen.findByText('This file is not a story map package.')
  ).toBeInTheDocument();
  expect(mockNavigate).not.toHaveBeenCalled();
});

test('StoryMapDownloadButton: an owner can download a copy', async () => {
  storyMapService.exportStoryMap.mockResolvedValue({ id: 'sm-1' });
  const storyMap = {
    id: 'sm-1',
    slug: 'my-story',
    title: 'My story',
    createdBy: { id: owner.id },
  };
  await render(<StoryMapDownloadButton storyMap={storyMap} />, { account });

  fireEvent.click(
    await screen.findByRole('button', { name: 'Download a copy' })
  );

  await waitFor(() =>
    expect(storyMapService.exportStoryMap).toHaveBeenCalled()
  );
  expect(storyMapService.exportStoryMap.mock.calls[0][0]).toEqual({
    storyMap: expect.objectContaining({ id: 'sm-1' }),
  });
});

test('StoryMapDownloadButton: someone who cannot edit the story map gets no button', async () => {
  const storyMap = {
    id: 'sm-1',
    slug: 'my-story',
    title: 'My story',
    createdBy: { id: 'someone-else' },
  };
  await render(<StoryMapDownloadButton storyMap={storyMap} />, { account });

  expect(
    screen.queryByRole('button', { name: 'Download a copy' })
  ).not.toBeInTheDocument();
});

test('StoryMapDownloadButton: an approved editor on the home list can download a copy', async () => {
  const storyMap = {
    id: 'sm-1',
    slug: 'my-story',
    title: 'My story',
    createdBy: { id: 'someone-else' },
    membershipInfo: {
      accountMembership: {
        userRole: 'editor',
        membershipStatus: 'APPROVED',
      },
    },
  };
  await render(<StoryMapDownloadButton storyMap={storyMap} />, { account });

  expect(
    await screen.findByRole('button', { name: 'Download a copy' })
  ).toBeInTheDocument();
});
