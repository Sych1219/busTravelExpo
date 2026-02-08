import {FlatList, Pressable, SafeAreaView, Text, View} from 'react-native';
import {useMemo, useRef, useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {GooglePlacesAutocomplete, GooglePlacesAutocompleteRef} from 'react-native-google-places-autocomplete';
import {StackParamList} from '../../screens/SearchScreen';
import {GOOGLE_API_KEY} from '@utils/Keys';

const SearchView = () => {
    const navigation = useNavigation<NativeStackNavigationProp<StackParamList, 'SearchView'>>();
    const placesRef = useRef<GooglePlacesAutocompleteRef>(null);
    const [recentPlaces, setRecentPlaces] = useState<Array<{description: string; placeId: string}>>([]);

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
        setRecentPlaces((prev) => {
            const withoutDup = prev.filter((p) => p.placeId !== placeId);
            return [{description, placeId}, ...withoutDup].slice(0, 6);
        });
        navigation.navigate('RouteResultsView', {destinationPlaceId: placeId, destinationDescription: description});
    };

    const clearRecents = () => {
        setRecentPlaces([]);
    };

    return (
        <SafeAreaView className="h-full w-full bg-slate-50">
            <FlatList
                data={[]}
                renderItem={() => null}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{paddingBottom: 24}}
                ListHeaderComponent={
                    <>
                        <View className="px-6 pt-4">
                            <Text className="text-3xl font-extrabold text-slate-900">Where to?</Text>
                            <Text className="mt-1 text-sm text-slate-500">Search destination and compare bus routes</Text>
                        </View>

                        <View className="mt-4">
                            <GooglePlacesAutocomplete
                                ref={placesRef}
                                styles={{
                                    container: {
                                        paddingHorizontal: 24,
                                    },
                                    textInputContainer: {
                                        backgroundColor: 'white',
                                        borderRadius: 12,
                                        paddingHorizontal: 8,
                                        borderColor: '#cbd5e1',
                                        borderWidth: 1,
                                        minHeight: 52,
                                        alignItems: 'center',
                                    },
                                    textInput: {
                                        fontSize: 16,
                                        color: '#0f172a',
                                    },
                                }}
                                placeholder="Search destination"
                                textInputProps={{
                                    accessibilityLabel: 'Search destination',
                                    accessibilityHint: 'Type a destination to view route options',
                                    returnKeyType: 'search',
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
                        </View>

                        <View className="mt-6 px-6">
                            <Text className="text-base font-bold text-slate-900">Suggestions</Text>

                            <View className="mt-3">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-semibold text-slate-500">Recent</Text>
                                    {recentPlaces.length > 0 && (
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityLabel="Clear recent destinations"
                                            className="min-h-[44px] justify-center px-2"
                                            onPress={clearRecents}
                                            style={({pressed}) => ({opacity: pressed ? 0.75 : 1})}
                                        >
                                            <Text className="text-xs font-semibold text-slate-700">Clear</Text>
                                        </Pressable>
                                    )}
                                </View>

                                {recentPlaces.length > 0 ? (
                                    <View className="mt-2 space-y-2">
                                        {recentPlaces.map((p) => (
                                            <Pressable
                                                key={p.placeId}
                                                accessibilityRole="button"
                                                accessibilityLabel={`Recent destination ${p.description}`}
                                                className="min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 py-3 justify-center"
                                                onPress={() => onDestinationSelected(p.description, p.placeId)}
                                                style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                                            >
                                                <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
                                                    {p.description}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                ) : (
                                    <Text className="mt-2 text-sm text-slate-500">No recent destinations yet.</Text>
                                )}
                            </View>

                            <View className="mt-4">
                                <Text className="text-xs font-semibold text-slate-500">Popular</Text>
                                <View className="mt-2 flex-row flex-wrap">
                                    {popularSuggestions.map((item) => (
                                        <Pressable
                                            key={item.label}
                                            accessibilityRole="button"
                                            accessibilityLabel={`Popular destination ${item.label}`}
                                            className="mb-2 mr-2 min-h-[44px] rounded-full border border-slate-200 bg-white px-4 justify-center"
                                            onPress={() => {
                                                placesRef.current?.setAddressText(item.query);
                                                if (item.placeId && item.placeId.length > 0) {
                                                    onDestinationSelected(item.label, item.placeId);
                                                }
                                            }}
                                            style={({pressed}) => ({opacity: pressed ? 0.85 : 1})}
                                        >
                                            <Text className="text-sm font-semibold text-slate-700">{item.label}</Text>
                                        </Pressable>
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
