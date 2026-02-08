import {useColorScheme} from 'react-native';
import {designTokens, ThemeColors} from './tokens';

export const useThemeColors = (): ThemeColors => {
    const scheme = useColorScheme();
    return scheme === 'dark' ? designTokens.color.dark : designTokens.color.light;
};

