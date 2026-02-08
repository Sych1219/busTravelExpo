import type {NextBus} from '@models/bus';

export interface FavouriteBusStop {
    distanceToUser: number;
    busStopCode: string;
    roadName: string;
    description: string;
    latitude: number;
    longitude: number;
}

export interface FavouriteBus {
    busStop: FavouriteBusStop;
    busCode: string;
    nextBus: NextBus;
    nextBus2: NextBus;
    nextBus3: NextBus;
}

export interface FavouriteBusRequestParams {
    longitude: number;
    latitude: number;
    deviceId: number;
}
