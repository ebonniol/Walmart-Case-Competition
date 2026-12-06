const products = [
  {id:"deluxe",name:"Deluxe Party Game Set",price:4299,type:"game",style:["party","quick","funny"],min:4,max:8,trend:"party",eta:3,pickup:[],description:"A large-group game set with quick, silly challenges."},
  {id:"codenames",name:"Codenames",price:2197,type:"game",style:["word","strategy","party"],min:4,max:8,trend:"word",eta:2,pickup:["oakland"],description:"Team word clues and deduction."},
  {id:"taco",name:"Taco Cat Goat Cheese Pizza",price:997,type:"game",style:["party","quick","funny"],min:2,max:8,trend:"party",eta:1,pickup:["berkeley","oakland"],description:"Quick-to-learn reaction rounds."},
  {id:"salmon",name:"Happy Salmon",price:1298,type:"game",style:["party","quick","funny"],min:3,max:8,trend:"party",eta:2,pickup:["berkeley"],description:"Fast, social matching challenges."},
  {id:"spot",name:"Spot It!",price:1197,type:"game",style:["quick","family","matching"],min:2,max:8,trend:"family",eta:1,pickup:["berkeley","oakland"],description:"Quick visual matching for mixed groups."},
  {id:"just",name:"Just One",price:1999,type:"game",style:["word","cooperative","party"],min:3,max:7,trend:"word",eta:2,pickup:["oakland"],description:"Cooperative single-word clues."},
  {id:"uno",name:"UNO",price:598,type:"game",style:["family","quick","matching"],min:2,max:10,trend:"family",eta:1,pickup:["berkeley","oakland"],description:"An easy-to-learn card game for a group."},
  {id:"kittens",name:"Exploding Kittens",price:1998,type:"game",style:["party","funny","strategy"],min:2,max:5,trend:"party",eta:2,pickup:["oakland"],description:"Absurd humor and light strategy."},
  {id:"orbit",name:"Orbit Builders",price:1999,type:"game",category:"video",style:["strategy","cooperative"],min:1,max:4,trend:null,eta:1,pickup:["berkeley","oakland"],description:"A cooperative video game about building a space station."},
  {id:"rally",name:"Pixel Rally",price:2599,type:"game",category:"video",style:["quick","family","party"],min:1,max:4,trend:null,eta:2,pickup:["oakland"],description:"A multiplayer arcade racing video game."},
  {id:"dungeon",name:"Pixel Dungeon Co-op",price:2499,type:"game",category:"video",style:["strategy","cooperative"],min:1,max:4,trend:null,eta:1,pickup:["berkeley","oakland"],description:"A cooperative dungeon-crawling video game."},
  {id:"popcorn",name:"Movie Night Popcorn",price:548,type:"snack",style:["party","family","movie"],trend:"family",eta:1,pickup:["berkeley","oakland"],description:"A shareable game-night snack."},
  {id:"candy",name:"Sour Candy Variety Pack",price:648,type:"snack",style:["party","funny"],trend:"party",eta:2,pickup:["berkeley"],description:"A snack add-on for a party."},
  {id:"bag",name:"Reusable Gift Bag",price:397,type:"wrap",style:["party","family","word"],trend:null,eta:1,pickup:["berkeley","oakland"],description:"Wrap the game and snack together."},
  {id:"card",name:"Birthday Card",price:347,type:"wrap",style:["party","family","word"],trend:null,eta:2,pickup:["oakland"],description:"A place for a personal birthday note."}
];
const references = [{id:"outside",name:"Viral Party Challenge",style:["party","quick","funny"]}];
const stores = {
  "94704":[{id:"berkeley",name:"Berkeley-area demo store",distance:2.4},{id:"oakland",name:"Oakland-area demo store",distance:8.1}],
  "94612":[{id:"oakland",name:"Oakland-area demo store",distance:1.7},{id:"berkeley",name:"Berkeley-area demo store",distance:7.3}]
};
const trendRadar = [
  {id:"party",title:"Fast party games",terms:"party, funny, quick",weeks:[22,25,29,38,47,55,63,67]},
  {id:"family",title:"Family game night",terms:"family, matching",weeks:[36,39,41,44,46,48,52,55]},
  {id:"word",title:"Cooperative word games",terms:"word, cooperative",weeks:[28,29,35,39,38,42,43,46]}
];
const demoProfile = {id:"maya",name:"Maya (demo)",demo:true,month:0,day:0,interests:"Party games, funny games",dislikes:"long rules",past:"Taco Cat Goat Cheese Pizza",reaction:"Loved quick game-night rounds."};
const demoProfiles=[demoProfile,{
  id:"steven",name:"Steven (demo)",demo:true,month:0,day:0,
  interests:"Video games, board games, cooperative play, strategy",
  dislikes:"long rules",
  history:[
    {name:"Pixel Dungeon Co-op",date:"2026-06-20",note:"Liked playing co-op with friends."},
    {name:"Codenames",date:"2025-12-25",note:"Brought it to game night."}
  ]
}];
