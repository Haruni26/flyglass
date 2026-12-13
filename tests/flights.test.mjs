import { test } from "node:test";
import assert from "node:assert/strict";
import { aim, nearby, wrap } from "../src/flights.ts";

test("north wraps along the shortest turn", () => {
  assert.equal(wrap(1 - 359), 2);
  assert.equal(wrap(359 - 1), -2);
});

test("upright phone facing east, then north tilted up 45 degrees", () => {
  const east = aim({x:0,y:1,z:0}, {x:-1,y:0,z:0}, 0);
  assert.equal(east.bearing, 90);
  const north = aim({x:0,y:1,z:-1}, {x:0,y:-1,z:-1}, 0);
  assert.equal(north.bearing, 0);
  assert.equal(north.elevation, 45);
});

test("exclude stale, distant, grounded and unlocated reports", () => {
  const a = {hex:"abc",flight:"TEST  ",lat:0,lon:0.1,alt_baro:10000};
  const flights = nearby({ac:[a, {...a,seen_pos:50}, {...a,lat:1},
    {...a,alt_baro:"ground"}, {...a,lon:null}]}, {latitude:0,longitude:0});
  assert.equal(flights.length,1);
  assert.equal(flights[0].name,"TEST");
  assert.equal(flights[0].bearing,90);
  assert.equal(Math.round(flights[0].elevation),15);
});
