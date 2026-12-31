# Original actual continuous boat and swim regressions

Exact source tree `f1b7b639b4d10ccb82758bfc9ff59b2afc44ddd5`. Both controller commands exited 0. Actual scene/CPU emulated mobile, not physical GPU FPS. Existing dependency depredation warning retained.

```text
using deprecated parameters for the initialization function; pass a single object instead
Actual walker at marina {"x":-254.4462922416862,"z":82,"y":0.10500000000000001,"vx":-0.27179556833402785,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":1.5707963267948966,"walking":true,"rideMode":"walk","metroTime":17.889999999999997,"groundSpeed":0}
Actual boat after throttle {"x":-367.6560825402729,"z":84.8,"yaw":1.5707963267948966,"waterline":-0.3499999940395355,"y":-0.3499999940395355,"waterKind":"sea","minDepth":5.090000005960464,"speed":0,"vx":0,"vz":0,"rudder":0,"pitch":0.0004927660834151289,"roll":0,"bob":0.020448018264339847,"blocked":null,"rideMode":"boat","walking":false,"height":4.4,"groundSpeed":0,"metroTime":41.31000000000032}
Actual return boat {"x":-254.03230476259566,"z":84.8,"yaw":1.5707963267948966,"waterline":-0.3499999940395355,"y":-0.3499999940395355,"waterKind":"sea","minDepth":0.540303940566687,"speed":0,"vx":0,"vz":0,"rudder":0,"pitch":0.00002283487298898413,"roll":0,"bob":0.024996863210815935,"blocked":null,"rideMode":"boat","walking":false,"height":4.4,"groundSpeed":0,"metroTime":112.50999999999789}
{"actualAIRBoat":"PASS","sourceModel":true,"shoreTravel":true,"dockWalk":true,"boarding":true,"touchThrottle":true,"keyboardThrottle":false,"routeMap":true,"wake":true,"reverse":true,"oldBoundCrossed":true,"reset":true,"midSeaDisembarkRejected":true,"returnAndExit":true,"gpuOrDeviceFPS":"not measured"}

--- swim ---
using deprecated parameters for the initialization function; pass a single object instead
Actual walker at marina {"x":-254.4462922416862,"z":82,"y":0.10500000000000001,"vx":-0.27179556833402785,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":1.5707963267948966,"walking":true,"rideMode":"walk","metroTime":17.759999999999994,"groundSpeed":0}
Swim entry {"x":-253.81280740321756,"z":80.05033414159493,"y":-0.21999999403953552,"vx":0,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":-0.31415926535897953,"walking":false,"rideMode":"swim","metroTime":17.819999999999993,"groundSpeed":0,"waterline":-0.3499999940395355,"waterKind":"sea","swimBlocked":false}
Actual westward swim turn 1.5458407346410217
Actual swim beyond old cap {
  x: -273.09180254347035,
  z: 79.5691154995585,
  y: -0.21999999403953552,
  vx: 0,
  vz: 0,
  vy: 0,
  height: 4.4,
  roll: 0,
  pitch: 0,
  yaw: 1.5458407346410217,
  walking: false,
  rideMode: 'swim',
  metroTime: 32.570000000000206,
  groundSpeed: 0,
  waterline: -0.3499999940395355,
  waterKind: 'sea',
  swimBlocked: false
}
Dived {"x":-273.09180254347035,"z":79.5691154995585,"y":-3.7285586993300726,"vx":0,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":1.5458407346410217,"walking":false,"rideMode":"swim","metroTime":38.070000000000285,"groundSpeed":0,"waterline":-0.3499999940395355,"waterKind":"sea","swimBlocked":false}
Surfaced {"x":-273.09180254347035,"z":79.5691154995585,"y":-0.21999999403953552,"vx":0,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":1.5458407346410217,"walking":false,"rideMode":"swim","metroTime":43.700000000000365,"groundSpeed":0,"waterline":-0.3499999940395355,"waterKind":"sea","swimBlocked":false}
Exited to land {"x":-254.4068431145871,"z":81.31983275400675,"y":0.10500000000000001,"vx":0,"vz":0,"vy":0,"height":4.4,"roll":0,"pitch":0,"yaw":2.802477796076939,"walking":true,"rideMode":"walk","metroTime":57.40000000000056,"groundSpeed":0,"kind":"marina pier"}
{"swimRuntime":"PASS","actualMarina":true,"keyboard":false,"touchHeight":true,"physicalDepth":true,"oldBoundCrossed":true,"surfaceReturn":true,"reset":true,"exit":true,"gpuOrDeviceFPS":"not measured"}

```
