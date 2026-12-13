import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  AppState,
  Platform,
  Text,
  View,
  Pressable,
  Linking,
} from "react-native";
import * as Location from "expo-location";
import { nearby, type Flight, type Point } from "./flights";

const Traffic = createContext<{
  active: boolean;
  here?: Point;
  planes: Flight[];
  status: string;
}>({ active: false, planes: [], status: "" });
export const useTraffic = () => useContext(Traffic);
export function Prompt({
  title,
  body,
  label,
  onPress,
}: {
  title: string;
  body: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 32,
        backgroundColor: "#071625",
        gap: 18,
      }}
    >
      <Text style={{ color: "#70efcf", fontWeight: "800", letterSpacing: 4 }}>
        FLYGLASS
      </Text>
      <Text style={{ fontSize: 30, fontWeight: "700", color: "white" }}>
        {title}
      </Text>
      <Text style={{ fontSize: 16, lineHeight: 24, color: "#c2d3df" }}>
        {body}
      </Text>
      <Pressable
        onPress={onPress}
        style={{ padding: 16, backgroundColor: "#70efcf", borderRadius: 16 }}
      >
        <Text
          style={{ textAlign: "center", fontWeight: "700", color: "#071625" }}
        >
          {label}
        </Text>
      </Pressable>
    </View>
  );
}
export function TrafficProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(AppState.currentState !== "background");
  const [permission, request, check] = Location.useForegroundPermissions();
  const [here, setHere] = useState<Point>();
  const [planes, setPlanes] = useState<Flight[]>([]);
  const [status, setStatus] = useState("Locating…");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      setActive(s === "active");
      if (s === "active") void check();
    });
    return () => sub.remove();
  }, [check]);
  useEffect(() => {
    if (!active || !permission?.granted) return;
    let stopped = false,
      timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function refresh() {
      let delay = 20000;
      try {
        const { coords } = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (stopped) return;
        setHere(coords);
        setStatus("Updating…");
        const url =
          "https://api.adsb.lol/v2/lat/" +
          coords.latitude.toFixed(1) +
          "/lon/" +
          coords.longitude.toFixed(1) +
          "/dist/25";
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 429) {
          delay = Math.max(
            60000,
            (Number(response.headers.get("Retry-After")) || 900) * 1000,
          );
          throw Error("Feed limit reached");
        }
        if (!response.ok) throw Error();
        const next = nearby(await response.json(), coords);
        if (!stopped) {
          setPlanes(next);
          setStatus(
            next.length ? next.length + " nearby" : "No flights reported",
          );
        }
      } catch (error) {
        if (stopped) return;
        setPlanes([]);
        setStatus(
          error instanceof Error && error.message === "Feed limit reached"
            ? error.message
            : "Check GPS and network · Retrying",
        );
      }
      if (!stopped) timer = setTimeout(refresh, delay);
    }
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, permission?.granted, retry]);
  if (Platform.OS === "web")
    return (
      <Prompt
        title="Try Flyglass on a phone"
        body="The viewfinder needs native motion sensors and GPS."
        label="Open Expo setup guide"
        onPress={() =>
          Linking.openURL(
            "https://docs.expo.dev/get-started/set-up-your-environment/",
          )
        }
      />
    );
  if (!permission?.granted)
    return (
      <Prompt
        title="What’s flying overhead?"
        body="Flyglass uses GPS while open. Your approximate area (rounded to 0.1°) goes to ADSB.lol to find nearby flights. Camera images stay on your phone."
        label={
          permission?.canAskAgain === false ? "Open settings" : "Allow location"
        }
        onPress={() =>
          permission?.canAskAgain === false ? Linking.openSettings() : request()
        }
      />
    );
  if (!here)
    return (
      <Prompt
        title={status}
        body="Enable location services and step outside for a clearer GPS signal."
        label="Retry"
        onPress={() => setRetry((n) => n + 1)}
      />
    );
  return (
    <Traffic.Provider value={{ active, here, planes, status }}>
      {children}
    </Traffic.Provider>
  );
}
