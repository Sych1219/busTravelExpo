import {View} from "react-native";
import type {Service} from "@components/shared/NearbyBusItem";

export interface Step {
    distance: TextValue
    duration: TextValue
    departureStop: string | null;
    startLocation: LatLng
    arrivalStop: string | null;
    endLocation: LatLng
    numStops: number | null;
    busCode: string | null;
    travelMode: "driving" | "walking" | "bicycling" | "transit";
    polyline: Polyline;
    htmlInstruction?: string;
    serviceVO?: Service | null;
}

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

export interface Leg {
    distance: TextValue
    duration: TextValue
    startAddress: string;
    startLocation: LatLng
    endAddress: string;
    endLocation: LatLng
    steps: Step[];

}

export interface Route {
    legs: Leg[];
    totalDuration?: number;
}

export interface StartEndStop {
    startStopName: string;
    endStopName: string;
}

export interface StartEndStopServiceNo {
    startEndStops: StartEndStop[];
    serviceNo: string;
}
const BusRoutes = () => {
    // const {location, errorMsg} = useLocation();
    // const [legs, setLegs] = useState<Leg[]>(mockLegs);
    // const [startEndStopServiceNos, setStartEndStopServiceNos]
    //     = useState<StartEndStopServiceNo[]>([]);
    //based on the location, or destinationPlaceId change, will fetch the bus routes
    // useEffect(() => {
    //     if (location != null && destinationPlaceId != null && destinationPlaceId.length > 0) {
    //         const origin = location.latitude + "," + location.longitude;
    //         const destination = "place_id:" + destinationPlaceId;
    //         console.log("origin and destination", origin, destination);
    //         axios.get<Route[]>(routesUrl, {params: {origin: origin, destination: destination}}).then((response) => {
    //             const routes = response.data;
    //             console.log("routes length", routes.length);
    //             // Keep each Route as a single UI option by merging its legs; within a route we still "connect" transit by flattening steps.
    //             const legs = routes
    //                 .map((route) => mergeLegs(route.legs))
    //                 .filter((leg): leg is Leg => leg != null);
    //             const startEndStopServiceNos1: StartEndStopServiceNo[] = legs.map((leg) => {
    //                 return mapLegToStartEndStopServiceNo(leg);
    //             });
    //             setStartEndStopServiceNos(startEndStopServiceNos1);
    //             console.log("legs length", legs.length);
    //             setLegs(legs);
    //         }).catch((error) => {
    //             console.log("error in BusRoutes.tsx", error);
    //         });

    //     }

    // }, [location, destinationPlaceId]);
    return (
        // legs == null || legs.length == 0 ?
        //     (<View>
        //         <Text>loading</Text>
        //     </View>) : (
        //         <View>
        //             {legs.map((leg, indexLeg) => (
        //                 <View key={indexLeg}>
        //                     <TouchableOpacity className={'w-full flex-row px-4 py-2'}
        //                                       onPress={() =>
        //                                           navigation.navigate('RouteView', leg)
        //                                       }>
        //                         {/*//todo if the let.steps size >=3, then show the first 1 step, and the last step*/}
        //                         {leg.steps.map((step, indexStep) => (
        //                             <StepItem key={indexStep} step={step} index={indexStep}
        //                                       differentBusCodeCounts={leg.steps.length}
        //                                       showArrow={indexStep !== (leg.steps.length - 1)}/>

        //                         ))
        //                         }
        //                         <Text className={'flex-1 text-right'}>{leg.duration.text}</Text>
        //                     </TouchableOpacity>
        //                     <Divider height={1} color={'gray'}/>
        //                 </View>
        //             ))}

        //         </View>
        //     )
        <View></View>
    )
}


export default BusRoutes;
