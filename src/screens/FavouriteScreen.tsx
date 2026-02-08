import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, RefreshControl, SafeAreaView, Text, View} from 'react-native';
import axios, {AxiosRequestConfig} from 'axios';
import FavouriteBusItem from '@components/favourite/FavouriteBusItem';
import type {NextBus} from '@components/shared/NearbyBusItem';
import StateView from '@components/shared/StateView';
import {useThemeColors} from '../design/useThemeColors';
import {trackEvent} from '@utils/analytics';
import {userFavoriteBusStopUrl} from '@utils/UrlsUtil';


interface FavouriteBus {
    busStop: BusStop;
    busCode: string;
    nextBus: NextBus;
    nextBus2: NextBus;
    nextBus3: NextBus;
}

interface BusStop {
    distanceToUser: number;
    busStopCode: string;
    roadName: string;
    description: string;
    latitude: number;
    longitude: number;
}

interface BusArrivingRequestParams {
    longitude: number;
    latitude: number;
    deviceId: number;
}

type ScreenState = 'loading' | 'success' | 'empty' | 'error';

const FavouriteScreen = () => {
    const [favouriteBuses, setFavouriteBuses] = useState<FavouriteBus[]>([]);
    const [screenState, setScreenState] = useState<ScreenState>('loading');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const colors = useThemeColors();

    const fetchFavouriteBuses = useCallback(async (isManualRefresh = false) => {
        if (isManualRefresh) {
            setIsRefreshing(true);
            trackEvent('favourite_refresh');
        } else {
            setScreenState('loading');
        }

        const params: BusArrivingRequestParams = {
            longitude: 103.9004605,
            latitude: 1.4037280,
            deviceId: 666,
        };
        const config: AxiosRequestConfig = {
            params,
        };

        try {
            const response = await axios.get<FavouriteBus[]>(userFavoriteBusStopUrl, config);
            const nextBuses = response.data ?? [];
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
        void fetchFavouriteBuses();
    }, [fetchFavouriteBuses]);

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
                        void fetchFavouriteBuses();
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
                        void fetchFavouriteBuses();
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
                        onRefresh={() => void fetchFavouriteBuses(true)}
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
