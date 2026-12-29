// Restore the actual canvas framebuffer after an optional postprocess or
// reflection pass. A failed/offscreen pass must not leave the direct render
// pointed at a stale target or tiny scissor/viewport.
export function restoreCanvasTarget(renderer,width,height,{force=false}={}){
 if(!renderer)return false;
 const wrongTarget=renderer.getRenderTarget?.()!=null,scissor=renderer.getScissorTest?.()===true;
 if(!force&&!wrongTarget&&!scissor)return false;
 renderer.resetState?.();
 renderer.setRenderTarget?.(null);
 renderer.setScissorTest?.(false);
 if(Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0)renderer.setViewport?.(0,0,width,height);
 return true;
}
export function removeFailedPass(composer,pass){
 if(!pass)return;
 try{composer?.removePass?.(pass)}catch{}
 try{pass.dispose?.()}catch{}
}
