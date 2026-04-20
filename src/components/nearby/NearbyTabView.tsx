import {
    ActionSheetIOS,
    Alert,
    Dimensions,
    Linking,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Route, TabView} from 'react-native-tab-view';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';
import Constants from 'expo-constants';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import ScrollWithBusItems from '@components/nearby/ScrollWithBusItems';
import SuggestionChip from '@components/nearby/SuggestionChip';
import StateView from '@components/shared/StateView';
import type {BusStopWithBusesInfo} from '@models/bus';
import {useThemeColors} from '../../design/useThemeColors';
import {
    addServiceToFavourites,
    fetchFavouriteBuses,
    fetchNearbyStops as fetchNearbyStopsApi,
} from '../../api/busApi';
import {createPerfTimer, trackEvent} from '@utils/analytics';

const initialLayout = {width: Dimensions.get('window').width};
const DOUBLE_DECK_SUGGESTION_WINDOW_SECONDS = 10 * 60;
const DOUBLE_DECK_FILTER_AUTO_RESET_MS = 5 * 60 * 1000;
const STALE_THRESHOLD_MS = 2 * 60 * 1000;
const SWIPE_HINT_FILE_PATH =
    FileSystem.documentDirectory ?? FileSystem.cacheDirectory
        ? `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory}nearby_swipe_hint_seen.txt`
        : null;

type NearbyScreenState = 'loading' | 'success' | 'empty' | 'error' | 'needs_location';

const getDeviceId = () => {
    const rawDeviceId = Constants.deviceId ?? '666';
    const parsedId = Number.parseInt(String(rawDeviceId), 10);
    return Number.isFinite(parsedId) ? parsedId : 666;
};

const getFavouriteKey = (stopCode: string, serviceNo: string) => `${stopCode}:${serviceNo}`;

const getUpdatedAgeText = (updatedAt: Date | null, nowMs: number) => {
    if (!updatedAt) {
        return '--';
    }
    const diffMs = Math.max(nowMs - updatedAt.getTime(), 0);
    const diffMinutes = Math.floor(diffMs / 60000);
    if (diffMinutes <= 0) {
        return 'just now';
    }
    if (diffMinutes === 1) {
        return '1 min ago';
    }
    return `${diffMinutes} min ago`;
};

const getClockText = (updatedAt: Date | null) => {
    if (!updatedAt) {
        return '--:--';
    }
    return updatedAt.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'});
};

const NearbyTabView = () => {
    const [busStops, setBusStops] = useState<BusStopWithBusesInfo[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [index, setIndex] = useState(0);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [screenState, setScreenState] = useState<NearbyScreenState>('loading');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showRefreshFailureBanner, setShowRefreshFailureBanner] = useState(false);
    const [showDoubleDeckOnly, setShowDoubleDeckOnly] = useState(false);
    const [showSwipeHint, setShowSwipeHint] = useState(false);
    const [favouriteServiceKeys, setFavouriteServiceKeys] = useState<Set<string>>(new Set());
    const [nowMs, setNowMs] = useState(Date.now());
    const hasTrackedFirstResult = useRef(false);
    const busStopCountRef = useRef(0);
    const fetchPerfStopRef = useRef<null | ((resultParams?: Record<string, string | number | boolean>) => void)>(null);
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<any>();

    const currentStop = busStops[index] ?? null;
    const updatedAgeText = getUpdatedAgeText(lastUpdated, nowMs);
    const isDataStale = lastUpdated ? nowMs - lastUpdated.getTime() > STALE_THRESHOLD_MS : false;

    const shouldShowDoubleDeckSuggestion = useMemo(() => {
        if (!currentStop || showDoubleDeckOnly) {
            return false;
        }

        return currentStop.services.some((service) => {
            const eta = service.nextBus?.countDown ?? Number.POSITIVE_INFINITY;
            return service.nextBus?.type === 'DD' && eta <= DOUBLE_DECK_SUGGESTION_WINDOW_SECONDS;
        });
    }, [currentStop, showDoubleDeckOnly]);

    useEffect(() => {
        busStopCountRef.current = busStops.length;
    }, [busStops.length]);

    const loadNearbyStops = useCallback(async (options?: {manualRefresh?: boolean}) => {
        const manualRefresh = options?.manualRefresh ?? false;

        if (manualRefresh) {
            setIsRefreshing(true);
            trackEvent('nearby_refresh_pull');
        } else if (busStopCountRef.current === 0) {
            setScreenState('loading');
        }

        fetchPerfStopRef.current = createPerfTimer('nearby_fetch_duration');

        try {
            const {status} = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setBusStops([]);
                setRoutes([]);
                setScreenState('needs_location');
                fetchPerfStopRef.current?.({status: 'permission_denied'});
                return;
            }

            const {coords} = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });
            const latitude = coords.latitude;
            const longitude = coords.longitude;

            const nearbyPromise = fetchNearbyStopsApi({
                longitude,
                latitude,
                stopCount: 3,
            });

            const favouritesPromise = fetchFavouriteBuses({
                longitude,
                latitude,
                deviceId: getDeviceId(),
            }).catch((error) => {
                console.log('NearbyTabView favourites fetch error', error);
                return null;
            });

            const [nextBusStops, favouriteBuses] = await Promise.all([nearbyPromise, favouritesPromise]);

            setBusStops(nextBusStops);
            setRoutes(
                nextBusStops.map((busStop, routeIndex) => ({
                    key: routeIndex.toString(),
                    title: busStop.busStopDescription,
                }))
            );
            setIndex((prevIndex) => (nextBusStops.length > 0 ? Math.min(prevIndex, nextBusStops.length - 1) : 0));
            setLastUpdated(new Date());
            setShowRefreshFailureBanner(false);
            setScreenState(nextBusStops.length > 0 ? 'success' : 'empty');

            if (favouriteBuses) {
                const nextFavouriteKeys = new Set<string>(
                    favouriteBuses.map((item) => getFavouriteKey(item.busStop.busStopCode, item.busCode))
                );
                setFavouriteServiceKeys(nextFavouriteKeys);
            }

            fetchPerfStopRef.current?.({
                status: nextBusStops.length > 0 ? 'success' : 'empty',
                stopCount: nextBusStops.length,
            });
        } catch (error) {
            console.log('NearbyTabView fetch error', error);

            if (busStopCountRef.current > 0) {
                setShowRefreshFailureBanner(true);
                setScreenState('success');
            } else {
                setBusStops([]);
                setRoutes([]);
                setScreenState('error');
            }

            fetchPerfStopRef.current?.({status: 'error'});
        } finally {
            if (manualRefresh) {
                setIsRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        trackEvent('nearby_open');
        void loadNearbyStops();
    }, [loadNearbyStops]);

    useEffect(() => {
        if (!hasTrackedFirstResult.current && screenState === 'success' && busStops.length > 0) {
            hasTrackedFirstResult.current = true;
            trackEvent('nearby_first_card_rendered', {stopCount: busStops.length});
        }
    }, [screenState, busStops.length]);

    useEffect(() => {
        if (screenState === 'error') {
            trackEvent('state_error_shown', {screen: 'nearby'});
        }
        if (screenState === 'needs_location') {
            trackEvent('permission_state_shown', {screen: 'nearby'});
        }
    }, [screenState]);

    useEffect(() => {
        const intervalId = setInterval(() => {
            setNowMs(Date.now());
        }, 30000);

        return () => {
            clearInterval(intervalId);
        };
    }, []);

    useEffect(() => {
        if (!showDoubleDeckOnly) {
            return;
        }

        const timeoutId = setTimeout(() => {
            setShowDoubleDeckOnly(false);
        }, DOUBLE_DECK_FILTER_AUTO_RESET_MS);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [showDoubleDeckOnly]);

    useFocusEffect(
        useCallback(() => {
            return () => {
                setShowDoubleDeckOnly(false);
            };
        }, [])
    );

    useEffect(() => {
        let isMounted = true;

        const readSwipeHintState = async () => {
            if (!SWIPE_HINT_FILE_PATH) {
                setShowSwipeHint(true);
                return;
            }

            try {
                const value = await FileSystem.readAsStringAsync(SWIPE_HINT_FILE_PATH);
                const shouldShow = value.trim() !== '1';
                if (isMounted) {
                    setShowSwipeHint(shouldShow);
                }
                if (shouldShow) {
                    await FileSystem.writeAsStringAsync(SWIPE_HINT_FILE_PATH, '1');
                }
            } catch {
                if (isMounted) {
                    setShowSwipeHint(true);
                }
                try {
                    await FileSystem.writeAsStringAsync(SWIPE_HINT_FILE_PATH, '1');
                } catch {
                    // Ignore local persistence issues for non-critical hint text.
                }
            }
        };

        void readSwipeHintState();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        if (!showSwipeHint) {
            return;
        }

        const timeoutId = setTimeout(() => {
            setShowSwipeHint(false);
        }, 7000);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [showSwipeHint]);

    const showStopPicker = () => {
        if (!routes.length) {
            return;
        }

        const titles = routes.map((route) => route.title ?? 'Stop');

        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    title: 'Select stop',
                    options: [...titles, 'Cancel'],
                    cancelButtonIndex: titles.length,
                },
                (buttonIndex) => {
                    if (buttonIndex < titles.length) {
                        setIndex(buttonIndex);
                    }
                }
            );
            return;
        }

        Alert.alert('Select stop', undefined, [
            ...titles.map((title, stopIndex) => ({
                text: title ?? 'Stop',
                onPress: () => setIndex(stopIndex),
            })),
            {text: 'Cancel', style: 'cancel'},
        ]);
    };

    const openSettings = () => {
        void Linking.openSettings();
    };

    const handleToggleFavourite = async ({
        busStopCode,
        serviceNo,
        isFavourite,
    }: {
        busStopCode: string;
        serviceNo: string;
        isFavourite: boolean;
    }) => {
        try {
            await addServiceToFavourites({
                deviceId: getDeviceId(),
                busStopCode,
                serviceNo,
            });

            setFavouriteServiceKeys((prev) => {
                const next = new Set(prev);
                const key = getFavouriteKey(busStopCode, serviceNo);
                if (isFavourite) {
                    next.delete(key);
                } else {
                    next.add(key);
                }
                return next;
            });

            Alert.alert(
                isFavourite ? 'Removed favourite' : 'Added favourite',
                `Service ${serviceNo} ${isFavourite ? 'removed from' : 'added to'} favourites.`
            );
            trackEvent('nearby_favourite_toggle', {serviceNo, added: !isFavourite});
        } catch (error) {
            console.log('Failed to update favourite', error);
            Alert.alert('Unable to update favourite', 'Please try again.');
        }
    };

    const handleNotify = ({serviceNo, minutes}: {busStopCode: string; serviceNo: string; minutes: number}) => {
        trackEvent('nearby_notify_set', {serviceNo, minutes});
        Alert.alert('Reminder set', `Service ${serviceNo} will alert around ${minutes} min.`);
    };

    const renderHeader = () => {
        const stopName = currentStop?.busStopDescription ?? 'Current stop';
        const stopRoadName = currentStop?.busStopRoadName ?? 'Current location';
        const stopCode = currentStop?.busStopCode ?? '--';

        return (
            <View className="px-4" style={{paddingTop: insets.top}}>
                <Text className="text-[30px] font-extrabold" style={{color: colors.text.primary}}>
                    {`Nearby · ${stopName}`}
                </Text>
                <View className="mt-1 flex-row items-center">
                    <Text className="text-xs" style={{color: colors.text.tertiary}}>
                        {`Updated ${updatedAgeText}`}
                    </Text>
                    {isDataStale ? (
                        <Text className="ml-2 text-xs font-semibold" style={{color: colors.warning}}>
                            Stale
                        </Text>
                    ) : null}
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Change nearby stop"
                    className="mt-3 min-h-[44px] self-start rounded-full px-3 items-center justify-center"
                    onPress={showStopPicker}
                    style={({pressed}) => ({
                        opacity: pressed ? 0.88 : 1,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.surface.container,
                    })}
                >
                    <Text className="text-xs font-medium" style={{color: colors.text.secondary}}>
                        {`${stopRoadName} · Stop ${stopCode}`}
                    </Text>
                </Pressable>

                {showSwipeHint && busStops.length > 1 ? (
                    <Text className="mt-2 text-xs" style={{color: colors.text.tertiary}}>
                        Swipe left or right to switch stops
                    </Text>
                ) : null}

                {shouldShowDoubleDeckSuggestion ? (
                    <View className="mt-3">
                        <SuggestionChip
                            label="Show only double-deck"
                            onPress={() => {
                                setShowDoubleDeckOnly(true);
                                trackEvent('nearby_suggestion_chip_tap', {chip: 'double_deck'});
                            }}
                        />
                    </View>
                ) : null}

                {showRefreshFailureBanner ? (
                    <View
                        className="mt-3 rounded-xl border px-3 py-2"
                        style={{
                            borderColor: colors.warning,
                            backgroundColor: colors.surface.muted,
                        }}
                    >
                        <Text className="text-xs" style={{color: colors.text.secondary}}>
                            {`Unable to refresh. Showing last updated ${getClockText(lastUpdated)}.`}
                        </Text>
                    </View>
                ) : null}
            </View>
        );
    };

    const renderLoadingSkeleton = () => (
        <View className="flex-1" style={{backgroundColor: colors.surface.background}}>
            {renderHeader()}
            <ScrollView contentContainerStyle={{paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24}}>
                {[0, 1, 2, 3].map((item) => (
                    <View
                        key={item}
                        className={item === 0 ? 'rounded-2xl px-4 py-4' : 'mt-3 rounded-2xl px-4 py-4'}
                        style={{
                            borderWidth: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.surface.container,
                        }}
                    >
                        <View className="h-8 w-24 rounded-md" style={{backgroundColor: colors.surface.muted}} />
                        <View className="mt-3 h-6 w-16 rounded-md" style={{backgroundColor: colors.surface.muted}} />
                        <View className="mt-3 h-3 w-36 rounded-md" style={{backgroundColor: colors.surface.muted}} />
                        <View className="mt-4 h-3 w-28 rounded-md" style={{backgroundColor: colors.surface.muted}} />
                    </View>
                ))}
            </ScrollView>
        </View>
    );

    if (screenState === 'loading') {
        return renderLoadingSkeleton();
    }

    if (screenState === 'needs_location') {
        return (
            <StateView
                kind="permission"
                title="Location needed"
                message="Enable location permission to find nearby bus stops."
                primaryAction={{
                    label: 'Try again',
                    onPress: () => {
                        trackEvent('permission_retry_tap', {screen: 'nearby'});
                        void loadNearbyStops();
                    },
                }}
                secondaryAction={{
                    label: 'Open settings',
                    onPress: () => {
                        trackEvent('permission_open_settings_tap', {screen: 'nearby'});
                        openSettings();
                    },
                }}
            />
        );
    }

    if (screenState === 'error') {
        return (
            <StateView
                kind="error"
                title="Couldn’t load nearby stops"
                message="Please check your connection and try again."
                primaryAction={{
                    label: 'Retry',
                    onPress: () => {
                        trackEvent('nearby_retry_tap');
                        void loadNearbyStops();
                    },
                }}
            />
        );
    }

    if (screenState === 'empty') {
        return (
            <View className="flex-1" style={{backgroundColor: colors.surface.background}}>
                {renderHeader()}
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: 24,
                        paddingBottom: insets.bottom + 16,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshing}
                            onRefresh={() => {
                                void loadNearbyStops({manualRefresh: true});
                            }}
                            tintColor={colors.primary}
                        />
                    }
                >
                    <Text className="text-lg font-bold" style={{color: colors.text.primary}}>
                        No nearby stops
                    </Text>
                    <Text className="mt-2 text-sm text-center" style={{color: colors.text.secondary}}>
                        Pull down to refresh, or search for a destination.
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        className="mt-4 min-h-[44px] rounded-xl px-4 items-center justify-center"
                        onPress={() => navigation.navigate('SearchScreen')}
                        style={({pressed}) => ({
                            opacity: pressed ? 0.88 : 1,
                            backgroundColor: colors.surface.muted,
                        })}
                    >
                        <Text className="text-sm font-semibold" style={{color: colors.text.secondary}}>
                            Go to Search
                        </Text>
                    </Pressable>
                </ScrollView>
            </View>
        );
    }

    return (
        <View className="flex-1" style={{backgroundColor: colors.surface.background}}>
            <View className="absolute -top-24 -right-12 h-64 w-64 rounded-full bg-amber-100 opacity-70" />
            <View className="absolute top-24 -left-16 h-56 w-56 rounded-full bg-emerald-100 opacity-50" />

            {renderHeader()}

            <View className="flex-1">
                <TabView
                    navigationState={{index, routes}}
                    renderScene={({route}) => {
                        const routeIndex = Number(route.key);
                        const busStopWithBusesInfo = busStops[routeIndex];
                        if (!busStopWithBusesInfo) {
                            return (
                                <ScrollView
                                    refreshControl={
                                        <RefreshControl
                                            refreshing={isRefreshing}
                                            onRefresh={() => {
                                                void loadNearbyStops({manualRefresh: true});
                                            }}
                                            tintColor={colors.primary}
                                        />
                                    }
                                    contentContainerStyle={{
                                        paddingHorizontal: 24,
                                        paddingTop: 24,
                                    }}
                                >
                                    <Text className="text-sm" style={{color: colors.text.secondary}}>
                                        Select another stop to view arrivals.
                                    </Text>
                                </ScrollView>
                            );
                        }

                        return (
                            <ScrollWithBusItems
                                busStopWithBusesInfo={busStopWithBusesInfo}
                                showDoubleDeckOnly={showDoubleDeckOnly}
                                refreshing={isRefreshing}
                                onRefresh={() => {
                                    void loadNearbyStops({manualRefresh: true});
                                }}
                                contentPaddingBottom={insets.bottom + 20}
                                favouriteServiceKeys={favouriteServiceKeys}
                                onToggleFavourite={handleToggleFavourite}
                                onNotify={handleNotify}
                            />
                        );
                    }}
                    onIndexChange={(nextIndex) => {
                        setIndex(nextIndex);
                        trackEvent('nearby_stop_swipe', {index: nextIndex});
                    }}
                    initialLayout={initialLayout}
                    renderTabBar={() => null}
                />
            </View>
        </View>
    );
};

export default NearbyTabView;
