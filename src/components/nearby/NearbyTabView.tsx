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
import React, {useEffect, useState} from 'react';
import {Route, TabView} from 'react-native-tab-view';
import axios from 'axios';
import * as Location from 'expo-location';
import {useNavigation} from '@react-navigation/native';
import ScrollWithBusItems from '@components/nearby/ScrollWithBusItems';
import StateView from '@components/shared/StateView';
import {BusStopWithBusesInfoProps} from '../../screens/NearbyScreen';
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
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<any>();

    const fetchNearbyStops = async () => {
        setScreenState('loading');
        try {
            const {status} = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setBusStops([]);
                setRoutes([]);
                setScreenState('needs_location');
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
        } catch (error) {
            console.log('NearbyTabView fetch error', error);
            setBusStops([]);
            setRoutes([]);
            setScreenState('error');
        }
    };

    useEffect(() => {
        void fetchNearbyStops();
    }, []);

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
                primaryAction={{label: 'Try again', onPress: () => void fetchNearbyStops()}}
                secondaryAction={{label: 'Open settings', onPress: openSettings}}
            />
        );
    }

    if (screenState === 'error') {
        return (
            <StateView
                kind="error"
                title="Couldn’t load nearby stops"
                message="Please check your connection and try again."
                primaryAction={{label: 'Retry', onPress: () => void fetchNearbyStops()}}
            />
        );
    }

    if (screenState === 'empty') {
        return (
            <StateView
                kind="empty"
                title="No nearby stops"
                message="Try refreshing or search for a destination instead."
                primaryAction={{label: 'Refresh', onPress: () => void fetchNearbyStops()}}
                secondaryAction={{label: 'Go to Search', onPress: () => navigation.navigate('SearchScreen')}}
            />
        );
    }

    return (
        <View className="flex-1 bg-slate-50">
            <View className="absolute -top-24 -right-12 h-64 w-64 rounded-full bg-amber-100 opacity-70" />
            <View className="absolute top-24 -left-16 h-56 w-56 rounded-full bg-emerald-100 opacity-50" />

            <View className="px-4" style={{paddingTop: insets.top}}>
                <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                        <Text className="text-3xl font-extrabold text-slate-900">Nearby</Text>
                        <Text className="mt-1 text-xs text-slate-500">
                            Updated: {formatTime(lastUpdated)} · {currentStop?.busStopRoadName ?? 'Current location'}
                        </Text>
                    </View>
                    <View className="flex-row items-center space-x-2">
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Open search tab"
                            className="min-h-[44px] rounded-full bg-white px-4 items-center justify-center"
                            onPress={() => navigation.navigate('SearchScreen')}
                            style={({pressed}) => ({transform: [{scale: pressed ? 0.98 : 1}]})}
                        >
                            <Text className="text-sm font-semibold text-slate-700">Search</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Refresh nearby bus arrivals"
                            className="min-h-[44px] rounded-full bg-white px-4 items-center justify-center"
                            onPress={() => void fetchNearbyStops()}
                            style={({pressed}) => ({transform: [{scale: pressed ? 0.98 : 1}]})}
                        >
                            <Text className="text-sm font-semibold text-slate-700">Refresh</Text>
                        </Pressable>
                    </View>
                </View>

                <View className="mt-4 flex-row rounded-full bg-slate-100 p-1">
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{selected: filterMode === 'all'}}
                        className={`flex-1 min-h-[44px] items-center justify-center rounded-full ${
                            filterMode === 'all' ? 'bg-slate-900' : 'bg-transparent'
                        }`}
                        onPress={() => setFilterMode('all')}
                        style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                    >
                        <Text className={`text-sm font-semibold ${filterMode === 'all' ? 'text-white' : 'text-slate-700'}`}>
                            All buses
                        </Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{selected: filterMode === 'double'}}
                        className={`flex-1 min-h-[44px] items-center justify-center rounded-full ${
                            filterMode === 'double' ? 'bg-slate-900' : 'bg-transparent'
                        }`}
                        onPress={() => setFilterMode('double')}
                        style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                    >
                        <Text className={`text-sm font-semibold ${filterMode === 'double' ? 'text-white' : 'text-slate-700'}`}>
                            Double deck
                        </Text>
                    </Pressable>
                </View>

                <View className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <View className="flex-row items-center justify-between">
                        <View className="flex-1 pr-3">
                            <Text className="text-lg font-bold text-slate-900">
                                {currentStop?.busStopDescription ?? 'Nearby stops'}
                            </Text>
                            <Text className="mt-1 text-xs text-slate-500">
                                {currentStop?.busStopRoadName ?? 'Road'}
                                {currentStop?.busStopCode ? ` · Stop Code ${currentStop.busStopCode}` : ''}
                            </Text>
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Change bus stop"
                            className="min-h-[44px] rounded-full bg-slate-900 px-4 items-center justify-center"
                            onPress={showStopPicker}
                            style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                        >
                            <Text className="text-sm font-semibold text-white">Change stop</Text>
                        </Pressable>
                    </View>
                    <Text className="mt-2 text-xs text-slate-500">Swipe left or right to switch stops</Text>
                </View>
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
