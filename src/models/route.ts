import type {Service} from '@models/bus';

export interface Polyline {
    points: string;
}

export interface TextValue {
    text: string;
    value: number;
}

export interface LatLng {
    lat: number;
    lng: number;
}

export interface Step {
    distance: TextValue;
    duration: TextValue;
    departureStop: string | null;
    startLocation: LatLng;
    arrivalStop: string | null;
    endLocation: LatLng;
    numStops: number | null;
    busCode: string | null;
    travelMode: 'driving' | 'walking' | 'bicycling' | 'transit';
    polyline: Polyline;
    htmlInstruction?: string;
    serviceVO?: Service | null;
}

export interface Leg {
    distance: TextValue;
    duration: TextValue;
    startAddress: string;
    startLocation: LatLng;
    endAddress: string;
    endLocation: LatLng;
    steps: Step[];
}

export interface Route {
    legs: Leg[];
    totalDuration?: number;
}

export interface BusStopVO {
    distanceToUser: number;
    busStopCode: string;
    roadName: string;
    description: string;
    latitude: number;
    longitude: number;
}

export interface BusRouteVO {
    id: string;
    serviceNo: string;
    operator: string;
    direction: number;
    stopSequence: number;
    busStopCode: string;
    busStopVO: BusStopVO;
    distance: number;
    wdFirstBus: string;
    wdLastBus: string;
    satFirstBus: string;
    satLastBus: string;
    sunFirstBus: string;
    sunLastBus: string;
}
