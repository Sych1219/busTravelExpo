import React from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import {AppButton} from '@components/ui';
import {useThemeColors} from '../../design/useThemeColors';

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

const StateView = ({
                       title,
                       message,
                       kind = 'empty',
                       primaryAction,
                       secondaryAction,
                   }: StateViewProps) => {
    const colors = useThemeColors();

    return (
        <View className="flex-1 items-center justify-center px-6" style={{backgroundColor: colors.surface.background}}>
            {kind === 'loading' ? <ActivityIndicator size="small" /> : null}

            <Text className="mt-3 text-center text-lg font-bold" style={{color: colors.text.primary}}>
                {title}
            </Text>
            <Text className="mt-2 text-center text-sm" style={{color: colors.text.secondary}}>
                {message}
            </Text>

            {(primaryAction || secondaryAction) && (
                <View className="mt-6 w-full max-w-xs">
                    {primaryAction && (
                        <AppButton
                            label={primaryAction.label}
                            accessibilityLabel={primaryAction.label}
                            disabled={primaryAction.disabled}
                            onPress={primaryAction.onPress}
                            variant="primary"
                        />
                    )}

                    {secondaryAction && (
                        <View className="mt-3">
                            <AppButton
                                label={secondaryAction.label}
                                accessibilityLabel={secondaryAction.label}
                                disabled={secondaryAction.disabled}
                                onPress={secondaryAction.onPress}
                                variant="tonal"
                            />
                        </View>
                    )}
                </View>
            )}
        </View>
    );
};

export default StateView;
