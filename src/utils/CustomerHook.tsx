import {useCallback, useEffect, useState} from 'react';
import * as Location from 'expo-location';
import {trackEvent} from './analytics';

export interface Loc {
    latitude: number;
    longitude: number;
}

export const useLocation = () => {
    const [location, setLocation] = useState<Loc | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isLocating, setIsLocating] = useState(false);

    const refreshLocation = useCallback(async () => {
        setIsLocating(true);
        try {
            const {status} = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocation(null);
                setErrorMsg('Permission denied');
                trackEvent('location_permission_denied');
                return;
            }

            const {coords} = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });
            const {latitude, longitude} = coords;
            setLocation({latitude, longitude});
            setErrorMsg(null);
            trackEvent('location_fetch_success');
        } catch (error) {
            setLocation(null);
            setErrorMsg('Failed to fetch location');
            trackEvent('location_fetch_error');
        } finally {
            setIsLocating(false);
        }
    }, []);

    useEffect(() => {
        void refreshLocation();
    }, [refreshLocation]);

    return {location, errorMsg, isLocating, refreshLocation};
};
