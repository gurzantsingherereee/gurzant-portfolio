// UI input follows the PRIMARY pointer, not viewport width. A narrow desktop
// webview or touchscreen laptop with a mouse remains a keyboard experience.
export function useTouchControls({coarse=false,fine=false,touchPoints=0}={}){return !!coarse||(!fine&&touchPoints>0);}

// A phone user can run with one thumb: full-strength joystick forward or
// diagonal movement, with hysteresis to avoid jitter at the edge. Existing
// Shift / hold button remain explicit alternatives.
export function touchSprint(stick,previous=false){const n=Math.hypot(stick?.x||0,stick?.z||0);return n>=(previous?.78:.93)}
