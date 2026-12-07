"use strict";

// Selected avenues and cross streets around Central Park. Columns run west to east.
const Manhattan = (() => {
  const avenues = ["Amsterdam Ave", "Columbus Ave", "Central Park West", "5th Ave", "Madison Ave", "Park Ave"];
  const west = [116, 110, 96, 86, 81, 72, 66, 59, 57, 50];
  const east = [116, 110, 96, 85, 79, 72, 66, 59, 57, 50];
  const xs = [58, 134, 213, 427, 506, 582];
  const ys = [68, 119, 190, 249, 309, 370, 422, 480, 528, 576];
  const cols = xs.length, rows = ys.length;
  const dir = [[0,-1],[1,0],[0,1],[-1,0]];
  const park = {left:2, right:3, north:1, south:7};
  const crossings = new Set([3,4]);
  const roads = [];
  const connections = Array.from({length:cols*rows},()=>Array(4).fill(null));
  const id = (x,y) => y*cols+x;
  const point = (x,y) => ({x:xs[x], y:ys[y]+(x>=park.right && crossings.has(y)?8:0)});
  function link(x,y,d) {
    const [dx,dy] = dir[d], nx=x+dx, ny=y+dy;
    const start=point(x,y), finish=point(nx,ny);
    const cross=d===1 && x===park.left && crossings.has(y);
    const path=[start];
    if(cross) path.push({x:start.x+45,y:start.y},{x:start.x+99,y:finish.y+4},{x:finish.x-44,y:finish.y});
    path.push(finish);
    roads.push({path,cross});
    connections[id(x,y)][d]={x:nx,y:ny,path};
    connections[id(nx,ny)][(d+2)%4]={x,y,path:[...path].reverse()};
  }
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    if(y+1<rows) link(x,y,2);
    const acrossGrass=x===park.left && y>park.north && y<park.south && !crossings.has(y);
    if(x+1<cols&&!acrossGrass) link(x,y,1);
  }
  function road(x,y,d) {return connections[id(x,y)][d];}
  function address(p) {
    let avenue=avenues[p.x];
    if(p.y>park.south && p.x<3) avenue=["10th Ave","9th Ave","8th Ave"][p.x];
    if(p.x===2 && p.y<park.north) avenue="Frederick Douglass Blvd";
    const side=p.x<park.right?"W":"E";
    return avenue+" · "+side+" "+(side==="W"?west[p.y]:east[p.y])+" St";
  }
  return {cols,rows,park,xs,ys,west,east,point,road,roads,address};
})();
if(typeof module!=="undefined") module.exports=Manhattan;
