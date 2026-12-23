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

import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DownloadIcon from '@mui/icons-material/Download';
import { Box } from '@mui/material';
import { useDispatch } from 'terraso-web-client/terrasoApi/store';

import Button from 'terraso-web-client/common/components/Button';
import Restricted from 'terraso-web-client/permissions/components/Restricted';
import { exportStoryMap } from 'terraso-web-client/storyMap/storyMapSlice';

const StoryMapDownloadButton = ({ storyMap, disabled, ...buttonProps }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [downloading, setDownloading] = useState(false);
  const resource = useMemo(
    () => ({
      ...storyMap,
      accountMembership:
        storyMap.accountMembership ?? storyMap.membershipInfo?.accountMembership,
    }),
    [storyMap]
  );

  const onDownload = useCallback(() => {
    setDownloading(true);
    dispatch(exportStoryMap({ storyMap })).finally(() =>
      setDownloading(false)
    );
  }, [dispatch, storyMap]);

  return (
    <Restricted
      permission="storyMap.change"
      resource={resource}
      FallbackComponent={Box}
    >
      <Button
        size="medium"
        variant="outlined"
        startIcon={<DownloadIcon />}
        onClick={onDownload}
        loading={downloading}
        disabled={disabled}
        {...buttonProps}
      >
        {t('storyMap.download_copy_button')}
      </Button>
    </Restricted>
  );
};

export default StoryMapDownloadButton;
