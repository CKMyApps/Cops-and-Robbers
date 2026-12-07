"use strict";

const GameLanguage = (() => {
  const messages = {
    el: {
      settings:"Ρυθμίσεις", help:"Οδηγίες", side:"Η πλευρά σου", robber:"Ληστές", cop:"Αστυνομία",
      pace:"Ρυθμός", start:"Ξεκίνα την καταδίωξη", pause:"Παύση", menu:"Κεντρικό μενού", moves:"Κινήσεις",
      position:"Θέση σου", close:"Κλείσιμο", language:"Γλώσσα", music:"Μουσική", effects:"Ηχητικά εφέ",
      audioUnavailable:"Η αναπαραγωγή ήχου δεν είναι διαθέσιμη στον περιηγητή.",
      inspiration:"Εμπνευσμένο από το Cops and Robbers του βιβλίου The Commodore 64 Games Book (1983).",
      mapLabel:"Μανχάταν με το Central Park στο κέντρο. Το κρησφύγετο έχει το γράμμα H.",
      manualTitle:"Πώς παίζεται",
      manualGoal:"Οδήγησε το κόκκινο αυτοκίνητο μέχρι το μοβ H ή πάρε το περιπολικό και πιάσε τους ληστές. Η μετωπική σύγκρουση λήγει τον γύρο με ισοπαλία.",
      manualTurns:"Τα αυτοκίνητα κινούνται συνεχώς. Δώσε την κατεύθυνση λίγο πριν από τη διασταύρωση και το αυτοκίνητο θα στρίψει στον πρώτο διαθέσιμο δρόμο.",
      manualInput:"Κράτα ένα βέλος ή W/A/S/D για να κινηθείς προς τα εκεί στον χάρτη. Άφησέ το για να σταματήσεις. Το αντίθετο βέλος αλλάζει τη φορά σου ακόμη και στη μέση του δρόμου.",
      robberKeys:"Σε κινητό ή tablet κράτα πατημένο ένα βέλος και σύρε το δάχτυλο στο επόμενο για να στρίψεις.",
      copKeys:"Με Space ή με το κεντρικό ■ σταματάς αμέσως. Με P κάνεις παύση.",
      manualMap:"Τα δύο εγκάρσια περάσματα ενώνουν τις λεωφόρους στις δύο πλευρές του Central Park.",
      controlHint:"Κράτα ένα βέλος για κίνηση. Άφησέ το για στάση.", driveControls:"Χειρισμός οδήγησης", north:"Πάνω", east:"Δεξιά", south:"Κάτω", west:"Αριστερά", stop:"Στάση",
      distance:"Απόσταση (m)", velocity:"Ταχύτητα", chase:"Η καταδίωξη", roundOver:"Τέλος γύρου",
      copBrief:"Πιάσε το κόκκινο αυτοκίνητο πριν φτάσει στο κρησφύγετο.",
      robberBrief:"Φτάσε με το κόκκινο αυτοκίνητο στο μοβ H πριν σε πιάσουν.",
      youWon:"Νίκησες!",
      escape:"Οι ληστές ξέφυγαν!", escapeText:"Το κόκκινο αυτοκίνητο έφτασε στο κρησφύγετο.",
      capture:"Σύλληψη!", captureText:"Το περιπολικό έφτασε το αυτοκίνητο διαφυγής.",
      crash:"Τρακάρισμα!", crashText:"Τα οχήματα συναντήθηκαν με διαφορετική κατεύθυνση. Ισοπαλία.",
      pauseText:"Η καταδίωξη έχει διακοπεί.", resume:"Συνέχεια", newRound:"Νέος γύρος"
    },
    en: {
      settings:"Settings", help:"How to Play", side:"Choose your side", robber:"Robbers", cop:"Cops",
      pace:"Pace", start:"Start the chase", pause:"Pause", menu:"Main menu", moves:"Moves",
      position:"Your location", close:"Close", language:"Language", music:"Music", effects:"Sound effects",
      audioUnavailable:"Audio playback is unavailable in this browser.",
      inspiration:"Inspired by Cops and Robbers from The Commodore 64 Games Book (1983).",
      mapLabel:"Map of Manhattan with Central Park in the center. H marks the hideout.",
      manualTitle:"How to Play",
      manualGoal:"Drive the red getaway car to the purple H, or drive the patrol car and catch the robbers. A head-on collision ends the round in a draw.",
      manualTurns:"Both cars move continuously. Choose a turn before the intersection and your car takes the first available street in that direction.",
      manualInput:"Hold an arrow or W/A/S/D to drive in that direction on the map. Release to stop. Press the opposite direction to turn back, even mid-block.",
      robberKeys:"On a phone or tablet, hold an arrow and slide your finger to another to turn.",
      copKeys:"Press Space or the center ■ for an immediate stop. Press P to pause.",
      manualMap:"Two crossings connect the avenues on either side of Central Park.",
      controlHint:"Hold an arrow to drive. Release to stop.", driveControls:"Driving controls", north:"Up", east:"Right", south:"Down", west:"Left", stop:"Stop",
      distance:"Distance (m)", velocity:"Speed", chase:"The chase", roundOver:"Round over",
      copBrief:"Catch the red car before it reaches the hideout.",
      robberBrief:"Reach the purple H in the red car before the cops catch you.",
      youWon:"You won!",
      escape:"The robbers escaped!", escapeText:"The getaway car reached the hideout.",
      capture:"Caught!", captureText:"The patrol car caught the getaway car.",
      crash:"Crash!", crashText:"The cars met facing different directions. It’s a draw.",
      pauseText:"The chase is paused.", resume:"Resume", newRound:"Play again"
    }
  };
  const storageKey="ckmyapps.cops-and-robbers.language";
  function preferred() {
    try {
      const saved=localStorage.getItem(storageKey);
      if(saved==="el"||saved==="en") return saved;
    } catch { /* Browser storage may be disabled. */ }
    const locales=navigator.languages?.length?navigator.languages:[navigator.language];
    for(const locale of locales){
      const base=(locale||"").toLowerCase().split("-")[0];
      if(base==="el"||base==="en") return base;
    }
    return "en";
  }
  let current=preferred();
  const t=key=>messages[current][key];
  function apply() {
    document.documentElement.lang=current;
    for(const item of document.querySelectorAll("[data-text]")) item.textContent=t(item.dataset.text);
    for(const item of document.querySelectorAll("[data-aria]")) item.setAttribute("aria-label",t(item.dataset.aria));
    document.querySelector("#language").value=current;
  }
  function select(language) {
    if(language!=="el"&&language!=="en") return;
    current=language;
    try {localStorage.setItem(storageKey,current);} catch { /* Keep the session preference. */ }
    apply();
  }
  apply();
  return {t,select};
})();
