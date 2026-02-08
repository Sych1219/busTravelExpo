import React from 'react';
import {Pressable, StyleSheet, Text, ViewStyle} from 'react-native';
import {useThemeColors} from '../../design/useThemeColors';

type Variant = 'primary' | 'secondary' | 'tonal' | 'text';

type AppButtonProps = {
    label: string;
    onPress?: () => void;
    disabled?: boolean;
    variant?: Variant;
    accessibilityLabel?: string;
    testID?: string;
};

const AppButton = ({
                       label,
                       onPress,
                       disabled = false,
                       variant = 'primary',
                       accessibilityLabel,
                       testID,
                   }: AppButtonProps) => {
    const colors = useThemeColors();

    const variantStyleMap: Record<Variant, ViewStyle> = {
        primary: {backgroundColor: colors.primary},
        secondary: {backgroundColor: colors.text.primary},
        tonal: {backgroundColor: colors.surface.muted},
        text: {backgroundColor: 'transparent'},
    };

    const textColor =
        variant === 'primary'
            ? colors.text.onPrimary
            : variant === 'secondary'
                ? colors.surface.background
                : colors.text.primary;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{disabled}}
            disabled={disabled}
            testID={testID}
            onPress={onPress}
            className="min-h-[48px] items-center justify-center rounded-xl px-4"
            style={({pressed}) => [
                styles.base,
                variantStyleMap[variant],
                disabled ? styles.disabled : null,
                pressed && !disabled ? styles.pressed : null,
            ]}
        >
            <Text className="text-sm font-semibold" style={{color: textColor}}>
                {label}
            </Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    base: {
        borderWidth: 1,
        borderColor: 'transparent',
    },
    pressed: {
        transform: [{scale: 0.98}],
        opacity: 0.9,
    },
    disabled: {
        opacity: 0.45,
    },
});

export default AppButton;
