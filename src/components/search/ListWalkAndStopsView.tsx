import {View} from 'react-native';
import {RouteProp, useRoute} from '@react-navigation/native';
import type {NextBus} from '@models/bus';
import type {BusRouteVO, Leg} from '@models/route';
import {useEffect, useState} from 'react';
import TwoPointsWithCurve from '@components/search/TwoPointsWithCurve';
import {fetchBusRoutesByStopName} from '../../api/busApi';

type ListWalkAndStopsParamList = {
    ListWalkAndStopsView: Leg;
};

type RouteViewProp = RouteProp<ListWalkAndStopsParamList, 'ListWalkAndStopsView'>;

interface StartAndEndStopInfo {
    departureStop: string;
    arrivalStop: string;
    numStops: number;
    serviceNo: string;
}

interface BusServiceNoAndBusRouteVOs {
    serviceNo?: string;
    busRouteVOs: BusRouteVO[];
    busArrivingInfo?: BusArrivingInfo;
}

interface BusArrivingInfo {
    serviceNo: string;
    toArriveBusStopCode: string;
    operator: string;
    nextBus: NextBus;
}

const ListWalkAndStopsView = () => {
    const route = useRoute<RouteViewProp>();
    const leg = route.params;

    const startAndEndStopInfos: StartAndEndStopInfo[] = [];
    leg.steps.forEach((step) => {
        if (step.travelMode === 'transit') {
            startAndEndStopInfos.push({
                departureStop: step.departureStop ?? '',
                arrivalStop: step.arrivalStop ?? '',
                numStops: step.numStops ?? 0,
                serviceNo: step.busCode ?? '',
            });
        }
    });

    const [busServiceNoAndRouteVOs, setBusServiceNoAndRouteVOs] = useState<BusServiceNoAndBusRouteVOs[]>([]);

    useEffect(() => {
        fetchBusServiceNoWithStopRouteVOs(startAndEndStopInfos)
            .then((newFetch) => {
                setBusServiceNoAndRouteVOs(newFetch);
            })
            .catch((error) => {
                console.log('fetchBusServiceNoWithStopRouteVOs error:', error);
            });
    }, []);

    const fetchBusServiceNoWithStopRouteVOs = async (
        startAndEndStops: StartAndEndStopInfo[]
    ): Promise<BusServiceNoAndBusRouteVOs[]> => {
        const toReturn: BusServiceNoAndBusRouteVOs[] = [];
        for (const startAndEndStopInfo of startAndEndStops) {
            const busRouteVOs = await fetchBusStopRouteVOs(startAndEndStopInfo);
            toReturn.push({
                serviceNo: startAndEndStopInfo.serviceNo,
                busRouteVOs,
            });
        }

        return toReturn;
    };

    const fetchBusStopRouteVOs = async (startAndEndStopInfo: StartAndEndStopInfo) => {
        return fetchBusRoutesByStopName({
            departureStop: startAndEndStopInfo.departureStop,
            arrivalStop: startAndEndStopInfo.arrivalStop,
            serviceNo: startAndEndStopInfo.serviceNo,
        });
    };

    const busVos = busServiceNoAndRouteVOs.flatMap((busServiceNoAndRouteVO) => {
        return busServiceNoAndRouteVO.busRouteVOs;
    });

    return (
        <View className={'w-full h-full flex-col space-x-1'}>
            {busVos.length > 0 && <TwoPointsWithCurve busRouteVOs={busVos} />}
        </View>
    );
};

export default ListWalkAndStopsView;
