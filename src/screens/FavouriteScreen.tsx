import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, RefreshControl, SafeAreaView, Text, View} from 'react-native';
import FavouriteBusItem from '@components/favourite/FavouriteBusItem';
import type {FavouriteBus} from '@models/favourite';
import StateView from '@components/shared/StateView';
import {useThemeColors} from '../design/useThemeColors';
import {fetchFavouriteBuses as fetchFavouriteBusesApi} from '../api/busApi';
import {trackEvent} from '@utils/analytics';

type ScreenState = 'loading' | 'success' | 'empty' | 'error';

const FavouriteScreen = () => {
    const [favouriteBuses, setFavouriteBuses] = useState<FavouriteBus[]>([]);
    const [screenState, setScreenState] = useState<ScreenState>('loading');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const colors = useThemeColors();

    const loadFavouriteBuses = useCallback(async (isManualRefresh = false) => {
        if (isManualRefresh) {
            setIsRefreshing(true);
            trackEvent('favourite_refresh');
        } else {
            setScreenState('loading');
        }

        const requestParams = {
            longitude: 103.9004605,
            latitude: 1.4037280,
            deviceId: 666,
        };

        try {
            const nextBuses = await fetchFavouriteBusesApi(requestParams);
            setFavouriteBuses(nextBuses);
            setScreenState(nextBuses.length > 0 ? 'success' : 'empty');
            trackEvent('favourite_fetch_complete', {count: nextBuses.length});
        } catch (error) {
            console.log('FavouriteScreen fetch error', error);
            setFavouriteBuses([]);
            setScreenState('error');
        } finally {
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        trackEvent('favourite_open');
        void loadFavouriteBuses();
    }, [loadFavouriteBuses]);

    useEffect(() => {
        if (screenState === 'error') {
            trackEvent('state_error_shown', {screen: 'favourite'});
        }
    }, [screenState]);

    if (screenState === 'loading') {
        return (
            <StateView
                kind="loading"
                title="Loading favourites"
                message="Fetching your saved bus services."
            />
        );
    }

    if (screenState === 'error') {
        return (
            <StateView
                kind="error"
                title="Couldn’t load favourites"
                message="Please try again."
                primaryAction={{
                    label: 'Retry',
                    onPress: () => {
                        trackEvent('favourite_retry_tap');
                        void loadFavouriteBuses();
                    },
                }}
            />
        );
    }

    if (screenState === 'empty') {
        return (
            <StateView
                kind="empty"
                title="No favourites yet"
                message="Save a bus service from Nearby or Search to see it here."
                primaryAction={{
                    label: 'Refresh',
                    onPress: () => {
                        trackEvent('favourite_refresh');
                        void loadFavouriteBuses();
                    },
                }}
            />
        );
    }

    return (
        <SafeAreaView className="flex-1" style={{backgroundColor: colors.surface.background}}>
            <View className="px-4 pt-3">
                <Text className="text-3xl font-extrabold" style={{color: colors.text.primary}}>Favourite</Text>
                <Text className="mt-1 text-sm" style={{color: colors.text.tertiary}}>
                    Saved bus services and upcoming arrivals
                </Text>
            </View>

            <FlatList
                data={favouriteBuses}
                keyExtractor={(item) => `${item.busStop.busStopCode}-${item.busCode}`}
                contentContainerStyle={{paddingHorizontal: 12, paddingBottom: 24, paddingTop: 8}}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        tintColor={colors.primary}
                        onRefresh={() => void loadFavouriteBuses(true)}
                    />
                }
                renderItem={({item}) => (
                    <FavouriteBusItem
                        serviceNo={item.busCode}
                        operator=""
                        nextBus={item.nextBus}
                        nextBus2={item.nextBus2}
                        nextBus3={item.nextBus3}
                    />
                )}
            />
        </SafeAreaView>
    );
};

export default FavouriteScreen;
