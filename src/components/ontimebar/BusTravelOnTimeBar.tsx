import {SafeAreaView, Text, View} from "react-native";

export const BusTravelOnTimeBar = () => {

    return (
        // SafeAreaView will remove later, because it will be inside other component, and the component has the safeAreaView
        <SafeAreaView className={'flex-1 flex-row'}>
            {/*left side View*/}
            <View className={'basis-1/3 bg-cyan-400'}></View>
            {/*right side View*/}
            <View className={'basis-2/3 bg-amber-200'}><Text>aaaaaa</Text></View>
        </SafeAreaView>
        // <SafeAreaView style={styles.container}>
        //     <View style={styles.view1}>
        //         {/* Content of View 1 */}
        //     </View>
        //     <View style={styles.view2}>
        //         {/* Content of View 2 */}
        //     </View>
        // </SafeAreaView>
    )



}
