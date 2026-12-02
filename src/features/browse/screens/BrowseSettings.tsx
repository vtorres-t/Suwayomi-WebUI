/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { useState } from 'react';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Switch from '@mui/material/Switch';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import FormGroup from '@mui/material/FormGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import { useLingui } from '@lingui/react/macro';
import { plural } from '@lingui/core/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { NumberSetting } from '@/base/components/settings/NumberSetting.tsx';
import { TextSetting } from '@/base/components/settings/text/TextSetting.tsx';
import {
    createUpdateMetadataServerSettings,
    useMetadataServerSettings,
} from '@/features/settings/services/ServerSettingsMetadata.ts';
import { LoadingPlaceholder } from '@/base/components/feedback/LoadingPlaceholder.tsx';
import { EmptyViewAbsoluteCentered } from '@/base/components/feedback/EmptyViewAbsoluteCentered.tsx';
import { defaultPromiseErrorHandler } from '@/lib/DefaultPromiseErrorHandler.ts';
import type { ServerSettings as GqlServerSettings } from '@/features/settings/Settings.types.ts';
import type {
    GetCategoriesSettingsQuery,
    GetCategoriesSettingsQueryVariables,
} from '@/lib/graphql/generated/graphql.ts';
import { GET_CATEGORIES_SETTINGS } from '@/lib/graphql/category/CategoryQuery.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { useAppTitle } from '@/features/navigation-bar/hooks/useAppTitle.ts';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { ListSubheader } from '@/base/components/lists/ListSubheader.tsx';
import { ListItemLink } from '@/base/components/lists/ListItemLink.tsx';
import { AppRoutes } from '@/base/AppRoute.constants.ts';
import { Notifications } from '@/base/notification/Notifications.ts';
import type { MetadataBrowseSettings } from '@/features/browse/Browse.types.ts';

type ExtensionsSettings = Pick<GqlServerSettings, 'maxSourcesInParallel' | 'localSourcePath'>;

export const BrowseSettings = () => {
    const { t } = useLingui();

    useAppTitle(t`Browse`);

    const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

    const { data, loading, error, refetch } = requestManager.useGetServerSettings();
    const [mutateSettings] = requestManager.useUpdateServerSettings();
    const extensionStoresRequest = requestManager.useGetExtensionStores();
    const categoriesRequest = requestManager.useGetCategories<
        GetCategoriesSettingsQuery,
        GetCategoriesSettingsQueryVariables
    >(GET_CATEGORIES_SETTINGS);

    const extensionStoreCount = extensionStoresRequest.data?.extensionStores.totalCount;
    const categories = categoriesRequest.data?.categories.nodes ?? [];

    const updateSetting = <Setting extends keyof ExtensionsSettings>(
        setting: Setting,
        value: ExtensionsSettings[Setting],
    ) => {
        mutateSettings({ variables: { input: { settings: { [setting]: value } } } }).catch((e) =>
            Notifications.error(t`Failed to save changes`, getErrorMessage(e)),
        );
    };

    const {
        settings: { hideLibraryEntries, hideSourceCategories, showNsfw },
    } = useMetadataServerSettings();
    const updateMetadataServerSettings = createUpdateMetadataServerSettings<keyof MetadataBrowseSettings>((e) =>
        Notifications.error(t`Failed to save changes`, getErrorMessage(e)),
    );

    if (loading || categoriesRequest.loading) {
        return <LoadingPlaceholder />;
    }

    const anyError = error ?? categoriesRequest.error;
    if (anyError) {
        return (
            <EmptyViewAbsoluteCentered
                message={t`Unable to load data`}
                messageExtra={getErrorMessage(anyError)}
                retry={() => {
                    if (error) {
                        refetch().catch(defaultPromiseErrorHandler('BrowseSettings::refetch'));
                    }
                    if (categoriesRequest.error) {
                        categoriesRequest
                            .refetch()
                            .catch(defaultPromiseErrorHandler('BrowseSettings::refetchCategories'));
                    }
                }}
            />
        );
    }

    const serverSettings = data!.settings;

    const selectedCategoriesNames = categories
        .filter((category) => hideSourceCategories.includes(category.id))
        .map((category) => category.name)
        .join(', ');

    const handleToggleCategory = (categoryId: number) => {
        const nextCategories = hideSourceCategories.includes(categoryId)
            ? hideSourceCategories.filter((id) => id !== categoryId)
            : [...hideSourceCategories, categoryId];

        updateMetadataServerSettings('hideSourceCategories', nextCategories);
    };

    return (
        <>
            <List sx={{ pt: 0 }}>
                <List
                    subheader={
                        <ListSubheader component="div" id="browse-settings-source">
                            {t`Sources`}
                        </ListSubheader>
                    }
                    sx={{ pb: 0 }}
                >
                    <ListItem>
                        <ListItemText primary={t`Hide entries already in library`} />
                        <Switch
                            edge="end"
                            checked={hideLibraryEntries}
                            onChange={() => updateMetadataServerSettings('hideLibraryEntries', !hideLibraryEntries)}
                        />
                    </ListItem>
                    <ListItemButton onClick={() => setIsCategoryDialogOpen(true)}>
                        <ListItemText
                            primary={t`Hide entries from categories`}
                            secondary={selectedCategoriesNames.length ? selectedCategoriesNames : t`None`}
                        />
                    </ListItemButton>
                    <NumberSetting
                        settingTitle={t`Parallel source requests`}
                        settingValue={plural(serverSettings.maxSourcesInParallel, {
                            one: '# Source',
                            other: '# Sources',
                        })}
                        valueUnit={t`Source`}
                        value={serverSettings.maxSourcesInParallel}
                        defaultValue={6}
                        minValue={1}
                        maxValue={20}
                        showSlider
                        stepSize={1}
                        handleUpdate={(parallelSources) => updateSetting('maxSourcesInParallel', parallelSources)}
                    />
                    <ListItemLink to={AppRoutes.settings.children.browse.children.extensionStores.path}>
                        <ListItemText
                            primary={t`Extension stores`}
                            secondary={
                                !!extensionStoreCount &&
                                plural(extensionStoreCount, {
                                    one: '# extension store',
                                    other: '# extension stores',
                                })
                            }
                        />
                    </ListItemLink>
                    <TextSetting
                        settingName={t`Local source location`}
                        dialogDescription={t`The path to the directory on the server where local source files are saved in`}
                        value={serverSettings.localSourcePath}
                        settingDescription={
                            serverSettings.localSourcePath.length ? serverSettings.localSourcePath : t`Default`
                        }
                        handleChange={(path) => updateSetting('localSourcePath', path)}
                    />
                </List>
                <List
                    subheader={
                        <ListSubheader component="div" id="browse-settings-source">
                            {t`NSFW (18+) sources`}
                        </ListSubheader>
                    }
                >
                    <ListItem>
                        <ListItemText primary={t`Show in sources and extensions lists`} />
                        <Switch
                            edge="end"
                            checked={showNsfw}
                            onChange={() => updateMetadataServerSettings('showNsfw', !showNsfw)}
                        />
                    </ListItem>
                    <Stack sx={{ px: 2, gap: 1 }}>
                        <ErrorOutlineOutlinedIcon />
                        <Typography color="textSecondary">{t`This does not prevent unofficial or potentially incorrectly flagged extensions from surfacing NSFW (18+) content within the app.`}</Typography>
                    </Stack>
                </List>
            </List>
            <Dialog open={isCategoryDialogOpen} onClose={() => setIsCategoryDialogOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>{t`Hide entries from categories`}</DialogTitle>
                <DialogContent dividers>
                    <FormGroup>
                        {categories.map((category) => (
                            <FormControlLabel
                                key={category.id}
                                control={
                                    <Checkbox
                                        checked={hideSourceCategories.includes(category.id)}
                                        onChange={() => handleToggleCategory(category.id)}
                                    />
                                }
                                label={category.name}
                            />
                        ))}
                    </FormGroup>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIsCategoryDialogOpen(false)}>{t`Close`}</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};
