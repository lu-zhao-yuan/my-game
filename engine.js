'use strict';
const requested='westcrown';
const activeWorld='westcrown',large=false;
const ashNames=['長城改革派','長城保守派','赤狼部','白鹿部','霜骨部','玄旗部','中央教皇國','晨盾公國','聖劍王國','東方大草原','黃金城','南方貿易民主國','大靖','北燕','霜風國','海越','寒鐵公國','瓦爾多','維爾嵐','布蘭卡','梅薩伯國'];
const ashColors=['#7f8f9c','#b83a38','#b5443a','#658c56','#b2c9cc','#573e48','#efe3c4','#e2aa5b','#c44454','#6da3c2','#d47439','#385e8c','#7b6543','#54618a','#3c5782','#2b7a72','#3a735b','#8e8a82','#cca44e','#3ca69a','#426db3'];
const FULL_W=144,FULL_H=93,FULL_N=FULL_W*FULL_H;
const ALVAREN_FACTIONS=[0,1,2],ALVAREN_OX=36,ALVAREN_OY=6,ALVAREN_W=72,ALVAREN_H=61;
// Theatre scenarios are cut from the 144 × 93 continent. Each side may merge several continental polities.
// oy must stay even so the odd-row hex offsets survive the crop.
const SCENARIOS={
 alvaren:{groups:ALVAREN_FACTIONS.map(f=>[f]),names:ALVAREN_FACTIONS.map(f=>ashNames[f]),colors:ALVAREN_FACTIONS.map(f=>ashColors[f]),ox:ALVAREN_OX,oy:ALVAREN_OY,w:ALVAREN_W,h:ALVAREN_H,war:[[0,1],[0,2]],share:2/3,year:314,win:'統御長城南北',opening:'新曆 314 年，斷霜長城與烏爾加特戰火重燃。'},
 westcrown:{groups:[[20,17,18,19],[1]],names:['西冠自治邦','阿爾瓦倫帝國'],colors:['#3d6496','#b83a38'],ox:36,oy:30,w:56,h:37,war:[[0,1]],share:3/4,year:72,win:'定鼎西境',opening:'新曆 72 年，「斷枝玫瑰」艾蕾諾拉折斷奇皇的紅玫瑰，西關四地合兵東進。',garrison:{side:{0:0},city:{'梅薩':2}},cityLevels:{'白曜王都':3}}
};
const theater=large?null:SCENARIOS[activeWorld];
const W=large?FULL_W:theater.w,H=large?FULL_H:theater.h,N=W*H;
const names=large?ashNames:theater.names,colors=large?ashColors:theater.colors;

const arms=['步兵','弓箭手','騎兵','魔法師','特殊單位'];
// Keep the first six IDs stable for existing armies.
function troop(name,arm,tier,food,move,range,atk,physical,magic,armor,icon,fort=false,extra={}){
 return {name,arm:arms[arm],tier,food,gold:Math.max(1,Math.ceil(food/4)),move,range,atk,physical,magic,armor:armor.split('、'),icon,fort,spell:arm===3,hpBonus:0,...extra}
}
const roster=[
 troop('劍盾步兵',0,2,10,3,1,7,4,2,'盾甲',0),
 troop('長槍步兵',0,2,11,3,1,7,3,2,'槍甲',1),
 troop('佩刀輕騎',2,2,13,5,1,7,3,1,'馬甲',2),
 troop('騎槍重騎',2,3,20,4,1,11,6,2,'馬甲、重甲',3),
 troop('霧灣長弓兵',1,2,17,3,4,7,2,2,'輕甲',4,true),
 troop('勁弩手',1,3,17,2,2,10,3,2,'輕甲',5),
 troop('鄉勇民兵',0,1,6,3,1,5,1,1,'輕甲',0),
 troop('裝甲步兵',0,2,13,2,1,8,6,1,'盾甲、重甲',0),
 troop('破咒劍士',0,3,18,3,1,9,3,6,'魔法護甲',0),
 troop('壁壘戟衛',0,4,23,2,1,12,7,3,'槍甲',1,true),
 troop('短弓獵手',1,2,9,3,2,6,1,2,'輕甲',4),
 troop('刻紋弓兵',1,4,23,3,3,11,3,5,'魔法護甲',4),
 troop('逐風弓騎',2,3,21,5,2,8,3,3,'馬甲',2,true),
 troop('銀盾騎士',2,4,25,4,1,12,6,5,'馬甲、重甲',3),
 troop('晨光使',3,2,13,3,2,7,1,5,'輕甲、魔法護甲',6),
 troop('元素使',3,2,14,3,2,8,1,4,'輕甲、魔法護甲',7),
 troop('黑霧使',3,2,14,3,2,8,2,4,'輕甲、魔法護甲',8),
 troop('曙光祭司',3,4,23,3,3,11,3,7,'輕甲、魔法護甲',6),
 troop('風暴術士',3,4,24,3,3,12,2,6,'輕甲、魔法護甲',7,true),
 troop('暗潮咒師',3,4,24,3,3,11,3,7,'輕甲、魔法護甲',8)
];
const FARMER=20,BUILDER=21,SUPPLY=22,BANNER=23,RAIDER=25;
roster.push(
 troop('農民',4,1,5,3,0,0,0,1,'輕甲',9),
 troop('建築工',4,1,8,3,0,0,2,1,'輕甲',10),
 troop('補給車',4,2,14,3,0,0,2,1,'車甲',11),
 troop('戰旗車',4,2,15,3,0,0,3,2,'車甲',12),
 troop('戰鬥法師',3,3,19,3,2,9,4,4,'輕甲、魔法護甲',7),
 troop('鹽路劫掠者',2,3,21,5,1,9,3,2,'馬甲、輕甲',2,true),
 troop('重甲刀兵',0,2,11,3,1,7,5,2,'重甲',13,false,{weapon:'軍刀',civ:'alvaren'}),
 troop('雙手劍士',0,3,18,3,1,11,3,2,'皮甲',14,false,{weapon:'雙手劍',civ:'alvaren'}),
 troop('標槍手',1,1,7,3,2,5,1,1,'輕甲',15,false,{weapon:'標槍',civ:'alvaren'}),
 troop('皮甲獵弓',1,2,9,3,2,5,2,2,'皮甲',4,false,{weapon:'獵弓',hpBonus:4,civ:'alvaren'}),
 troop('長劍騎兵',2,2,14,5,1,8,3,1,'馬甲、皮甲',16,false,{weapon:'長劍',civ:'alvaren'})
);
const CIV_POLITIES={alvaren:[0,1]};
const CIV_NAMES={alvaren:'阿爾瓦倫'};
const CIV_RULES={alvaren:{add:[26,27,28,29,30],remove:[0]}};
const CIV_EXCLUSIVE=new Set(Object.values(CIV_RULES).flatMap(r=>r.add||[]));
function factionPolities(f){return large?[f]:(theater.groups[f]||[])}
function factionCiv(f){const pols=factionPolities(f);for(const [civ,list] of Object.entries(CIV_POLITIES))if(pols.some(p=>list.includes(p)))return civ;return 'default'}
function civAllows(f,type){const rule=CIV_RULES[factionCiv(f)];if(rule?.remove?.includes(type))return false;if(CIV_EXCLUSIVE.has(type))return !!rule?.add?.includes(type);return true}
const SPIRIT_LIMIT=100, SPIRIT_RATE=0.0012, DARK_DREAD=15;
const SCALE=100;
const passives={4:'遠射：射程 4 格，比刻紋弓兵多 1 格。',9:'列戟：承受騎兵攻擊時減傷 25%。',12:'馳射：本回合行軍後攻擊 +20。',18:'穿透：攻擊時忽略一半魔防。',20:'耕作：所駐據點三種資源基礎產量 +25%／人。',21:'工務：每回合修復所駐據點 40 點耐久。',22:'補給：己方回合開始時，三格內己方各兵每級回復 3% 最大生命。',23:'振奮：己方回合開始時，三格內己方各隊士氣 +5，每升一級再 +2，每回合最多 +15。',25:'劫掠：每打掉 1 點敵方據點耐久，獲得 2 金幣與 2 糧食。'};
const schools=['光','元素','暗'];
function school(w){return w.spell?schools[w.icon-6]:null}
const weaponTargets={'長劍':'槍甲、皮甲','雙手劍':'槍甲、皮甲','長槍':'馬甲','軍刀':'輕甲','騎槍':'馬甲','獵弓':'輕甲','穿甲弩':'重甲','破魔劍':'魔法護甲','長戟':'馬甲','刻紋弓':'魔法護甲','銀劍':'魔法護甲','斧頭':'重甲、盾甲'};
const weapons=['長劍','長槍','軍刀','騎槍','獵弓','穿甲弩','軍刀','長劍','破魔劍','長戟','獵弓','刻紋弓','獵弓','銀劍'];
for(const [i,w] of roster.entries()){
 w.weapon=w.weapon||weapons[i]||(w.spell?'法杖':i===RAIDER?'斧頭':'無');
 w.bow=['獵弓','穿甲弩','刻紋弓'].includes(w.weapon);
 w.ranged=w.bow||w.spell||w.weapon==='標槍';
 if(w.ranged)w.physical=Math.max(0,w.physical-1);
 w.atk*=10;w.physical*=10;w.magic*=10;
}
roster[13].armor.push('銀甲');
Object.assign(roster[SUPPLY],{tier:2,gold:12,food:18});
Object.assign(roster[BANNER],{tier:2,gold:14,food:18});
function counterLabel(w){return weaponTargets[w.weapon]||'無'}
function counters(a,b){return b.armor.some(tag=>counterLabel(a).split('、').includes(tag))}
function resists(a,b){return (a.weapon.endsWith('劍')&&b.armor.includes('重甲'))||(a.bow&&b.armor.includes('盾甲'))||(a.spell&&b.armor.includes('銀甲'))}
function auraLevel(army,k,type){
 let level=0;
 for(const [pos,u] of army){
  if(distance(+pos,k)>3)continue;
  for(const m of u.members)if(m.type===type)level=Math.max(level,m.lv)
 }
 return level
}
function traits(i){const w=roster[i],ability={光:'光療：出手後為隊內最需要治療的士兵回復 40 生命，並另為一名士兵驅散 1 個負面狀態（中毒或挫志，同時具有只驅散一個）；回合開始先驅散再觸發剩餘狀態並治療 30；兩者每升一級再 +10。',暗:'毒咒：受傷的士兵中毒 2 回合（每次扣最大生命 15%、中毒期間輸出 −10%）並附加挫志（下回合開始使敵隊士氣 −15，同隊不疊加）；攻擊後若敵隊士氣大於 0，立即使敵隊士氣 −15（同一次出手只取最高值）。',元素:'爆發：士氣非負且主動攻擊時，扣防後傷害提高 40%。'}[school(w)];return [ability,passives[i]].filter(Boolean).join(' ')}
function healOne(m,n){const before=m.hp;m.hp=Math.min(maxHp(m),m.hp+n);return m.hp-before}
function lightHeal(members,n){
 let healed=0,cleansed=null;
 const byMissing=[...members].sort((a,b)=>(maxHp(b)-b.hp)-(maxHp(a)-a.hp));
 if(byMissing[0])healed=healOne(byMissing[0],n);
 const debuffed=[...members].filter(m=>m.poison>0||m.dread>0).sort((a,b)=>(Number(!!b.poison)-Number(!!a.poison))||((maxHp(b)-b.hp)-(maxHp(a)-a.hp)));
 if(debuffed[0]){
  if(debuffed[0].poison>0){debuffed[0].poison=0;cleansed='poison'}
  else if(debuffed[0].dread>0){debuffed[0].dread=0;cleansed='dread'}
 }
 return {healed,cleansed}
}
function sources(u,type){return u?.members.filter(m=>m.type===type).length||0}
function repairAmount(s,k){const u=s.units[k];return u&&u.f===owner(s,k)?10*(u.members.length+3*sources(u,BUILDER)):0}
function condition(s,k,forecast=false){const max=wallMax(s,k),hp=Math.min(max,s.walls[k]+(forecast?repairAmount(s,k):0));const pct=Math.floor(100*hp/max);return {pct,rate:hp===max?1:pct>=70?.8:pct>=30?.5:hp>0?.3:0}}
function outputFactor(s,k,f,forecast){const farmers=s.units[k]?.f===f?sources(s.units[k],FARMER):0;return SCALE*condition(s,k,forecast).rate*(1+.25*farmers)}

function unlocked(s,k,type){const w=roster[type];return !!w&&depot(s,k)&&civAllows(owner(s,k),type)&&s.levels[capitals[tiles[k].zone]]>=w.tier&&w.fort===(s.sites[k]==='fort')}
const id=(x,y)=>y*W+x;
const ashCities=[
 ['斷霜堡','碎脊城','寒鴉關','寒砧鎮','黑鷹臺','灰烽臺','南哨','霜鐘城','狼鐵關'],
 ['白曜王都','玫瑰庭','銀冠城','琉璃宮','金穗鎮','澄河堡','南庭','金鷹堡','白楊鎮','曦光堡'],
 ['赤牙營','狼骨原','血顎灣','烏爾峽','赤鬃原','獠牙谷'],
 ['白角谷','鹿鳴營','雪融溪','銀苔林'],
 ['霜骨祭壇','黑雪塚','祖靈峰','骨灰谷','白骸嶺'],
 ['玄旗城','黑鐵關','斡魯臺','烏金川','朔風寨','玄馬原','黑水庭'],
 ['盧米納'],
 ['瓦倫斯堡','東星堡','晨盾關','聖橡城','殘鐘港'],
 ['卡拉特拉','索爾瑪','聖劍堡','羅薩門'],
 ['蒼湖營','藍氈城','庫爾渡','阿爾坦','白馬川','逐風原','青氈庭','泉蹄谷','牧雲營','奔馬原'],
 ['阿爾多拉','金階城','日輪港','琥珀洲','薩爾瑪','金砂城','鷹日臺','烈日城','金陽關'],
 ['卡爾塔港','自由鐘港','維羅港','銀帆港','星盤港','琉光港','金秤港'],
 ['咸京','雍城','玄甲關','渭陽','長平','望潮關','西梁','上郡','鎮海','南直港','臨川','安陵'],
 ['燕京','北關','寒川','薊城'],
 ['霜京','雪見浦','白鷺城','鳴潮津','北松砦','冬凪港'],
 ['會稽','滄溟港','越津','海陵'],
 ['寒鐵堡','冷砧城','霜木關','北湖臺','鐵杉寨'],
 ['瓦爾多','西鎖關','斷岩驛'],
 ['維爾嵐','風鈴驛','晴嵐寨'],
 ['布蘭卡','月井城','玉泉驛','銀泉鎮'],
 ['梅薩','南津','玫瑰渡','雙橋港']
];
// Vertices in the supplied 2720 × 1530 chart. Each playable cell samples its centre.
const chartPoint=(x,y)=>[(x+.61+(y%2)/2)*2720/(FULL_W+1.23),(y+.826)*1530/(FULL_H+1.65)];
function inside(x,y,path){
 let hit=false;
 for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
  const a=path[i],b=path[i+1],c=path[j],d=path[j+1];
  if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))hit=!hit
 }
 return hit
}
function along(x,y,path,r){
 for(let i=2;i<path.length;i+=2){
  const a=path[i-2],b=path[i-1],u=path[i]-a,v=path[i+1]-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
  if(Math.hypot(x-a-t*u,y-b-t*v)<r)return true
 }
 return false
}
const continent=[884,234,948,197,983,224,1068,198,1138,223,1154,263,1183,211,1240,172,1324,155,1360,179,1450,196,1580,174,1629,147,1730,130,1780,145,1887,132,1933,152,1998,130,2115,174,2248,156,2317,168,2355,196,2376,284,2416,312,2434,375,2400,415,2433,469,2390,526,2387,622,2478,751,2452,850,2406,933,2427,1030,2380,1128,2350,1270,2280,1356,2224,1380,2163,1258,2080,1313,1997,1314,1968,1258,1958,1300,1886,1321,1780,1381,1720,1346,1690,1287,1622,1253,1543,1282,1512,1356,1394,1417,1352,1415,1298,1340,1219,1354,1164,1312,1216,1261,1322,1232,1378,1132,1301,1029,1358,967,1272,1039,1196,1016,1176,977,1160,1010,1111,994,1037,1019,969,1067,878,1056,835,1102,745,1118,700,1224,708,1280,627,1350,569,1300,531,1235,467,1191,498,1100,550,989,495,874,438,817,449,735,584,753,593,709,529,686,536,626,607,565,707,518,758,490,815,412,908,389,951,326,890,294];
const shimo=[258,380,324,313,369,310,449,375,467,305,531,279,583,299,576,348,602,402,532,457,548,500,446,550,449,607,350,659,312,608,345,518,298,582,255,548,320,459,290,426];
const lakes=[
 ['蒼原大湖',[1810,733,1833,669,1816,622,1859,580,1920,582,1964,536,2036,559,2050,631,2033,693,1972,698,1946,737,1884,721]],
 ['聖輝大湖',[1632,1102,1650,1054,1665,1008,1706,968,1766,992,1826,1050,1852,1129,1791,1157,1744,1135,1687,1149]]
];
const domains=[
 [6,[1550,821,1578,738,1640,715,1687,740,1734,805,1700,856,1654,884,1575,871]],
 [7,[2032,560,2079,458,2160,452,2235,479,2276,577,2250,622,2168,662,2117,640,2036,659]],
 [8,[1648,872,1729,823,1798,853,1817,912,1892,944,1915,1012,1945,1054,1945,1104,1856,1112,1832,1094,1711,1006]],
 [10,[1880,1150,1942,1054,1942,1008,2156,1008,2191,1043,2280,1045,2510,1090,2460,1460,1915,1460]],
 [11,[1000,1480,1080,1120,1300,1028,1354,954,1433,929,1490,937,1579,869,1658,874,1716,953,1750,1036,1850,1111,1900,1165,1990,1180,1988,1460]],
 [15,[380,1244,511,1178,590,1151,632,1193,715,1226,775,1370,480,1390]],
 [17,[843,710,918,649,976,633,1017,696,1000,791,921,822]],
 [18,[933,622,1034,543,1135,593,1162,629,1140,682,1189,756,1162,795,1089,786,1058,758,997,749,1014,706,997,657]],
 [20,[996,927,1042,900,1095,896,1124,862,1171,851,1210,912,1178,1033,1031,1044]],
 [19,[875,782,1007,745,1092,783,1160,783,1176,854,1107,889,1013,927,932,900]],
 [13,[670,468,886,371,958,462,1020,503,968,569,865,643,773,605,735,606,710,541]],
 [12,[376,510,705,512,728,600,870,644,846,722,930,883,1002,936,1043,1045,810,1190,711,1223,478,1200,338,922]],
 [3,[795,141,1162,170,1135,261,1235,319,1187,352,1214,405,1191,458,1024,504,931,471,872,346]],
 [2,[1140,90,1597,84,1582,224,1552,256,1545,367,1453,397,1409,441,1309,455,1184,449,1215,397,1193,354,1235,317,1130,262]],
 [4,[1524,40,2428,49,2365,214,2293,239,2249,290,2081,331,2016,383,1900,398,1783,374,1673,424,1540,367,1556,258,1587,222]],
 [5,[2045,393,2075,324,2301,208,2476,177,2490,532,2376,560,2281,589,2127,504,2080,461]],
 [16,[1666,411,1798,351,2053,332,2084,458,2041,582,1828,660,1808,741,1708,779,1644,718,1671,647,1610,579]],
 [0,[947,548,1050,475,1237,417,1514,314,1677,420,1613,577,1677,652,1646,734,1571,742,1548,685,1480,667,1375,686,1296,605,1158,630]],
 [1,[1135,590,1430,577,1563,666,1587,867,1537,924,1295,1084,1181,1046,1198,910,1155,829,1182,749,1139,678]]
];
const spine=[1059,468,999,540,911,623,849,696,861,762,907,868,985,918];
const rampart=[1080,488,1173,445,1333,451,1413,429,1493,373,1544,366];
function hash2(x,y,seed=0){
 let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967295
}
function smoothNoise(x,y,scale,seed=0){
 const sx=x/scale,sy=y/scale,ix=Math.floor(sx),iy=Math.floor(sy);
 const fx=sx-ix,fy=sy-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=hash2(ix,iy,seed),b=hash2(ix+1,iy,seed),c=hash2(ix,iy+1,seed),d=hash2(ix+1,iy+1,seed);
 return (a+(b-a)*ux)+((c+(d-c)*ux)-(a+(b-a)*ux))*uy
}
function chartCell(x,y){
 const [a,b]=chartPoint(x,y);
 const sea={land:false,region:'海域',terrain:'草原',city:-1,zone:-1};
 const isle=inside(a,b,shimo);
 const islet=along(a,b,[1080,1370,1154,1368],24)||along(a,b,[1115,1327,1127,1324],13)||along(a,b,[237,431,253,411],15);
 if(!isle&&!islet&&!inside(a,b,continent))return sea;
 for(const [region,path] of lakes)if(inside(a,b,path))return {...sea,region};
 const ridge=along(a,b,spine,19);
 const gap=ridge&&b>682&&b<735;
 if(ridge&&!gap)return {...sea,region:'西脊山脈'};
 const wall=along(a,b,rampart,11);
 const taigaPoly=inside(a,b,[1690,378,1775,326,2125,268,2115,312,1995,362,1770,404]);
 const taigaPass=along(a,b,[1732,435,1752,355,1738,275],21)||along(a,b,[1965,405,1982,328,2002,248],21);
 const forest=taigaPoly&&!taigaPass;
 const country=isle?14:islet?(a<500?14:11):wall?0:gap?17:domains.find(([,p])=>inside(a,b,p))?.[0]??9;
 const region=gap?'瓦爾多隘口':wall?'斷霜長城':forest?'凍霜密林':isle?'霜風列島':country===8?'聖劍走廊':country===6?'永晝聖城':country===10?'黃金高原':country===11?'南海商道':b<405?'極北凍土':country===18||country===19?'西關平原':'阿爾凱亞';
 const px=x+(y%2)*.5,py=y*.866;
 const grove=smoothNoise(px,py,2.7,11)*.55+smoothNoise(px,py,1.3,23)*.45,speck=hash2(x,y,37);
 const hillN=smoothNoise(px,py,2.5,51)*.55+smoothNoise(px,py,1.25,67)*.45,hillSpeck=hash2(x,y,83);
 const northHill=(along(a,b,[1455,318,1552,276,1652,352],11)||along(a,b,[1768,176,1930,148,2068,216],12))&&hash2(x,y,97)>.35;
 const terrain=taigaPass?'草原':forest?(grove>.52||speck>.78?'森林':grove>.38||speck>.45?'樹林':'草原'):gap||wall||country===9||country===18||country===19?'草原':northHill?'丘陵':grove>.755||speck>.985?'森林':grove>.665||speck>.945?'樹林':hillN>.74||hillSpeck>.97?'丘陵':'草原';
 return {land:true,region,terrain,polity:country,city:-1,zone:-1}
}
function gridAdjacent(k,w,h){const x=k%w,y=Math.floor(k/w),d=y%2;return [[-1,0],[1,0],[d-1,-1],[d,-1],[d-1,1],[d,1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>a>=0&&a<w&&b>=0&&b<h).map(([a,b])=>b*w+a)}
const atlasCells=Array.from({length:FULL_N},(_,k)=>chartCell(k%FULL_W,Math.floor(k/FULL_W)));
// Preferred city positions, in the same order as the city names.
const sitesXY=[
 [1245,475,1115,533,1431,442,1220,558,1580,505,1340,605,1591,686,1475,575,1525,405],
 [1360,787,1215,655,1315,705,1225,865,1375,915,1515,765,1227,990,1455,705,1215,765,1490,860],
 [1350,280,1260,277,1210,236,1340,205,1400,379,1497,225],
 [1056,335,963,258,975,435,1113,383],
 [1767,235,1656,258,1890,175,1861,317,2093,202],
 [2273,402,2100,396,2320,273,2372,370,2360,520,2281,481,2397,441],
 [1640,800],[2150,535,2209,502,2100,499,2220,590,2093,614],
 [1750,872,1896,1094,1802,938,1856,1022],
 [2150,779,2341,721,2012,744,2108,872,2405,812,1808,785,2250,928,1945,872,1945,970,2108,970],
 [2132,1184,1988,1204,2030,1302,2030,1034,2318,1122,2244,1325,2178,1065,2268,1222,2006,1106],
 [1366,1213,1360,1020,1230,1320,1684,1265,1936,1274,1547,1255,1381,1369],
 [695,875,611,584,798,716,583,777,736,651,548,656,610,1070,822,927,576,964,866,1046,738,1007,968,1011],
 [852,530,856,447,782,475,934,520],
 [420,434,536,335,336,401,470,506,389,368,370,593],
 [594,1232,654,1286,621,1318,539,1213],
 [1817,521,1718,465,1951,434,1761,691,1722,582],
 [945,719,882,713,957,777],[1079,677,1055,603,1113,743],
 [1043,786,961,855,1118,819,1043,884],[1106,942,1052,976,1152,900,1154,977]
];
const ashSeats=ashCities.flatMap((row,f)=>{
 const out=[];
 for(let i=0;i<row.length;i++){
  const [a,b]=sitesXY[f].slice(2*i,2*i+2);
  let best=Infinity,pos;
  for(const [k,t] of atlasCells.entries()){
   if(t.polity!==f||t.city>=0||t.region==='斷霜長城')continue;
   const x=k%FULL_W,y=Math.floor(k/FULL_W),[u,v]=chartPoint(x,y);
   const score=Math.hypot(a-u,b-v)+out.reduce((n,[,p,q])=>n+Math.max(0,3-Math.hypot(x-p,y-q))*45,0);
   if(score<best){best=score;pos=k}
  }
  atlasCells[pos].city=0;out.push([row[i],pos%FULL_W,Math.floor(pos/FULL_W),f])
 }
 return out
});
const fullCapitals=ashSeats.map(t=>t[2]*FULL_W+t[1]);
const fullTiles=Array.from({length:FULL_N},(_,k)=>({...atlasCells[k],city:fullCapitals.indexOf(k)}));
const fullFrontier=fullCapitals.slice();fullFrontier.forEach((k,i)=>fullTiles[k].zone=i);
for(let i=0;i<fullFrontier.length;i++){const k=fullFrontier[i];for(const j of gridAdjacent(k,FULL_W,FULL_H))if(fullTiles[j].land&&fullTiles[j].zone<0&&fullTiles[j].polity===fullTiles[k].polity){fullTiles[j].zone=fullTiles[k].zone;fullFrontier.push(j)}}

// Assign narrow headlands left between borders to a contiguous city district.
for(let i=0;i<fullFrontier.length;i++){
 const k=fullFrontier[i];
 for(const j of gridAdjacent(k,FULL_W,FULL_H))if(fullTiles[j].land&&fullTiles[j].zone<0){fullTiles[j].zone=fullTiles[k].zone;fullFrontier.push(j)}
}
for(const tile of fullTiles)if(tile.zone<0)tile.land=false;

// Seats are listed side by side, in the order of each side's continental polities.
function theaterSeats(sc){
 const map=new Map(),out=[];
 sc.groups.forEach((group,side)=>{for(const f of group)ashSeats.forEach((seat,z)=>{if(seat[3]===f){map.set(z,out.length);out.push([seat[0],seat[1]-sc.ox,seat[2]-sc.oy,side])}})});
 return {map,seats:out}
}
const scenarioSeats=Object.fromEntries(Object.keys(SCENARIOS).map(id=>[id,theaterSeats(SCENARIOS[id]).seats]));
const alvarenSeats=scenarioSeats.alvaren;
const subZoneMap=large?new Map():theaterSeats(theater).map;
const seats=large?ashSeats:scenarioSeats[activeWorld];
const capitals=seats.map(t=>id(t[1],t[2]));
function adjacent(k){return gridAdjacent(k,W,H)}
const adj=Array.from({length:N},(_,k)=>adjacent(k));
function cube(k){const r=Math.floor(k/W),q=k%W-Math.floor(r/2);return [q,r,-q-r]}
function distance(a,b){const u=cube(a),v=cube(b);return Math.max(...u.map((n,i)=>Math.abs(n-v[i])))}
const theaterCoast=new Set();
if(!large){
 const dist=new Map(),q=[];
 for(let k=0;k<FULL_N;k++)if(fullTiles[k].land&&subZoneMap.has(fullTiles[k].zone)){dist.set(k,0);q.push(k)}
 for(let i=0;i<q.length;i++){
  const u=q[i],d=dist.get(u);
  if(d>=3)continue;
  for(const v of gridAdjacent(u,FULL_W,FULL_H))if(!dist.has(v)){dist.set(v,d+1);q.push(v);if(!fullTiles[v].land)theaterCoast.add(v)}
 }
}
const tiles=large?fullTiles:Array.from({length:N},(_,k)=>{
 const lx=k%W,ly=Math.floor(k/W),fk=(theater.oy+ly)*FULL_W+(theater.ox+lx),ft=fullTiles[fk];
 if(ft.land&&subZoneMap.has(ft.zone)){
  const z=subZoneMap.get(ft.zone);
  return {...ft,polity:seats[z][3],zone:z,city:capitals.indexOf(k)}
 }
 return {land:false,region:!ft.land&&theaterCoast.has(fk)?ft.region:'域外疆界',terrain:'草原',city:-1,zone:-1}
});
const frontier=large?fullFrontier:tiles.flatMap((t,k)=>t.land?[k]:[]);
const facilities={wall:'城牆',farm:'農地',mine:'採礦場',market:'市集',town:'附屬城市',fort:'城堡',camp:'軍營',church:'教堂'};
const goods=['gold','food','iron'];
const districts=capitals.map((_,z)=>tiles.flatMap((t,i)=>t.zone===z?[i]:[]));
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function fresh(player=0){
 const s={relations:initialRelations(false),version:13,player,turn:0,seq:0,round:1,gold:Array(names.length).fill(40*SCALE),food:Array(names.length).fill(38*SCALE),iron:Array(names.length).fill(22*SCALE),owner:seats.map(t=>t[3]),levels:Array(N).fill(1),units:{},sites:{},permits:seats.map(()=>0),levies:seats.map(()=>0),log:[theater.opening],result:''};

 // Scenario walls are independent posts, never purchased with a district permit.
 for(const k of frontier)if(tiles[k].region==='斷霜長城'&&tiles[k].city<0)s.sites[k]='wall';
 const garrison=theater?.garrison,cityLevels=theater?.cityLevels;
 capitals.forEach((k,i)=>{
  const cityName=seats[i][0],side=s.owner[i];
  const lv=cityLevels?.[cityName]||1;
  if(lv>1){s.levels[k]=lv;s.permits[i]=lv-1}
  const n=garrison?.city?.[cityName]??garrison?.side?.[side]??1;
  if(n>0)s.units[k]={f:side,ap:2,members:Array.from({length:n},()=>soldier(6,1))}
 });return modern(s)
}
// The enlarged lake can cover occupied cells in earlier campaigns.
function relocateLakePosts(v){
 let moved=0;
 for(const k of Object.keys({...v.sites,...v.units}).map(Number)){
  if(tiles[k].region!=='聖輝大湖')continue;
  const f=v.siteOwner[k]??v.units[k]?.f;
  let to,score=Infinity;
  for(const j of frontier){
   if(hasPost(v,j)||v.units[j])continue;
   const cost=distance(k,j)+(owner(v,j)===f?0:N);
   if(cost<score){score=cost;to=j}
  }
  if(to===undefined)throw new Error('沒有可安置的陸地');
  for(const table of [v.sites,v.siteOwner,v.walls,v.units]){
   if(table[k]!=null){table[to]=table[k];delete table[k]}
  }
  v.levels[to]=v.levels[k];v.levels[k]=1;
  if(v.plan?.to===k)v.plan.to=to;
  moved++
 }
 if(moved)logEvent(v,'聖輝大湖擴張，已將 '+moved+' 格上的建築與部隊移至附近陸地。')
 return v
}
function migrate(v){
 if(!v||v.owner?.length!==seats.length||v.levels?.length!==N||!v.units)return null;
 if(v.version>=3)return large?relocateLakePosts(modern(v)):modern(v);
 const s=Object.assign(fresh(v.player),v,{version:3,units:{}});
 for(const g of goods)if(!v[g])s[g]=s[g].map(n=>n/SCALE);
 for(const [k,u] of Object.entries(v.units)){const m=soldier(u.type,u.lv);m.hp=u.hp;m.mp=u.mp;m.fired=u.fired;s.units[k]={f:u.f,members:[m]}}
 capitals.forEach((k,z)=>s.permits[z]=s.levels[k]-1);
 s.siteOwner={};s.walls={};s.relations=initialRelations(true);return modern(s)
}
const MAX_SOLDIER_LEVEL=15, COUNTER_LIMIT=2;
function countersLeft(u){return u.countersLeft??COUNTER_LIMIT}
function soldier(type,lv){lv=Math.min(lv,MAX_SOLDIER_LEVEL);return {type,lv,xp:0,morale:0,hp:maxHp({type,lv}),mp:roster[type].move,fired:false}}
function baseHealth(m){const w=roster[m.type];const penalty=(w.arm==='弓箭手'||w.arm==='魔法師')?12:(w.ranged?6:0);return 32+10*w.tier-penalty+(w.hpBonus||0)}
function growth(base,lv,percent){return Math.round(base*(100+percent*(lv-1))/100)}
function maxHp(m){return growth(baseHealth(m)*10,m.lv,5)}
function previousHp(m){return 32+10*roster[m.type].tier+(roster[m.type].spell?8:0)+3*(m.lv-1)}
function defense(m){return growth(roster[m.type].physical,m.lv,3)}
function magicDefense(m){return growth(roster[m.type].magic,m.lv,3)}
function power(m){return growth(roster[m.type].atk,m.lv,4)}
function threshold(m){return 8+4*m.lv}
function experience(m,n){
 m.xp+=n;
 while(m.lv<MAX_SOLDIER_LEVEL&&m.xp>=threshold(m)){
  m.xp-=threshold(m);const old=maxHp(m);m.lv++;m.hp+=maxHp(m)-old
 }
 if(m.lv>=MAX_SOLDIER_LEVEL)m.xp=0
}
function owner(s,k){return s.siteOwner?.[k]??s.owner[tiles[k].zone]}
function logEvent(s,t){s.log.unshift(t);s.log.length=Math.min(s.log.length,8)}
function accessible(s,k,f){return !s.result&&owner(s,k)===f&&(!s.units[k]||s.units[k].f===f)}
function depot(s,k){return tiles[k].city>=0||s.sites[k]==='fort'}
function stats(s,z,f=s.owner[z],forecast=false){
 const local=f===s.owner[z],lv=s.levels[capitals[z]],p={gold:local?3+lv:0,food:local?3+lv:0,iron:local?2+lv:0,pop:0,cap:local?8+lv*2:0,train:1};
 if(local){const factor=outputFactor(s,capitals[z],f,forecast);for(const g of goods)p[g]*=factor}
 for(const k of districts[z]){if(!s.sites[k]||owner(s,k)!==f)continue;const n=s.levels[k]*(local?1:1/3),yieldUnits=n*outputFactor(s,k,f,forecast);switch(s.sites[k]){
 case 'farm':p.food+=4*yieldUnits;break;case 'mine':p.iron+=3*yieldUnits;break;case 'market':p.gold+=4*yieldUnits;break;case 'town':p.cap+=5*n;break;case 'fort':for(const g of goods)p[g]+=yieldUnits;break;case 'camp':p.train=Math.max(p.train,1+n);break}}
 p.limit=Math.max(1,Math.floor((local?4+2*lv:0)/3));return p
}
function populationBand(pop,cap){
 if(pop<=cap)return {state:'和平',rate:1};if(pop<cap*1.5)return {state:'備戰',rate:.7};if(pop<=cap*2)return {state:'征戰',rate:.4};return {state:'狂熱',rate:.1}
}
function economy(s,f,forecast=false){const sum={pop:0,cap:0,gold:0,food:0,iron:0};for(let z=0;z<seats.length;z++){const p=stats(s,z,f,forecast);for(const key of Object.keys(sum))sum[key]+=p[key]}sum.pop+=Object.values(s.units).filter(u=>u.f===f).reduce((n,u)=>n+u.members.length,0);Object.assign(sum,populationBand(sum.pop,sum.cap));for(const g of goods)sum[g]=Math.round(sum[g]*sum.rate);return sum}
function income(s,f){const {gold,food,iron}=economy(s,f);return {gold,food,iron}}
function modern(s){
 s.siteOwner??={};s.walls??={};s.foreignLevies??={};for(const k of [...capitals,...Object.keys(s.sites).map(Number)]){if(s.sites[k])s.siteOwner[k]??=s.owner[tiles[k].zone];if(s.version<12&&s.walls[k]!=null)s.walls[k]*=10;s.walls[k]??=wallMax(s,k)}
 for(const u of Object.values(s.units)){if(s.version<13){
  u.countersLeft=COUNTER_LIMIT;
  for(const m of u.members){
   const oldMax=s.version<10?16+3*(m.lv-1):s.version===10?previousHp(m):s.version===11?baseHealth(m)+3*(m.lv-1):growth(baseHealth(m)*10,m.lv,20);
   m.lv=Math.min(m.lv,MAX_SOLDIER_LEVEL);
   if(m.lv===MAX_SOLDIER_LEVEL)m.xp=0;
   m.hp=clamp(Math.round(maxHp(m)*m.hp/oldMax),1,maxHp(m))
  }
 }for(const m of u.members)m.hp=clamp(m.hp,1,maxHp(m));u.spirit??=Math.round(u.members.reduce((n,m)=>n+(m.morale||0),0)/u.members.length);if(s.version===8)u.spirit=Math.round(u.spirit*SPIRIT_LIMIT/30);u.spirit=clamp(u.spirit,-SPIRIT_LIMIT,SPIRIT_LIMIT);u.hits??=0;u.ap??=Math.max(0,2-Number(u.members.some(m=>m.fired))-Number(u.members.some(m=>m.mp<roster[m.type].move)))} s.relations??=initialRelations(true);s.diplomaticLog??=[];
 for(const pair of Object.values(s.relations))pair.friendship??=startingFriendship(pair.state);
 if(s.version<7){for(const g of goods)s[g]=s[g].map(n=>Math.round(n*SCALE))}s.turn??=0;s.seq??=0;s.version=13;return s
}
const relationNames={war:'交戰',peace:'和平',ally:'同盟'};
function pairKey(a,b){return a<b?a+'-'+b:b+'-'+a}
const PEACE_MIN=60,GIFT_COST=500,GIFT_GAIN=15;
function startingFriendship(state){return {war:0,peace:40,ally:80}[state]}
function giveResources(s,a,b,good){
 const pair=s.relations[pairKey(a,b)];
 if(s.result||s.plan||!pair||!goods.includes(good)||!s.owner.includes(a)||!s.owner.includes(b))return false;
 if(pair.friendship>=100||s[good][a]<GIFT_COST)return false;
 s[good][a]-=GIFT_COST;s[good][b]+=GIFT_COST;
 const gain=Math.min(GIFT_GAIN,100-pair.friendship);
 pair.friendship+=gain;
 const label={gold:'金幣',food:'糧食',iron:'鐵礦'}[good];
 const entry=names[a]+'贈送'+names[b]+' '+GIFT_COST+' '+label+'，友好值 +'+gain+'。';
 s.diplomaticLog.unshift('第 '+s.round+' 回合 · '+entry);
 s.diplomaticLog.length=Math.min(12,s.diplomaticLog.length);logEvent(s,entry);
 return true
}
function initialRelations(legacy){
 const pairs={};for(let a=0;a<names.length;a++)for(let b=a+1;b<names.length;b++){
  const state=legacy?'war':'peace';
  pairs[pairKey(a,b)]={state,since:0,friendship:startingFriendship(state)}
 }
 if(!legacy)for(const [a,b] of large?[[0,1],[0,2],[4,16],[5,7],[5,9],[7,9],[8,10],[12,14],[13,14]]:theater.war)if(pairs[pairKey(a,b)])pairs[pairKey(a,b)]={state:'war',since:0,friendship:0};
 if(large&&!legacy)for(const [a,b] of [[1,6],[1,8],[6,8],[6,7]])pairs[pairKey(a,b)]={state:'ally',since:0,friendship:80};
 if(large&&!legacy)for(const [a,b] of [[0,3],[0,16],[0,11],[11,12],[11,15],[11,20],[10,11],[7,16]])pairs[pairKey(a,b)].friendship=70;
 return pairs
}
function relation(s,a,b){return a===b?'self':s.relations[pairKey(a,b)]?.state}
function atWar(s,a,b){return relation(s,a,b)==='war'}
function diplomaticAction(s,a,b,state){
 const pair=s.relations[pairKey(a,b)];
 if(s.result||s.plan||a===b||!s.owner.includes(a)||!s.owner.includes(b)||!pair||!Object.hasOwn(relationNames,state)||state===pair.state||(state==='ally'&&pair.state==='war'))return false;
 if(pair.state==='war'&&state==='peace'&&pair.friendship<PEACE_MIN)return false;
 if(state==='war')pair.friendship=0;
 const old=pair.state;pair.state=state;pair.since=s.round;
 const verb=state==='war'?'宣戰':state==='ally'?'締結同盟':old==='ally'?'解除同盟':'達成和議';
 const entry=names[a]+'與'+names[b]+(verb==='宣戰'?'進入戰爭狀態':verb)+'。';
 s.diplomaticLog.unshift('第 '+s.round+' 回合 · '+entry);s.diplomaticLog.length=Math.min(s.diplomaticLog.length,12);logEvent(s,entry);return true
}
function foreignPolicy(s){
 const active=names.map((_,i)=>i).filter(i=>s.owner.includes(i));
 const cities=active.reduce((n,f)=>(n[f]=s.owner.filter(v=>v===f).length,n),{});
 const foes=f=>active.filter(v=>atWar(s,f,v));
 const borders=new Set();
 for(const k of frontier)for(const j of adj[k])if(tiles[j].land)borders.add(pairKey(s.owner[tiles[k].zone],s.owner[tiles[j].zone]));
 // One decision per pair per round. A recent treaty gets three rounds to take effect.
 for(const a of active)for(const b of active){
 if(s.round<=3||b<=a||!borders.has(pairKey(a,b))&&!atWar(s,a,b))continue;const pair=s.relations[pairKey(a,b)],age=s.round-pair.since;
 if(pair.since>0&&age<3)continue;
 const common=foes(a).some(v=>atWar(s,b,v)),human=a===s.player||b===s.player;
 if(human){const rival=a===s.player?b:a;if(pair.state==='peace'&&cities[s.player]>=5&&cities[s.player]>cities[rival]&&s.round>=4)diplomaticAction(s,rival,s.player,'war');continue}
 if(pair.state==='war'){
 if(age>=3&&((foes(a).length>1&&cities[a]<cities[b])||(foes(b).length>1&&cities[b]<cities[a])||(common&&age>=5))){
   if(pair.friendship<PEACE_MIN){
    const donor=cities[a]<=cities[b]?a:b;
    const good=goods.find(g=>s[g][donor]>=GIFT_COST);
    if(good)giveResources(s,donor,donor===a?b:a,good)
   }
   if(pair.friendship>=PEACE_MIN)diplomaticAction(s,a,b,'peace')
  }
 }else if(pair.state==='peace'){
 if(common)diplomaticAction(s,a,b,'ally');
 else if(pair.friendship>=60)continue;
 else if(!foes(a).length||!foes(b).length||Math.max(cities[a],cities[b])>=5)diplomaticAction(s,a,b,'war');
 }else if(!common&&age>=4)diplomaticAction(s,a,b,'peace')
 }
}
function wallMax(s,k){if(s.sites[k]==='wall')return 80;return (tiles[k].city>=0?100:50)+s.levels[k]*30}
const terrainRules={'草原':[1,0,1],'樹林':[2,1,1.15],'森林':[3,3,1.35],'丘陵':[2,3,1.5]};
function ground(s,k){return hasPost(s,k)?terrainRules['草原']:terrainRules[tiles[k].terrain]}
function buildPrice(k,kind){const base={farm:[2,5],mine:[2,6],market:[3,7],town:[3,9],fort:[5,14],camp:[3,9],church:[3,8]}[kind],factor=terrainRules[tiles[k].terrain][2];return {gold:Math.ceil(base[0]*factor*SCALE),iron:Math.ceil(base[1]*factor*SCALE)}}
function used(s,z,f){return s.owner[z]===f?s.levies[z]:(s.foreignLevies[z+'-'+f]||0)}
function hasPost(s,k){return tiles[k].city>=0||!!s.sites[k]}
function hostilePost(s,k,f){return hasPost(s,k)&&owner(s,k)!==f}
function naturalSpirit(value){
 if(value>80)return -5;
 if(value>50)return -3;
 if(value>20)return -1;
 if(value< -50)return 5;
 if(value< -20)return 3;
 return 0
}
function bannerSpirit(level){return level>0?Math.min(15,5+2*(level-1)):0}
function spirit(u,n){u.spirit=clamp(u.spirit+n,-SPIRIT_LIMIT,SPIRIT_LIMIT)}

function price(s,k){const lv=s.levels[k];return {gold:(2+lv)*SCALE,iron:(5+3*lv)*SCALE}}
const recruitIron={7:3,3:5,13:7,26:2};
function cost(type){const bill={gold:roster[type].gold*SCALE,food:roster[type].food*SCALE};if(recruitIron[type])bill.iron=recruitIron[type]*SCALE;return bill}
function affords(s,f,bill){return Object.entries(bill).every(([g,n])=>s[g][f]>=n)}
function pay(s,f,bill){for(const [g,n] of Object.entries(bill))s[g][f]-=n}
function siteCap(s,k){return clamp(Math.floor(s.levels[capitals[tiles[k].zone]]/2),1,3)}
function upgrade(s,k,f){
 if(s.sites[k]==='wall')return false;
 if(!accessible(s,k,f)||(!s.sites[k]&&tiles[k].city<0)||!affords(s,f,price(s,k)))return false;
 if(s.sites[k]&&s.levels[k]>=siteCap(s,k))return false;
 pay(s,f,price(s,k));s.levels[k]++;s.walls[k]=Math.min(wallMax(s,k),s.walls[k]+30);if(tiles[k].city>=0)s.permits[tiles[k].zone]++;return true
}
function buildSlots(s,city,kind,f){
 const z=tiles[city].city;if(kind==='wall'||z<0||!facilities[kind]||!accessible(s,city,f)||!s.permits[z]||(kind==='fort'&&s.levels[city]<=3))return [];
 return districts[z].filter(k=>k!==city&&!s.sites[k]&&accessible(s,k,f)&&affords(s,f,buildPrice(k,kind)))
}
function build(s,k,kind,j,f){if(!buildSlots(s,k,kind,f).includes(j))return false;pay(s,f,buildPrice(j,kind));s.sites[j]=kind;s.siteOwner[j]=f;s.levels[j]=1;s.walls[j]=wallMax(s,j);s.permits[tiles[k].zone]--;return true}
function slots(s,k){return [k,...adj[k]].filter(j=>tiles[j].zone===tiles[k].zone&&!hostilePost(s,j,owner(s,k))&&(!s.units[j]||(s.units[j].f===owner(s,k)&&s.units[j].members.length<3)))}
function recruit(s,k,f,type,j){
 if(!unlocked(s,k,type)||!accessible(s,k,f)||!depot(s,k)||!slots(s,k).includes(j)||!affords(s,f,cost(type)))return false;
 const z=tiles[k].zone,p=stats(s,z,f);if(used(s,z,f)>=p.limit)return false;
 pay(s,f,cost(type));if(s.owner[z]===f)s.levies[z]++;else s.foreignLevies[z+"-"+f]=used(s,z,f)+1;const m=soldier(type,Math.floor(p.train));m.xp=Math.floor((p.train%1)*threshold(m));(s.units[j]??={f,spirit:0,hits:0,ap:2,mobilizing:true,members:[]}).members.push(m);return true
}
function refund(s,f,bill,rate){
 for(const [g,n] of Object.entries(bill))s[g][f]+=Math.floor(n*rate)
}
function dismiss(s,k,i){
 const u=s.units[k];if(s.plan||s.result||u?.f!==s.player||!u.members[i])return false;
 if(owner(s,k)===u.f&&(tiles[k].city>=0||s.sites[k]==='town'))refund(s,u.f,cost(u.members[i].type),.1);
 u.members.splice(i,1);if(!u.members.length)delete s.units[k];return true
}
function salvageCost(s,k){
 if(s.sites[k]==='wall')return {};
 const bill=buildPrice(k,s.sites[k]);for(let lv=1;lv<s.levels[k];lv++){bill.gold+=(2+lv)*SCALE;bill.iron+=(5+3*lv)*SCALE}return bill
}
function demolish(s,k){
 if(s.plan||!s.sites[k]||!accessible(s,k,s.player))return false;
 const placed=s.sites[k]!=='wall';
 if(placed)refund(s,s.player,salvageCost(s,k),.2);
 delete s.sites[k];delete s.siteOwner[k];delete s.walls[k];
 s.levels[k]=1;if(placed)s.permits[tiles[k].zone]++;return true
}
const generals=[
 {name:'洛恩',arm:arms[0],skill:'整隊救護',desc:'全隊各回復 20% 最大生命',cd:4},
 {name:'芮羽',arm:arms[1],skill:'急令',desc:'本回合行動力 +1',cd:3},
 {name:'馳嵐',arm:arms[2],skill:'疾行',desc:'本回合每格只耗 1 移動力',cd:3},
 {name:'汐月',arm:arms[3],skill:'療癒術',desc:'相鄰一支友軍各回復 10% 最大生命',cd:2}
];
function generalTaken(s,id,f=s.player){return Object.values(s.units).some(u=>u.f===f&&u.general===id)}
function assignGeneral(s,k,id){
 const u=s.units[k];if(s.plan||s.result||u?.f!==s.player||u.general!=null||!generals[id]||generalTaken(s,id,u.f))return false;
 u.general=id;return true
}
function wounded(u){return u?.members.some(m=>m.hp<maxHp(m))}
function useSkill(s,k,to,observe){
 const u=s.units[k],id=u?.general;
 if(s.result||s.plan||u?.f!==s.player||id==null||u.cooldown)return false;
 if(id===0||id===3){
  if(id===0)to=k;else if(!adj[k].includes(to))return false;
  const ally=s.units[to];if(ally?.f!==u.f||!wounded(ally))return false;
  const n=ally.members.reduce((sum,m)=>sum+healOne(m,Math.ceil(maxHp(m)*(id===0?.2:.1))),0);
  if(observe)observe({kind:'heal',from:k,to,n})
 }else if(id===1){u.ap++;u.extraAP=true}else u.ride=true;
 u.cooldown=generals[id].cd;return true
}
function pace(u){return Math.min(...u.members.map(m=>roster[m.type].move))}
function terrainCost(w,terrain){
 if(w.arm==='騎兵')return {'草原':1,'樹林':3,'森林':5,'丘陵':3}[terrain];
 if(w.arm==='弓箭手'&&!w.armor.includes('重甲'))return terrain==='森林'?2:terrain==='樹林'?1:terrainRules[terrain][0];
 return terrainRules[terrain][0]
}
function moveCost(s,u,k){
 if(u.ride||hasPost(s,k))return 1;
 return Math.max(...u.members.map(m=>terrainCost(roster[m.type],tiles[k].terrain)))
}
function routes(s,k,parents){
 const u=s.units[k],reached=new Map([[k,0]]),queue=[k];if(!u||u.mobilizing||u.ap<=0)return new Map();
 while(queue.length){queue.sort((a,b)=>reached.get(b)-reached.get(a));const at=queue.pop();
 for(const j of adj[at]){if(!tiles[j].land||s.units[j])continue;const hostile=hostilePost(s,j,u.f);if(hostile&&(!atWar(s,u.f,owner(s,j))||s.walls[j]>0))continue;
 const cost=moveCost(s,u,j);
 const n=reached.get(at)+(at===k?Math.min(cost,pace(u)):cost);if(n>pace(u)||n>=(reached.get(j)??Infinity))continue;reached.set(j,n);if(parents)parents.set(j,at);if(!hostile)queue.push(j)}}
 reached.delete(k);return reached
}
function victoryTarget(){return large?Math.ceil(seats.length/2):Math.ceil(seats.length*theater.share)}
function victory(s){
 const target=victoryTarget();
 const counts=names.map((_,f)=>s.owner.filter(v=>v===f).length);
 let winner=counts.findIndex(c=>c>=target);
 if(winner<0){
  const alive=counts.map((c,f)=>c>0?f:-1).filter(f=>f>=0);
  if(alive.length===1)winner=alive[0];
 }
 if(winner>=0)s.result=names[winner]+theater.win+'！';
}

function move(s,k,j,observe){
 if(s.result||!s.units[k])return false;const parents=new Map(),n=routes(s,k,parents).get(j);if(!n)return false;
 const u=s.units[k];delete s.units[k];s.units[j]=u;u.ap--;u.marched=true;
 if(hostilePost(s,j,u.f)){const z=tiles[j].zone,old=owner(s,j);if(tiles[j].city>=0){s.foreignLevies[z+'-'+old]=s.levies[z];s.owner[z]=u.f;s.levies[z]=usedBeforeCapture(s,z,u.f);for(const pos of districts[z]){const g=s.units[pos];if(!g&&s.sites[pos])s.siteOwner[pos]=u.f;if(g&&(g.f===old||g.f===u.f))spirit(g,g.f===u.f?25:-25)}}else s.siteOwner[j]=u.f;
 s.levels[j]=Math.max(1,s.levels[j]-1);logEvent(s,names[u.f]+'佔領'+(facilities[s.sites[j]]||seats[z][0])+'。');victory(s)}if(observe){const path=[j];while(path[0]!==k)path.unshift(parents.get(path[0]));observe({kind:'move',from:k,to:j,path})}return true
}
function usedBeforeCapture(s,z,f){return s.foreignLevies[z+'-'+f]||0}
function reorder(s,k,i,dir){const u=s.units[k],j=i+dir;if(s.result||!u||u.f!==s.player||!u.members[i]||!u.members[j]||Math.abs(dir)!==1)return false;[u.members[i],u.members[j]]=[u.members[j],u.members[i]];return true}
function targets(s,k){const u=s.units[k];if(!u||u.ap<=0||u.members.every(m=>roster[m.type].range===0))return [];const range=Math.max(0,...u.members.map(m=>roster[m.type].range));const y=Math.floor(k/W),start=Math.max(0,y-range)*W;return tiles.slice(start,(y+range+1)*W).map((_,i)=>start+i).filter(j=>distance(k,j)<=range&&((s.units[j]&&atWar(s,u.f,s.units[j].f))||(hasPost(s,j)&&atWar(s,u.f,owner(s,j))&&s.walls[j]>0)))}
const equipment=[
 {name:'長劍',weapon:'長劍',desc:'長劍兵攻擊 +100',uses:10,cost:{gold:1800,iron:500}},
 {name:'板甲',desc:'全隊物防 +30',uses:15,cost:{gold:1500,iron:600}},
 {name:'補給箱',desc:'首名生命低於 60% 的存活士兵回復 120 點',uses:1,cost:{gold:600,iron:100}},
 {name:'斧頭',weapon:'斧頭',desc:'持斧士兵攻擊 +100，克制重甲與盾甲',uses:10,cost:{gold:1800,iron:500}},
 {name:'弓箭',weapon:'弓箭',desc:'弓弩士兵攻擊 +100',uses:10,cost:{gold:1800,iron:500}},
 {name:'長槍',weapon:'長槍',desc:'長槍、騎槍與長戟士兵攻擊 +100',uses:10,cost:{gold:1800,iron:500}}
];
function useBox(gear,members){
 if(gear?.id!==2||!gear.left)return 0;
 const target=members.find(m=>m.hp>0&&m.hp*10<maxHp(m)*6);
 if(!target)return 0;
 gear.left=0;return healOne(target,120)
}
function craft(s,k,id,observe){
 const u=s.units[k],item=equipment[id];
 if(!item||s.plan||s.result||u?.f!==s.player||s.owner[tiles[k].zone]!==u.f||!affords(s,u.f,item.cost))return false;

 pay(s,u.f,item.cost);u.gear={id,left:item.uses};
 const n=useBox(u.gear,u.members);
 if(n&&observe)observe({kind:'heal',from:k,to:k,n});
 return true
}
function gearMatches(gear,w){
 if(!gear?.left)return false;
 const kind=equipment[gear.id].weapon;
 if(kind==='弓箭')return w.bow;
 if(kind==='長槍')return ['長槍','騎槍','長戟'].includes(w.weapon);
 return kind===w.weapon
}
function strike(s,k,j,counter=false){
 const u=s.units[k],enemy=s.units[j]&&atWar(s,u.f,s.units[j].f)?s.units[j]:null,attackers=u.members.map(m=>({...m})),defenders=(enemy?.members||[]).map(m=>({...m})),events=[];
 const atkGear=u.gear?{...u.gear}:null,defGear=enemy?.gear?{...enemy.gear}:null;
 const initialWall=s.walls[j]||0;let wall=initialWall,kills=0,dread=0,loot=0;
 const inRange=attackers.filter(m=>roster[m.type].range>=distance(k,j));
 const support=1+0.25*(inRange.length-1);
 for(const m of inRange){
 const front=defenders[0],siege=!counter&&hasPost(s,j)&&atWar(s,u.f,owner(s,j))&&wall>0;if(!front&&!siege)break;
 const w=roster[m.type],element=school(w);
 const bonus=front&&counters(w,roster[front.type]),resisted=front&&resists(w,roster[front.type]);
 const cover=s.walls[j]>0&&s.sites[j]==='wall' ? .6 :
   enemy&&tiles[j].city>=0&&s.walls[j]>0&&enemy.f===owner(s,j) ? .9 : 1;
 const boosted=gearMatches(atkGear,w);
 const plate=front&&!w.spell&&defGear?.id===1&&defGear.left>0;
 const close=w.ranged&&distance(k,j)===1;
 const burst=element==='元素'&&!counter&&u.spirit>=0;
 const attack=(power(m)+(boosted?100:0)+(m.type===12&&u.marched?20:0))*(m.poison>0?.9:1);
 const factor=(burst?1.4:1)*(close?.7:1);
 function damageTo(target,share){
  const armor=w.spell?magicDefense(target)*(m.type===18?.5:1):defense(target)+(plate?30:0);
  const base=Math.max(10,attack-(armor+ground(s,j)[1]*10)*.55);
  const advantage=counters(w,roster[target.type])?1.5:1;
  const resist=resists(w,roster[target.type])?.75:1;
  const braced=target.type===9&&w.arm==='騎兵'?.75:1;
  const scale=support*(generals[u.general]?.arm===w.arm?1.1:1)*(1+u.spirit*SPIRIT_RATE)*(1-enemy.spirit*SPIRIT_RATE);
  return Math.min(target.hp,Math.max(share<.5?0:1,Math.round(base*advantage*factor*scale*resist*braced*cover*share)))
 }
 const second=defenders.length===3?defenders[1]:null;
 const shared=second?damageTo(second,.15):0;
 const n=front?damageTo(front,second?.85:1):0;
 if(boosted)atkGear.left--;
 if(plate)defGear.left--;
 const wallHit=siege?Math.min(wall,Math.max(1,Math.round(attack*factor*(1+u.spirit*SPIRIT_RATE)))):0;wall-=wallHit;if(m.type===RAIDER)loot+=wallHit*2;
 if(shared){second.hp-=shared;if(!second.hp){defenders.splice(1,1);kills++}}
 if(front){front.hp-=n;if(!front.hp){kills++;defenders.shift()}else experience(front,2)}experience(m,front&&!front.hp?7:4);
 const poison=element==='暗'&&n>0&&front.hp>0;
 const secondDark=element==='暗'&&shared>0&&second.hp>0;
 if(poison){front.poison=2;front.dread=1}
 if(secondDark){second.poison=2;second.dread=1}
 if(element==='暗'&&(n>0||shared>0))dread=Math.max(dread,DARK_DREAD);
 const lightRes=element==='光'?lightHeal(attackers,10*(3+m.lv)):{healed:0,cleansed:null};
 const healing=lightRes.healed,cleansed=lightRes.cleansed;
 const boxHeal=useBox(defGear,defenders);
 events.push({type:m.type,boxHeal,resisted,close,target:front?.type,n,shared,secondType:second?.type,secondKill:second?.hp===0,bonus,kill:front&&!front.hp,poison,dreadDebuff:poison||secondDark,healing,cleansed})}
 const hitUnit=events.some(e=>e.n>0);
 const attackGain=hitUnit?(counter?1:3):0;
 const wipeBonus=hitUnit&&!defenders.length?8:0;
 const hitPenalty=hitUnit&&!counter?2*(enemy.hits+1):0;
 const preDreadDefSpirit=(enemy?.spirit??0)-hitPenalty-20*kills;
 const dreadApplied=dread>0&&defenders.length>0&&preDreadDefSpirit>0?dread:0;
 const defSpirit=clamp(preDreadDefSpirit-dreadApplied,-SPIRIT_LIMIT,SPIRIT_LIMIT);
 const atkSpirit=clamp(u.spirit+attackGain+12*kills+wipeBonus,-SPIRIT_LIMIT,SPIRIT_LIMIT);
 return {atkGear,defGear,attackers,defenders,events,support,wall,loot,wallDamage:initialWall-wall,defSpirit,atkSpirit,dreadApplied}
}
function engagement(s,k,j){
 const v=strike(s,k,j);v.counterEvents=[];
 if(!v.defenders.length||!countersLeft(s.units[j])||!v.defenders.some(m=>roster[m.type].range>=distance(k,j)))return v;
 const units={...s.units,[k]:{...s.units[k],members:v.attackers,gear:v.atkGear,spirit:v.atkSpirit},[j]:{...s.units[j],members:v.defenders,gear:v.defGear,spirit:v.defSpirit}};
 const reply=strike({...s,units},j,k,true);
 v.atkSpirit=reply.defSpirit;v.defSpirit=reply.atkSpirit;
 v.atkGear=reply.defGear;v.defGear=reply.atkGear;v.attackers=reply.defenders;v.defenders=reply.attackers;v.counterEvents=reply.events;return v
}
function hit(s,k,j,observe){if(s.result||!targets(s,k).includes(j))return false;const v=engagement(s,k,j);s.units[k].ap--;Object.assign(s.units[k],{members:v.attackers,gear:v.atkGear,spirit:v.atkSpirit});
 if(v.loot){const f=s.units[k].f;s.gold[f]+=v.loot;s.food[f]+=v.loot;logEvent(s,'劫掠取得 '+v.loot+' 金幣與 '+v.loot+' 糧食。')}
 if(hasPost(s,j))s.walls[j]=v.wall;if(s.units[j]&&atWar(s,s.units[k].f,s.units[j].f)){if(v.counterEvents.length)s.units[j].countersLeft=countersLeft(s.units[j])-1;s.units[j].gear=v.defGear;s.units[j].hits++;s.units[j].spirit=v.defSpirit;s.units[j].members=v.defenders;if(!v.defenders.length)delete s.units[j]}
 if(!v.attackers.length)delete s.units[k];
 const replyDamage=v.counterEvents.reduce((n,e)=>n+e.n+e.shared,0);
 logEvent(s,'交戰：部隊損傷 '+v.events.reduce((n,e)=>n+e.n+e.shared,0)+'，城防損傷 '+v.wallDamage+'，反擊損傷 '+replyDamage+'。');if(observe)observe({kind:'hit',from:k,to:j,n:v.events.reduce((sum,e)=>sum+e.n+e.shared,0),wall:v.wallDamage,spell:v.events.some(e=>roster[e.type].spell)});if(observe&&replyDamage)observe({kind:'hit',from:j,to:k,n:replyDamage,spell:v.counterEvents.some(e=>roster[e.type].spell)});if(observe)for(const [pos,list] of [[j,v.events],[k,v.counterEvents]]){
 const n=list.reduce((sum,e)=>sum+e.boxHeal,0);if(n)observe({kind:'heal',from:pos,to:pos,n})
 }
 if(observe)for(const [pos,events] of [[k,v.events],[j,v.counterEvents]]){const n=events.reduce((sum,e)=>sum+e.healing,0);if(n)observe({kind:'heal',from:pos,to:pos,n})}return true}

function refresh(s,f,observe){
 for(const key of Object.keys(s.foreignLevies))if(key.endsWith('-'+f))delete s.foreignLevies[key];
 const army=Object.entries(s.units).filter(([,u])=>u.f===f);
 for(const [pos] of army){const k=+pos;if(hasPost(s,k)&&owner(s,k)===f)s.walls[k]=Math.min(wallMax(s,k),s.walls[k]+repairAmount(s,k))}
 const inc=income(s,f);for(const g of goods)s[g][f]+=inc[g];s.owner.forEach((v,z)=>{if(v===f)s.levies[z]=0});
 for(const [pos,u] of army){const k=+pos;u.cooldown=Math.max(0,(u.cooldown||0)-1);u.ride=false;u.extraAP=false;u.ap=2;u.countersLeft=COUNTER_LIMIT;u.mobilizing=false;u.marched=false;
 const supply=auraLevel(army,k,SUPPLY),banner=auraLevel(army,k,BANNER);
 spirit(u,naturalSpirit(u.spirit));
 if(banner)spirit(u,bannerSpirit(banner));
 let healed=0;
 for(const m of u.members)if(school(roster[m.type])==='光')healed+=lightHeal(u.members,10*(2+m.lv)).healed;
 if(u.members.some(m=>m.dread>0)){
  for(const m of u.members)if(m.dread>0)m.dread--;
  spirit(u,-DARK_DREAD);
  logEvent(s,'挫志發作，部隊士氣 −'+DARK_DREAD+'。')
 }
 for(const m of u.members){
 m.mp=roster[m.type].move;m.fired=false;
 const church=s.sites[k]==='church'&&owner(s,k)===f?Math.min(180,Math.ceil(maxHp(m)*.04*s.levels[k]*(s.owner[tiles[k].zone]===f?1:1/3))):0;
 healed+=healOne(m,Math.ceil(maxHp(m)*3*supply/100)+church);
 if(m.poison>0){m.poison--;const tick=Math.min(m.hp,Math.round(maxHp(m)*.15));m.hp-=tick;logEvent(s,roster[m.type].name+' 受到 '+tick+' 點毒傷。')}}
 healed+=useBox(u.gear,u.members);
 if(healed&&observe)observe({kind:"heal",from:k,to:k,n:healed});
 const lost=u.members.filter(m=>m.hp===0).length;u.members=u.members.filter(m=>m.hp>0);if(!u.members.length)delete s.units[k];else if(lost)spirit(u,-20*lost)
 }
}
function ai(s,f,observe){
 if(!s.owner.includes(f)||s.result)return;refresh(s,f,observe);
 const bases=capitals.filter(k=>owner(s,k)===f),goals=capitals.filter(k=>atWar(s,f,owner(s,k)));
 const costs=[];
 if(goals.length){
  const queue=goals.slice();
  for(const k of queue)costs[k]=0;
  for(let i=0;i<queue.length;i++)for(const j of adj[queue[i]])if(tiles[j].land&&costs[j]==null){costs[j]=costs[queue[i]]+1;queue.push(j)}
 }
 const score=k=>costs[k]??Infinity;
 for(const k of bases){if(affords(s,f,price(s,k)))upgrade(s,k,f);const kind=['farm','mine','market','camp','church','town','fort'][(s.round+k)%7];const j=buildSlots(s,k,kind,f)[0];if(j!==undefined)build(s,k,kind,j,f)}
 for(const k of [...bases,...Object.keys(s.sites).map(Number).filter(k=>s.sites[k]==='fort'&&owner(s,k)===f)]){
 const choices=slots(s,k).sort((a,b)=>score(a)-score(b));const pool=roster.map((_,i)=>i).filter(i=>unlocked(s,k,i)&&affords(s,f,cost(i)));if(choices.length&&pool.length){const type=pool[(k+s.round)%pool.length];const postWorker=type===FARMER||type===BUILDER;recruit(s,k,f,type,postWorker&&choices.includes(k)?k:choices[0])}}
 const order=Object.entries(s.units).filter(([,u])=>u.f===f).map(([k])=>+k).sort((a,b)=>score(a)-score(b));
 for(let k of order){for(let action=0;action<2&&!s.result&&s.units[k]?.ap>0;action++){
 if(hasPost(s,k)&&owner(s,k)===f&&s.units[k].members.every(m=>[FARMER,BUILDER].includes(m.type)))break;
 const target=targets(s,k).sort((a,b)=>(s.units[a]?.members[0].hp??s.walls[a])-(s.units[b]?.members[0].hp??s.walls[b]))[0];if(target!==undefined){hit(s,k,target,observe);continue}
 const next=[...routes(s,k).keys()].sort((a,b)=>score(a)-score(b))[0];if(next===undefined||score(next)>=score(k)||!move(s,k,next,observe))break;k=next
 }}
}
const practiceCities=large?[0,2]:[5,11];
function practiceGame(){
 const s=fresh(0);s.practice=true;s.relations=initialRelations(true);
 for(const f of [0,1]){
  const k=capitals[practiceCities[f]],z=tiles[k].zone;s.owner[z]=f;s.levels[k]=4;s.walls[k]=wallMax(s,k);s.permits[z]=3;
  s.units[k]={f,ap:2,hits:0,spirit:0,members:[soldier(26,1),soldier(10,1),soldier(f?16:15,1)]}
 }
 return s
}
function serializeState(s){
 const copy={...s};
 delete copy.plan;
 return JSON.parse(JSON.stringify(copy));
}
function endTurnPvP(s,observe){
 if(s.result)return;
 s.turn=1-s.turn;
 if(s.turn===0){
  s.round++;
  for(const u of Object.values(s.units))u.hits=0;
 }
 s.player=s.turn;
 refresh(s,s.turn,observe);
 victory(s);
}
function endTurn(s,observe){endTurnPvP(s,observe)}
