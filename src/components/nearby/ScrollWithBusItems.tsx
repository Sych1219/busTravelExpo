import React, {useEffect, useMemo, useState} from 'react';
import {RefreshControl, ScrollView, Text, View} from 'react-native';
import type {BusStopWithBusesInfo, Service} from '@models/bus';
import NearbyArrivalCard from '@components/nearby/NearbyArrivalCard';
import NearbyActionSheet from '@components/nearby/NearbyActionSheet';
import CollapsibleSection from '@components/nearby/CollapsibleSection';
import {useThemeColors} from '@design/useThemeColors';

const FAVOURITE_PRIORITY_WINDOW_SECONDS = 15 * 60;

const getServiceEta = (service: Service) => service.nextBus?.countDown ?? Number.POSITIVE_INFINITY;
const getFavouriteKey = (stopCode: string, serviceNo: string) => `${stopCode}:${serviceNo}`;

type ScrollWithBusItemsProps = {
    busStopWithBusesInfo: BusStopWithBusesInfo;
    contentPaddingBottom?: number;
    showDoubleDeckOnly?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    favouriteServiceKeys?: Set<string>;
    onToggleFavourite?: (params: {busStopCode: string; serviceNo: string; isFavourite: boolean}) => Promise<void> | void;
    onNotify?: (params: {busStopCode: string; serviceNo: string; minutes: number}) => void;
};

const ScrollWithBusItems = ({
    busStopWithBusesInfo,
    contentPaddingBottom,
    showDoubleDeckOnly = false,
    refreshing = false,
    onRefresh,
    favouriteServiceKeys,
    onToggleFavourite,
    onNotify,
}: ScrollWithBusItemsProps) => {
    const colors = useThemeColors();
    const busStopCode = busStopWithBusesInfo.busStopCode;
    const [isCollapsed, setIsCollapsed] = useState(true);
    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [isActionBusy, setIsActionBusy] = useState(false);

    useEffect(() => {
        setIsCollapsed(true);
        setSelectedService(null);
    }, [busStopCode, showDoubleDeckOnly]);

    const services = useMemo(() => {
        const filtered = showDoubleDeckOnly
            ? busStopWithBusesInfo.services.filter((service) => service.nextBus?.type === 'DD')
            : busStopWithBusesInfo.services;

        return [...filtered].sort((a, b) => {
            const aEta = getServiceEta(a);
            const bEta = getServiceEta(b);

            const aIsPriorityFavourite =
                favouriteServiceKeys?.has(getFavouriteKey(busStopCode, a.serviceNo)) &&
                aEta <= FAVOURITE_PRIORITY_WINDOW_SECONDS;
            const bIsPriorityFavourite =
                favouriteServiceKeys?.has(getFavouriteKey(busStopCode, b.serviceNo)) &&
                bEta <= FAVOURITE_PRIORITY_WINDOW_SECONDS;

            if (aIsPriorityFavourite !== bIsPriorityFavourite) {
                return aIsPriorityFavourite ? -1 : 1;
            }

            if (aEta !== bEta) {
                return aEta - bEta;
            }

            return a.serviceNo.localeCompare(b.serviceNo, undefined, {numeric: true});
        });
    }, [busStopCode, busStopWithBusesInfo.services, favouriteServiceKeys, showDoubleDeckOnly]);

    const featuredServices = services.slice(0, 3);
    const otherServices = services.slice(3);

    const isSelectedServiceFavourite = selectedService
        ? favouriteServiceKeys?.has(getFavouriteKey(busStopCode, selectedService.serviceNo)) ?? false
        : false;

    const onSelectActionService = (service: Service) => {
        setSelectedService(service);
    };

    const onActionToggleFavourite = async () => {
        if (!selectedService || !onToggleFavourite) {
            return;
        }

        setIsActionBusy(true);
        try {
            await onToggleFavourite({
                busStopCode,
                serviceNo: selectedService.serviceNo,
                isFavourite: isSelectedServiceFavourite,
            });
            setSelectedService(null);
        } finally {
            setIsActionBusy(false);
        }
    };

    const onActionNotify = (minutes: number) => {
        if (!selectedService || !onNotify) {
            return;
        }
        onNotify({
            busStopCode,
            serviceNo: selectedService.serviceNo,
            minutes,
        });
        setSelectedService(null);
    };

    return (
        <View className="flex-1">
            <ScrollView
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                    />
                }
                contentContainerStyle={{
                    paddingBottom: contentPaddingBottom ?? 20,
                    paddingHorizontal: 16,
                    paddingTop: 12,
                }}
            >
                <Text className="text-xs font-semibold uppercase" style={{color: colors.text.tertiary}}>
                    Arriving soon
                </Text>

                <View className="mt-3">
                    {featuredServices.length > 0 ? (
                        featuredServices.map((service, idx) => {
                            const isFavourite = favouriteServiceKeys?.has(getFavouriteKey(busStopCode, service.serviceNo)) ?? false;
                            return (
                                <View key={service.serviceNo} className={idx === 0 ? '' : 'mt-3'}>
                                    <NearbyArrivalCard
                                        service={service}
                                        isFavourite={isFavourite}
                                        onLongPress={() => onSelectActionService(service)}
                                    />
                                </View>
                            );
                        })
                    ) : (
                        <View className="rounded-xl border px-4 py-4" style={{backgroundColor: colors.surface.container, borderColor: colors.border}}>
                            <Text className="text-sm" style={{color: colors.text.secondary}}>
                                No services available.
                            </Text>
                        </View>
                    )}
                </View>

                {otherServices.length > 0 ? (
                    <View className="mt-4">
                        <CollapsibleSection
                            title="Other buses"
                            count={otherServices.length}
                            collapsed={isCollapsed}
                            onToggle={() => setIsCollapsed((prev) => !prev)}
                        >
                            {otherServices.map((service, idx) => {
                                const isFavourite = favouriteServiceKeys?.has(getFavouriteKey(busStopCode, service.serviceNo)) ?? false;
                                return (
                                    <View key={service.serviceNo} className={idx === 0 ? '' : 'mt-3'}>
                                        <NearbyArrivalCard
                                            service={service}
                                            isFavourite={isFavourite}
                                            onLongPress={() => onSelectActionService(service)}
                                        />
                                    </View>
                                );
                            })}
                        </CollapsibleSection>
                    </View>
                ) : null}
            </ScrollView>

            <NearbyActionSheet
                visible={selectedService !== null}
                serviceNo={selectedService?.serviceNo ?? '--'}
                isFavourite={isSelectedServiceFavourite}
                isBusy={isActionBusy}
                onClose={() => {
                    if (isActionBusy) {
                        return;
                    }
                    setSelectedService(null);
                }}
                onToggleFavourite={onActionToggleFavourite}
                onNotify={onActionNotify}
            />
        </View>
    );
};

export default ScrollWithBusItems;
