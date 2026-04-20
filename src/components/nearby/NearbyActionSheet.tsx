import React, {useEffect, useState} from 'react';
import {Modal, Pressable, Text, View} from 'react-native';
import {useThemeColors} from '@design/useThemeColors';

type NearbyActionSheetProps = {
    visible: boolean;
    serviceNo: string;
    isFavourite: boolean;
    isBusy?: boolean;
    defaultNotifyMinutes?: 3 | 5 | 10;
    onClose: () => void;
    onToggleFavourite: () => Promise<void> | void;
    onNotify: (minutes: number) => void;
};

const notifyOptions = [3, 5, 10] as const;

const NearbyActionSheet = ({
    visible,
    serviceNo,
    isFavourite,
    isBusy = false,
    defaultNotifyMinutes = 5,
    onClose,
    onToggleFavourite,
    onNotify,
}: NearbyActionSheetProps) => {
    const colors = useThemeColors();
    const [notifyMinutes, setNotifyMinutes] = useState<number>(defaultNotifyMinutes);

    useEffect(() => {
        if (visible) {
            setNotifyMinutes(defaultNotifyMinutes);
        }
    }, [visible, defaultNotifyMinutes]);

    if (!visible) {
        return null;
    }

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable
                className="flex-1 justify-end"
                onPress={onClose}
                style={{backgroundColor: 'rgba(0,0,0,0.35)'}}
            >
                <Pressable
                    className="rounded-t-3xl px-5 pb-8 pt-4"
                    onPress={(event) => event.stopPropagation()}
                    style={{
                        backgroundColor: colors.surface.container,
                        borderTopWidth: 1,
                        borderColor: colors.border,
                    }}
                >
                    <Text className="text-base font-bold" style={{color: colors.text.primary}}>
                        {`Service ${serviceNo}`}
                    </Text>
                    <Text className="mt-1 text-xs" style={{color: colors.text.tertiary}}>
                        Tap an action below
                    </Text>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={isFavourite ? 'Remove favourite' : 'Add favourite'}
                        disabled={isBusy}
                        className="mt-4 min-h-[44px] rounded-xl px-4 items-center justify-center"
                        onPress={async () => {
                            await onToggleFavourite();
                        }}
                        style={({pressed}) => ({
                            opacity: pressed || isBusy ? 0.75 : 1,
                            borderWidth: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.surface.background,
                        })}
                    >
                        <Text className="text-sm font-semibold" style={{color: colors.text.primary}}>
                            {isFavourite ? 'Remove Favourite' : 'Add Favourite'}
                        </Text>
                    </Pressable>

                    <View className="mt-4">
                        <Text className="text-xs font-semibold" style={{color: colors.text.secondary}}>
                            Notify in
                        </Text>
                        <View className="mt-2 flex-row items-center">
                            {notifyOptions.map((minutes) => {
                                const selected = notifyMinutes === minutes;
                                return (
                                    <Pressable
                                        key={minutes}
                                        accessibilityRole="button"
                                        accessibilityLabel={`${minutes} minutes`}
                                        className="mr-2 min-h-[44px] rounded-full px-4 items-center justify-center"
                                        onPress={() => setNotifyMinutes(minutes)}
                                        style={({pressed}) => ({
                                            opacity: pressed ? 0.88 : 1,
                                            borderWidth: 1,
                                            borderColor: selected ? colors.primary : colors.border,
                                            backgroundColor: selected ? colors.primary : colors.surface.background,
                                        })}
                                    >
                                        <Text
                                            className="text-xs font-semibold"
                                            style={{color: selected ? colors.text.onPrimary : colors.text.secondary}}
                                        >
                                            {`${minutes} min`}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Notify when arriving in ${notifyMinutes} minutes`}
                        className="mt-4 min-h-[44px] rounded-xl px-4 items-center justify-center"
                        onPress={() => {
                            onNotify(notifyMinutes);
                        }}
                        style={({pressed}) => ({
                            opacity: pressed ? 0.88 : 1,
                            backgroundColor: colors.text.primary,
                        })}
                    >
                        <Text className="text-sm font-semibold" style={{color: colors.text.onPrimary}}>
                            {`Notify when arriving in ${notifyMinutes} min`}
                        </Text>
                    </Pressable>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close actions"
                        className="mt-3 min-h-[44px] rounded-xl px-4 items-center justify-center"
                        onPress={onClose}
                        style={({pressed}) => ({
                            opacity: pressed ? 0.88 : 1,
                            backgroundColor: colors.surface.muted,
                        })}
                    >
                        <Text className="text-sm font-semibold" style={{color: colors.text.secondary}}>
                            Cancel
                        </Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default NearbyActionSheet;
