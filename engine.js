"use strict";

const Chase = (() => {
  const city = typeof module === "undefined" ? Manhattan : require("./manhattan.js");
  const nodes=[], segments=[];
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const bearing=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
  const index=(x,y)=>y*city.cols+x;
  for(let y=0;y<city.rows;y++) for(let x=0;x<city.cols;x++){
    const node={...city.point(x,y),col:x,row:y,id:index(x,y),edges:[]};
    for(let d=0;d<4;d++){
      const road=city.road(x,y,d);
      if(road) {
        const lengths = road.path.slice(1).map((p,i) => distance(p, road.path[i]));
        node.edges.push({to:index(road.x,road.y), direction:d, path:road.path, lengths,
          cost:lengths.reduce((total,n) => total+n, 0)});
      }
    }
    nodes.push(node);
  }
  for(const road of city.roads) for(let i=1;i<road.path.length;i++){
    const a=road.path[i-1],b=road.path[i];
    segments.push({a,b,dx:b.x-a.x,dy:b.y-a.y,sq:(b.x-a.x)**2+(b.y-a.y)**2});
  }
  function nearest(p){
    let best=nodes[0],len=Infinity;
    for(const n of nodes){const d=(n.x-p.x)**2+(n.y-p.y)**2;if(d<len){best=n;len=d;}}
    return best;
  }
  function street(p){
    let x=0,y=0,best=Infinity;
    for(const s of segments){
      const t=clamp(((p.x-s.a.x)*s.dx+(p.y-s.a.y)*s.dy)/s.sq,0,1);
      const px=s.a.x+t*s.dx,py=s.a.y+t*s.dy,d=(p.x-px)**2+(p.y-py)**2;
      if(d<best){best=d;x=px;y=py;}
    }
    return {x,y,dist:Math.sqrt(best)};
  }
  // First hop on the shortest legal street route, indexed by start and destination.
  const routes=nodes.map(start=>{
    const cost=nodes.map(()=>Infinity),first=[],seen=new Set();
    cost[start.id]=0;
    while(seen.size<nodes.length){
      let id=-1,best=Infinity;
      for(const n of nodes) if(!seen.has(n.id)&&cost[n.id]<best){id=n.id;best=cost[id];}
      if(id<0) break;
      seen.add(id);
      for(const edge of nodes[id].edges) if(best+edge.cost<cost[edge.to]){
        cost[edge.to]=best+edge.cost;first[edge.to]=id===start.id?edge:first[id];
      }
    }
    return first;
  });
  function car(node,angle,kind){
    return {x:node.x,y:node.y,angle,speed:0,kind,node:node.id,path:[],traveled:0,
      lane:null,offset:0,heading:Math.round(angle/(Math.PI/2))%4,intent:null,command:0,nudge:0,hasDriven:false};
  }
  function start(role="robber",pace=3,random=Math.random,closeup=false){
    const west=random()<.5,south=random()<.5,col=west?1:4,row=south?7:2;
    const angle=south?0:Math.PI,robberNode=nodes[index(col,row)];
    const copNode=nodes[index(col,row+(south?2:-2))];
    const goalCol=west?3+Math.floor(random()*3):Math.floor(random()*3);
    const goalRow=south?Math.floor(random()*4):6+Math.floor(random()*4);
    const hide=nodes[index(goalCol,goalRow)];
    return {role,pace,closeup,robber:car(robberNode,angle,"robber"),cop:car(copNode,angle,"cop"),
      hide,elapsed:0,result:null,maxSpeed:35+2.5*pace,gap:0};
  }
  const opposite = direction => (direction + 2) % 4;
  function enterRoad(car, direction) {
    const edge = nodes[car.node].edges.find(exit => exit.direction === direction);
    if (!edge) return false;
    car.lane = edge;
    car.offset = 0;
    car.heading = direction;
    return true;
  }
  function reverseRoad(car) {
    const previous = car.lane;
    const offset = previous.cost - car.offset;
    car.node = previous.to;
    enterRoad(car, opposite(previous.direction));
    car.offset = offset;
  }
  function placeOnRoad(car, dt) {
    const {path, lengths} = car.lane;
    let along = car.offset;
    let i = 0;
    while (i < lengths.length - 1 && along > lengths[i]) along -= lengths[i++];
    const a = path[i], b = path[i + 1], fraction = along / lengths[i];
    car.x = a.x + (b.x - a.x) * fraction;
    car.y = a.y + (b.y - a.y) * fraction;
    const target = bearing(a,b);
    const delta = wrap(target - car.angle);
    car.angle = wrap(car.angle + Math.sign(delta) * Math.min(Math.abs(delta),dt*17));
  }

  function drive(car, input, dt, limit) {
    if (input.stop) {
      car.speed = 0;
      car.intent = null;
      car.nudge = 0;
      car.command = input.version;
      return;
    }
    if (car.command !== input.version) {
      car.command = input.version;
      car.intent = input.direction;
      car.nudge = car.intent == null ? 0 : .10;
      if (car.lane && car.intent != null) {
        const reversal = car.intent === opposite(car.heading);
        // Accept a slightly late turn by driving back to the corner continuously.
        const missedTurn = car.intent !== car.heading && car.offset < 6 &&
          nodes[car.node].edges.some(edge => edge.direction === car.intent);
        if (reversal || missedTurn) reverseRoad(car);
      }
    }
    const powered = input.moving || car.nudge > 0;
    car.nudge = Math.max(0, car.nudge - dt);
    car.speed = powered ? Math.min(limit, car.speed + 220*dt) : Math.max(0, car.speed - 420*dt);
    let travel = car.speed * dt;
    while (travel > 0) {
      if (!car.lane) {
        if (car.intent != null && enterRoad(car,car.intent)) car.intent = null;
        else if (!car.hasDriven || !enterRoad(car,car.heading)) { car.speed = 0; return; }
      }
      const advance = Math.min(travel, car.lane.cost - car.offset);
      car.offset += advance;
      car.traveled += advance;
      travel -= advance;
      placeOnRoad(car,dt);
      car.hasDriven = true;
      if (car.offset >= car.lane.cost) {
        car.node = car.lane.to;
        car.lane = null;
      }
    }
  }

  function navigate(v,target,dt,speed){
    let budget=speed*dt;
    while(budget>0.00001){
      if(!v.path.length){
        const dest=nearest(target),edge=routes[v.node][dest.id];
        if(edge){v.path=edge.path.slice(1).map(p=>({x:p.x,y:p.y}));v.node=edge.to;}
        else {
          const gap=distance(v,target);
          if(gap<.12){v.speed=0;break;}
          // A chase target between junctions is reachable on the same street.
          const mid={x:(v.x+target.x)/2,y:(v.y+target.y)/2};
          if(street(mid).dist>6){v.speed=0;break;}
          v.path=[{x:target.x,y:target.y}];
        }
      }
      const aim=v.path[0],gap=distance(v,aim);
      if(gap<.001){v.path.shift();continue;}
      const step=Math.min(budget,gap),angle=bearing(v,aim);
      v.angle=wrap(v.angle+wrap(angle-v.angle)*Math.min(1,dt*12));
      v.x+=(aim.x-v.x)*step/gap;v.y+=(aim.y-v.y)*step/gap;
      v.speed=speed;v.traveled+=step;budget-=step;
      if(step>=gap) v.path.shift();
    }
  }
  function step(s,keys,dt){
    if(s.result||dt<=0) return;
    s.elapsed+=dt;
    const player=s[s.role],other=s.role==="robber"?s.cop:s.robber;
    drive(player,keys,dt,s.maxSpeed);
    const target=s.role==="robber"?player:s.hide;
    const grace=s.role==="robber"?1.4:.45;
    if(s.elapsed>grace) navigate(other,target,dt,s.maxSpeed*(s.role==="robber"?.54:.64));
    s.gap=distance(s.cop,s.robber);
    const contact=s.closeup?5.4:12;
    if(s.gap<=contact){
      const opposed=Math.cos(s.cop.angle-s.robber.angle)<-.2;
      s.result=opposed?"crash":"capture";
    } else if(distance(s.robber,s.hide)<(s.closeup?5:9)) s.result="escape";
  }
  return {start,step,drive,navigate,nearest,street,nodes,distance,bearing,wrap,car};
})();
if(typeof module!=="undefined") module.exports=Chase;
