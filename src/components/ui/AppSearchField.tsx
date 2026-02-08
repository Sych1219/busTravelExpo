import React, {PropsWithChildren} from 'react';
import {Text, View} from 'react-native';
import {useThemeColors} from '../../design/useThemeColors';
import AppCard from './AppCard';

type AppSearchFieldProps = PropsWithChildren<{
    label?: string;
    hint?: string;
}>;

const AppSearchField = ({label = 'Destination', hint, children}: AppSearchFieldProps) => {
    const colors = useThemeColors();

    return (
        <View>
            <Text
                className="mb-2 text-xs font-semibold uppercase tracking-wide"
                style={{color: colors.text.tertiary}}
            >
                {label}
            </Text>
            <AppCard variant="outlined" className="px-2 py-1">
                {children}
            </AppCard>
            {hint ? (
                <Text className="mt-2 text-xs" style={{color: colors.text.tertiary}}>
                    {hint}
                </Text>
            ) : null}
        </View>
    );
};

export default AppSearchField;
