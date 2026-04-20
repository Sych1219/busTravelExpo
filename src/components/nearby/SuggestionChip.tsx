import React from 'react';
import {Pressable, Text} from 'react-native';
import {useThemeColors} from '@design/useThemeColors';

type SuggestionChipProps = {
    label: string;
    onPress: () => void;
    selected?: boolean;
};

const SuggestionChip = ({label, onPress, selected = false}: SuggestionChipProps) => {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{selected}}
            className="min-h-[44px] self-start rounded-full px-4 items-center justify-center"
            onPress={onPress}
            style={({pressed}) => ({
                opacity: pressed ? 0.88 : 1,
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? colors.primary : colors.surface.container,
            })}
        >
            <Text
                className="text-xs font-semibold"
                style={{color: selected ? colors.text.onPrimary : colors.text.secondary}}
            >
                {label}
            </Text>
        </Pressable>
    );
};

export default SuggestionChip;
