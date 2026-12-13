import { useEffect, useState } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Accelerometer, Magnetometer } from "expo-sensors";
import { watchHeadingAsync } from "expo-location";
import { useIsFocused } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Prompt, useTraffic } from "../traffic";
import { aim, details, wrap } from "../flights";

function Finder() {
  const { planes, status } = useTraffic();
  const [angle, setAngle] = useState<ReturnType<typeof aim>>();
  const [message, setMessage] = useState("Calibrating compass…");
  useEffect(() => {
    let disposed = false,
      declination = 0;
    let up: Parameters<typeof aim>[0] | undefined;
    const listeners: { remove: () => void }[] = [];
    async function start() {
      if (
        !(await Accelerometer.isAvailableAsync()) ||
        !(await Magnetometer.isAvailableAsync())
      )
        throw Error();
      if (!(await Accelerometer.requestPermissionsAsync()).granted)
        throw Error();
      if (disposed) return;
      Accelerometer.setUpdateInterval(100);
      Magnetometer.setUpdateInterval(100);
      const sign = Platform.OS === "ios" ? -1 : 1;
      listeners.push(
        Accelerometer.addListener(({ x, y, z }) => {
          up = { x: x * sign, y: y * sign, z: z * sign };
        }),
        Magnetometer.addListener((field) => {
          if (up && Math.hypot(field.x, field.y, field.z) > 0)
            setAngle(aim(up, field, declination));
        }),
      );
      // Only use the compass for local magnetic correction. Its top-edge
      // heading can flip when the camera points above the horizon.
      const heading = await watchHeadingAsync((h) => {
        if (h.trueHeading >= 0) declination = h.trueHeading - h.magHeading;
      }).catch(() => null);
      if (heading) {
        if (disposed) heading.remove();
        else listeners.push(heading);
      }
    }
    start().catch(() => setMessage("Motion unavailable · Try Map"));
    const timer = setTimeout(
      () => setMessage("Check motion access · Try Map"),
      10000,
    );
    return () => {
      disposed = true;
      clearTimeout(timer);
      listeners.forEach((s) => s.remove());
    };
  }, []);
  const targets = angle
    ? planes
        .map((f) => {
          const dx =
            wrap(f.bearing - angle.bearing) *
            Math.cos((angle.elevation * Math.PI) / 180);
          const dy = f.elevation - angle.elevation;
          return { f, dx, dy, error: Math.hypot(dx, dy) };
        })
        .sort((a, b) => a.error - b.error)
    : [];
  const best = targets[0];
  const match = best && best.error < 12 ? best : undefined;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, justifyContent: "space-between", padding: 16 }}
    >
      <View
        style={[
          styles.panel,
          { flexDirection: "row", justifyContent: "space-between" },
        ]}
      >
        <Text style={styles.tag}>FLYGLASS</Text>
        <Text style={styles.light}>{status}</Text>
      </View>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Text
          style={{
            fontSize: 40,
            color: "white",
            textShadowRadius: 5,
            textShadowColor: "black",
          }}
        >
          ＋
        </Text>
        {match && (
          <View
            style={{
              position: "absolute",
              left: `${50 + match.dx * 2}%`,
              top: `${50 - match.dy * 1.4}%`,
              marginLeft: -15,
              marginTop: -15,
              width: 30,
              height: 30,
              borderRadius: 15,
              borderWidth: 3,
              borderColor: "#70efcf",
            }}
          />
        )}
      </View>
      <View style={styles.panel}>
        <Text style={styles.tag}>
          {angle
            ? Math.round(angle.bearing) +
              "°  /  " +
              Math.round(angle.elevation) +
              "° tilt"
            : message}
        </Text>
        <Text style={{ fontSize: 24, fontWeight: "700", color: "white" }}>
          {match
            ? "Likely " + match.f.name
            : best
              ? "Find " + best.f.name
              : "Point at the sky"}
        </Text>
        <Text style={styles.light}>
          {match
            ? details(match.f)
            : best
              ? (Math.abs(best.dx) > 6
                  ? "Turn " + (best.dx > 0 ? "right" : "left")
                  : "Tilt " + (best.dy > 0 ? "up" : "down")) +
                " toward " +
                Math.round(best.f.bearing) +
                "° · " +
                Math.round(best.f.elevation) +
                "° above horizon"
              : "Hold upright in portrait. Keep the phone level side to side."}
        </Text>
        <Text style={{ color: "#a4baca", fontSize: 12 }}>
          ADSB.lol · 35 km · Approximate positions
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function Sky() {
  const focused = useIsFocused();
  const { active } = useTraffic();
  const [permission, request, check] = useCameraPermissions();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (active && focused) void check();
  }, [active, focused, check]);
  if (!focused || !active) return null;
  if (!permission?.granted)
    return (
      <Prompt
        title="Spot a plane"
        body="Allow the rear camera and motion sensors to line up flights with the sky. You can also use Map without the camera."
        label={
          permission?.canAskAgain === false ? "Open settings" : "Allow camera"
        }
        onPress={() =>
          permission?.canAskAgain === false ? Linking.openSettings() : request()
        }
      />
    );
  if (failed)
    return (
      <Prompt
        title="Camera unavailable"
        body="Close other camera apps or use Map."
        label="Try again"
        onPress={() => setFailed(false)}
      />
    );
  return (
    <View style={{ flex: 1, backgroundColor: "#071625" }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        onMountError={() => setFailed(true)}
      />
      <Finder />
    </View>
  );
}
const styles = StyleSheet.create({
  panel: {
    backgroundColor: "#071625ed",
    borderRadius: 20,
    padding: 18,
    gap: 9,
  },
  tag: { color: "#70efcf", letterSpacing: 2, fontWeight: "800" },
  light: { color: "#e1efff", flexShrink: 1 },
});
