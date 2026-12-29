// UI input follows the PRIMARY pointer, not viewport width. A narrow desktop
// webview or touchscreen laptop with a mouse remains a keyboard experience.
export function useTouchControls({coarse=false,fine=false,touchPoints=0}={}){return !!coarse||(!fine&&touchPoints>0);}
