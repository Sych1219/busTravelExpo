export interface NextBus {
    countDown: number;
    estimatedArrival?: string;
    latitude?: string;
    longitude?: string;
    visitNumber?: string;
    load?: string;
    feature?: string;
    type?: string;
    originCode?: string;
    destinationCode?: string;
}

export interface Service {
    serviceNo: string;
    operator?: string;
    nextBus: NextBus | null;
    nextBus2?: NextBus | null;
    nextBus3?: NextBus | null;
}

export interface BusServiceParams {
    busStopCode: string;
    busCode: string;
}

export interface BusStopWithBusesInfo {
    busStopRoadName: string;
    busStopCode: string;
    distanceToBusStop: number;
    busStopDescription: string;
    services: Service[];
}
