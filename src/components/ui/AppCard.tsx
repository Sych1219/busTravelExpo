import React, {PropsWithChildren} from 'react';
import {StyleSheet, View, ViewStyle} from 'react-native';
import {useThemeColors} from '../../design/useThemeColors';

type Variant = 'outlined' | 'elevated' | 'tonal';

type AppCardProps = PropsWithChildren<{
    variant?: Variant;
    className?: string;
    style?: ViewStyle | ViewStyle[];
}>;

const AppCard = ({variant = 'outlined', className, style, children}: AppCardProps) => {
    const colors = useThemeColors();

    const variantStyle: ViewStyle =
        variant === 'tonal'
            ? {
                backgroundColor: colors.surface.muted,
                borderColor: colors.border,
                borderWidth: 1,
            }
            : variant === 'elevated'
                ? {
                    backgroundColor: colors.surface.container,
                    borderColor: colors.border,
                    borderWidth: 1,
                    shadowColor: '#000',
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                    shadowOffset: {width: 0, height: 3},
                    elevation: 3,
                }
                : {
                    backgroundColor: colors.surface.container,
                    borderColor: colors.border,
                    borderWidth: 1,
                };

    return (
        <View className={`rounded-2xl ${className ?? ''}`} style={[styles.base, variantStyle, style]}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    base: {},
});

export default AppCard;
