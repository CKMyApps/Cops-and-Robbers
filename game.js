"use strict";
(()=>{
  const $=s=>document.querySelector(s),{t}=GameLanguage,config={role:"robber",pace:3};
  let game,mode="menu",frame,last=0,accumulator=0,lastHud=-1;
  const input=drivingInput([...document.querySelectorAll("#controls button")],()=>mode==="drive",togglePause);
  for(const b of $("#roles").querySelectorAll("button")) b.onclick=()=>{
    config.role=b.dataset.value;
    for(const option of $("#roles").children) option.setAttribute("aria-pressed",String(b===option));
  };
  $("#speed").oninput=e=>{config.pace=+e.target.value;$("#speedText").textContent=config.pace+" / 10";};
  function hud(){
    const player=game[config.role],node=Chase.nearest(player);
    $("#turns").textContent=Math.floor(player.traveled*2);
    $("#address").textContent=Manhattan.address({x:node.col,y:node.row});
    $("#turnlabel").textContent=t("velocity")+" · "+Math.round(Math.abs(player.speed)*1.55)+" km/h";
    $(".meter i").style.transform="scaleX("+Math.abs(player.speed)/game.maxSpeed+")";
  }
  function words(){
    if(!game||mode==="menu")return;
    $("#phase").textContent=t(mode==="ended"?"roundOver":"chase");
    $("#brief").textContent=t(config.role==="cop"?"copBrief":"robberBrief");hud();
    if(mode==="paused"||mode==="ended"){
      const paused=mode==="paused";
      $("#outcomeIcon").textContent=paused?"Ⅱ":({escape:"◆",capture:"★",crash:"×"})[game.result];
      const winningResult = game.role === "cop" ? "capture" : "escape";
      const resultTitle = game.result === winningResult ? "youWon" : game.result;
      $("#outcomeTitle").textContent=t(paused?"pause":resultTitle);
      $("#outcomeText").textContent=paused?t("pauseText"):t(game.result+"Text");
      $("#again").textContent=t(paused?"resume":"newRound");
    }
  }
  function loop(now){
    if(mode!=="drive")return;
    accumulator+=Math.max(0,Math.min(.12,(now-last)/1000));last=now;
    while(accumulator>=1/60&&!game.result){Chase.step(game,input.state,1/60);accumulator-=1/60;}
    Art.board($("#board"),game);
    if (!game.result) GetawayAudio.chase(game);
    if(now-lastHud>=90){hud();lastHud=now;}
    if(game.result){showOverlay("ended");GetawayAudio.effect(game.result==="crash"?110:505,.24);return;}
    frame=requestAnimationFrame(loop);
  }
  function run(){
    mode="drive";document.body.classList.remove("paused");input.clear();$("#overlay").hidden=true;
    $("#pause").disabled=false;words();last=performance.now();lastHud=-1;accumulator=0;
    $("#board").focus({preventScroll:true});frame=requestAnimationFrame(loop);
  }
  function start(){
    cancelAnimationFrame(frame);game=Chase.start(config.role,config.pace);
    $("#menu").hidden=true;$("#play").hidden=false;document.body.classList.remove("menu-open");
    $("#displaySpeed").textContent=config.pace+" / 10";
    $("#controls").classList.toggle("patrol",config.role==="cop");
    Art.board($("#board"),game);window.scrollTo(0,0);run();
  }
  function showOverlay(next){
    cancelAnimationFrame(frame);GetawayAudio.stopChase();mode=next;input.clear();
    document.body.classList.toggle("paused",next==="paused");
    $("#overlay").hidden=false;$("#pause").disabled=next==="ended";words();$("#again").focus({preventScroll:true});
  }
  function togglePause(){if(mode==="drive")showOverlay("paused");else if(mode==="paused")run();}
  $("#start").onclick=start;$("#pause").onclick=togglePause;
  $("#again").onclick=()=>mode==="paused"?run():start();
  $("#back").onclick=()=>{
    cancelAnimationFrame(frame);GetawayAudio.stopChase();input.clear();mode="menu";game=null;
    document.body.classList.remove("paused");document.body.classList.add("menu-open");
    $("#play").hidden=true;$("#menu").hidden=false;$("#start").focus();window.scrollTo(0,0);
  };
  for(const [button,dialog] of [["#openSettings","#preferences"],["#help","#manual"]]){
    let resume=false;
    $(button).onclick=()=>{resume=mode==="drive";if(resume)showOverlay("paused");$(dialog).showModal();};
    $(dialog).addEventListener("close",()=>{if(resume&&!document.hidden&&mode==="paused")run();resume=false;});
  }
  $("#language").addEventListener("change",e=>{GameLanguage.select(e.target.value);words();});
  function suspend(){if(mode==="drive")showOverlay("paused");}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)suspend();});
  window.addEventListener("blur",suspend);window.addEventListener("pagehide",suspend);
})();
