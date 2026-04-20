import React, {useMemo, useRef, useState} from 'react';
import {Modal, Pressable, Text, View} from 'react-native';
import type {Service} from '@models/bus';
import {useThemeColors} from '@design/useThemeColors';

type NearbyArrivalCardProps = {
    service: Service;
    isFavourite: boolean;
    onLongPress: () => void;
};

type UrgencyTone = 'urgent' | 'neutral' | 'muted';

const formatEtaLabel = (countDown: number | null | undefined) => {
    if (countDown === null || countDown === undefined) {
        return '--';
    }
    if (countDown < 60) {
        return 'Arr';
    }
    return `${Math.floor(countDown / 60)} min`;
};

const formatTimelineEta = (countDown: number | null | undefined) => {
    if (countDown === null || countDown === undefined) {
        return null;
    }
    if (countDown < 60) {
        return 'Arr';
    }
    return `${Math.floor(countDown / 60)} min`;
};

const formatDestinationLabel = (destinationCode: string | undefined) => {
    if (!destinationCode) {
        return 'Unknown destination';
    }
    if (/^\d+$/.test(destinationCode)) {
        return `Stop ${destinationCode}`;
    }
    return destinationCode;
};

const getUrgencyTone = (countDown: number | null | undefined): UrgencyTone => {
    if (countDown === null || countDown === undefined) {
        return 'neutral';
    }
    const minutes = countDown / 60;
    if (minutes <= 3) {
        return 'urgent';
    }
    if (minutes <= 8) {
        return 'neutral';
    }
    return 'muted';
};

const NearbyArrivalCard = ({service, isFavourite, onLongPress}: NearbyArrivalCardProps) => {
    const colors = useThemeColors();
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const shouldIgnoreNextPressRef = useRef(false);

    const primaryEta = service.nextBus?.countDown;
    const destination = formatDestinationLabel(service.nextBus?.destinationCode);
    const timeline = [
        {label: 'Next', eta: formatTimelineEta(service.nextBus2?.countDown)},
        {label: 'Later', eta: formatTimelineEta(service.nextBus3?.countDown)},
    ].filter((item): item is {label: 'Next' | 'Later'; eta: string} => item.eta !== null);
    const tone = getUrgencyTone(primaryEta);

    const cardStyle = useMemo(() => {
        if (tone === 'urgent') {
            return {
                backgroundColor: colors.surface.container,
                borderColor: colors.primary,
                borderWidth: 2,
                shadowColor: colors.primary,
                shadowOpacity: 0.16,
                shadowRadius: 10,
                shadowOffset: {width: 0, height: 4},
                elevation: 4,
            };
        }

        if (tone === 'muted') {
            return {
                backgroundColor: colors.surface.muted,
                borderColor: colors.border,
                borderWidth: 1,
                opacity: 0.78,
            };
        }

        return {
            backgroundColor: colors.surface.container,
            borderColor: colors.border,
            borderWidth: 1,
        };
    }, [colors, tone]);

    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Service ${service.serviceNo}. ${formatEtaLabel(primaryEta)}. Destination ${destination}. Tap for details, long press for actions.`}
                className="rounded-2xl px-4 py-4"
                delayLongPress={260}
                onLongPress={() => {
                    shouldIgnoreNextPressRef.current = true;
                    onLongPress();
                }}
                onPress={() => {
                    if (shouldIgnoreNextPressRef.current) {
                        shouldIgnoreNextPressRef.current = false;
                        return;
                    }
                    setIsDetailsOpen(true);
                }}
                style={({pressed}) => [
                    cardStyle,
                    {
                        transform: [{scale: pressed ? 0.99 : 1}],
                    },
                ]}
            >
                <View className="flex-row items-start">
                    <View className="pr-4">
                        <Text
                            className="text-[34px] font-extrabold"
                            style={{color: tone === 'muted' ? colors.text.secondary : colors.text.primary}}
                        >
                            {formatEtaLabel(primaryEta)}
                        </Text>
                        <Text className="mt-1 text-[11px] font-semibold uppercase" style={{color: colors.text.tertiary}}>
                            ETA
                        </Text>
                    </View>

                    <View className="flex-1">
                        <View className="flex-row items-center">
                            <Text
                                className="text-[28px] font-bold"
                                style={{color: tone === 'muted' ? colors.text.secondary : colors.text.primary}}
                            >
                                {service.serviceNo}
                            </Text>
                            {service.nextBus?.type === 'DD' ? (
                                <View className="ml-2 rounded-full px-2 py-1" style={{backgroundColor: colors.surface.muted}}>
                                    <Text className="text-[10px] font-semibold" style={{color: colors.text.secondary}}>
                                        DD
                                    </Text>
                                </View>
                            ) : null}
                            {isFavourite ? (
                                <Text className="ml-2 text-xs font-semibold" style={{color: colors.warning}}>
                                    Fav
                                </Text>
                            ) : null}
                        </View>
                        <Text className="mt-1 text-xs" style={{color: colors.text.tertiary}}>
                            {`To ${destination}`}
                        </Text>
                    </View>
                </View>

                <View className="mt-3 flex-row items-center flex-wrap">
                    {timeline.length > 0 ? (
                        timeline.map((item, index) => (
                            <View
                                key={`${service.serviceNo}-timeline-${index}`}
                                className="mr-2 mb-2 rounded-full px-3 py-2 flex-row items-center"
                                style={{backgroundColor: colors.surface.muted}}
                            >
                                <View
                                    className="h-2 w-2 rounded-full"
                                    style={{backgroundColor: tone === 'urgent' ? colors.primary : colors.text.tertiary}}
                                />
                                <Text className="ml-2 text-xs font-semibold" style={{color: colors.text.secondary}}>
                                    {`${item.label} ${item.eta}`}
                                </Text>
                            </View>
                        ))
                    ) : (
                        <Text className="text-xs" style={{color: colors.text.tertiary}}>
                            No additional arrivals
                        </Text>
                    )}
                </View>
            </Pressable>

            <Modal visible={isDetailsOpen} transparent animationType="slide" onRequestClose={() => setIsDetailsOpen(false)}>
                <Pressable className="flex-1 justify-end" onPress={() => setIsDetailsOpen(false)} style={{backgroundColor: 'rgba(0,0,0,0.32)'}}>
                    <Pressable
                        className="rounded-t-3xl px-5 pb-7 pt-4"
                        onPress={(event) => event.stopPropagation()}
                        style={{
                            backgroundColor: colors.surface.container,
                            borderTopWidth: 1,
                            borderColor: colors.border,
                        }}
                    >
                        <Text className="text-lg font-bold" style={{color: colors.text.primary}}>
                            {`Service ${service.serviceNo}`}
                        </Text>
                        <Text className="mt-2 text-sm" style={{color: colors.text.secondary}}>
                            {`ETA: ${formatEtaLabel(primaryEta)}`}
                        </Text>
                        <Text className="mt-1 text-sm" style={{color: colors.text.secondary}}>
                            {`Direction: To ${destination}`}
                        </Text>
                        <Text className="mt-1 text-sm" style={{color: colors.text.secondary}}>
                            {`Next buses: ${timeline.length ? timeline.map((item) => `${item.label} ${item.eta}`).join(' / ') : '--'}`}
                        </Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Close details"
                            className="mt-5 min-h-[44px] rounded-xl px-4 items-center justify-center"
                            onPress={() => setIsDetailsOpen(false)}
                            style={({pressed}) => ({
                                opacity: pressed ? 0.88 : 1,
                                backgroundColor: colors.surface.muted,
                            })}
                        >
                            <Text className="text-sm font-semibold" style={{color: colors.text.secondary}}>
                                Close
                            </Text>
                        </Pressable>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
};

export default NearbyArrivalCard;
