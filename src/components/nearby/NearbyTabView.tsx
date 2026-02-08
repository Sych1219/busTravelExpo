import {
    ActionSheetIOS,
    Alert,
    Dimensions,
    Linking,
    Platform,
    Pressable,
    Text,
    View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React, {useEffect, useRef, useState} from 'react';
import {Route, TabView} from 'react-native-tab-view';
import axios from 'axios';
import * as Location from 'expo-location';
import {useNavigation} from '@react-navigation/native';
import ScrollWithBusItems from '@components/nearby/ScrollWithBusItems';
import StateView from '@components/shared/StateView';
import {AppCard, AppChip} from '@components/ui';
import {useThemeColors} from '../../design/useThemeColors';
import {BusStopWithBusesInfoProps} from '../../screens/NearbyScreen';
import {createPerfTimer, trackEvent} from '@utils/analytics';
import {busArrivingInfoUrl} from '@utils/UrlsUtil';

// Define your initial state for the tab index and routes
const initialLayout = {width: Dimensions.get('window').width};
type FilterMode = 'all' | 'double';
type NearbyScreenState = 'loading' | 'success' | 'empty' | 'error' | 'needs_location';

const NearbyTabView = () => {
    const [busStops, setBusStops] = useState<BusStopWithBusesInfoProps[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [index, setIndex] = useState(0);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [filterMode, setFilterMode] = useState<FilterMode>('all');
    const [screenState, setScreenState] = useState<NearbyScreenState>('loading');
    const hasTrackedFirstResult = useRef(false);
    const fetchPerfStopRef = useRef<null | ((resultParams?: Record<string, string | number | boolean>) => void)>(null);
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<any>();

    const fetchNearbyStops = async () => {
        setScreenState('loading');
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

            const {data} = await axios.get<BusStopWithBusesInfoProps[]>(busArrivingInfoUrl, {
                params: {
                    longitude,
                    latitude,
                    stopCount: 3,
                },
            });

            const nextBusStops = data ?? [];
            setBusStops(nextBusStops);
            setRoutes(nextBusStops.map((busStop, routeIndex) => ({
                    key: routeIndex.toString(),
                    title: busStop.busStopDescription,
                }))
            );
            setLastUpdated(new Date());
            setIndex(0);
            setScreenState(nextBusStops.length > 0 ? 'success' : 'empty');
            fetchPerfStopRef.current?.({
                status: nextBusStops.length > 0 ? 'success' : 'empty',
                stopCount: nextBusStops.length,
            });
        } catch (error) {
            console.log('NearbyTabView fetch error', error);
            setBusStops([]);
            setRoutes([]);
            setScreenState('error');
            fetchPerfStopRef.current?.({status: 'error'});
        }
    };

    useEffect(() => {
        trackEvent('nearby_open');
        void fetchNearbyStops();
    }, []);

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

    const currentStop = busStops[index] ?? null;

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
        } else {
            Alert.alert('Select stop', undefined, [
                ...titles.map((title, stopIndex) => ({
                    text: title ?? 'Stop',
                    onPress: () => setIndex(stopIndex),
                })),
                {text: 'Cancel', style: 'cancel'},
            ]);
        }
    };

    const formatTime = (date: Date | null) => {
        if (!date) return '--:--';
        return date.toLocaleTimeString('en-US', {hour12: false, hour: '2-digit', minute: '2-digit'});
    };

    const openSettings = () => {
        void Linking.openSettings();
    };

    if (screenState === 'loading') {
        return (
            <StateView
                kind="loading"
                title="Loading nearby buses"
                message="Getting your location and fetching arrivals."
            />
        );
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
                        void fetchNearbyStops();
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
                        void fetchNearbyStops();
                    },
                }}
            />
        );
    }

    if (screenState === 'empty') {
        return (
            <StateView
                kind="empty"
                title="No nearby stops"
                message="Try refreshing or search for a destination instead."
                primaryAction={{
                    label: 'Refresh',
                    onPress: () => {
                        trackEvent('nearby_refresh_tap');
                        void fetchNearbyStops();
                    },
                }}
                secondaryAction={{
                    label: 'Go to Search',
                    onPress: () => {
                        trackEvent('nearby_go_search_tap');
                        navigation.navigate('SearchScreen');
                    },
                }}
            />
        );
    }

    return (
        <View className="flex-1" style={{backgroundColor: colors.surface.background}}>
            <View className="absolute -top-24 -right-12 h-64 w-64 rounded-full bg-amber-100 opacity-70" />
            <View className="absolute top-24 -left-16 h-56 w-56 rounded-full bg-emerald-100 opacity-50" />

            <View className="px-4" style={{paddingTop: insets.top}}>
                <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                        <Text className="text-3xl font-extrabold" style={{color: colors.text.primary}}>
                            Nearby
                        </Text>
                        <Text className="mt-1 text-xs" style={{color: colors.text.tertiary}}>
                            Updated: {formatTime(lastUpdated)} · {currentStop?.busStopRoadName ?? 'Current location'}
                        </Text>
                    </View>
                    <View className="flex-row items-center space-x-2">
                        <AppChip
                            label="Search"
                            accessibilityLabel="Open search tab"
                            onPress={() => {
                                trackEvent('nearby_search_tap');
                                navigation.navigate('SearchScreen');
                            }}
                        />
                        <AppChip
                            label="Refresh"
                            accessibilityLabel="Refresh nearby bus arrivals"
                            onPress={() => {
                                trackEvent('nearby_refresh_tap');
                                void fetchNearbyStops();
                            }}
                        />
                    </View>
                </View>

                <View
                    className="mt-4 flex-row rounded-full p-1"
                    style={{backgroundColor: colors.surface.muted}}
                >
                    <View className="flex-1 pr-1">
                        <AppChip
                            label="All buses"
                            selected={filterMode === 'all'}
                            onPress={() => setFilterMode('all')}
                        />
                    </View>
                    <View className="flex-1 pl-1">
                        <AppChip
                            label="Double deck"
                            selected={filterMode === 'double'}
                            onPress={() => setFilterMode('double')}
                        />
                    </View>
                </View>

                <AppCard variant="outlined" className="mt-4 px-4 py-3">
                    <View className="flex-row items-center justify-between">
                        <View className="flex-1 pr-3">
                            <Text className="text-lg font-bold" style={{color: colors.text.primary}}>
                                {currentStop?.busStopDescription ?? 'Nearby stops'}
                            </Text>
                            <Text className="mt-1 text-xs" style={{color: colors.text.tertiary}}>
                                {currentStop?.busStopRoadName ?? 'Road'}
                                {currentStop?.busStopCode ? ` · Stop Code ${currentStop.busStopCode}` : ''}
                            </Text>
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Change bus stop"
                            className="min-h-[44px] rounded-full px-4 items-center justify-center"
                            onPress={showStopPicker}
                            style={({pressed}) => ({
                                opacity: pressed ? 0.85 : 1,
                                backgroundColor: colors.text.primary,
                            })}
                        >
                            <Text className="text-sm font-semibold" style={{color: colors.text.onPrimary}}>
                                Change stop
                            </Text>
                        </Pressable>
                    </View>
                    <Text className="mt-2 text-xs" style={{color: colors.text.tertiary}}>
                        Swipe left or right to switch stops
                    </Text>
                </AppCard>
            </View>

            <View className="flex-1">
                <TabView
                    navigationState={{index, routes}}
                    renderScene={({route}) => {
                        const routeIndex = Number(route.key);
                        const busStopWithBusesInfo = busStops[routeIndex];
                        if (!busStopWithBusesInfo) {
                            return (
                                <StateView
                                    kind="empty"
                                    title="No services at this stop"
                                    message="Select another stop to view arrivals."
                                />
                            );
                        }
                        return (
                            <ScrollWithBusItems
                                busStopWithBusesInfo={busStopWithBusesInfo}
                                filterMode={filterMode}
                            />
                        );
                    }}
                    onIndexChange={setIndex}
                    initialLayout={initialLayout}
                    renderTabBar={() => null}
                />
            </View>
        </View>
    );
};

export default NearbyTabView;
