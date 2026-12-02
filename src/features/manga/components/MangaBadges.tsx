/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { styled } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useLingui } from '@lingui/react/macro';
import type { MangaCardMode } from '@/features/manga/Manga.types.ts';
import { MediaQuery } from '@/base/utils/MediaQuery.tsx';
import { useMetadataServerSettings } from '@/features/settings/services/ServerSettingsMetadata.ts';
import { MUIUtil } from '@/lib/mui/MUI.util.ts';
import { CustomTooltip } from '@/base/components/CustomTooltip.tsx';
import SyncIcon from '@mui/icons-material/Sync';

const BadgeContainer = styled('div')(({ theme }) => ({
    display: 'flex',
    height: 'fit-content',
    borderRadius: theme.vars.shape.borderRadius,
    overflow: 'hidden',
}));

const Badge = styled(Typography)(({ theme }) => ({
    color: theme.vars.palette.primary.contrastText,
    paddingInline: theme.spacing(0.3),
}));

export const MangaBadges = ({
    inLibraryIndicator,
    updateLibraryState,
    isInLibrary,
    hasTracker,
    categories,
    readChaptersCount,
    downloadChaptersCount,
    totalChaptersCount,
    mode,
}: {
    inLibraryIndicator?: boolean;
    updateLibraryState: () => void;
    isInLibrary: boolean;
    hasTracker: boolean;
    categories?: { id: number; name: string }[];
    readChaptersCount?: number;
    downloadChaptersCount?: number;
    totalChaptersCount?: number;
    mode: MangaCardMode;
}) => {
    const { t } = useLingui();

    const isTouchDevice = MediaQuery.useIsTouchDevice();

    const {
        settings: { showReadChaptersBadge, showDownloadChaptersBadge, showTotalChaptersBadge },
    } = useMetadataServerSettings();

    return (
        <BadgeContainer>
            {!isTouchDevice && inLibraryIndicator && mode === 'source' && (
                <Button
                    className="source-manga-library-state-button"
                    component="div"
                    variant="contained"
                    size="small"
                    {...MUIUtil.preventRippleProp()}
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        updateLibraryState();
                    }}
                    sx={{
                        display: 'none',
                    }}
                    color={isInLibrary ? 'error' : 'primary'}
                >
                    {isInLibrary ? t`Remove from the library` : t`Add To Library`}
                </Button>
            )}
            {inLibraryIndicator && isInLibrary && (
                <>
                    <Typography
                        className="source-manga-library-state-indicator"
                        sx={{ backgroundColor: 'primary.dark', color: 'primary.contrastText', p: 0.3 }}
                    >
                        {t`In Library`}
                    </Typography>
                    {mode === 'source' &&
                        categories?.map((category) => (
                            <Typography
                                key={category.id}
                                className="source-manga-library-state-indicator"
                                sx={{
                                    backgroundColor: 'secondary.dark',
                                    color: 'secondary.contrastText',
                                    p: 0.3,
                                }}
                            >
                                {category.name}
                            </Typography>
                        ))}
                </>
            )}
            {mode === 'source' && hasTracker && (
                <CustomTooltip title={t`Tracked`}>
                    <Typography
                        className="source-manga-library-state-indicator"
                        sx={{
                            backgroundColor: 'info.dark',
                            color: 'info.contrastText',
                            p: 0.3,
                            display: 'flex',
                            alignItems: 'center',
                        }}
                    >
                        <SyncIcon sx={{ fontSize: '1rem' }} />
                    </Typography>
                </CustomTooltip>
            )}
            {((showReadChaptersBadge && mode === 'default') || mode === 'duplicate') &&
                (readChaptersCount ?? 0) > 0 && (
                    <CustomTooltip title={t`Read chapters`}>
                        <Badge sx={{ backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                            {readChaptersCount} 👁
                        </Badge>
                    </CustomTooltip>
                )}
            {((showDownloadChaptersBadge && mode === 'default') || mode === 'duplicate') &&
                (downloadChaptersCount ?? 0) > 0 && (
                    <CustomTooltip title={t`Downloaded chapters`}>
                        <Badge sx={{ backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                            {downloadChaptersCount} ↓
                        </Badge>
                    </CustomTooltip>
                )}
            {((showTotalChaptersBadge && mode === 'default') || mode === 'duplicate') &&
                (totalChaptersCount ?? 0) > 0 && (
                    <CustomTooltip title={t`Total chapters`}>
                        <Badge sx={{ backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                            {totalChaptersCount} 🗒
                        </Badge>
                    </CustomTooltip>
                )}
        </BadgeContainer>
    );
};
