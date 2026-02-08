import React from 'react';
import {ActivityIndicator, Pressable, Text, View} from 'react-native';

type Action = {
    label: string;
    onPress: () => void;
    disabled?: boolean;
};

type StateViewProps = {
    title: string;
    message: string;
    kind?: 'loading' | 'empty' | 'error' | 'permission';
    primaryAction?: Action;
    secondaryAction?: Action;
};

const buttonBaseClassName = 'min-h-[48px] rounded-xl px-4 items-center justify-center';

const StateView = ({
                       title,
                       message,
                       kind = 'empty',
                       primaryAction,
                       secondaryAction,
                   }: StateViewProps) => {
    return (
        <View className="flex-1 items-center justify-center bg-slate-50 px-6">
            {kind === 'loading' ? <ActivityIndicator size="small" /> : null}

            <Text className="mt-3 text-center text-lg font-bold text-slate-900">{title}</Text>
            <Text className="mt-2 text-center text-sm text-slate-600">{message}</Text>

            {(primaryAction || secondaryAction) && (
                <View className="mt-6 w-full max-w-xs">
                    {primaryAction && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={primaryAction.label}
                            accessibilityState={{disabled: !!primaryAction.disabled}}
                            className={`${buttonBaseClassName} bg-slate-900 ${primaryAction.disabled ? 'opacity-50' : 'opacity-100'}`}
                            disabled={primaryAction.disabled}
                            onPress={primaryAction.onPress}
                            style={({pressed}) => ({transform: [{scale: pressed ? 0.98 : 1}]})}
                        >
                            <Text className="text-sm font-semibold text-white">{primaryAction.label}</Text>
                        </Pressable>
                    )}

                    {secondaryAction && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={secondaryAction.label}
                            accessibilityState={{disabled: !!secondaryAction.disabled}}
                            className={`${buttonBaseClassName} mt-3 border border-slate-300 bg-white ${secondaryAction.disabled ? 'opacity-50' : 'opacity-100'}`}
                            disabled={secondaryAction.disabled}
                            onPress={secondaryAction.onPress}
                            style={({pressed}) => ({transform: [{scale: pressed ? 0.98 : 1}]})}
                        >
                            <Text className="text-sm font-semibold text-slate-700">{secondaryAction.label}</Text>
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
};

export default StateView;
