import {Linking, ScrollView, Text, View} from 'react-native';
import {RouteProp, useRoute} from '@react-navigation/native';
import {useEffect, useMemo, useRef, useState} from 'react';
import axios from 'axios';
import MapView, {Marker, Polyline} from 'react-native-maps';
import polyline from 'polyline';
import PagerView from 'react-native-pager-view';
import {Route, Step} from '@components/search/BusRoutes';
import {BusRouteVO} from '@components/search/ListWalkAndStopsView';
import {formatDuration} from '@components/search/routeUtils';
import NearbyBusItem, {Service} from '@components/shared/NearbyBusItem';
import StateView from '@components/shared/StateView';
import {AppCard} from '@components/ui';
import {useThemeColors} from '../../design/useThemeColors';
import {createPerfTimer, trackEvent} from '@utils/analytics';
import {useLocation} from '@utils/CustomerHook';
import {busRoutesByStopNameUrl, routesUrl} from '@utils/UrlsUtil';
import {StackParamList} from '../../screens/SearchScreen';

type ScreenState = 'loading' | 'success' | 'empty' | 'error' | 'needs_location';
type RouteResultsRouteProp = RouteProp<StackParamList, 'RouteResultsView'>;

type StopMarker = {
    busStopCode: string;
    description: string;
    latitude: number;
    longitude: number;
    serviceNo: string;
};

const decodeStepPolyline = (step: Step) => {
    if (!step.polyline?.points) return [];
    const decoded = polyline.decode(step.polyline.points);
    return decoded.map(([latitude, longitude]) => ({latitude, longitude}));
};

const RouteResultsView = () => {
    const route = useRoute<RouteResultsRouteProp>();
    const {destinationPlaceId, destinationDescription} = route.params;
    const {location, errorMsg, isLocating, refreshLocation} = useLocation();
    const colors = useThemeColors();

    const [state, setState] = useState<ScreenState>('loading');
    const [options, setOptions] = useState<Route[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [requestNonce, setRequestNonce] = useState(0);
    const hasTrackedResults = useRef(false);
    const routeFetchPerfRef = useRef<null | ((resultParams?: Record<string, string | number | boolean>) => void)>(null);

    const activeRoute = options[activeIndex];

    const [stopMarkers, setStopMarkers] = useState<StopMarker[]>([]);
    const [selectedStop, setSelectedStop] = useState<StopMarker | null>(null);
    const [boardingStopCodesByStepKey, setBoardingStopCodesByStepKey] = useState<Record<string, string>>({});

    const getRouteSteps = (r: Route | undefined) => (r?.legs ?? []).flatMap((l) => l.steps ?? []);
    const getStepKey = (step: Step) => `${step.departureStop ?? ''}|${step.arrivalStop ?? ''}|${step.busCode ?? ''}`;

    useEffect(() => {
        hasTrackedResults.current = false;
        trackEvent('route_results_requested', {destinationPlaceId});
    }, [destinationPlaceId]);

    useEffect(() => {
        if (!destinationPlaceId || destinationPlaceId.length === 0) {
            setOptions([]);
            setState('empty');
            routeFetchPerfRef.current?.({status: 'empty_destination'});
            return;
        }

        if (!location) {
            if (isLocating) {
                setState('loading');
            } else if (errorMsg) {
                setState('needs_location');
                routeFetchPerfRef.current?.({status: 'needs_location'});
            } else {
                setState('loading');
            }
            return;
        }

        setState('loading');
        routeFetchPerfRef.current = createPerfTimer('route_results_fetch_duration');
        const origin = `${location.latitude},${location.longitude}`;
        const destination = `place_id:${destinationPlaceId}`;

        axios
            .get<Route[]>(routesUrl, {params: {origin, destination}})
            .then((response) => {
                const routes = response.data ?? [];
                setOptions(routes);
                setActiveIndex(0);
                setSelectedStop(null);

                if (routes.length === 0) {
                    setState('empty');
                } else {
                    setState('success');
                }
                routeFetchPerfRef.current?.({
                    status: routes.length > 0 ? 'success' : 'empty',
                    optionCount: routes.length,
                });
            })
            .catch((e) => {
                console.log("RouteResultsView routes fetch error", e);
                setOptions([]);
                setState('error');
                routeFetchPerfRef.current?.({status: 'error'});
            });
    }, [destinationPlaceId, location, errorMsg, isLocating, requestNonce]);

    useEffect(() => {
        setStopMarkers([]);
        setBoardingStopCodesByStepKey({});
        setSelectedStop(null);

        if (!activeRoute) return;

        const steps = getRouteSteps(activeRoute);
        const transitSteps = steps.filter((s) => s.travelMode === 'transit' && !!s.busCode);
        if (transitSteps.length === 0) return;

        const fetchStops = async () => {
            try {
                const allSegments: BusRouteVO[][] = [];
                const boardingMap: Record<string, string> = {};
                for (const step of transitSteps) {
                    if (!step.departureStop || !step.arrivalStop || !step.busCode) continue;
                    const response = await axios.get<BusRouteVO[]>(busRoutesByStopNameUrl, {
                        params: {
                            departureStop: step.departureStop,
                            arrivalStop: step.arrivalStop,
                            serviceNo: step.busCode,
                        },
                    });
                    const segment = response.data ?? [];
                    allSegments.push(segment);
                    const boardingCode = segment[0]?.busStopCode;
                    if (boardingCode) {
                        boardingMap[getStepKey(step)] = boardingCode;
                    }
                }

                setBoardingStopCodesByStepKey(boardingMap);

                const flattened = allSegments.flat();
                const seen = new Set<string>();
                const markers: StopMarker[] = [];
                for (const item of flattened) {
                    const code = item.busStopCode;
                    if (!code || seen.has(code)) continue;
                    seen.add(code);
                    markers.push({
                        busStopCode: code,
                        description: item.busStopVO?.description ?? code,
                        latitude: item.busStopVO?.latitude ?? 0,
                        longitude: item.busStopVO?.longitude ?? 0,
                        serviceNo: item.serviceNo,
                    });
                }
                setStopMarkers(markers);
            } catch (e) {
                console.log("RouteResultsView stop fetch error", e);
            }
        };

        void fetchStops();
    }, [activeRoute]);

    useEffect(() => {
        if (state === 'success' && !hasTrackedResults.current) {
            hasTrackedResults.current = true;
            trackEvent('route_results_open', {optionCount: options.length});
        }
        if (state === 'error') {
            trackEvent('state_error_shown', {screen: 'route_results'});
        }
        if (state === 'needs_location') {
            trackEvent('permission_state_shown', {screen: 'route_results'});
        }
    }, [state, options.length]);


    const stepPolylines = useMemo(() => {
        if (!activeRoute) return [];
        const steps = getRouteSteps(activeRoute);
        return steps.map((step, index) => {
            const coords = decodeStepPolyline(step);
            return {
                key: `${index}-${step.travelMode}-${step.busCode ?? 'none'}`,
                coords,
                travelMode: step.travelMode,
            };
        });
    }, [activeRoute]);

    const mapRegion = useMemo(() => {
        if (!activeRoute?.legs?.length) return null;
        const firstLeg = activeRoute.legs[0];
        return {
            latitude: firstLeg.startLocation.lat,
            longitude: firstLeg.startLocation.lng,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
        };
    }, [activeRoute]);

    const renderDots = (count: number, active: number) => (
        <View className={'flex-row items-center justify-center py-2'}>
            {Array.from({length: count}).map((_, i) => (
                <View
                    key={i}
                    className={`mx-1 h-2 w-2 rounded-full ${i === active ? 'bg-slate-900' : 'bg-slate-300'}`}
                />
            ))}
        </View>
    );

    const getStopsLabel = (stopsCount: number | null | undefined) => {
        if (stopsCount == null) return '';
        return `(${stopsCount} stop${stopsCount === 1 ? '' : 's'})`;
    };

    const selectStop = (stop: StopMarker) => {
        setSelectedStop(stop);
    };

    const retryRouteFetch = () => {
        trackEvent('route_retry_tap');
        setRequestNonce((prev) => prev + 1);
    };

    const openSettings = () => {
        trackEvent('permission_open_settings_tap', {screen: 'route_results'});
        void Linking.openSettings();
    };

    if (state === 'loading') {
        return (
            <StateView
                kind="loading"
                title="Finding routes"
                message="Getting options from your location to destination."
            />
        );
    }

    if (state === 'needs_location') {
        return (
            <StateView
                kind="permission"
                title="Location needed"
                message="Enable location permission to plan routes from your current position."
                primaryAction={{
                    label: 'Try again',
                    onPress: () => {
                        trackEvent('permission_retry_tap', {screen: 'route_results'});
                        void refreshLocation();
                    },
                    disabled: isLocating,
                }}
                secondaryAction={{label: 'Open settings', onPress: openSettings}}
            />
        );
    }

    if (state === 'error') {
        return (
            <StateView
                kind="error"
                title="Couldn’t load routes"
                message="Please check your connection and retry."
                primaryAction={{label: 'Retry', onPress: retryRouteFetch}}
            />
        );
    }

    if (state === 'empty') {
        return (
            <StateView
                kind="empty"
                title="No routes found"
                message="Try another destination or refine your search."
            />
        );
    }

    return (
        <View className={'flex-1'} style={{backgroundColor: colors.surface.background}}>
            <View style={{flex: 0.4}}>
                {mapRegion && (
                    <View className="flex-1">
                        <MapView style={{flex: 1}} initialRegion={mapRegion}>
                            {stepPolylines.map((seg) => (
                                <Polyline
                                    key={seg.key}
                                    coordinates={seg.coords}
                                    strokeWidth={5}
                                    strokeColor={seg.travelMode === 'walking' ? '#b76e00' : '#0b6bff'}
                                    lineDashPattern={seg.travelMode === 'walking' ? [4, 6] : undefined}
                                />
                            ))}

                            {activeRoute?.legs?.length ? (
                                <>
                                    <Marker
                                        coordinate={{
                                            latitude: activeRoute.legs[0].startLocation.lat,
                                            longitude: activeRoute.legs[0].startLocation.lng,
                                        }}
                                        title={'Start'}
                                        pinColor={'#0f172a'}
                                    />
                                    <Marker
                                        coordinate={{
                                            latitude: activeRoute.legs[activeRoute.legs.length - 1].endLocation.lat,
                                            longitude: activeRoute.legs[activeRoute.legs.length - 1].endLocation.lng,
                                        }}
                                        title={'Destination'}
                                        pinColor={'#0f172a'}
                                    />
                                </>
                            ) : null}

                            {stopMarkers
                                .filter((m) => Number.isFinite(m.latitude) && Number.isFinite(m.longitude) && (m.latitude !== 0 || m.longitude !== 0))
                                .map((m) => {
                                    const isSelected = selectedStop?.busStopCode === m.busStopCode;
                                    return (
                                        <Marker
                                            key={m.busStopCode}
                                            coordinate={{latitude: m.latitude, longitude: m.longitude}}
                                            title={m.description}
                                            onPress={() => selectStop(m)}
                                        >
                                            <View className={`h-3 w-3 rounded-full ${isSelected ? 'bg-amber-600' : 'bg-slate-900'}`} />
                                        </Marker>
                                    );
                                })}
                        </MapView>

                        <View
                            className="absolute left-3 top-3 rounded-xl px-3 py-2"
                            style={{borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface.container}}
                        >
                            <View className="flex-row items-center">
                                <View className="h-1.5 w-5 rounded-full bg-blue-600" />
                                <Text className="ml-2 text-xs font-semibold" style={{color: colors.text.secondary}}>Bus</Text>
                            </View>
                            <View className="mt-1 flex-row items-center">
                                <View className="h-1.5 w-5 rounded-full bg-amber-700" />
                                <Text className="ml-2 text-xs font-semibold" style={{color: colors.text.secondary}}>
                                    Walk (dashed)
                                </Text>
                            </View>
                        </View>
                    </View>
                )}
            </View>

            <View
                className={'rounded-t-3xl p-4'}
                style={{flex: 0.6, backgroundColor: colors.surface.container, borderTopWidth: 1, borderTopColor: colors.border}}
            >
                <PagerView
                    style={{flex: 1}}
                    initialPage={0}
                    onPageSelected={(e) => setActiveIndex(e.nativeEvent.position)}
                >
                {options.map((routeOption, index) => {
                    const steps = getRouteSteps(routeOption);
                    const transitSteps = steps.filter((s) => s.travelMode === 'transit' && !!s.busCode);
                    const durationSeconds = routeOption.totalDuration
                        ?? routeOption.legs?.reduce((sum, l) => sum + (l?.duration?.value ?? 0), 0)
                        ?? 0;
                    const walkDurationSeconds = steps
                        .filter((step) => step.travelMode === 'walking')
                        .reduce((sum, step) => sum + (step.duration?.value ?? 0), 0);
                    const totalDurationLabel = formatDuration(durationSeconds).text;
                    const walkDurationLabel = formatDuration(walkDurationSeconds).text;
                    const isRecommended = index === 0;

                    return (
                        <ScrollView key={index} className={'px-1 pb-4'}>
                            <AppCard variant="outlined" className="px-4 py-3">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-semibold" style={{color: colors.text.secondary}}>
                                        OPTION {index + 1}
                                    </Text>
                                    {isRecommended && (
                                        <Text className="text-xs font-semibold text-amber-700">Recommended</Text>
                                    )}
                                </View>
                                <View className="mt-3 flex-row items-center justify-between">
                                    <View>
                                        <Text className="text-xs" style={{color: colors.text.tertiary}}>Total time</Text>
                                        <Text className="text-base font-bold" style={{color: colors.text.primary}}>
                                            {totalDurationLabel ?? '--'}
                                        </Text>
                                    </View>
                                    <View>
                                        <Text className="text-xs" style={{color: colors.text.tertiary}}>Bus legs</Text>
                                        <Text className="text-base font-bold" style={{color: colors.text.primary}}>
                                            {transitSteps.length}
                                        </Text>
                                    </View>
                                    <View>
                                        <Text className="text-xs" style={{color: colors.text.tertiary}}>Walk time</Text>
                                        <Text className="text-base font-bold" style={{color: colors.text.primary}}>
                                            {walkDurationLabel ?? '--'}
                                        </Text>
                                    </View>
                                </View>
                            </AppCard>

                            {transitSteps.length > 0 && (
                                <Text className="mt-3 text-xs font-semibold uppercase tracking-wide" style={{color: colors.text.tertiary}}>
                                    Upcoming services
                                </Text>
                            )}

                            {transitSteps.map((transitStep, transitIndex) => {
                                const arrivalLabel = transitStep.arrivalStop || destinationDescription || 'Destination';
                                const serviceFromStep = transitStep.serviceVO ?? null;
                                const service: Service = serviceFromStep
                                    ? {
                                        ...serviceFromStep,
                                        serviceNo: serviceFromStep.serviceNo ?? transitStep.busCode ?? '--',
                                        nextBus: serviceFromStep.nextBus
                                            ? {...serviceFromStep.nextBus, destinationCode: serviceFromStep.nextBus.destinationCode ?? arrivalLabel}
                                            : null,
                                        nextBus2: serviceFromStep.nextBus2
                                            ? {...serviceFromStep.nextBus2, destinationCode: serviceFromStep.nextBus2.destinationCode ?? arrivalLabel}
                                            : null,
                                        nextBus3: serviceFromStep.nextBus3
                                            ? {...serviceFromStep.nextBus3, destinationCode: serviceFromStep.nextBus3.destinationCode ?? arrivalLabel}
                                            : null,
                                    }
                                    : {
                                        serviceNo: transitStep.busCode ?? '--',
                                        operator: '',
                                        nextBus: null,
                                        nextBus2: null,
                                        nextBus3: null,
                                    };

                                const stepKey = getStepKey(transitStep);
                                const busStopCode = boardingStopCodesByStepKey[stepKey] ?? '--';

                                return (
                                    <NearbyBusItem
                                        key={`${index}-${stepKey}-${transitIndex}`}
                                        busStopCode={busStopCode}
                                        service={service}
                                        variant={isRecommended && transitIndex === 0 ? 'pinned' : 'default'}
                                    />
                                );
                            })}

                            <AppCard variant="outlined" className={'mt-3 px-4 py-3'}>
                                <View className={'mt-3'}>
                                    {steps.map((step, stepIndex) => {
                                        const isWalk = step.travelMode === 'walking';
                                        const isTransit = step.travelMode === 'transit';
                                        const headline = isWalk
                                            ? `Walk ${step.distance?.text ?? '--'}`
                                            : isTransit
                                                ? `Bus ${step.busCode ?? '--'} ${getStopsLabel(step.numStops)}`
                                                : `${step.travelMode}`;
                                        const subtitle = isTransit
                                            ? `${step.departureStop ?? '--'} → ${step.arrivalStop ?? '--'}`
                                            : undefined;
                                        return (
                                            <View key={`${stepIndex}-${step.travelMode}-${step.busCode ?? 'none'}`} className={'py-1'}>
                                                <Text className={'text-sm font-semibold'} style={{color: colors.text.secondary}}>
                                                    {headline}
                                                    {step.duration?.text ? ` · ${step.duration.text}` : ''}
                                                </Text>
                                                {!!subtitle && (
                                                    <Text className={'mt-0.5 text-xs'} style={{color: colors.text.tertiary}} numberOfLines={1}>
                                                        {subtitle}
                                                    </Text>
                                                )}
                                            </View>
                                        );
                                    })}
                                </View>

                                <Text className={'mt-4 text-xs'} style={{color: colors.text.tertiary}} numberOfLines={1}>
                                    Total time: {totalDurationLabel ?? '--'}
                                </Text>
                            </AppCard>
                        </ScrollView>
                    );
                })}
                </PagerView>

                {renderDots(options.length, activeIndex)}
            </View>
        </View>
    );
};

export default RouteResultsView;
