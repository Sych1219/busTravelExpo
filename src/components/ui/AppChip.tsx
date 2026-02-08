import React from 'react';
import {Pressable, StyleSheet, Text, ViewStyle} from 'react-native';
import {useThemeColors} from '../../design/useThemeColors';

type AppChipProps = {
    label: string;
    onPress?: () => void;
    selected?: boolean;
    disabled?: boolean;
    accessibilityLabel?: string;
};

const AppChip = ({
                     label,
                     onPress,
                     selected = false,
                     disabled = false,
                     accessibilityLabel,
                 }: AppChipProps) => {
    const colors = useThemeColors();

    const containerStyle: ViewStyle = selected
        ? {backgroundColor: colors.text.primary, borderColor: colors.text.primary}
        : {backgroundColor: colors.surface.container, borderColor: colors.border};

    const textColor = selected ? colors.text.onPrimary : colors.text.secondary;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{selected, disabled}}
            className="min-h-[44px] rounded-full px-4 items-center justify-center"
            disabled={disabled}
            onPress={onPress}
            style={({pressed}) => [
                styles.base,
                containerStyle,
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
    },
    pressed: {
        opacity: 0.85,
    },
    disabled: {
        opacity: 0.45,
    },
});

export default AppChip;

