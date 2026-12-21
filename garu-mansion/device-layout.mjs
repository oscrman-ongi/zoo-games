// Work from the embedded viewport, not the physical phone orientation.
// A tall webview gets a sideways landscape surface even when its host is
// portrait-locked. A webview that is already wide needs no transform.
export function stageLayout(touch,width,height){
 const turned=!!touch&&height>width;
 return {turned,width:turned?height:width,height:turned?width:height};
}

// Relative gesture vectors use the same inverse transform as tapped points.
// Clockwise CSS rotation maps game +X to screen +Y and game +Y to screen -X.
export function stageAxes(x,y,turned){return turned?[y,x===0?0:-x]:[x,y];}
export function stagePoint(rect,x,y,turned){
 return turned?stageAxes(x-rect.right,y-rect.top,true):stageAxes(x-rect.left,y-rect.top,false);
}
