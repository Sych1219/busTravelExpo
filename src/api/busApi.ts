import type {BusServiceParams, BusStopWithBusesInfo, Service} from '@models/bus';
import type {FavouriteBus, FavouriteBusRequestParams} from '@models/favourite';
import type {BusRouteVO, Route} from '@models/route';
import {apiClient} from './client';

export interface NearbyStopsRequestParams {
    longitude: number;
    latitude: number;
    stopCount: number;
}

export interface RouteOptionsRequestParams {
    origin: string;
    destination: string;
}

export interface BusRoutesByStopRequestParams {
    departureStop: string;
    arrivalStop: string;
    serviceNo: string;
}

export interface AddToFavouritesRequestParams {
    deviceId: string | number;
    busStopCode: string;
    serviceNo: string;
}

export const fetchNearbyStops = async (
    params: NearbyStopsRequestParams
): Promise<BusStopWithBusesInfo[]> => {
    const {data} = await apiClient.get<BusStopWithBusesInfo[]>('/busStop/getBusArrivingInfo', {params});
    return data ?? [];
};

export const fetchFavouriteBuses = async (
    params: FavouriteBusRequestParams
): Promise<FavouriteBus[]> => {
    const {data} = await apiClient.get<FavouriteBus[]>('/user/getUserFavouriteBus', {params});
    return data ?? [];
};

export const fetchRouteOptions = async (
    params: RouteOptionsRequestParams
): Promise<Route[]> => {
    const {data} = await apiClient.get<Route[]>('/busRoute/getRoutes', {params});
    return data ?? [];
};

export const fetchBusRoutesByStopName = async (
    params: BusRoutesByStopRequestParams
): Promise<BusRouteVO[]> => {
    const {data} = await apiClient.get<BusRouteVO[]>('/busStop/getBusRoutesByStopName', {params});
    return data ?? [];
};

export const fetchBusService = async (params: BusServiceParams): Promise<Service> => {
    const {data} = await apiClient.get<Service>('/busStop/getBusService', {params});
    return data;
};

export const addServiceToFavourites = async (
    params: AddToFavouritesRequestParams
): Promise<void> => {
    await apiClient.post('/user/clickOnAddToFavoritesButton', null, {params});
};
