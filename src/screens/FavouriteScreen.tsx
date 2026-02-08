import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, RefreshControl, SafeAreaView, Text, View} from 'react-native';
import axios, {AxiosRequestConfig} from 'axios';
import FavouriteBusItem from '@components/favourite/FavouriteBusItem';
import type {NextBus} from '@components/shared/NearbyBusItem';
import StateView from '@components/shared/StateView';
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

    const fetchFavouriteBuses = useCallback(async (isManualRefresh = false) => {
        if (isManualRefresh) {
            setIsRefreshing(true);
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
        } catch (error) {
            console.log('FavouriteScreen fetch error', error);
            setFavouriteBuses([]);
            setScreenState('error');
        } finally {
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void fetchFavouriteBuses();
    }, [fetchFavouriteBuses]);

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
                primaryAction={{label: 'Retry', onPress: () => void fetchFavouriteBuses()}}
            />
        );
    }

    if (screenState === 'empty') {
        return (
            <StateView
                kind="empty"
                title="No favourites yet"
                message="Save a bus service from Nearby or Search to see it here."
                primaryAction={{label: 'Refresh', onPress: () => void fetchFavouriteBuses()}}
            />
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-slate-50">
            <View className="px-4 pt-3">
                <Text className="text-3xl font-extrabold text-slate-900">Favourite</Text>
                <Text className="mt-1 text-sm text-slate-500">Saved bus services and upcoming arrivals</Text>
            </View>

            <FlatList
                data={favouriteBuses}
                keyExtractor={(item) => `${item.busStop.busStopCode}-${item.busCode}`}
                contentContainerStyle={{paddingHorizontal: 12, paddingBottom: 24, paddingTop: 8}}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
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
