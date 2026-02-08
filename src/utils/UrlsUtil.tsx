import {API_BASE_URL} from '../api/config';

export const baseUrl = API_BASE_URL;
export const busArrivingInfoUrl = `${baseUrl}/busStop/getBusArrivingInfo`;
export const userFavoriteBusStopUrl = `${baseUrl}/user/getUserFavouriteBus`;

export const busServiceUrl = `${baseUrl}/busStop/getBusService`;

export const clickOnFavouriteBus = `${baseUrl}/user/clickOnFavouriteBus`;
export const clickOnAddToFavoritesButtonUrl = `${baseUrl}/user/clickOnAddToFavoritesButton`;

export const routesUrl = `${baseUrl}/busRoute/getRoutes`;

export const busRoutesByStopNameUrl = `${baseUrl}/busStop/getBusRoutesByStopName`;
