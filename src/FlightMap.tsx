import MapView, { Marker } from "react-native-maps";
import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTraffic } from "./traffic";
import { details } from "./flights";
export default function FlightMap() {
  const { here, planes, status } = useTraffic();
  const { top } = useSafeAreaInsets();
  if (!here) return null;
  return (
    <View style={{ flex: 1 }}>
      <MapView
        style={{ flex: 1 }}
        showsUserLocation
        showsMyLocationButton
        initialRegion={{
          latitude: here.latitude,
          longitude: here.longitude,
          latitudeDelta: 0.86,
          longitudeDelta: 0.86,
        }}
      >
        {planes.map((f) => (
          <Marker
            key={f.id}
            coordinate={{ latitude: f.latitude, longitude: f.longitude }}
            title={f.name}
            description={details(f)}
            flat
            rotation={f.track ?? 0}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View
              style={{
                backgroundColor: "#071625",
                borderRadius: 17,
                padding: 5,
              }}
            >
              <Ionicons
                name="airplane"
                size={22}
                color="#70efcf"
                style={{ transform: [{ rotate: "-90deg" }] }}
              />
            </View>
          </Marker>
        ))}
      </MapView>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: top + 12,
          left: 14,
          padding: 14,
          borderRadius: 16,
          backgroundColor: "#071625",
        }}
      >
        <Text style={{ color: "#70efcf", fontWeight: "700" }}>{status}</Text>
        <Text style={{ color: "white", marginTop: 5 }}>35 km · ADSB.lol</Text>
      </View>
    </View>
  );
}
