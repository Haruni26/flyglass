import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { TrafficProvider } from "../traffic";
export default function RootLayout() {
  return (
    <TrafficProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { backgroundColor: "#071625", borderTopWidth: 0 },
          tabBarActiveTintColor: "#70efcf",
          tabBarInactiveTintColor: "#9cb2c6",
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Sky",
            tabBarIcon: ({ color }) => (
              <Ionicons
                name="scan"
                size={24}
                color={typeof color === "string" ? color : "#70efcf"}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="map"
          options={{
            title: "Map",
            tabBarIcon: ({ color }) => (
              <Ionicons
                name="map-outline"
                size={23}
                color={typeof color === "string" ? color : "#70efcf"}
              />
            ),
          }}
        />
      </Tabs>
    </TrafficProvider>
  );
}
