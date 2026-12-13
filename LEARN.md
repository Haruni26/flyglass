# Flyglass field guide

Run `npx expo start` in this folder and scan the QR code with a physical phone running an SDK 58 compatible Expo Go. Keep the phone and computer on the same network. Web shows a setup message. A simulator cannot reproduce the camera and magnetic field outdoors.

## First walk-through

1. Allow foreground location. Open Map and tap a plane for its callsign, type code, altitude in feet and horizontal distance in kilometres. The circle of interest stays centered on your GPS position even if you pan elsewhere.
2. Switch to Sky and allow the camera. Hold the phone upright with its top edge level. Follow the turn and tilt hints. The green ring indicates the estimated direction of the closest angular match. Center it on the crosshair.
3. Compare the label with Map. Try facing away from the plane and see the match disappear. Switching tabs releases the camera. Denying camera access should still let you explore Map.

## Read the source in this order

1. [Navigation](src/app/_layout.tsx) uses Expo Router's [JavaScript tabs](https://docs.expo.dev/router/advanced/tabs/). File names define routes. The index route opens first. Ionicons supplies the tab and aircraft icons. Keep shared logic outside src/app so Router doesn't turn it into a screen.
2. [Shared traffic](src/traffic.tsx) wraps both tabs in React context. One provider owns the GPS fix, timer and flight list. A React effect starts work after permission is granted. Its cleanup cancels the timer and fetch when the app leaves the foreground. Scheduling after completion avoids overlapping requests. GPS stays local except for the rounded search center sent to ADSB.lol. Map tiles use the platform map service.
3. [Flight math](src/flights.ts) turns raw reports into UI data. The query covers 25 nautical miles (46.3 km) to accommodate rounding. The local filter uses 35 km. A plane 3 km above you and 3 km north has a bearing of 0° and elevation of 45°. The atan2 function converts these distances into angles. Try changing the test coordinates and running `node --test tests/flights.test.mjs` with Node 24.
4. [Sky](src/app/index.tsx) places ordinary React Native views over [CameraView](https://docs.expo.dev/versions/v58.0.0/sdk/camera/). The accelerometer estimates up, and the magnetometer measures the magnetic field. Their cross product gives east. Combining up and east gives north. The rear lens looks along the negative Z axis. We correct magnetic north when the operating system reports true north. Sensor updates stay inside Finder so they don't redraw the map.
5. [Map](src/FlightMap.tsx) converts each flight into a Marker. Its hex identifier helps React update the same aircraft across refreshes. The web sibling prevents loading native maps in a browser. Expo Go includes maps. Configure a restricted Google Maps key before shipping a standalone Android build using the [SDK 58 maps guide](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/).
6. [Native configuration](app.json) sets permission explanations for your own builds. Expo Go uses its own native configuration. Use `npx expo install` for SDK-compatible packages. Rebuild your development client after changing native plugins. Run `npx expo lint` and `npx tsc --noEmit` after edits.

## What can go wrong

[ADSB.lol](https://www.adsb.lol/docs/open-data/free-adsb-api) offers 500 requests per IP per day without a key. At one request every 20 seconds that's roughly 2 hours 47 minutes of continuous use on an otherwise unused quota. A shared network shares the allowance. A 429 response pauses polling according to Retry-After. Check provider terms and capacity before public release.

No flights reported can mean limited receiver coverage. Reports over 45 seconds old at fetch time are filtered when age is available. A jet moving at 250 m/s travels 5 km between refreshes. The ring uses a rough field of view and a 12° matching threshold. Motion, nearby metal, magnetic north fallback and pressure altitude can all affect alignment. This is for casual spotting only.

For a future trading card, start with a user-confirmed sighting and save the timestamp, registration, type and callsign. Airline identification needs separate verification. A callsign alone can be missing or refer to a different operator than the brand on the aircraft.
