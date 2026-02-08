import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {HeartIcon, MapIcon, MagnifyingGlassIcon} from 'react-native-heroicons/outline';
import FavouriteScreen from './src/screens/FavouriteScreen';
import {useThemeColors} from './src/design/useThemeColors';
import NearbyScreen from './src/screens/NearbyScreen';
import SearchScreen from './src/screens/SearchScreen';

type RootParamList = {
    FavouriteScreen: undefined;
    NearbyScreen: undefined;
    SearchScreen: undefined;
};

export default function App() {
    const Tab = createBottomTabNavigator<RootParamList>();
    const colors = useThemeColors();

    return (
        <NavigationContainer>
            <Tab.Navigator
                initialRouteName="NearbyScreen"
                screenOptions={{
                    headerShown: false,
                    tabBarActiveTintColor: colors.text.primary,
                    tabBarInactiveTintColor: colors.text.tertiary,
                    tabBarHideOnKeyboard: true,
                    tabBarLabelStyle: {
                        fontSize: 12,
                        fontWeight: '600',
                    },
                    tabBarStyle: {
                        height: 64,
                        paddingTop: 6,
                        borderTopColor: colors.border,
                        backgroundColor: colors.surface.container,
                    },
                }}
            >
                <Tab.Screen
                    name="NearbyScreen"
                    component={NearbyScreen}
                    options={{
                        title: 'Nearby',
                        tabBarIcon: ({color, size}) => <MapIcon size={size} color={color} />,
                    }}
                />
                <Tab.Screen
                    name="FavouriteScreen"
                    component={FavouriteScreen}
                    options={{
                        title: 'Favourite',
                        tabBarIcon: ({color, size}) => <HeartIcon size={size} color={color} />,
                    }}
                />
                <Tab.Screen
                    name="SearchScreen"
                    component={SearchScreen}
                    options={{
                        title: 'Search',
                        tabBarIcon: ({color, size}) => <MagnifyingGlassIcon size={size} color={color} />,
                    }}
                />
            </Tab.Navigator>
        </NavigationContainer>
    );
}
