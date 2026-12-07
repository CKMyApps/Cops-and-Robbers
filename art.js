"use strict";

const Art = (() => {
  const WIDTH=640, HEIGHT=624;
  let basemap;
  function rng(seed) {return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
  function line(g,path,color,width) {
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    path.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();
  }
  const pathOf=points=>points.map(([x,y])=>({x,y}));
  function text(g,str,x,y,color,size,align="center",weight=600) {
    g.font=weight+" "+size+"px ui-monospace,monospace";
    g.textAlign=align;g.fillStyle=color;g.fillText(str,x,y);
  }
  function makeBase() {
    const layer=document.createElement("canvas");layer.width=WIDTH;layer.height=HEIGHT;
    const g=layer.getContext("2d"), random=rng(8236),{xs,ys,west,east}=Manhattan;
    const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    box(0,0,WIDTH,HEIGHT,"#202430");box(17,45,WIDTH-34,550,"#393948");
    const roofs=["#5a5261","#534e5f","#66606c","#544e5d","#635864"];
    for(let row=0;row<ys.length-1;row++) for(let col=0;col<xs.length-1;col++) {
      if(col===2 && row>=1 && row<7) continue;
      const a=Manhattan.point(col,row),b=Manhattan.point(col+1,row+1);
      const width=b.x-a.x-22, height=b.y-a.y-23;
      const lots=Math.max(1,Math.round(width/28));
      for(let house=0;house<lots;house++) {
        const x=Math.round(a.x+12+house*width/lots), w=Math.max(8,Math.floor(width/lots)-4);
        const y=a.y+12+Math.floor(random()*3),h=Math.max(9,height-Math.floor(random()*5));
        box(x+2,y+3,w,h,"#292a37");box(x,y,w,h,roofs[Math.floor(random()*roofs.length)]);
        box(x,y,w,2,"#756d74");box(x,y,2,h,"#68666b");box(x+4,y+5,Math.max(3,w*.4),4,"#777078");
        for(let z=3;z<w-2;z+=6) if(random()>.24)box(x+z,y+h-3,2,1,"#cca781");
      }
    }
    const parkLeft=xs[2],parkRight=xs[3],parkTop=ys[1],parkBottom=ys[7];
    box(parkLeft,parkTop,parkRight-parkLeft,parkBottom-parkTop,"#39594a");
    g.save();g.beginPath();g.rect(parkLeft+8,parkTop+6,parkRight-parkLeft-16,parkBottom-parkTop-12);g.clip();
    for(let i=0;i<330;i++) {
      const x=Math.floor(parkLeft+random()*(parkRight-parkLeft)), y=Math.floor(parkTop+random()*(parkBottom-parkTop));
      const size=4+Math.floor(random()*8);box(x+1,y+2,size,size,"#2f4b40");box(x,y,size,size,random()>.55?"#496e51":"#507157");box(x+1,y,size-2,2,"#628266");
    }
    const walks=[
      [[231,131],[253,148],[240,174],[253,207],[239,237],[254,256],[242,286],[264,320],[252,340],[266,355],[245,385],[258,405],[245,447],[267,474]],
      [[396,128],[377,155],[390,173],[377,198],[396,225],[378,245],[391,274],[375,305],[393,337],[381,371],[395,397],[373,424],[391,451],[382,475]],
      [[230,177],[268,185],[293,170],[331,179],[350,166],[377,167]],[[246,345],[275,338],[308,353],[350,336],[390,347]],
      [[242,437],[280,424],[318,435],[355,413],[388,423]]
    ];
    g.lineJoin="round";for(const points of walks)line(g,pathOf(points),"#7a896b",2.1);
    function water(points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle="#487a81";g.fill();g.strokeStyle="#82a6a0";g.lineWidth=2;g.stroke();}
    water([[270,197],[290,191],[326,188],[345,184],[370,188],[368,204],[359,218],[345,230],[319,239],[296,226],[273,222],[266,213]]);
    water([[255,364],[265,355],[275,360],[282,349],[292,350],[288,364],[310,360],[301,371],[285,376],[278,389],[261,384]]);
    water([[342,446],[355,439],[365,444],[369,456],[363,463],[352,456],[342,456]]);
    box(314,150,9,4,"#afc1a3");box(299,202,13,1,"#8daead");box(332,213,12,1,"#91b0af");
    g.restore();
    g.lineCap="butt";g.lineJoin="round";
    for(const road of Manhattan.roads) line(g,road.path,road.cross?"#85a18c":"#777080",road.cross?16:18);
    for(const road of Manhattan.roads) line(g,road.path,road.cross?"#464e54":"#404452",road.cross?12:14);
    g.setLineDash([4,6]);
    for(const road of Manhattan.roads) line(g,road.path,road.cross?"#c1b28f":"#938a83",1.4);
    g.setLineDash([]);
    for(let y=0;y<ys.length;y++)for(let x=0;x<xs.length;x++) {
      const p=Manhattan.point(x,y);box(p.x-5,p.y-5,10,10,"#404452");
    }
    const circle=Manhattan.point(2,7);g.beginPath();g.arc(circle.x,circle.y,9,0,Math.PI*2);g.strokeStyle="#a89b81";g.lineWidth=2;g.stroke();
    box(247,272,146,25,"#2b493c");text(g,"CENTRAL PARK",320,290,"#e4efd3",17);
    text(g,"Reservoir",322,214,"#e2efdf",11);
    const avenueSigns=[["AMSTERDAM","AVE"],["COLUMBUS","AVE"],["CENTRAL","PARK W"],["5TH","AVE"],["MADISON","AVE"],["PARK","AVE"]];
    avenueSigns.forEach(([a,b],i)=>{text(g,a,xs[i],24,"#ddd9c8",12);text(g,b,xs[i],38,"#a9afad",11);});
    for(let y=0;y<ys.length;y++) {
      text(g,String(west[y]),27,Manhattan.point(0,y).y+4,"#e3dccb",12);
      text(g,String(east[y]),613,Manhattan.point(5,y).y+4,"#e3dccb",12);
    }
    text(g,"MANHATTAN",18,615,"#d2cbb8",15,"left");text(g,"N ↑",621,615,"#d2cbb8",14,"right");
    return layer;
  }
  function vehicle(g,p,angle,cop) {
    g.save();g.translate(p.x,p.y);g.rotate(angle);
    const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    box(-9,-13,18,28,"#171b27");box(-7,-12,14,24,cop?"#83bcf5":"#ff705b");
    box(-6,-11,12,4,cop?"#aed8ff":"#ff9a75");box(-5,-6,10,5,"#263d4d");box(-5,6,10,3,"#3d5260");
    box(-6,-12,3,2,"#fff3c2");box(3,-12,3,2,"#fff3c2");
    if(cop){box(-6,1,6,3,"#ff786e");box(0,1,6,3,"#e9fcff");}
    g.fillStyle=cop?"#b9dbff":"#ffc5a3";g.beginPath();g.moveTo(0,-23);g.lineTo(5,-16);g.lineTo(-5,-16);g.fill();g.restore();
  }
  function board(canvas,s) {
    if(!basemap) basemap=makeBase();
    const g=canvas.getContext("2d");g.drawImage(basemap,0,0);
    const h=s.hide;
    g.fillStyle="#372848";g.fillRect(h.x-13,h.y-13,26,26);g.strokeStyle="#edb3ff";g.lineWidth=2;g.strokeRect(h.x-13,h.y-13,26,26);text(g,"H",h.x,h.y+7,"#f4ceff",20);
    for(const role of ["robber","cop"]) {
      const car=s[role];vehicle(g,car,car.angle,role==="cop");
    }
  }
  return {board};
})();
