import {FlatList, Pressable, SafeAreaView, Text, View} from 'react-native';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';
import {AppCard, AppChip, AppSearchField} from '@components/ui';
import {useThemeColors} from '../../design/useThemeColors';
import {StackParamList} from '../../screens/SearchScreen';
import {trackEvent} from '@utils/analytics';
import {GOOGLE_API_KEY} from '@utils/Keys';

const SearchView = () => {
    const navigation = useNavigation<NativeStackNavigationProp<StackParamList, 'SearchView'>>();
    const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
    const [recentPlaces, setRecentPlaces] = useState<Array<{description: string; placeId: string}>>([]);
    const colors = useThemeColors();

    type PopularSuggestion = {label: string; query: string; placeId?: string};
    const popularSuggestions = useMemo(
        (): PopularSuggestion[] => [
            {label: 'Changi Airport', query: 'Changi Airport', placeId: 'ChIJ483Qk9YX2jERA0VOQV7d1tY'},
            {label: 'Orchard Road', query: 'Orchard Road', placeId: 'ChIJu_7mSJEZ2jER-vT-Nz_3mY4'},
            {label: 'Bugis', query: 'Bugis', placeId: 'ChIJj7TW9LoZ2jERQgNlXkKhASQ'},
            {label: 'Marina Bay Sands', query: 'Marina Bay Sands', placeId: 'ChIJA5LATO4Z2jER111V-v6abAI'},
        ],
        []
    );

    const onDestinationSelected = (description: string, placeId: string) => {
        if (!placeId) return;
        trackEvent('search_destination_selected', {destination: description});
        setRecentPlaces((prev) => {
            const withoutDup = prev.filter((p) => p.placeId !== placeId);
            return [{description, placeId}, ...withoutDup].slice(0, 6);
        });
        navigation.navigate('RouteResultsView', {destinationPlaceId: placeId, destinationDescription: description});
    };

    const clearRecents = () => {
        setRecentPlaces([]);
    };

    useEffect(() => {
        trackEvent('search_open');
    }, []);

    return (
        <SafeAreaView className="h-full w-full" style={{backgroundColor: colors.surface.background}}>
            <FlatList
                data={[]}
                renderItem={() => null}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{paddingBottom: 24}}
                ListHeaderComponent={
                    <>
                        <View className="px-6 pt-4">
                            <Text className="text-3xl font-extrabold" style={{color: colors.text.primary}}>
                                Where to?
                            </Text>
                            <Text className="mt-1 text-sm" style={{color: colors.text.tertiary}}>
                                Search destination and compare bus routes
                            </Text>
                        </View>

                        <View className="mt-4 px-6">
                            <AppSearchField
                                label="Destination"
                                hint="Type and pick a place to see route options."
                            >
                                <GooglePlacesAutocomplete
                                    ref={placesRef}
                                    styles={{
                                        container: {
                                            flex: 1,
                                        },
                                        textInputContainer: {
                                            backgroundColor: 'transparent',
                                            borderRadius: 12,
                                            paddingHorizontal: 8,
                                            borderColor: 'transparent',
                                            borderWidth: 0,
                                            minHeight: 44,
                                            alignItems: 'center',
                                        },
                                        textInput: {
                                            fontSize: 16,
                                            color: colors.text.primary,
                                        },
                                        listView: {
                                            borderRadius: 12,
                                        },
                                    }}
                                    placeholder="Search destination"
                                    textInputProps={{
                                        accessibilityLabel: 'Search destination',
                                        accessibilityHint: 'Type a destination to view route options',
                                        returnKeyType: 'search',
                                        onFocus: () => trackEvent('search_focus'),
                                    }}
                                    onPress={(data, _details) => {
                                        const placeId = data.place_id ?? '';
                                        const description = (data.description as string) ?? 'Destination';
                                        if (placeId.length > 0) {
                                            onDestinationSelected(description, placeId);
                                        }
                                    }}
                                    fetchDetails
                                    query={{
                                        key: GOOGLE_API_KEY,
                                        language: 'en',
                                        components: 'country:sg',
                                    }}
                                />
                            </AppSearchField>
                        </View>

                        <View className="mt-6 px-6">
                            <Text className="text-base font-bold" style={{color: colors.text.primary}}>
                                Suggestions
                            </Text>

                            <View className="mt-3">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-semibold" style={{color: colors.text.tertiary}}>
                                        Recent
                                    </Text>
                                    {recentPlaces.length > 0 && (
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Clear recent destinations"
                                            className="min-h-[44px] justify-center px-2"
                                            onPress={() => {
                                                trackEvent('search_clear_recents_tap');
                                                clearRecents();
                                            }}
                                            style={({pressed}) => ({opacity: pressed ? 0.75 : 1})}
                                        >
                                            <Text className="text-xs font-semibold" style={{color: colors.text.secondary}}>
                                                Clear
                                            </Text>
                                        </Pressable>
                                    )}
                                </View>

                                {recentPlaces.length > 0 ? (
                                    <View className="mt-2 space-y-2">
                                        {recentPlaces.map((p) => (
                                            <AppCard key={p.placeId} variant="outlined" className="px-4 py-3">
                                                <Pressable
                                                    accessibilityRole="button"
                                                    accessibilityLabel={`Recent destination ${p.description}`}
                                                    className="min-h-[44px] justify-center"
                                                    onPress={() => onDestinationSelected(p.description, p.placeId)}
                                                    style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                                                >
                                                    <Text className="text-sm font-semibold" style={{color: colors.text.primary}} numberOfLines={1}>
                                                        {p.description}
                                                    </Text>
                                                </Pressable>
                                            </AppCard>
                                        ))}
                                    </View>
                                ) : (
                                    <Text className="mt-2 text-sm" style={{color: colors.text.tertiary}}>
                                        No recent destinations yet.
                                    </Text>
                                )}
                            </View>

                            <View className="mt-4">
                                <Text className="text-xs font-semibold" style={{color: colors.text.tertiary}}>
                                    Popular
                                </Text>
                                <View className="mt-2 flex-row flex-wrap">
                                    {popularSuggestions.map((item) => (
                                        <View className="mb-2 mr-2" key={item.label}>
                                            <AppChip
                                                label={item.label}
                                                accessibilityLabel={`Popular destination ${item.label}`}
                                                onPress={() => {
                                                    placesRef.current?.setAddressText(item.query);
                                                    if (item.placeId && item.placeId.length > 0) {
                                                        onDestinationSelected(item.label, item.placeId);
                                                    }
                                                }}
                                            />
                                        </View>
                                    ))}
                                </View>
                            </View>
                        </View>
                    </>
                }
            />
        </SafeAreaView>
    );
};

export default SearchView;
