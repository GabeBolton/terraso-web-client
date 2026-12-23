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

import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useDispatch } from 'terraso-web-client/terrasoApi/store';
import UploadIcon from '@mui/icons-material/Upload';

import Button from 'terraso-web-client/common/components/Button';
import { importStoryMap } from 'terraso-web-client/storyMap/storyMapSlice';
import { generateStoryMapEditUrl } from 'terraso-web-client/storyMap/storyMapUtils';

const StoryMapUploadButton = props => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const onFileSelected = useCallback(
    event => {
      const [file] = event.target.files;
      event.target.value = '';
      if (!file) {
        return;
      }
      setUploading(true);
      dispatch(importStoryMap({ file }))
        .then(result => {
          if (result?.meta?.requestStatus !== 'fulfilled') {
            return;
          }
          const { slug, story_map_id: storyMapId } = result.payload;
          navigate(generateStoryMapEditUrl({ slug, storyMapId }));
        })
        .finally(() => setUploading(false));
    },
    [dispatch, navigate]
  );

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        hidden
        data-testid="story-map-upload-input"
        aria-label={t('storyMap.upload_input_label')}
        onChange={onFileSelected}
      />
      <Button
        variant="outlined"
        startIcon={<UploadIcon />}
        loading={uploading}
        onClick={() => inputRef.current?.click()}
        {...props}
      >
        {t('storyMap.upload_button')}
      </Button>
    </>
  );
};

export default StoryMapUploadButton;
