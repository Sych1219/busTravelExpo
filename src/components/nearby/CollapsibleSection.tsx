import React, {PropsWithChildren} from 'react';
import {Pressable, Text, View} from 'react-native';
import {useThemeColors} from '@design/useThemeColors';

type CollapsibleSectionProps = PropsWithChildren<{
    title: string;
    count: number;
    collapsed: boolean;
    onToggle: () => void;
}>;

const CollapsibleSection = ({title, count, collapsed, onToggle, children}: CollapsibleSectionProps) => {
    const colors = useThemeColors();
    const disclosureText = collapsed ? 'v' : '^';

    return (
        <View>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${count} items. ${collapsed ? 'Expand' : 'Collapse'}`}
                accessibilityState={{expanded: !collapsed}}
                className="min-h-[44px] flex-row items-center justify-between rounded-xl px-3 py-2"
                onPress={onToggle}
                style={({pressed}) => ({
                    opacity: pressed ? 0.88 : 1,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surface.container,
                })}
            >
                <Text className="text-sm font-semibold" style={{color: colors.text.primary}}>
                    {`${title} (${count})`}
                </Text>
                <Text className="text-sm font-semibold" style={{color: colors.text.tertiary}}>
                    {disclosureText}
                </Text>
            </Pressable>

            {!collapsed ? <View className="mt-3">{children}</View> : null}
        </View>
    );
};

export default CollapsibleSection;
