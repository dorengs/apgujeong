/* 압구정 1~6구역 한강 조망 체험 — 통합판 베이스
   index.html: 화면 틀과 모양 / app.js: 이 파일 / data/base.json: 지형·구역·현재 건물 자료(한 줄에 한 항목) / data/z3.json: 3구역 재건축 동 자료 / data/ground.png: 바닥 그림
   기존 2구역판(별도 링크)에서 갈라 나온 것으로, 2구역 동 자료(POLY·TW)는 같고 주변을 실제 지형으로 바꿨다. */
function main(BASE){
'use strict';
/* 휴대폰 화면(폭 820px 이하이거나 가로로 든 폰): 패널을 접고 3D를 크게, 두 손가락 확대, 세로 시야 보정 */
var MQ=window.matchMedia('(max-width:820px), (max-height:500px)');function isM(){return MQ.matches;}

/* ───────── 통합판 베이스 자료 ─────────
   BASE: 지도·항공사진 화면에서 딴 실제 지형(강가·도로·공원·단지 땅 격자), 구역 경계(dist), 현재 건물(apt·city), 다리 길, 강 중심선.
   좌표는 실제 m, 원점은 2구역 배치도 모델의 원점, 화면 위쪽은 북서 34.18° 방향이다.
   자료는 data/base.json(한 줄에 한 항목)과 data/ground.png(바닥 그림)에 따로 두고, 아래 main(BASE)가 받아서 쓴다.
   구역별 재건축 배치도가 나오면 그 구역의 동 자료를 더해 넓혀 간다 (2구역은 동·호, 3구역은 동·타입 자료가 있다). */
var GROUND_URI='data/ground.png';
var K2=BASE.K2;                                   // 기존 2구역 모델 → 실제 크기 (단지 땅 맞춤)
var THR=BASE.TH*Math.PI/180,CT=Math.cos(THR),ST=Math.sin(THR);
var DTH=0;   // 먼 곳(위경도로 놓은 것)을 새 방향으로 돌리고 원점 차이를 옮긴다
function FAR(x,z){var f=BASE.far2;return [f[0]*x-f[1]*z+f[2],f[1]*x+f[0]*z+f[3]];}   // 옛 위경도 좌표 → 새 좌표 (넓은 지도에 맞춘 값)
DTH=Math.atan2(BASE.far2[1],BASE.far2[0]);
// 넓은 지도의 땅 종류 격자(약 15m): 0 시가지, 1 물, 2 공원, 3 큰길. 범위 밖은 -1
var WD=BASE.wide,WG=new Uint8Array(WD.gw*WD.gh);(function(){var r=WD.rle,k=0;for(var i=0;i<r.length;i+=2){for(var j=0;j<r[i+1];j++)WG[k++]=r[i];}})();
function LU2(x,z){var d0=x*CT+z*ST,d1=-x*ST+z*CT,X=(BASE.U0+d0/BASE.S)/WD.sc+WD.tx,Y=(BASE.V0+d1/BASE.S)/WD.sc+WD.ty;if(X<0||Y<0)return -1;
  var a=Math.floor(X/WD.cell),b=Math.floor(Y/WD.cell);if(a>=WD.gw||b>=WD.gh)return -1;return WG[b*WD.gw+a];}
// 두 지도를 합친 땅 종류: 1 물, 2 공원, 3 큰길(올림픽대로), 4 도로, 5 단지, 6 학교, 7 시가지 … 범위 밖은 -1
function landClass(x,z){var c=LU(x,z);if(c>=0)return c&15;c=LU2(x,z);return c<0?-1:c===0?7:c;}
function FARP(p){return FAR(p[0],p[1]);}
// 땅 종류: 1 물, 2 공원·녹지, 3 올림픽대로, 4 도로, 5 단지 땅, 6 학교, 7 시가지, 9 포장. 지도가 있는 곳은 +16, 범위 밖은 -1
function LU(x,z){var d0=x*CT+z*ST,d1=-x*ST+z*CT,u=BASE.U0+d0/BASE.S,v=BASE.V0+d1/BASE.S;if(u<0||v<0||u>=BASE.W||v>=BASE.H)return -1;
  var ch=BASE.grid.charCodeAt(Math.floor(v/BASE.cell)*BASE.gw+Math.floor(u/BASE.cell));return ch>=97?(ch-97)|16:ch-48;}
function pairs(a,s){var p=[];for(var i=s;i<a.length;i+=2)p.push([a[i],a[i+1]]);return p;}

/* ───────── 자료 ─────────
   동 모양: 확대 배치도를 동 축에 맞춰 돌려 놓고 잰 직각 도형(세대)과 정사각형 코어 (단위 m, 배치도 위쪽 = 북북서 330°)
   층수·타입: 동별 입면표(20–23쪽) */
var POLY={"101":{"u":[[[-107.52,-103.16],[-114.28,-109.8],[-120.1,-103.88],[-116.72,-100.56],[-123.2,-93.97],[-119.82,-90.64]],[[-120.93,-103.04],[-116.44,-107.6],[-127.43,-118.4],[-137.4,-108.26],[-132.5,-103.44],[-127.02,-109.02]],[[-137.4,-108.26],[-147.54,-97.94],[-133.17,-83.82],[-126.85,-90.25],[-136.32,-99.55],[-132.5,-103.44]]],"core":[[-127.02,-109.02],[-117.55,-99.71],[-126.85,-90.25],[-136.32,-99.55]],"l":[],"c":[-126.94,-99.63]},"102":{"u":[[[-130.52,-31.93],[-132.84,-29.56],[-130.64,-27.4],[-143.27,-14.55],[-136.34,-7.74],[-119.72,-24.65],[-124.46,-29.3],[-126.12,-27.61]],[[-131.43,-60.08],[-142.07,-49.26],[-144.26,-51.42],[-145.93,-49.73],[-148.63,-52.39],[-152.29,-48.67],[-137.75,-34.38],[-132.43,-39.79],[-136.32,-43.61],[-125.68,-54.43]],[[-151.98,-52.36],[-155.64,-48.64],[-168.15,-60.94],[-173.14,-55.86],[-160.62,-43.57],[-166.61,-37.48],[-160.86,-31.83],[-148.23,-44.68],[-152.29,-48.67],[-150.29,-50.7]],[[-159.67,-30.67],[-164.91,-35.82],[-173.89,-26.69],[-159.35,-12.4],[-155.03,-16.8],[-164.33,-25.93]],[[-137.19,-8.57],[-143.27,-14.55],[-147.92,-9.82],[-151.48,-13.31],[-155.8,-8.91],[-150.05,-3.26],[-153.2,-0.05],[-148.81,4.27],[-145.65,1.06],[-146.16,0.56]]],"core":[[-148.23,-44.68],[-130.64,-27.4],[-147.92,-9.82],[-165.51,-27.1]],"l":[],"c":[-148.08,-27.25]},"103":{"u":[[[-147.96,53.06],[-153.03,48.07],[-169.81,65.15],[-158.82,75.95],[-154.17,71.21],[-160.08,65.4]],[[-185.89,47.35],[-190.88,52.42],[-177.18,65.88],[-181.33,70.11],[-175.92,75.43],[-167.78,67.14],[-169.81,65.15],[-168.81,64.13]],[[-180.97,72.79],[-191.77,83.78],[-178.92,96.41],[-172.44,89.81],[-181.41,81.01],[-177.09,76.61]],[[-159.33,93.72],[-163.05,90.07],[-168.54,95.65],[-169.89,94.32],[-174.21,98.71],[-170.32,102.54],[-166.0,98.14],[-164.82,99.3]],[[-155.33,72.4],[-159.98,77.13],[-155.08,81.95],[-163.05,90.07],[-159.33,93.72],[-146.71,80.87]]],"core":[[-167.78,67.14],[-153.92,80.77],[-167.54,94.63],[-181.41,81.01]],"l":[],"c":[-167.66,80.89]},"104":{"u":[[[-66.08,45.13],[-71.63,39.62],[-89.17,57.28],[-78.74,67.63],[-73.73,62.59],[-78.61,57.74]],[[-88.86,50.57],[-92.37,54.1],[-103.97,42.58],[-110.82,49.47],[-99.22,61.0],[-104.06,65.88],[-99.18,70.72],[-87.49,58.95],[-89.17,57.28],[-85.66,53.75]],[[-104.06,65.88],[-114.08,75.97],[-100.29,89.67],[-94.44,83.78],[-103.36,74.93],[-99.18,70.72]],[[-83.04,86.42],[-87.38,90.8],[-89.4,88.79],[-94.74,94.18],[-88.18,100.69],[-78.49,90.93]],[[-72.04,67.28],[-76.55,71.82],[-72.51,75.83],[-78.69,82.05],[-73.14,87.56],[-62.45,76.8]]],"core":[[-87.49,58.95],[-71.51,74.82],[-87.38,90.8],[-103.36,74.93]],"l":[],"c":[-87.43,74.87]},"105":{"u":[[[12.9,76.49],[9.03,72.65],[1.18,80.55],[12.79,92.08],[17.46,87.37],[9.73,79.68]],[[18.35,53.17],[7.33,64.27],[3.29,60.26],[-0.05,63.63],[12.4,75.99],[15.74,72.62],[12.54,69.45],[23.56,58.35]],[[-22.78,35.04],[-28.63,40.93],[-17.02,52.45],[-21.87,57.33],[-15.47,63.68],[-4.78,52.91]],[[-20.85,59.0],[-30.21,68.42],[-20.12,78.45],[-16.11,74.41],[-21.15,69.4],[-15.81,64.02]],[[-18.61,78.61],[-22.11,82.14],[-16.23,87.99],[-24.08,95.89],[-19.03,100.91],[-7.67,89.47]]],"core":[[-7.79,55.94],[8.02,71.64],[-7.68,87.46],[-23.49,71.75]],"l":[[[[8.02,71.64],[9.03,72.65],[1.18,80.55],[0.17,79.55]],0],[[[-17.6,77.6],[-7.68,87.46],[-8.68,88.46],[-18.61,78.61]],4]],"c":[-7.73,71.7]},"106":{"u":[[[119.79,28.6],[125.78,22.53],[109.58,6.55],[99.26,17.01],[104.66,22.34],[108.99,17.95]],[[97.27,20.38],[79.96,37.93],[90.43,48.25],[95.59,43.02],[90.86,38.36],[103.01,26.04]],[[95.45,47.21],[91.79,50.93],[95.33,54.42],[88.01,61.85],[93.07,66.84],[104.06,55.7]],[[116.73,45.89],[108.4,54.33],[113.47,59.32],[121.79,50.88]],[[125.78,22.53],[120.46,27.93],[125.52,32.92],[117.86,40.69],[122.76,45.51],[135.74,32.35]]],"core":[[106.99,19.98],[123.87,36.62],[107.23,53.5],[90.35,36.85]],"l":[[[[115.71,44.89],[116.73,45.89],[108.4,54.33],[107.39,53.33]],3],[[[108.99,17.95],[119.79,28.6],[117.79,30.63],[106.99,19.98]],0],[[[120.46,27.93],[125.52,32.92],[122.86,35.62],[117.79,30.63]],4],[[[98.11,44.51],[106.72,53.0],[104.06,55.7],[95.45,47.21]],2]],"c":[107.11,36.74]},"107":{"u":[[[212.69,19.5],[201.7,13.93],[199.02,19.21],[204.52,22.0],[200.76,29.4],[206.26,32.19]],[[184.48,3.33],[177.72,16.65],[183.43,19.54],[186.76,12.99],[193.52,16.42],[196.1,11.35],[190.39,8.45],[191.25,6.76]],[[183.43,19.54],[176.24,15.9],[169.17,29.85],[181.43,36.07],[183.79,31.42],[178.71,28.85]],[[185.97,39.17],[184.36,42.34],[186.68,43.52],[183.68,49.44],[189.39,52.34],[194.0,43.25]],[[202.1,35.66],[197.6,44.54],[207.11,49.37],[209.9,43.87],[204.83,41.3],[206.54,37.91]]],"core":[[186.76,12.99],[204.52,22.0],[195.51,39.76],[177.75,30.75]],"l":[[[[187.68,35.79],[195.51,39.76],[193.79,43.14],[185.97,39.17]],3],[[[198.51,33.84],[202.1,35.66],[199.1,41.58],[195.51,39.76]],4]],"c":[191.13,26.37]},"108":{"u":[[[124.27,-60.75],[130.59,-67.18],[116.38,-81.14],[104.92,-69.47],[109.32,-65.15],[114.47,-70.39]],[[105.49,-61.26],[101.1,-65.58],[96.45,-60.85],[84.1,-72.98],[79.28,-68.07],[91.63,-55.94],[93.46,-57.8],[97.85,-53.48]],[[109.52,-42.02],[94.98,-56.31],[90.16,-51.4],[92.69,-48.91],[81.23,-37.24],[88.67,-29.93],[100.13,-41.6],[104.7,-37.11]],[[126.39,-48.7],[117.09,-39.23],[128.92,-27.6],[134.07,-32.84],[125.79,-40.99],[129.94,-45.21]],[[132.28,-65.52],[127.96,-61.12],[131.17,-57.96],[124.19,-50.86],[128.93,-46.21],[140.23,-57.71]]],"core":[[112.31,-68.19],[127.02,-53.74],[112.56,-39.03],[97.85,-53.48]],"l":[[[[114.47,-70.39],[124.27,-60.75],[122.11,-58.56],[112.31,-68.19]],0],[[[126.27,-62.78],[131.17,-57.96],[127.02,-53.74],[122.11,-58.56]],4],[[[124.19,-50.86],[126.39,-48.7],[117.09,-39.23],[114.89,-41.39]],3]],"c":[112.43,-53.61]},"109":{"u":[[[127.32,-175.18],[121.23,-181.17],[111.09,-170.85],[108.56,-173.34],[104.4,-169.12],[118.78,-154.99],[122.93,-159.22],[117.18,-164.87]],[[105.52,-176.0],[101.53,-171.94],[89.52,-183.74],[84.54,-178.67],[96.54,-166.87],[91.73,-161.97],[97.14,-156.65],[106.94,-166.62],[104.4,-169.12],[108.39,-173.17]],[[91.93,-157.78],[82.13,-147.8],[97.51,-132.68],[103.16,-138.43],[90.99,-150.39],[95.14,-154.62]],[[111.38,-138.67],[107.22,-134.44],[103.16,-138.43],[97.51,-132.68],[106.31,-124.04],[101.65,-119.31],[105.04,-115.98],[109.69,-120.72],[108.67,-121.71],[118.48,-131.69]],[[122.93,-159.22],[118.78,-154.99],[123.17,-150.67],[118.02,-145.43],[122.76,-140.78],[132.06,-150.25]]],"core":[[106.94,-166.62],[123.17,-150.67],[107.22,-134.44],[90.99,-150.39]],"l":[],"c":[107.08,-150.53]},"110":{"u":[[[127.52,-224.45],[119.74,-232.1],[114.59,-226.86],[117.97,-223.53],[112.32,-217.78],[116.72,-213.46]],[[119.74,-232.1],[105.7,-245.89],[95.24,-235.24],[101.83,-228.76],[107.15,-234.17],[114.59,-226.86]],[[95.24,-235.24],[84.1,-223.91],[103.72,-204.63],[109.53,-210.55],[96.51,-223.34],[101.83,-228.76]]],"core":[[107.15,-234.17],[117.97,-223.53],[107.33,-212.71],[96.51,-223.34]],"l":[],"c":[107.24,-223.44]},"111":{"u":[[[191.05,-251.48],[194.88,-255.36],[179.69,-270.34],[175.86,-266.46],[180.76,-261.63],[176.1,-256.91],[182.51,-250.58],[187.17,-255.31]],[[176.1,-256.91],[168.61,-249.31],[163.71,-254.14],[160.38,-250.76],[175.57,-235.78],[181.9,-242.19],[178.02,-246.02],[182.51,-250.58]],[[181.9,-242.19],[175.57,-235.78],[180.13,-231.29],[176.47,-227.57],[180.35,-223.74],[193.5,-237.08],[189.62,-240.91],[186.46,-237.7]]],"core":[[186.34,-254.46],[194.78,-246.14],[186.46,-237.7],[178.02,-246.02]],"l":[],"c":[186.4,-246.08]},"112":{"u":[[[-150.17,175.24],[-156.24,169.25],[-168.06,181.23],[-170.09,179.24],[-175.58,184.81],[-167.48,192.8]],[[-189.28,166.63],[-194.94,172.37],[-184.65,182.52],[-189.64,187.59],[-183.9,193.25],[-173.25,182.44]],[[-189.45,191.44],[-196.77,198.87],[-182.42,213.02],[-177.6,208.12],[-188.23,197.64],[-185.73,195.1]],[[-171.24,206.07],[-176.4,211.3],[-178.59,209.13],[-182.42,213.02],[-176.01,219.34],[-167.02,210.23]],[[-152.45,207.61],[-162.75,197.46],[-171.24,206.07],[-167.19,210.06],[-163.19,206.01],[-156.95,212.17]]],"core":[[-175.58,184.81],[-162.75,197.46],[-175.4,210.29],[-188.23,197.64]],"l":[],"c":[-175.49,197.55]},"113":{"u":[[[-66.95,174.04],[-72.69,168.39],[-83.5,179.38],[-87.89,175.06],[-92.71,179.96],[-82.56,189.93]],[[-88.31,184.28],[-102.01,170.82],[-106.33,175.22],[-97.71,183.69],[-102.36,188.43],[-97.29,193.41]],[[-100.13,194.28],[-109.6,203.91],[-99.29,214.05],[-94.63,209.32],[-100.72,203.33],[-95.9,198.43]],[[-80.84,214.22],[-85.58,209.57],[-89.9,213.97],[-92.77,211.14],[-97.43,215.88],[-89.82,223.35]],[[-77.66,194.75],[-82.31,199.49],[-78.93,202.81],[-83.92,207.88],[-79.18,212.53],[-69.55,202.73]]],"core":[[-88.31,184.28],[-77.32,195.08],[-88.12,206.07],[-99.11,195.27]],"l":[[[[-81.98,199.82],[-78.93,202.81],[-85.08,209.06],[-88.12,206.07]],4],[[[-95.9,198.43],[-85.08,209.06],[-89.9,213.97],[-100.72,203.33]],3]],"c":[-88.22,195.18]},"114":{"u":[[[11.95,186.33],[6.72,181.17],[1.73,186.23],[-1.14,183.4],[-6.14,188.47],[1.97,196.46]],[[-18.6,180.51],[-24.09,186.08],[-18.86,191.24],[-22.19,194.62],[-17.63,199.11],[-8.81,190.16]],[[-21.66,197.8],[-30.81,207.08],[-19.67,218.07],[-14.85,213.17],[-21.77,206.35],[-17.44,201.96]],[[-7.29,215.63],[-9.62,218.0],[-14.68,213.0],[-18.84,217.22],[-9.73,226.21],[-3.24,219.63]],[[14.31,212.3],[6.38,204.47],[-2.61,213.59],[0.6,216.75],[4.43,212.87],[9.15,217.53]]],"core":[[-6.64,187.97],[8.21,202.62],[-6.44,217.47],[-21.29,202.82]],"l":[[[[-12.85,211.15],[-7.79,216.14],[-9.62,218.0],[-14.68,213.0]],3]],"c":[-6.54,202.72]}};
(function(){function s(p){p[0]*=K2;p[1]*=K2;}for(var id in POLY){var g=POLY[id];g.u.forEach(function(q){q.forEach(s);});g.core.forEach(s);g.l.forEach(function(l){l[0].forEach(s);});s(g.c);}})();   // 실제 단지 땅 크기에 맞춤
var PY={59:'26',74:'32',84:'36',94:'40~41',102:'44',112:'48~49',124:'53',138:'58~59',148:'63',159:'67',169:'71~72',179:'75~76',197:'83'};
/* 3구역(통합심의 신청안 단지 배치도 범례): 타입 = 전용면적㎡, 색은 배치도 범례 색, 세대수는 3종+준주거 합(임대 포함) */
var COL3={59:'#b5a979',84:'#f3d14b',99:'#e86669',111:'#e4262d',122:'#a6cbe4',134:'#74afda',150:'#0574bc',173:'#76d7cc',196:'#79bb86'};
var CNT3={59:'556',84:'1,464',99:'778',111:'579',122:'599',134:'386',150:'474',173:'140',196:'206'};
function colOf(U){return (U.t.zone===3?COL3:COL)[U.area];}
function uTag(U){return U.t.zone===3?String(U.area):U.ho+'호';}      // 옥상·배치도에 쓰는 짧은 이름표 (3구역은 동호수가 없어 전용면적)
var CNT={59:'40+303',74:'106',84:'124',94:'221',102:'177',112:'228',124:'125',138:'139',148:'225',159:'262',169:'124',179:'111',197:'161'};
var COL={59:'#a5b190',74:'#a6aeb3',84:'#90aec3',94:'#809ec9',102:'#ccc7a2',112:'#c5b773',124:'#b6acc0',138:'#8d7b9e',148:'#c6a591',159:'#c88868',169:'#c3a3b3',179:'#bc7c91',197:'#8ca464'};   // 배치도 사진에서 뽑은 색
// [동, 최고층, [타입 또는 [타입, 그 호의 층수] ...]]  1호부터
var TW=[
 [101,20,['94D','102B','124C']],
 [102,45,['159C','179A','197A','148B','112B']],
 [103,27,['159D','179B','138C',['59C',26],'112E']],
 [104,49,['159A','169B','124A',['59A',48],'112C']],
 [105,66,['94A','148C','169A','102A','112D']],
 [106,49,['159C','197B',['94A',35],['59A',46],'124A']],
 [107,35,['102A','102A','94B','59B','59B']],
 [108,66,['148B','159A','197A','94A','84A']],
 [109,49,['159B','179A','138B','148A','84A']],
 [110,20,['84B','138C','197C']],
 [111,20,['124B','148D','94C']],
 [112,20,['169C','138D','112E','59C','74B']],
 [113,40,['138A','112A','102A','59A','59A']],
 [114,34,[['74A',27],['74A',27],'74C','59C','59D']]
];
var FH=3.5, PIL=14;   // 1층은 필로티. 높이는 현대건설 제안 '최대 14m 하이 필로티'(2025년 8~9월 보도)를 모든 동에 적용
var GY=1.4;          // 지도 바닥 그림의 높이
function floorY(T,f){return T.base+(Math.max(T.f0,f)-T.f0)*FH;}   // T.base = 그 동의 첫 세대층 바닥(필로티 위), T.f0 = 첫 세대층(2구역은 입면표대로 2층)
var DIRS=['북','북동','동','남동','남','남서','서','북서'];
function bearing(dx,dz){var dy=-dz,E=CT*dx-ST*dy,N=ST*dx+CT*dy;return (Math.atan2(E,N)*180/Math.PI+360)%360;}
function dirName(b){return DIRS[Math.round(b/45)%8];}
function centroid(p){var a=0,cx=0,cz=0;for(var i=0,j=p.length-1;i<p.length;j=i++){var f=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=f;cx+=(p[j][0]+p[i][0])*f;cz+=(p[j][1]+p[i][1])*f;}return [cx/(3*a),cz/(3*a)];}

var towers=[], units=[], occ=[];
function addOcc(pts,h,b){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;pts.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);});occ.push({p:pts,h:h,b:b||0,x0:x0,x1:x1,z0:z0,z1:z1});}
TW.forEach(function(t){
  var pg=POLY[t[0]],T={id:t[0],zone:2,x:pg.c[0],z:pg.c[1],f:t[1],units:[],core:pg.core,cores:[pg.core],links:[],g:0,base:PIL,f0:2};
  t[2].forEach(function(u,i){
    var type=u.pop?u[0]:u, fl=u.pop?u[1]:t[1], pts=pg.u[i], c=centroid(pts);
    var dx=c[0]-T.x,dz=c[1]-T.z,d=Math.hypot(dx,dz);dx/=d;dz/=d;
    var mp=0;pts.forEach(function(p){mp=Math.max(mp,(p[0]-c[0])*dx+(p[1]-c[1])*dz);});
    var U={t:T,ho:i+1,type:type,area:parseInt(type,10),fl:fl,pts:pts,c:c,cur:0,fac:[{dx:dx,dz:dz,ex:c[0]+dx*(mp+1),ez:c[1]+dz*(mp+1),len:0}]};
    U.h=PIL+(fl-1)*FH+3;T.units.push(U);units.push(U);addOcc(pts,U.h,PIL);
  });
  T.h=PIL+(T.f-1)*FH+8;addOcc(T.core,T.h);
  pg.l.forEach(function(l){var L={pts:l[0],h:T.units[l[1]].h};T.links.push(L);addOcc(L.pts,L.h,PIL);});
  towers.push(T);
});
/* 3구역 재건축 동 (data/z3.json): 통합심의 신청안 단지 배치도를 동마다 확대해 딴 직각 윤곽을 2구역과 같은 축척으로 앉힌 것.
   동호수가 정해지기 전이라 호 대신 동 · 타입(전용㎡) · 층으로 본다. 땅은 지도 바닥(GY) 위이고, 북측 6개 동은 그보다 6.7m 높은 단 위에 선다.
   자료가 없으면(Z3 = null) 3구역은 예전처럼 현재 건물로 보인다. */
var Z3=BASE.z3||null;
if(Z3)Z3.t.forEach(function(t){
  var g=GY+t.g,T={id:t.id,zone:3,x:t.x,z:t.z,f:t.f,units:[],core:t.c[0],cores:t.c,links:[],g:g,base:g+t.b,f0:t.f0,pod:t.pod||null},top=g+t.b+(t.f-t.f0+1)*FH;
  t.u.forEach(function(u,i){
    var pts=u.p,c=centroid(pts),dx=c[0]-T.x,dz=c[1]-T.z,d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
    var mp=0;pts.forEach(function(p){mp=Math.max(mp,(p[0]-c[0])*dx+(p[1]-c[1])*dz);});
    var U={t:T,ho:i+1,type:String(u.a),area:u.a,fl:T.f,pts:pts,c:c,cur:0,pos:dirName(bearing(dx,dz)),fac:[{dx:dx,dz:dz,ex:c[0]+dx*(mp+1),ez:c[1]+dz*(mp+1),len:0}]};
    U.h=top+3;T.units.push(U);units.push(U);addOcc(pts,U.h,T.base);
  });
  // 같은 동에 같은 타입이 여럿이면 코어에서 본 방향과 ①②로 가른다
  var seen={};T.units.forEach(function(U){var k=U.area+U.pos;(seen[k]=seen[k]||[]).push(U);});
  Object.keys(seen).forEach(function(k){var a=seen[k];a.forEach(function(U,i){U.name=U.pos+'쪽'+(a.length>1?' '+'①②③④'.charAt(i):'');});});
  T.h=top+8;T.cores.forEach(function(c){addOcc(c,T.h);});
  t.l.forEach(function(l){var L={pts:l,h:top+3};T.links.push(L);addOcc(L.pts,L.h,T.base);});
  if(T.pod)addOcc(T.pod,T.base-0.7);          // 준주거 동의 저층부(판매시설 2개 층)
  towers.push(T);
});
var towers3=towers.filter(function(T){return T.zone===3;});
var Z3P=Z3?pairs(zoneOf(3).p,0):null;          // 3구역 경계(지도에서 딴 것)
function inZ3(x,z){return !!Z3P&&inPoly(x,z,Z3P);}
function z3Y(x,z){return Z3&&(inPoly(x,z,Z3.rim)||inPoly(x,z,Z3.deck))?GY+Z3.RIM:GY;}   // 3구역 그 자리의 땅 높이
function inCores(T,x,z){for(var i=0;i<T.cores.length;i++)if(inPoly(x,z,T.cores[i]))return true;return false;}
function coreDist(T,x,z){var m=1e9;for(var i=0;i<T.cores.length;i++)m=Math.min(m,edgeDist(x,z,T.cores[i]));return m;}
/* 세대마다 바깥으로 열린 면(창이 날 수 있는 면)을 찾는다. 눈은 그 방향으로 세대의 가장 바깥 벽 1m 앞에 둔다.
   그래서 자기 세대 벽에 시야가 가리는 일은 없고, 옆 세대 날개가 실제로 더 튀어나온 경우에만 가린다. */
function inPoly(x,z,p){var c=false;for(var i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
function edgeDist(x,z,p){var m=1e9;for(var a=0,b=p.length-1;a<p.length;b=a++){var ex=p[a][0]-p[b][0],ez=p[a][1]-p[b][1],t=((x-p[b][0])*ex+(z-p[b][1])*ez)/(ex*ex+ez*ez);t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(x-p[b][0]-ex*t,z-p[b][1]-ez*t));}return m;}
var RIV={x:-0.326,z:-0.946};       // 단지에서 한강 쪽
towers.forEach(function(T){
  var c0=T.core[0],c1=T.core[1],th0=Math.atan2(c1[1]-c0[1],c1[0]-c0[0]);
  var polys=T.units.map(function(U){return U.pts;}).concat(T.cores,T.links.map(function(L){return L.pts;}));
  T.units.forEach(function(U){
    var p=U.pts,A=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    for(var a=0,b=p.length-1;a<p.length;b=a++){A+=p[b][0]*p[a][1]-p[a][0]*p[b][1];x0=Math.min(x0,p[a][0]);x1=Math.max(x1,p[a][0]);z0=Math.min(z0,p[a][1]);z1=Math.max(z1,p[a][1]);}
    // 옥상 이름표 자리: 코어에 가리지 않는 세대 안쪽 한가운데
    var best=-1;U.lb=U.c;for(var x=x0;x<=x1;x+=1.2)for(var z=z0;z<=z1;z+=1.2){if(!inPoly(x,z,p)||inCores(T,x,z))continue;var d=Math.min(edgeDist(x,z,p),coreDist(T,x,z));if(d>best){best=d;U.lb=[x,z];}}
    var sg=A>0?1:-1,G=[0,1,2,3].map(function(k){var t=th0+k*Math.PI/2;return {dx:Math.cos(t),dz:Math.sin(t),len:0,mp:-1e9,E:[],C:[]};});
    for(var a=0,b=p.length-1;a<p.length;b=a++){var ex=p[a][0]-p[b][0],ez=p[a][1]-p[b][1],l=Math.hypot(ex,ez);if(l<K2)continue;
      var nx=ez/l*sg,nz=-ex/l*sg,open=0,sx=0,sz=0,cand=[];
      [0.1,0.3,0.5,0.7,0.9].forEach(function(t){var mx=p[b][0]+ex*t,mz=p[b][1]+ez*t,hit=false;
        for(var q=0;q<polys.length;q++){if(polys[q]!==p&&(inPoly(mx+nx*1.2*K2,mz+nz*1.2*K2,polys[q])||inPoly(mx+nx*4*K2,mz+nz*4*K2,polys[q]))){hit=true;break;}}
        if(!hit){open++;sx+=mx;sz+=mz;var cx=mx+nx,cz=mz+nz,free=true;for(var q2=0;q2<polys.length;q2++)if(inPoly(cx,cz,polys[q2])){free=false;break;}if(free)cand.push({x:cx,z:cz,l:l});}});
      if(!open)continue;
      var g=null,bd=0.3;G.forEach(function(q){var d=Math.acos(Math.max(-1,Math.min(1,nx*q.dx+nz*q.dz)));if(d<bd){bd=d;g=q;}});
      if(!g)continue;var ol=l*open/5,mx=sx/open,mz=sz/open,pr=mx*g.dx+mz*g.dz;g.len+=ol;g.mp=Math.max(g.mp,pr);g.E.push({l:ol,mx:mx,mz:mz,pr:pr});cand.forEach(function(c){g.C.push(c);});}
    var F=[];G.forEach(function(g){if(g.len<7*K2)return;var e=null;g.E.forEach(function(q){if(q.pr>g.mp-0.8*K2&&(!e||q.l>e.l))e=q;});
      var ex=e.mx+g.dx,ez=e.mz+g.dz;
      for(var q=0;q<polys.length;q++)if(inPoly(ex,ez,polys[q]))return;
      F.push({dx:g.dx,dz:g.dz,ex:ex,ez:ez,len:g.len,C:g.C,sc:g.dx*RIV.x+g.dz*RIV.z+0.25*Math.min(g.len/K2,24)/24});});
    if(F.length){F.sort(function(a,b){return b.sc-a.sc;});U.fac=F;}
    U.fac.forEach(function(f){f.brg=bearing(f.dx,f.dz);});
  });
});
function fc(U){return U.fac[U.cur];}

/* ───────── 장면 ───────── */
var canvas=document.getElementById('gl'), renderer;
try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true});}
catch(e){document.getElementById('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isM()?1.5:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=isM()?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;   // 그림자는 한 번만 계산
var scene=new THREE.Scene();
var HORIZON=0xc9d8e6;
scene.fog=new THREE.Fog(HORIZON,2200,27000);
renderer.setClearColor(HORIZON);
var camera=new THREE.PerspectiveCamera(55,1,1,60000);
scene.add(new THREE.HemisphereLight(0xffffff,0x8d9485,0.82));
var sun=new THREE.DirectionalLight(0xfff1d8,0.66); sun.position.set(-70,1470,1180); sun.target.position.set(430,0,280); scene.add(sun.target); scene.add(sun);
sun.castShadow=true;(function(n){sun.shadow.mapSize.set(n,n);})(Math.min(isM()?2048:4096,renderer.capabilities.maxTextureSize||2048));sun.shadow.bias=-0.00012;
(function(c){c.left=-1500;c.right=1500;c.top=1500;c.bottom=-1500;c.near=200;c.far=4200;})(sun.shadow.camera);
(function(){
  var g=new THREE.SphereGeometry(45000,24,12), pos=g.attributes.position, col=[];
  var top=new THREE.Color(0x4a8ad0), hz=new THREE.Color(HORIZON), c=new THREE.Color();
  for(var i=0;i<pos.count;i++){var k=Math.max(0,pos.getY(i)/45000); c.copy(hz).lerp(top,Math.pow(k,0.55)); col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})));
})();
function lam(c){return new THREE.MeshLambertMaterial({color:c});}
var ground=new THREE.Mesh(new THREE.PlaneGeometry(90000,90000),lam(0xa2aa9a)); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
// 실제 지형 바닥 그림: 지도에서 딴 강가·공원·도로·단지 땅. 2구역 단지 자리는 비워 두고 배치도 조경을 그대로 쓴다
var gimg=new Image(),gtex=new THREE.Texture(gimg),gmini=null;
gimg.onload=function(){gtex.needsUpdate=true;gmini=document.createElement('canvas');gmini.width=Math.round(gimg.naturalWidth/2);gmini.height=Math.round(gimg.naturalHeight/2);
  gmini.getContext('2d').drawImage(gimg,0,0,gmini.width,gmini.height);dirty=true;};
(function(){var c=BASE.corn,g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([c[0][0],GY,c[0][1],c[1][0],GY,c[1][1],c[2][0],GY,c[2][1],c[3][0],GY,c[3][1]],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
  g.setIndex([0,2,1,0,3,2]);
  gtex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:gtex,alphaTest:0.5,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);})();
// 바닥 그림은 내려받아 blob 주소로 넣는다 (어떤 보기 환경에서도 WebGL에 올릴 수 있게)
fetch(GROUND_URI).then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){gimg.src=URL.createObjectURL(b);}).catch(function(){gimg.crossOrigin='anonymous';gimg.src=GROUND_URI;});
// 먼 곳 바탕 그림: 넓은 지도에서 딴 강·공원·큰길 (가까운 곳은 위의 자세한 그림이 덮는다)
var WY=1.0,wimg=new Image(),wtex=new THREE.Texture(wimg),wmini=null;
wimg.onload=function(){wtex.needsUpdate=true;wmini=wimg;dirty=true;};
(function(){var c=WD.corn,g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([c[0][0],WY,c[0][1],c[1][0],WY,c[1][1],c[2][0],WY,c[2][1],c[3][0],WY,c[3][1]],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
  g.setIndex([0,2,1,0,3,2]);wtex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:wtex,alphaTest:0.5,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);})();
fetch('data/wide.png').then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){wimg.src=URL.createObjectURL(b);}).catch(function(){wimg.crossOrigin='anonymous';wimg.src='data/wide.png';});
var seed=20261113; function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function box(x,z,w,d,h,color,rot,y0){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(color));m.position.set(x,(y0||0)+h/2,z);if(rot)m.rotation.y=rot;if(h>=3)m.castShadow=true;else m.receiveShadow=true;scene.add(m);return m;}

/* 한강 */
var RV=BASE.rv;   // 강 중심선: 넓은 지도에서 딴 것 + 지도 밖은 옛 값
var HW=475;
var curve=new THREE.CatmullRomCurve3(RV.map(function(p){return new THREE.Vector3(p[0],0,p[1]);}));
var rp=curve.getSpacedPoints(700), rn=[], rt=[];
for(var i=0;i<rp.length;i++){var a=rp[Math.max(0,i-1)],b=rp[Math.min(rp.length-1,i+1)],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz);rt.push({x:tx/l,z:tz/l});rn.push({x:-tz/l,z:tx/l});} // +쪽 = 강남
function ribbon(o1,o2,y,color){
  var v=[],idx=[];
  for(var i=0;i<rp.length;i++){v.push(rp[i].x+rn[i].x*o1,y,rp[i].z+rn[i].z*o1, rp[i].x+rn[i].x*o2,y,rp[i].z+rn[i].z*o2);
    if(i&&(LU2(rp[i].x,rp[i].z)<0||LU2(rp[i-1].x,rp[i-1].z)<0)){var k=i*2;idx.push(k-2,k-1,k, k-1,k+1,k);}}   // 지도가 있는 곳은 띠를 그리지 않는다
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setIndex(idx); g.computeVertexNormals();
  var m_=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}));m_.receiveShadow=true;scene.add(m_);
}
ribbon(-HW,HW,0.6,0x3f7892);
ribbon(-HW+60,HW-60,0.7,0x3b7290);
ribbon(HW,HW+125,0.4,0x6f9c58);
ribbon(HW+118,HW+174,0.8,0x6a7076);
ribbon(HW+144,HW+149,0.95,0xd9d9d2);
ribbon(-HW-50,-HW,0.4,0x6f9c58);
ribbon(-HW-92,-HW-50,0.8,0x6a7076);
function riverInfo(x,z){var best=1e18,bi=0;for(var i=0;i<rp.length;i+=2){var d=(rp[i].x-x)*(rp[i].x-x)+(rp[i].z-z)*(rp[i].z-z);if(d<best){best=d;bi=i;}}
  return {d:Math.sqrt(best),side:(x-rp[bi].x)*rn[bi].x+(z-rp[bi].z)*rn[bi].z,i:bi};}
function rpt(i,off){return {x:rp[i].x+rn[i].x*off,z:rp[i].z+rn[i].z*off};}

/* 다리: 상판 띠 + 옆면 + 교각 (+트러스) */
var landmarks=[];
var pierGeo=new THREE.BoxGeometry(1,1,1), pierMat=lam(0x8d9196), postList=[];
function deck(P,w,color,skirt){
  var v=[],idx=[],n=P.length;
  for(var i=0;i<n;i++){var a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1,nx=-tz/l*w/2,nz=tx/l*w/2,p=P[i];
    v.push(p.x+nx,p.y,p.z+nz, p.x-nx,p.y,p.z-nz, p.x+nx,p.y-skirt,p.z+nz, p.x-nx,p.y-skirt,p.z-nz);
    if(i){var k=i*4;idx.push(k-4,k-3,k, k-3,k+1,k,  k-4,k,k-2, k,k+2,k-2,  k-3,k-1,k+1, k+1,k-1,k+3,  k-2,k+2,k-1, k+2,k+3,k-1);}}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  var m_=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}));m_.receiveShadow=true;scene.add(m_);
}
function bridge(name,P,w,color,truss){
  deck(P,w,color,2.6);
  deck(P.map(function(p){return {x:p.x,y:p.y+0.15,z:p.z};}),w*0.06,0xe8e6da,0.1);   // 중앙선
  var acc=0,accT=0;
  for(var i=1;i<P.length;i++){var a=P[i-1],b=P[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);acc+=l;accT+=l;
    var ang=Math.atan2(-dz,dx);
    if(acc>=70&&b.y>7){acc=0;var m=new THREE.Mesh(pierGeo,pierMat);m.scale.set(4,b.y-2.4,w*0.72);m.position.set(b.x,(b.y-2.4)/2,b.z);m.rotation.y=ang;scene.add(m);}
    if(truss&&riverInfo(b.x,b.z).d<HW-40&&accT>=truss.gap){accT=0;[-1,1].forEach(function(s){postList.push([b.x-dz/l*s*w/2,b.y,b.z+dx/l*s*w/2,truss.h,truss.color]);});}
  }
  if(truss){var Q=P.filter(function(p){return riverInfo(p.x,p.z).d<HW-40;});[-1,1].forEach(function(s){
    deck(Q.map(function(p,i){var a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return {x:p.x-dz/l*s*w/2,y:p.y+truss.h,z:p.z+dx/l*s*w/2};}),1.6,truss.color,1.4);});}
  var mid=P[Math.floor(P.length/2)];landmarks.push({n:name,x:mid.x,y:mid.y+(truss?truss.h:0)+14,z:mid.z});
}
function straightBridge(name,px,pz,w,color,truss){
  var i=riverInfo(px,pz).i,P=[],N=40;
  for(var k=0;k<=N;k++){var off=(HW+130)-(2*HW+260)*k/N,q=rpt(i,off),e=Math.min(k,N-k);P.push({x:q.x,y:Math.min(17,5+e*4.5),z:q.z});}
  bridge(name,P,w,color,truss);
}
// ── 지도에서 딴 실제 길을 따라 놓는 다리·램프 ──
// 트러스 살(부재)은 목록에 모았다가 한꺼번에 그린다: [ax,ay,az,bx,by,bz,굵기,색]
var beamList=[];
function beam(a,b,th,color){beamList.push([a[0],a[1],a[2],b[0],b[1],b[2],th,color]);}
function isWater(x,z){var c=landClass(x,z);if(c>=0)return c===1;return riverInfo(x,z).d<HW-10;}
// 다리 중심선을 15m 간격으로 고르게 나눈 점. 높이는 남쪽 접속부(s0)부터 1/13 기울기로 올라 top에서 멈춘다
var DECK={};function markDeck(x,z,r){for(var i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(var j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++)DECK[i+','+j]=1;}function onDeck(x,z){return DECK[Math.floor(x/8)+','+Math.floor(z/8)]===1;}
function bridgePts(B){
  var L=B.p.slice(),n=L.length,dx=L[n-1][0]-L[n-2][0],dz=L[n-1][1]-L[n-2][1],l=Math.hypot(dx,dz);dx/=l;dz/=l;var x=L[n-1][0],z=L[n-1][1];
  var seen=false,dry=0;for(var k=0;k<(B.noext?0:120);k++){x+=dx*30;z+=dz*30;L.push([x,z]);if(isWater(x,z)){seen=true;dry=0;}else if(seen&&++dry>=5)break;}   // 강 건너 150m까지
  var c=new THREE.CatmullRomCurve3(L.map(function(p){return new THREE.Vector3(p[0],0,p[1]);}),false,'centripetal'),N=Math.max(8,Math.round(c.getLength()/15)),Q=c.getSpacedPoints(N),s=0;
  var P=Q.map(function(q,i){if(i)s+=Math.hypot(q.x-Q[i-1].x,q.z-Q[i-1].z);return {x:q.x,y:Math.min(B.top,GY+0.12+Math.max(0,s-B.s0)/13),z:q.z,s:s};});
  n=P.length;for(var i=0;i<8&&i<n;i++)P[n-1-i].y=Math.min(P[n-1-i].y,GY+7+i*1.8);        // 북쪽 끝은 내려온다
  P.forEach(function(p,i){var a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1;p.tx=tx/l;p.tz=tz/l;p.nx=-tz/l;p.nz=tx/l;p.wet=isWater(p.x,p.z);});
  P.w0=-1;P.w1=-1;P.forEach(function(p,i){if(p.wet){if(P.w0<0)P.w0=i;P.w1=i;}markDeck(p.x,p.z,B.w/2+6);});return P;
}
function at(P,s){var i=1;while(i<P.length-1&&P[i].s<s)i++;var a=P[i-1],b=P[i],t=Math.max(0,Math.min(1,(s-a.s)/((b.s-a.s)||1)));
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,nx:a.nx+(b.nx-a.nx)*t,nz:a.nz+(b.nz-a.nz)*t,tx:b.tx,tz:b.tz};}
function lift(P,dy,off){return P.map(function(p){return {x:p.x+(off?p.nx*off:0),y:p.y+dy,z:p.z+(off?p.nz*off:0)};});}
function piers(P,gap,w,th){var acc=gap*0.6;for(var i=1;i<P.length;i++){acc+=P[i].s-P[i-1].s;var b=P[i];if(acc>=gap&&b.y>7){acc=0;var m=new THREE.Mesh(pierGeo,pierMat);m.scale.set(th,b.y-2.4,w*0.72);m.position.set(b.x,(b.y-2.4)/2,b.z);m.rotation.y=Math.atan2(-b.tz,b.tx);m.castShadow=true;scene.add(m);}}}
function bridgeLabel(B,P,dy){var q=P[Math.round((P.w0+P.w1)/2)]||P[P.length>>1];landmarks.push({n:B.name,x:q.x,y:q.y+dy,z:q.z});}
// 한남대교: 넓고 낮은 거더교
(function(){var B=BASE.bridges.hannam,P=bridgePts(B);deck(P,B.w,0x9a9ea3,2.6);deck(lift(P,0.15),B.w*0.05,0xe8e6da,0.1);
  [-1,1].forEach(function(sd){deck(lift(P,0.5,sd*(B.w/2-0.4)),0.8,0xd9dcdc,0.9);});piers(P,B.pier,B.w,3.4);bridgeLabel(B,P,14);})();
// 동호대교: 가운데로 지하철 3호선이 지나고, 강 가운데 다섯 경간에 주황색 트러스가 선다
(function(){var B=BASE.bridges.dongho,P=bridgePts(B),w=B.w,OR=0xe0652a;
  deck(P,w,0x9aa1a8,2.6);
  [-1,1].forEach(function(sd){deck(lift(P,0.5,sd*(w/2-0.4)),0.8,0xdfe6ea,0.9);});
  var sP=P[P.w0].s-330,Pr=P.filter(function(p){return p.s>=sP;});      // 선로: 다리 남단을 내려와 터널로 들어간다(압구정역은 지하)
  (function(){var q=at(P,sP),r=Math.atan2(-q.tz,q.tx);box(q.x,q.z,16,11.5,4.6,0x4a4f55,r,q.y+0.3);box(q.x,q.z,17,12.5,0.6,0x9aa1a8,r,q.y+4.9);})();   // 터널 입구
  deck(lift(Pr,0.4),9.6,0xe0702e,0.5);
  [-2.3,2.3].forEach(function(o){deck(lift(Pr,0.6,o),1.5,0x8d9093,0.1);});
  [-4.9,4.9].forEach(function(o){deck(lift(Pr,1.5,o),0.35,0xd65f28,1.0);});
  piers(P,B.pier,w,3.2);
  var sA=P[P.w0].s,sB=P[P.w1].s,t0=sA+(sB-sA)*0.40,t1=sA+(sB-sA)*0.76,NS=5,Ls=(t1-t0)/NS,NP=8,hw=5.6,k,j;
  function nd(s,side,h){var q=at(P,s);return [q.x+q.nx*side*hw,q.y+0.4+h,q.z+q.nz*side*hw];}
  function ht(j){return 6+7*Math.sin(Math.PI*j/NP);}
  for(k=0;k<NS;k++)for(j=0;j<NP;j++){(function(sa,sb,ha,hb,last){
    [-1,1].forEach(function(sd){var a0=nd(sa,sd,0),a1=nd(sa,sd,ha),b0=nd(sb,sd,0),b1=nd(sb,sd,hb);
      beam(a1,b1,1.0,OR);beam(a0,b0,0.8,OR);beam(a0,a1,0.6,OR);if(last)beam(b0,b1,0.6,OR);
      if(j<NP/2)beam(a1,b0,0.5,OR);else beam(a0,b1,0.5,OR);});
    beam(nd(sa,-1,ha),nd(sa,1,ha),0.5,OR);if(last)beam(nd(sb,-1,hb),nd(sb,1,hb),0.5,OR);
  })(t0+Ls*(k+j/NP),t0+Ls*(k+(j+1)/NP),ht(j),ht(j+1),j===NP-1);}
  // 전동차 한 편성 (은색 차체에 주황 띠)
  for(k=0;k<6;k++){var q=at(P,t0-70-k*20.6),r=Math.atan2(-q.tz,q.tx);box(q.x,q.z,19.6,3.0,3.5,0xdfe3e6,r,q.y+0.9);box(q.x,q.z,19.7,3.06,0.5,0xe0702e,r,q.y+2.0);}
  bridgeLabel(B,P,22);})();
// 성수대교: 상판 아래로 붉은 트러스(교각에서 깊고 경간 가운데서 얕다)
(function(){var B=BASE.bridges.seongsu,P=bridgePts(B),w=B.w,RD=0xc8432f;
  deck(P,w,0xa3a8ad,2.2);deck(lift(P,0.15),w*0.06,0xe8e6da,0.1);
  [-1,1].forEach(function(sd){deck(lift(P,0.5,sd*(w/2-0.4)),0.8,0xd9dcdc,0.9);});
  var sA=P[P.w0].s-30,sB=P[P.w1].s+30,NSP=Math.max(1,Math.round((sB-sA)/120)),SP=(sB-sA)/NSP,NP=10,hw=w*0.36,k,j;
  function dep(t,y){return Math.min(3.6+7.4*Math.pow(2*t-1,2),Math.max(1.5,y-GY-2.4-2.5));}
  function nd(s,side,d){var q=at(P,s);return [q.x+q.nx*side*hw,q.y-2.3-d,q.z+q.nz*side*hw];}
  for(k=0;k<NSP;k++)for(j=0;j<NP;j++){(function(sa,sb,ta,tb){var da=dep(ta,at(P,sa).y),db=dep(tb,at(P,sb).y);
    [-1,1].forEach(function(sd){var a0=nd(sa,sd,0),a1=nd(sa,sd,da),b0=nd(sb,sd,0),b1=nd(sb,sd,db);
      beam(a1,b1,1.1,RD);beam(a0,b0,0.9,RD);beam(a0,a1,0.6,RD);if(j<NP/2)beam(a0,b1,0.55,RD);else beam(a1,b0,0.55,RD);});
    beam(nd(sa,-1,da),nd(sa,1,da),0.5,RD);
  })(sA+SP*(k+j/NP),sA+SP*(k+(j+1)/NP),j/NP,(j+1)/NP);}
  for(k=1;k<NSP;k++){var q=at(P,sA+SP*k),top=q.y-2.3-dep(0,q.y);if(top>2.5)box(q.x,q.z,5,w*0.84,top,0xb9b4a8,Math.atan2(-q.tz,q.tx),0);}
  bridgeLabel(B,P,14);})();
// 인터체인지 램프: 조절점(x, z, 높이)을 부드럽게 이어 고가로 세운다
(BASE.ramps||[]).forEach(function(R){
  var c=new THREE.CatmullRomCurve3(R.p.map(function(q){return new THREE.Vector3(q[0],q[2],q[1]);}),false,'centripetal'),N=Math.max(6,Math.round(c.getLength()/6)),Q=c.getSpacedPoints(N);
  var P=Q.map(function(q){return {x:q.x,y:q.y+GY+0.2,z:q.z};});
  deck(P,R.w,0x9da2a7,1.3);P.forEach(function(p){markDeck(p.x,p.z,R.w/2+5);});
  P.forEach(function(p,i){var a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;p.nx=-(b.z-a.z)/l;p.nz=(b.x-a.x)/l;});
  [-1,1].forEach(function(sd){deck(lift(P,0.45,sd*(R.w/2-0.3)),0.6,0xd9dcdc,0.8);});
  var acc=12;for(var i=1;i<P.length-1;i++){var a=P[i-1],b=P[i];acc+=Math.hypot(b.x-a.x,b.z-a.z);if(acc>=24&&b.y>GY+4.5){acc=0;box(b.x,b.z,1.6,R.w*0.45,b.y-1.3,0xb5b1a6,Math.atan2(-(b.z-a.z),b.x-a.x),0);}}
});
// 먼 다리(반포·동작·영동·청담·잠실): 넓은 지도에서 딴 자리에 단순한 거더교로
(BASE.farb||[]).forEach(function(B){var c=new THREE.CatmullRomCurve3(B.p.map(function(p){return new THREE.Vector3(p[0],0,p[1]);}),false,'centripetal'),L=c.getLength(),N=Math.max(8,Math.round(L/20)),Q=c.getSpacedPoints(N);
  var P=Q.map(function(q,i){var s=L*i/N;return {x:q.x,y:Math.min(B.top,1.3+Math.min(s,L-s)/11),z:q.z,s:s};});
  P.forEach(function(p,i){var a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;p.tx=(b.x-a.x)/l;p.tz=(b.z-a.z)/l;});
  deck(P,B.w,0x9a9ea3,2.4);piers(P,70,B.w,3);var m=P[N>>1];landmarks.push({n:B.name,x:m.x,y:m.y+14,z:m.z});});
(function(){if(!beamList.length)return;var im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),beamList.length),o=new THREE.Object3D(),c=new THREE.Color(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3();
  beamList.forEach(function(b,i){d.set(b[3]-b[0],b[4]-b[1],b[5]-b[2]);var l=d.length();o.position.set((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);o.quaternion.setFromUnitVectors(up,d.normalize());o.scale.set(b[6],l,b[6]);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setHex(b[7]));});
  im.castShadow=true;scene.add(im);})();
(function(){var im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),postList.length),o=new THREE.Object3D(),c=new THREE.Color();
  postList.forEach(function(p,i){o.position.set(p[0],p[1]+p[3]/2,p[2]);o.scale.set(1.1,p[3],1.1);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setHex(p[4]));});scene.add(im);})();

/* 단지 대지와 주변 시설 */
var SC=0.655*K2;   // 배치도 사진 1픽셀 ≈ 0.61m (실제 단지 땅 크기에 맞춘 값)
function P(px,py){return {x:(px-800)*SC,z:(py-700)*SC};}
var SITE=BASE.site.map(function(p){return {x:p[0],z:p[1]};}),NW=BASE.nw;   // 지도에서 딴 실제 단지 땅. 0~NW번 꼭짓점이 한강 쪽(북서) 변
(function(){var sh=new THREE.Shape();SITE.forEach(function(p,i){if(i)sh.lineTo(p.x,-p.z);else sh.moveTo(p.x,-p.z);});
  var g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);var m=new THREE.Mesh(g,lam(0x6a9651));m.position.y=0.5;m.receiveShadow=true;scene.add(m);})();
function inSite(x,z){var c=false;for(var i=0,j=SITE.length-1;i<SITE.length;j=i++){var a=SITE[i],b=SITE[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;}
box(109*K2,200*K2,146*K2,164*K2,0.5,0x6a9651,0,0.02);             // 남동쪽 공원 (정비계획)
[[560,1095],[660,1090],[790,1095]].forEach(function(p){var q=P(p[0],p[1]);box(q.x,q.z,62,16,8,0xe6c9a8);});   // 근린생활시설

/* 재건축 후 동: 배치도 윤곽을 그대로 세움 */
var winTex=(function(){var c=document.createElement('canvas');c.width=c.height=32;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,32,32);x.fillStyle='#8fa9bd';x.fillRect(3,7,26,18);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/4.2,1/FH);t.offset.set(0,(PIL-1)/FH);return t;})();
var winU=winTex.clone();winU.offset.set(0,-1/FH);winU.needsUpdate=true;   // 필로티 위에서 시작하는 벽용
function extrude(pts,h,mats,y0){y0=y0||0;var sh=new THREE.Shape();pts.forEach(function(p,i){if(i)sh.lineTo(p[0],-p[1]);else sh.moveTo(p[0],-p[1]);});
  var g=new THREE.ExtrudeGeometry(sh,{depth:h-y0,bevelEnabled:false});g.rotateX(-Math.PI/2);var m=new THREE.Mesh(g,mats);m.position.y=y0;m.castShadow=true;scene.add(m);return m;}
var slabMat=lam(0xe4e1d8), wingMeshes=[], white=new THREE.Color(0xffffff), lineMat=new THREE.LineBasicMaterial({color:0x2b2f33});
function outline(pts,h){var g=new THREE.BufferGeometry().setFromPoints(pts.map(function(p){return new THREE.Vector3(p[0],h+0.25,p[1]);}));scene.add(new THREE.LineLoop(g,lineMat));}
units.forEach(function(U){var B0=U.t.base;
  var col=new THREE.Color(colOf(U));
  var side=new THREE.MeshLambertMaterial({color:col.clone().lerp(white,0.25),map:winU}), cap=new THREE.MeshBasicMaterial({color:col});
  outline(U.pts,U.h);landmarks.push({n:uTag(U),x:U.lb[0],y:U.h+1,z:U.lb[1],ho:U});
  var m=extrude(U.pts,U.h,[cap,side],B0);m.userData.u=U;U.mesh=m;U.side=side;wingMeshes.push(m);
  extrude(U.pts,B0,[slabMat,slabMat],B0-0.7);          // 필로티 천장 슬래브
});
// 필로티 기둥: 세대 모서리와 긴 변 가운데
(function(){var C=[];
  towers.forEach(function(T){if(T.pod)return;var c0=T.core[0],c1=T.core[1],ang=Math.atan2(-(c1[1]-c0[1]),c1[0]-c0[0]);
    T.units.forEach(function(U){var p=U.pts,n=p.length,A=0,i;for(i=0;i<n;i++){var q=p[(i+n-1)%n];A+=q[0]*p[i][1]-p[i][0]*q[1];}
      var sg=A>0?1:-1;function inw(a,b){var ex=p[b][0]-p[a][0],ez=p[b][1]-p[a][1],l=Math.hypot(ex,ez);return [-ez/l*sg,ex/l*sg,l];}
      for(i=0;i<n;i++){var pr=(i+n-1)%n,nx=(i+1)%n,n1=inw(pr,i),n2=inw(i,nx),x=p[i][0]+(n1[0]+n2[0])*1.0,z=p[i][1]+(n1[1]+n2[1])*1.0;
        if(!inCores(T,x,z))C.push([x,z,ang,T.g,T.base]);
        if(n2[2]>13*K2){x=(p[i][0]+p[nx][0])/2+n2[0];z=(p[i][1]+p[nx][1])/2+n2[1];if(!inCores(T,x,z))C.push([x,z,ang,T.g,T.base]);}}});});
  var im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),lam(0xe9e5db),C.length),o=new THREE.Object3D();
  C.forEach(function(c,i){var hh=c[4]-0.7-c[3];o.position.set(c[0],c[3]+hh/2,c[1]);o.rotation.y=c[2];o.scale.set(1.5,hh,1.5);o.updateMatrix();im.setMatrixAt(i,o.matrix);});
  im.castShadow=true;scene.add(im);})();
var coreSide=new THREE.MeshLambertMaterial({color:0xe6eaee,map:winTex}), coreCap=new THREE.MeshBasicMaterial({color:0xf4f4f1});
var linkCap=new THREE.MeshBasicMaterial({color:0xdedfda}), linkSide=new THREE.MeshLambertMaterial({color:0xe6eaee,map:winU});
// 코어 벽의 창 줄은 그 동의 세대층에 맞춘다 (필로티 높이가 동마다 다를 수 있다)
var coreSides={};function coreSideOf(b){var k=b.toFixed(2);if(!coreSides[k]){var t=winTex.clone();t.offset.set(0,(b-1)/FH);t.needsUpdate=true;coreSides[k]=new THREE.MeshLambertMaterial({color:0xe6eaee,map:t});}return coreSides[k];}
var podCap=lam(0xd8d2c6),podSide=new THREE.MeshLambertMaterial({color:0xc9c2b4,map:(function(){var c=document.createElement('canvas');c.width=c.height=32;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,32,32);x.fillStyle='#7f98ab';x.fillRect(2,4,28,22);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/6,1/5.15);return t;})()});
towers.forEach(function(T){var cs=T.zone===2?coreSide:coreSideOf(T.base);
  T.cores.forEach(function(c){extrude(c,T.h,[coreCap,cs]);outline(c,T.h);});
  T.links.forEach(function(L){extrude(L.pts,L.h-0.3,[linkCap,linkSide],T.base-0.7);});
  if(T.pod){var pm=extrude(T.pod,T.base-0.7,[podCap,podSide]);pm.receiveShadow=true;}
  landmarks.push({n:T.id+'동',x:T.x,y:T.h+6,z:T.z,tw:T});});

/* 주변 구역의 현재 건물: 지도에서 딴 윤곽을 세운다 (층고 2.8m) */
// 백화점·전시장 외벽 그림: 실제 건물의 색과 짜임을 단순하게 옮긴 것 (간판 글자·로고·광고 그림은 넣지 않는다)
function facade(kind){var c=document.createElement('canvas');c.width=kind==='hy_front'?1024:256;c.height=256;var x=c.getContext('2d'),W=c.width,i,j;
  function F(col,a,b,w,h){x.fillStyle=col;x.fillRect(a,b,w,h);}
  if(kind==='hy_front'){F('#b9b1a4',0,0,W,256);
    F('#a39b8f',0,0,W,34);for(i=0;i<W;i+=40)F('#8f887d',i+8,6,14,24);
    F('#cbc4b8',0,34,W,6);F('#c4bdb0',0,74,W,22);F('#d3ccc0',0,96,W,4);
    F('#5f8c8a',70,104,54,112);F('#5f8c8a',770,100,150,116);
    for(i=0;i<5;i++)F('#b9b1a4',70+i*11,104,1.5,112);for(i=0;i<9;i++)F('#b9b1a4',770+i*17,100,2,116);
    F('#6f9694',230,104,520,14);
    [180,236,700,756].forEach(function(cx){F('#d6cfc3',cx,96,22,130);F('#c2bbae',cx+17,96,5,130);});
    F('#e08a4f',452,118,84,86);F('#58b0b3',300,132,30,84);F('#e6a0a6',636,118,34,96);
    x.fillStyle='#d9d2c6';x.beginPath();x.moveTo(380,216);x.lineTo(488,198);x.lineTo(596,216);x.closePath();x.fill();
    F('#cfc8bc',380,216,216,7);F('#4a555b',388,223,200,33);for(i=0;i<10;i++)F('#aab1b3',388+i*20,223,2,33);
    F('#a59d91',0,226,380,30);F('#a59d91',596,226,W-596,30);F('#dfe3e3',800,232,60,22);F('#dfe3e3',880,232,60,22);}
  else if(kind==='hyundai'){F('#b9b1a4',0,0,256,256);F('#a39b8f',0,0,256,34);F('#cbc4b8',0,34,256,6);F('#c4bdb0',0,74,256,22);
    for(i=0;i<256;i+=64)F('#d0c9bd',i+6,96,12,130);for(j=0;j<4;j++)F('#aaa296',0,104+j*30,256,1.5);
    F('#5f8c8a',92,104,56,112);for(i=0;i<5;i++)F('#b9b1a4',92+i*11,104,1.5,112);F('#a59d91',0,226,256,30);}
  else if(kind==='gal_w'){F('#aeb3b0',0,0,256,256);for(j=0;j<14;j++)for(i=-1;i<15;i++){var cx=9+i*18.3+(j%2?9.15:0),cy=228-j*16.4;
      x.fillStyle='#f2f4f2';x.beginPath();x.arc(cx,cy,9.6,0,6.3);x.fill();x.strokeStyle='rgba(120,130,128,.55)';x.lineWidth=1;x.beginPath();x.arc(cx,cy,9.6,0.2,2.95);x.stroke();}
    F('#3f4a50',0,236,256,20);for(i=0;i<256;i+=32)F('#cfd4d4',i,236,2,20);}
  else if(kind==='gal_e'){F('#cdc6b9',0,0,256,256);for(j=0;j<256;j+=16)F('#bfb8ab',0,j,256,1.2);F('#ddd6ca',0,0,256,9);F('#b3ac9f',0,9,256,3);F('#b9b2a5',0,150,256,5);
    for(j=0;j<2;j++)for(i=0;i<4;i++){var wx=20+i*64,wy=30+j*62;F('#e3ddd2',wx-3,wy-3,30,48);F('#3e454a',wx,wy,24,42);F('#d8d2c7',wx+11,wy,2,42);F('#d8d2c7',wx,wy+13,24,1.5);F('#d8d2c7',wx,wy+27,24,1.5);}
    for(i=0;i<4;i++){var ax=10+i*64;x.fillStyle='#2f3337';x.beginPath();x.moveTo(ax,256);x.lineTo(ax,196);x.arc(ax+22,196,22,Math.PI,0);x.lineTo(ax+44,256);x.closePath();x.fill();}}
  else{F('#2a2d30',0,0,256,256);x.fillStyle='#777c80';for(j=0;j<26;j++)for(i=0;i<32;i++)x.fillRect(i*8+(j%2?4:0),4+j*7.6,5.2,2.2);
    F('#e6e8e8',0,200,256,10);F('#3a4248',0,210,256,46);for(i=0;i<256;i+=42.7)F('#7f878c',i,210,2,46);}
  var t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;return t;}
function deptStore(D){var p=D.p,n=p.length,h=D.h+GY,i,k,cx=0,cz=0,TW={gal_w:15.5,gal_e:22,kia:20,hyundai:26}[D.id]||18,FR=(D.front===undefined?-1:D.front);
  p.forEach(function(q){cx+=q[0]/n;cz+=q[1]/n;});
  var ax=p[1][0]-p[0][0],az=p[1][1]-p[0][1],al=Math.hypot(ax,az),t0=1e9,t1=-1e9;ax/=al;az/=al;p.forEach(function(q){var t=q[0]*ax+q[1]*az;t0=Math.min(t0,t);t1=Math.max(t1,t);});
  function wall(edges,tex,full){var pos=[],uv=[],col=[],acc=0;edges.forEach(function(e){var a=p[e],q=p[(e+1)%n],l=Math.hypot(q[0]-a[0],q[1]-a[1]),u0=full?0:acc/TW,u1=full?1:(acc+l)/TW;acc+=l;
      pos.push(a[0],0,a[1],q[0],0,q[1],q[0],h,q[1],a[0],0,a[1],q[0],h,q[1],a[0],h,a[1]);uv.push(u0,0,u1,0,u1,1,u0,0,u1,1,u0,1);
      [a,q,q,a,q,a].forEach(function(v){var t=((v[0]*ax+v[1]*az)-t0)/(t1-t0);if(D.id==='gal_w')col.push(0.76+0.24*t,0.94-0.18*t,0.83-0.15*t);else col.push(1,1,1);});});
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
    var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex,vertexColors:true,side:THREE.DoubleSide}));m.castShadow=true;scene.add(m);}
  var rest=[];for(i=0;i<n;i++)if(i!==FR)rest.push(i);
  wall(rest,facade(D.id));if(FR>=0)wall([FR],facade('hy_front'),true);
  function ring(sc){return p.map(function(q){return [cx+(q[0]-cx)*sc,cz+(q[1]-cz)*sc];});}
  function cap(sc,y,color){var rp=[],Q=ring(sc);THREE.ShapeUtils.triangulateShape(Q.map(function(q){return new THREE.Vector2(q[0],q[1]);}),[]).forEach(function(t){for(k=0;k<3;k++){var q=Q[t[k]];rp.push(q[0],y,q[1]);}});
    var g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));g2.computeVertexNormals();var m2=new THREE.Mesh(g2,new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}));m2.receiveShadow=true;scene.add(m2);}
  function block(sc,y0,y1,color){var Q=ring(sc),pos=[];for(i=0;i<n;i++){var a=Q[i],q=Q[(i+1)%n];pos.push(a[0],y0,a[1],q[0],y0,q[1],q[0],y1,q[1],a[0],y0,a[1],q[0],y1,q[1],a[0],y1,a[1]);}
    var g3=new THREE.BufferGeometry();g3.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g3.computeVertexNormals();var m3=new THREE.Mesh(g3,new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}));m3.castShadow=true;scene.add(m3);cap(sc,y1,color);}
  if(D.id==='hyundai'){cap(1,h,0xbcb5a8);block(0.8,h,h+6,0x9a9388);cap(0.5,h+6.2,0x6f9c58);}
  else if(D.id==='gal_w'){cap(1,h,0xcfd6d8);block(0.35,h,h+3,0xbfc4c6);}
  else if(D.id==='gal_e'){cap(1,h,0xcfc9bd);block(0.3,h,h+5,0xd9d3c8);}
  else{cap(1,h,0x33373b);block(0.45,h,h+2.5,0x55595d);}
  keepB(p,h);landmarks.push({n:D.name,x:cx,y:h+12,z:cz});}
var OLDB=[];
var oldTex=(function(){var c=document.createElement('canvas');c.width=c.height=32;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,32,32);x.fillStyle='#97a9b6';x.fillRect(4,9,24,14);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;})();
function prisms(list){
  var pos=[],uv=[],col=[],C=new THREE.Color();
  list.forEach(function(b){var p=b.p,n=p.length,h=b.h,acc=0,i,k;C.setHex(b.c);
    for(i=0;i<n;i++){var a=p[i],q=p[(i+1)%n],l=Math.hypot(q[0]-a[0],q[1]-a[1]),u0=acc/3.4,u1=(acc+l)/3.4,v1=h/2.8;acc+=l;
      pos.push(a[0],0,a[1],q[0],0,q[1],q[0],h,q[1],a[0],0,a[1],q[0],h,q[1],a[0],h,a[1]);uv.push(u0,0,u1,0,u1,v1,u0,0,u1,v1,u0,v1);
      for(k=0;k<6;k++)col.push(C.r,C.g,C.b);}
    THREE.ShapeUtils.triangulateShape(p.map(function(q){return new THREE.Vector2(q[0],q[1]);}),[]).forEach(function(t){
      for(k=0;k<3;k++){var q=p[t[k]];pos.push(q[0],h,q[1]);uv.push(0.03,0.03);col.push(Math.min(1,C.r*1.05),Math.min(1,C.g*1.05),Math.min(1,C.b*1.05));}});});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:oldTex,vertexColors:true,side:THREE.DoubleSide}));m.castShadow=true;scene.add(m);return m;}
function keepB(p,h){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;p.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);});OLDB.push({p:p,h:h,x0:x0,x1:x1,z0:z0,z1:z1});addOcc(p,h);}
function goneB(p,h){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;p.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);});OLDB.push({p:p,h:h,x0:x0,x1:x1,z0:z0,z1:z1,gone:1});}   // 재건축으로 사라지는 건물
(function(){
  var DC={1:0xeef0f2,3:0xe6e0d2,4:0xe9e3d6,5:0xe2dccd,6:0xe8e1d2},A=[],B=[];
  BASE.apt.forEach(function(a){var p=pairs(a.p,0),h=a.fl*2.8+3;if(Z3&&a.d===3){goneB(p,h+GY);return;}A.push({p:p,h:h+GY,c:DC[a.d]||0xe6e0d2});keepB(p,h+GY);});
  var PAL=[0xe8e4da,0xd8d2c4,0xcfc7b8,0xbfb8aa,0xc9a58a,0xb6c2c9,0xa8b0b5,0xe3ddd0,0xd6dde2,0xb98f7c];
  BASE.city.forEach(function(a,i){var p=pairs(a.p,0),t=a.k,h=a.h+GY,c=t==='d'?0xd9d2c4:t==='s'?0xd8cdbb:t==='m'?0xe6c9a8:PAL[(i*7+3)%PAL.length];if(Z3&&(t==='s'||t==='m')){var cc=centroid(p);if(inZ3(cc[0],cc[1])){goneB(p,h);return;}}B.push({p:p,h:h,c:c});if(t==='d'||t==='s'||t==='m')keepB(p,h);});   // d 백화점, s 학교, m 단지 안 상가
  prisms(A);prisms(B);
  (BASE.depts||[]).forEach(deptStore);
  (function(){var X=616.5,Z=-226.5,A=14.2*Math.PI/180,Y=GY+4.5;
    var c=document.createElement('canvas');c.width=1024;c.height=256;var g=c.getContext('2d');g.fillStyle='#5a3a24';g.fillRect(0,0,1024,256);
    g.fillStyle='#ffffff';g.font='bold 104px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('연세부동산중개법인',512,105);g.font='600 56px sans-serif';g.fillText('02-542-3400',512,205);
    var t=new THREE.CanvasTexture(c);t.anisotropy=4;var sm=new THREE.MeshBasicMaterial({map:t});
    var sg=new THREE.Group();sg.position.set(X,Y+2.2,Z);sg.rotation.y=-A;scene.add(sg);var pa=new THREE.Mesh(new THREE.PlaneGeometry(16,4),sm),pb=pa.clone();pa.position.z=0.08;pb.rotation.y=Math.PI;pb.position.z=-0.08;sg.add(pa);sg.add(pb);
    landmarks.push({n:'연세부동산중개법인',x:X,y:Y+0.6,z:Z,yh:1});})();
  BASE.dist.forEach(function(d){var z3=!!Z3&&d.id===3;landmarks.push({n:d.id+'구역',x:d.c[0],y:z3?265:66,z:d.c[1],ds:1,z2:z3?1:0});});   // 3구역도 동이 서면 멀리서 볼 때만
  landmarks.push({n:'2구역',x:0,y:150,z:-20,ds:1,z2:1});   // 멀리서 볼 때만 동 이름표 대신 보인다
})();
/* 3구역 재건축 땅: 지도 바닥 그림(현재 모습) 위에 새 단지 땅, 북측 단(+6.7m), 덮개공원, 새 길과 배치도의 초등학교·공원·공공청사 터를 덮어 그린다 */
(function(){if(!Z3)return;var R=GY+Z3.RIM;
  function flat3(pts,y,color,ord){var sh=new THREE.Shape();pts.forEach(function(p,i){if(i)sh.lineTo(p[0],-p[1]);else sh.moveTo(p[0],-p[1]);});
    var g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);var m=new THREE.Mesh(g,flatMat(color,ord));m.position.y=y;m.receiveShadow=true;scene.add(m);return m;}
  function strip3(pts,w,y,color,ord){var v=[],idx=[],n=pts.length;
    for(var i=0;i<n;i++){var a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1,nx=-tz/l*w/2,nz=tx/l*w/2;
      v.push(pts[i][0]+nx,y,pts[i][1]+nz,pts[i][0]-nx,y,pts[i][1]-nz);if(i){var k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1);}}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    var m=new THREE.Mesh(g,flatMat(color,ord));m.receiveShadow=true;scene.add(m);}
  flat3(Z3P,GY+0.12,0x86a970,2);
  Z3.lots.forEach(function(l){flat3(l.p,GY+0.18,l.k==='park'?0x6f9e5c:l.k==='school'?0xc6c2b0:0xbdb9a8,3);var c=centroid(l.p);landmarks.push({n:l.n,x:c[0],y:GY+8,z:c[1],sm3:1});});
  strip3(Z3.walk,22,GY+0.24,0xd9d3c2,4);
  Z3.roads.forEach(function(r){strip3(r.p,r.w,GY+0.3,0x7f858b,5);});
  var pg=new THREE.CircleGeometry(1,40);pg.rotateX(-Math.PI/2);[[39,27,0xd9d3c2,GY+0.34],[34,22,0x588ca5,GY+0.4]].forEach(function(q){var m=new THREE.Mesh(pg,flatMat(q[2],6));m.scale.set(q[0],1,q[1]);m.rotation.y=0.5;m.position.set(Z3.pond[0],q[3],Z3.pond[1]);m.receiveShadow=true;scene.add(m);});
  var rs=lam(0xa9b99a),m=extrude(Z3.rim,R,[lam(0x86a970),rs],GY);m.castShadow=false;m.receiveShadow=true;addOcc(Z3.rim,R,0);
  m=extrude(Z3.deck,R,[lam(0x7fae62),rs],R-1.6);m.receiveShadow=true;addOcc(Z3.deck,R,R-1.6);
  var dc=centroid(Z3.deck);landmarks.push({n:'덮개공원',x:dc[0],y:R+5,z:dc[1],sm3:1});
})();

/* 산(반구형)과 높이 */
var hills=[[-1490,-3907,1350,262],[-800,-3500,950,175],[-2200,-4150,1050,190],[-2900,-3700,800,120],[-177,-2422,640,150],[-760,-2250,520,95],[1526,-1750,330,92],[900,-2200,520,110],[2100,-2700,700,120]].map(function(h){var q=FAR(h[0],h[1]);return [q[0],q[1],h[2],h[3]];});
hills[0][0]=BASE.lm.namsan[0];hills[0][1]=BASE.lm.namsan[1];
function heightAt(x,z){var m=0;for(var i=0;i<hills.length;i++){var h=hills[i],d=Math.hypot(x-h[0],z-h[1])/h[2];if(d<1){var y=h[3]*Math.sqrt(1-d*d);if(y>m)m=y;}}return m;}
var domeGeo=new THREE.SphereGeometry(1,28,10,0,Math.PI*2,0,Math.PI/2);
hills.forEach(function(h){var m=new THREE.Mesh(domeGeo,lam(0x5f8a55));m.scale.set(h[2],h[3],h[2]);m.position.set(h[0],0,h[1]);scene.add(m);});
function hill(x,z,r,h,color){var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,14,1),lam(color));m.position.set(x,h/2,z);m.rotation.y=rnd()*3;scene.add(m);}
[[3735,-14530,3600,836,'북한산'],[8840,-16700,3000,740,'도봉산'],[-1950,-8370,1300,338,'인왕산'],[-280,-8430,1400,342,'북악산'],[7490,1060,1400,296,'아차산'],[-9170,5390,3000,632,'관악산'],[-4790,11550,3200,618,'청계산'],[1270,7590,1500,293,'대모산'],[9290,11700,2600,480,'남한산']].map(function(m){var q=FAR(m[0],m[1]);return [q[0],q[1],m[2],m[3],m[4]];}).forEach(function(m){
  hill(m[0],m[1],m[2],m[3],0x6c8a72);hill(m[0]+m[2]*0.5,m[1]+m[2]*0.2,m[2]*0.8,m[3]*0.7,0x6c8a72);hill(m[0]-m[2]*0.5,m[1]-m[2]*0.15,m[2]*0.85,m[3]*0.75,0x6c8a72);
  landmarks.push({n:m[4],x:m[0],y:m[3]+40,z:m[1]});});

/* 도시 건물 */
(function(){
  var N=24000,im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),N),o=new THREE.Object3D(),c=new THREE.Color(),n=0;
  var PAL=[0xe8e4da,0xd8d2c4,0xcfc7b8,0xbfb8aa,0xc9a58a,0xb6c2c9,0xa8b0b5,0xe3ddd0,0xd6dde2,0xb98f7c];
  function excl(x,z){if(onDeck(x,z))return true;var c=LU(x,z);if(c>=0){if(c!==7)return true;}else if(LU2(x,z)>0)return true;return x>-480&&x<340&&z>-640&&z<300;}   // 지도에서 딴 땅(강·공원·도로·단지·지도 있는 시가지)에는 짓지 않는다
  function put(x,z,w,d,h,rot,y0,col){o.position.set(x,y0+h/2,z);o.scale.set(w,h,d);o.rotation.y=rot;o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,c.setHex(col));n++;}
  // 강남 쪽 가까운 시가지: 격자형 저층 밀집 (신사·압구정·청담)
  for(var gx=-2400;gx<=3600;gx+=27)for(var gz=-400;gz<=3300;gz+=25){
    if(n>=16000)break;
    var bx=Math.floor((gx+2400)/27),bz=Math.floor((gz+400)/25);if(bx%5===4||bz%6===5)continue;       // 도로
    if(rnd()<0.2)continue;var x=gx+(rnd()-.5)*4,z=gz+(rnd()-.5)*4;
    if(excl(x,z))continue;var ri=riverInfo(x,z);if(ri.side<0||(landClass(x,z)<0&&ri.d<HW+185))continue;
    var t=rnd(),h=t<0.8?9+rnd()*14:t<0.97?22+rnd()*22:45+rnd()*45;
    put(x,z,17+rnd()*7,15+rnd()*7,h,0.03,0,PAL[Math.floor(rnd()*PAL.length)]);}
  // 그 밖의 시가지
  for(var k=0;k<40000&&n<N;k++){
    var r=9500*Math.sqrt(rnd()),a=rnd()*6.283,x=r*Math.cos(a),z=r*Math.sin(a);
    if(excl(x,z))continue;var ri=riverInfo(x,z);if(landClass(x,z)<0&&ri.d<HW+185)continue;
    var south=ri.side>0;if(south&&x>-2420&&x<3620&&z>-420&&z<3320)continue;
    var y0=0,hh=heightAt(x,z);
    if(hh>0){var top=0;for(var i=0;i<hills.length;i++){var H=hills[i];if(Math.hypot(x-H[0],z-H[1])<H[2]*(H[3]>140?0.72:0.45))top=1;}if(top)continue;y0=hh-3;}
    var t=rnd(),ht=south?(t<0.88?12+rnd()*38:60+rnd()*70):(hh>0?(t<0.6?14+rnd()*20:38+rnd()*25):(t<0.9?8+rnd()*28:40+rnd()*55));
    var g=0.8+rnd()*0.16;put(x,z,26+rnd()*46,20+rnd()*36,ht,rnd()*0.6+0.2,y0,c.setRGB(g,g*0.99,g*0.96).getHex());}
  im.count=n;im.castShadow=true;scene.add(im);
})();
for(var i=0;i<46;i++){var tt=rnd(),q=FAR(-1380+3170*tt+(rnd()-.5)*120,3120+(rnd()-.5)*260);box(q[0],q[1],34+rnd()*20,34+rnd()*20,70+rnd()*130,0xc9d3dc,0.5);}   // 테헤란로
for(var i=0;i<60;i++){var q=FAR(-3900+rnd()*1500,250+rnd()*900),x=q[0],z=q[1],c=landClass(x,z);if(c>=0?c!==7:riverInfo(x,z).d<HW+200)continue;box(x,z,22+rnd()*12,22+rnd()*12,75+rnd()*40,0xdfe3e6,rnd());}   // 잠원·반포 고층 아파트
// 남산타워
(function(){var q0=BASE.lm.namsan,x=q0[0],z=q0[1],m=lam(0xf2f2ee);   // 남산타워: 넓은 지도에서 딴 자리
  var a=new THREE.Mesh(new THREE.CylinderGeometry(5,8,130,10),m);a.position.set(x,262+65,z);scene.add(a);
  var b=new THREE.Mesh(new THREE.CylinderGeometry(13,10,20,12),m);b.position.set(x,262+140,z);scene.add(b);
  var c=new THREE.Mesh(new THREE.CylinderGeometry(1,3,90,6),lam(0xd9534a));c.position.set(x,262+195,z);scene.add(c);
  landmarks.push({n:'남산타워',x:x,y:262+245,z:z});})();
var NAMSAN={x:BASE.lm.namsan[0],y:400,z:BASE.lm.namsan[1]};
(function(){function fb(x,z,w,d,h,c,r,y0){var q=FAR(x,z);return box(q[0],q[1],w,d,h,c,r,y0);}
  function fl(n,x,y,z,o){var q=FAR(x,z),L={n:n,x:q[0],y:y,z:q[1]};if(o)L.wt=1;landmarks.push(L);}
  var q=FAR(5117,4849),m=new THREE.Mesh(new THREE.CylinderGeometry(7,36,555,8),lam(0xbfd0de));m.position.set(q[0],277,q[1]);scene.add(m);fl('롯데월드타워',5117,575,4849);
  fb(2254,-891,40,40,200,0xbccad6);fb(2330,-950,38,38,200,0xbccad6);fb(2190,-960,42,42,172,0xc6d0d8);fl('서울숲 고층',2254,215,-891);
  fb(1900,-1250,700,420,0.5,0x6f9e5c,0.6-DTH,0.3);                    // 서울숲
  fb(-7360,-3930,50,50,330,0xbccad6);fb(-7480,-3860,50,40,280,0xc3ccd4);fb(-7200,-4050,45,45,250,0xd2b98a);fl('여의도',-7360,350,-3930);
  fl('매봉산',-177,165,-2422);fl('응봉산',1526,105,-1750);fl('옥수동',-300,60,-1750);
  fl('한강',-393,4,-845,1);})();
/* ───────── 조경: 조감도를 참고한 연출 (중앙 잔디마당·분수·연못·산책로·한강공원 숲·원형 보행교) ───────── */
var LY=0.5;
function flatMat(color,ord){return new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-ord,polygonOffsetUnits:-ord*2});}
function addFlat(geo,color,ord,x,z,rot){geo.rotateX(-Math.PI/2);var m=new THREE.Mesh(geo,flatMat(color,ord));m.position.set(x||0,LY+0.07*ord,z||0);if(rot)m.rotation.y=rot;m.receiveShadow=true;scene.add(m);return m;}
var lawns=[],keepOut=[],pathPts=[];
function inEll(e,x,z,k){var dx=x-e.x,dz=z-e.z,c=Math.cos(e.rot),s=Math.sin(e.rot),lx=dx*c-dz*s,lz=dx*s+dz*c;return lx*lx/(e.rx*e.rx)+lz*lz/(e.rz*e.rz)<(k||1);}
function ellipse(x,z,rx,rz,color,ord,rot,kind){var g=new THREE.CircleGeometry(1,48);g.scale(rx,rz,1);addFlat(g,color,ord,x,z,rot||0);var e={x:x,z:z,rx:rx,rz:rz,rot:rot||0};if(kind==='lawn')lawns.push(e);else if(kind)keepOut.push(e);return e;}
function pathLine(pts,w,color,ord,yy){
  var c=new THREE.CatmullRomCurve3(pts.map(function(p){return new THREE.Vector3(p[0],0,p[1]);})),Q=c.getSpacedPoints(Math.max(8,Math.round(c.getLength()/3))),v=[],idx=[];
  for(var i=0;i<Q.length;i++){var a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1,nx=-tz/l*w/2,nz=tx/l*w/2;
    v.push(Q[i].x+nx,0,Q[i].z+nz,Q[i].x-nx,0,Q[i].z-nz);if(i){var k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1);}pathPts.push([Q[i].x,Q[i].z,w/2+2.2]);}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,flatMat(color,ord));m.position.y=yy==null?LY+0.07*ord:yy;m.receiveShadow=true;scene.add(m);}
var STONE=0xa8a394,LAWN=0x82a85c,WATER=0x588ca5;
// 동 둘레 포장
towers.forEach(function(T){var r=0;T.units.forEach(function(U){U.pts.forEach(function(p){r=Math.max(r,Math.hypot(p[0]-T.x,p[1]-T.z));});});T.r=r;});
function nearTower(x,z,m){for(var j=0;j<towers.length;j++)if(Math.hypot(x-towers[j].x,z-towers[j].z)<towers[j].r+m)return true;return false;}
// 중앙 잔디마당과 분수, 연못 (여기부터 한강공원 앞까지는 배치도 좌표라 K2를 곱해 그린다)
var _el=ellipse,_pl=pathLine;
ellipse=function(x,z,rx,rz,c,o,r,k){return _el(x*K2,z*K2,rx*K2,rz*K2,c,o,r,k);};
pathLine=function(p,w,c,o,y){return _pl(p.map(function(q){return [q[0]*K2,q[1]*K2];}),w,c,o,y);};
var GL=ellipse(-12,-85,48,70,LAWN,1,0.3,'lawn');
(function(){var pts=[];for(var a=0;a<=6.3;a+=0.35){var lx=Math.cos(a)*50,lz=Math.sin(a)*72,c=Math.cos(0.3),s=Math.sin(0.3);pts.push([-12+lx*c+lz*s,-85-lx*s+lz*c]);}pts.push(pts[0]);pathLine(pts,3.5,STONE,3);})();
ellipse(-26,-128,19,19,STONE,4,0,'out');ellipse(-26,-128,12,12,WATER,5,0);ellipse(-26,-128,3.5,3.5,STONE,6,0);
(function(){var j=new THREE.Mesh(new THREE.ConeGeometry(1.1,7,8),new THREE.MeshBasicMaterial({color:0xeaf6fb,transparent:true,opacity:0.8}));j.position.set(-26*K2,4.2,-128*K2);scene.add(j);})();
ellipse(2,-52,25,14,STONE,4,0.6,'out');ellipse(2,-52,23,12,WATER,5,0.6);
ellipse(-18,4,12,12,STONE,4,0,'out');ellipse(-18,4,8.5,8.5,0x82a85c,5,0);
// 산책로
pathLine([[-66,-162],[-48,-146],[-26,-128]],4,STONE,3);
pathLine([[-26,-128],[-8,-92],[2,-52],[-10,-18],[-18,4],[-40,28],[-48,62],[-47,118],[-47,137]],3.5,STONE,3);
pathLine([[-47,137],[-48,200],[-47,240],[-47,278]],4,STONE,3);
pathLine([[-234,24],[-196,27],[-120,20],[-60,6],[-18,4]],3.5,STONE,3);
pathLine([[-18,4],[24,-8],[62,-6],[150,-8],[205,-14],[232,-22]],3.5,STONE,3);
pathLine([[-26,-128],[14,-118],[58,-104],[150,-100],[226,-112]],3.5,STONE,3);
pathLine([[-232,137],[-160,139],[-88,137],[-20,137],[30,137]],4,STONE,3);
ellipse(-120,137,58,11,LAWN,1,0,'lawn');ellipse(-12,137,34,10,LAWN,1,0,'lawn');
pathLine([[-70,-100],[-110,-58],[-118,-40],[-196,27]],3,STONE,3);
// 남동쪽 공원
ellipse(108,202,50,58,LAWN,1,0,'lawn');ellipse(104,214,19,12,STONE,4,0.3,'out');ellipse(104,214,17,10,WATER,5,0.3);
(function(){var pts=[];for(var a=0;a<=6.3;a+=0.4)pts.push([108+Math.cos(a)*53,202+Math.sin(a)*61]);pts.push(pts[0]);pathLine(pts,3.2,STONE,3);})();
pathLine([[30,137],[60,150]],4,STONE,3);
ellipse=_el;pathLine=_pl;
// 한강공원: 강변 산책로·자전거길·잔디마당·선착장 — 지도에서 딴 실제 강가를 따라 놓는다
function rpf(f,off){var i=Math.max(0,Math.min(rp.length-2,Math.floor(f))),t=f-i,x=rp[i].x*(1-t)+rp[i+1].x*t,z=rp[i].z*(1-t)+rp[i+1].z*t,nx=rn[i].x*(1-t)+rn[i+1].x*t,nz=rn[i].z*(1-t)+rn[i+1].z*t;return [x+nx*off,z+nz*off];}
// 강 중심선에서 실제 남쪽 강가까지의 거리 (지도 범위 밖은 기존 값 HW). 다리 상판 같은 튀는 값은 가운데값으로 거른다
var BKA=(function(){var A=[],i,o;for(i=0;i<rp.length;i++){var b=HW;for(o=120;o<=900;o+=6){var c=landClass(rp[i].x+rn[i].x*o,rp[i].z+rn[i].z*o);if(c<0)continue;if(c!==1){b=o;break;}}A.push(b);}
  var B=A.slice();for(i=3;i<A.length-3;i++){var w=A.slice(i-3,i+4).sort(function(a,b){return a-b;});B[i]=w[3];}
  var C=B.slice();for(i=1;i<B.length-1;i++)C[i]=(B[i-1]+B[i]*2+B[i+1])/4;return C;})();
function bk(f){var i=Math.max(0,Math.min(rp.length-2,Math.floor(f))),t=f-i;return BKA[i]*(1-t)+BKA[i+1]*t;}
function rpb(f,d){return rpf(f,bk(f)+d);}
function nwPt(t){var L=[],tot=0,i;for(i=0;i<NW;i++){var l=Math.hypot(SITE[i+1].x-SITE[i].x,SITE[i+1].z-SITE[i].z);L.push(l);tot+=l;}
  var d=t*tot;for(i=0;i<NW;i++){if(d<=L[i]||i===NW-1){var k=d/L[i];return {x:SITE[i].x+(SITE[i+1].x-SITE[i].x)*k,z:SITE[i].z+(SITE[i+1].z-SITE[i].z)*k};}d-=L[i];}}
var PK=(function(){var A=nwPt(0.376),i0=riverInfo(A.x,A.z).i;return {A:A,i0:i0};})();
LY=GY+0.1;   // 여기서부터는 바닥 그림 위에 그린다
(function(){var i0=PK.i0,a=[],b=[];function okp(q){var c=landClass(q[0],q[1]);return c===2||c===8||c===9||c===10;}function flush(){if(a.length>3){pathLine(a,5,0xa8a394,3,GY+0.25);pathLine(b,2.6,0xa06a55,3,GY+0.25);}a=[];b=[];}for(var f=1;f<=rp.length-2;f+=0.5){var qa=rpb(f,8),qb=rpb(f,19);if(okp(qa)&&okp(qb)){a.push(qa);b.push(qb);}else flush();}flush();
  function tang(f){var i=Math.floor(f);return Math.atan2(-rt[i].z,rt[i].x);}
  [[-3,-22,56],[7.5,-20,40]].forEach(function(o){var q=rpb(i0+o[0],o[1]),r=tang(i0+o[0]);box(q[0],q[1],o[2],14,4.5,0xf3f3ef,r,0.6);box(q[0],q[1],o[2]*0.6,10,3.5,0xdfe7ec,r,5.1);});
  // 돛단배
  var hull=new THREE.BoxGeometry(5,0.9,1.6),sail=new THREE.ConeGeometry(1.9,7,3),wm=new THREE.MeshLambertMaterial({color:0xffffff});
  for(var k=0;k<9;k++){var q=rpb(i0-9+k*2.3+rnd(),-70-rnd()*200),r=rnd()*6.28;var h=new THREE.Mesh(hull,wm);h.position.set(q[0],GY+0.5,q[1]);h.rotation.y=r;scene.add(h);var sl=new THREE.Mesh(sail,wm);sl.position.set(q[0],GY+4.4,q[1]);sl.rotation.y=r;sl.scale.set(1,1,0.25);scene.add(sl);}
})();
// 단지와 한강공원을 잇는 원형 보행교
(function(){var A=PK.A,i0=PK.i0,C=(function(){var n=rn[i0],last=60;for(var t=0;t<=420;t+=3)if((LU(A.x-n.x*t,A.z-n.z*t)&15)===3)last=t;return [A.x-n.x*(last+50),A.z-n.z*(last+50)];})(),dx=C[0]-A.x,dz=C[1]-A.z,L=Math.hypot(dx,dz);dx/=L;dz/=L;var R0=22,R1=27,Y=6.2+GY,pts=[],col=0xeeeadf;
  for(var s2=-16;s2<=L-R1+1;s2+=4){var y=s2<0?0.7+(s2+16)/16*3.6:s2<26?4.3+(s2/26)*4.2:s2>L-R1-40?Y+(L-R1-s2)/40*2.3:8.5+GY*0.6;pts.push({x:A.x+dx*s2,y:y,z:A.z+dz*s2});}
  deck(pts,5,col,0.8);
  pts.forEach(function(q){pathPts.push([q.x,q.z,5.5]);});
  for(var k=4;k<pts.length-1;k+=5){var q=pts[k];if((LU(q.x,q.z)&15)===3)continue;box(q.x,q.z,1.3,1.3,q.y-0.9,0xd8d4c8);}
  var mat=new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide});
  var top=new THREE.Mesh(new THREE.RingGeometry(R0,R1,72),mat);top.rotation.x=-Math.PI/2;top.position.set(C[0],Y,C[1]);top.castShadow=true;scene.add(top);
  [R0,R1].forEach(function(r){var w=new THREE.Mesh(new THREE.CylinderGeometry(r,r,0.9,72,1,true),mat);w.position.set(C[0],Y-0.45,C[1]);scene.add(w);});
  for(var a=0;a<6.28;a+=0.785)box(C[0]+Math.cos(a)*24.5,C[1]+Math.sin(a)*24.5,1.2,1.2,Y-0.9,0xd8d4c8);
  ellipse(C[0],C[1],20,20,LAWN,2,0,'lawn');ellipse(C[0],C[1],31,31,STONE,1,0,'out');
  PK.C=C;})();
LY=0.5;
// 올림픽대로와 단지 사이 완충녹지 (조감도의 숲 띠)
var BUF=[];   // 완충녹지는 바닥 그림(지도)에 들어 있다

// 나무: 활엽수(둥근 수관)와 침엽수를 섞고 크기·색을 조금씩 달리한다
(function(){
  var T=[];
  function pathNear(x,z){for(var i=0;i<pathPts.length;i++){var q=pathPts[i];if(Math.abs(x-q[0])<q[2]&&Math.abs(z-q[1])<q[2])return true;}return false;}
  function free(x,z){for(var i=0;i<lawns.length;i++)if(inEll(lawns[i],x,z,0.92))return false;for(var i=0;i<keepOut.length;i++)if(inEll(keepOut[i],x,z,1.1))return false;return !pathNear(x,z);}
  function wallClear(x,z,s){for(var j=0;j<towers.length;j++){var W=towers[j];if(W.zone!==2||Math.hypot(x-W.x,z-W.z)>W.r+s+8)continue;
      for(var u=0;u<W.units.length;u++)if(edgeDist(x,z,W.units[u].pts)<s+6)return false;}return true;}
  function add(x,z,s,cp){if(typeof onDeck==='function'&&onDeck(x,z))return;s=s||(2.6+rnd()*2.4);if(!wallClear(x,z,s))return;T.push([x,z,s,rnd(),cp||0]);}   // cp: 나무 키 상한을 따로 줄 때
  // 단지 가장자리 두 줄 식재
  for(var i=0;i<SITE.length;i++){var a=SITE[i],b=SITE[(i+1)%SITE.length],ex=b.x-a.x,ez=b.z-a.z,l=Math.hypot(ex,ez),nx=-ez/l,nz=ex/l;
    if(!inSite((a.x+b.x)/2+nx*6,(a.z+b.z)/2+nz*6)){nx=-nx;nz=-nz;}
    for(var d=4;d<l-3;d+=6.5){[5,12.5].forEach(function(off,r){var t=(d+(r?3.2:0))/l,x=a.x+ex*t+nx*off+(rnd()-.5)*2,z=a.z+ez*t+nz*off+(rnd()-.5)*2;if(inSite(x,z)&&!nearTower(x,z,2)&&free(x,z))add(x,z);});}}
  // 단지 안 숲: 무리 지어 심기
  for(var k=0,n=0;k<9000&&n<620;k++){var x=-250+rnd()*520,z=-290+rnd()*580;if(!inSite(x,z)||nearTower(x,z,3)||!free(x,z))continue;
    if(z>118*K2&&x>36*K2)continue;add(x,z);n++;if(rnd()<0.6){var x2=x+(rnd()-.5)*9,z2=z+(rnd()-.5)*9;if(inSite(x2,z2)&&!nearTower(x2,z2,3)&&free(x2,z2)){add(x2,z2);n++;}}}
  // 잔디마당 둘레
  lawns.forEach(function(e){var n=Math.round((e.rx+e.rz)*0.5);for(var k=0;k<n;k++){var a=k/n*6.283+rnd()*0.1,lx=Math.cos(a)*(e.rx+4.5),lz=Math.sin(a)*(e.rz+4.5),c=Math.cos(e.rot),s=Math.sin(e.rot),x=e.x+lx*c+lz*s,z=e.z-lx*s+lz*c;if(!nearTower(x,z,2)&&!pathNear(x,z)&&rnd()<0.8)add(x,z,2.4+rnd()*1.6);}});
  // 남동쪽 공원
  for(var k=0,n=0;k<1500&&n<170;k++){var x=(38+rnd()*142)*K2,z=(120+rnd()*160)*K2;if(free(x,z)){add(x,z);n++;}}
  // 한강공원·녹지와 주변 구역 단지 안: 지도에서 딴 땅 종류를 따라 심는다. 한강공원은 강가로 갈수록 낮게
  (function(){var c=BASE.corn,ax=c[1][0]-c[0][0],az=c[1][1]-c[0][1],bx=c[3][0]-c[0][0],bz=c[3][1]-c[0][1];
    function nearB(x,z){if(onDeck(x,z))return true;for(var i=0;i<OLDB.length;i++){var o=OLDB[i];if(x<o.x0-5||x>o.x1+5||z<o.z0-5||z>o.z1+5)continue;if(inPoly(x,z,o.p)||edgeDist(x,z,o.p)<4.5)return true;}return false;}
    for(var k=0,n=0;k<34000&&n<7600;k++){var u=rnd(),v=rnd(),x=c[0][0]+ax*u+bx*v,z=c[0][1]+az*u+bz*v,q=LU(x,z);if(q<0)continue;var cl=q&15;
      if(cl===2){if(inSite(x,z)||!free(x,z))continue;var dc=Math.hypot(x-PK.C[0],z-PK.C[1]);if(dc<34&&dc>18)continue;
        var ri=riverInfo(x,z),cp=3.1;for(var d=12;d<=132;d+=12){var w=LU(x-rn[ri.i].x*d,z-rn[ri.i].z*d);if(w>=0&&(w&15)===1){cp=0.9+d/128*1.7;break;}}
        add(x,z,3+rnd()*2.6,cp);n++;}
      else if(cl===5&&q>=16){if(rnd()<0.45||inSite(x,z)||nearB(x,z))continue;add(x,z,2.8+rnd()*1.8,4.6);n++;}
      else if(cl===6){if(rnd()<0.8||nearB(x,z))continue;add(x,z,2.6+rnd()*1.4,4);n++;}}})();
  // 완충녹지 숲
  (function(){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;BUF.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);});
    for(var k=0,n=0;k<12000&&n<760;k++){var x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!inPoly(x,z,BUF)||inSite(x,z)||!free(x,z))continue;if(riverInfo(x,z).d<HW+220)continue;add(x,z,3+rnd()*2.6);n++;}})();
  // 3구역: 옛 건물 사이에 심었던 나무는 빼고 재건축 배치에 맞춰 새로 심는다. 필로티(10m) 위 첫 세대가 가리지 않게 키는 약 7m 이하
  if(Z3)(function(){
    T.forEach(function(t){if(inZ3(t[0],t[1])||inPoly(t[0],t[1],Z3.deck))t[6]=1;});
    var s3=20261222;function r3(){s3|=0;s3=s3+0x6D2B79F5|0;var t=Math.imul(s3^s3>>>15,1|s3);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
    function lineD(x,z,p){var m=1e9;for(var i=1;i<p.length;i++){var ex=p[i][0]-p[i-1][0],ez=p[i][1]-p[i-1][1],t=((x-p[i-1][0])*ex+(z-p[i-1][1])*ez)/(ex*ex+ez*ez);t=Math.max(0,Math.min(1,t));m=Math.min(m,Math.hypot(x-p[i-1][0]-ex*t,z-p[i-1][1]-ez*t));}return m;}
    function ok3(x,z,s){var i,u;
      for(i=0;i<towers3.length;i++){var W=towers3[i];if(Math.hypot(x-W.x,z-W.z)>W.r+s+12)continue;
        if(W.pod&&(inPoly(x,z,W.pod)||edgeDist(x,z,W.pod)<s+2))return false;
        for(u=0;u<W.units.length;u++)if(edgeDist(x,z,W.units[u].pts)<s+6)return false;
        if(inCores(W,x,z)||coreDist(W,x,z)<s+3)return false;}
      for(i=0;i<Z3.roads.length;i++)if(lineD(x,z,Z3.roads[i].p)<Z3.roads[i].w/2+3)return false;
      if(lineD(x,z,Z3.walk)<13)return false;
      if(Math.hypot((x-Z3.pond[0])/38,(z-Z3.pond[1])/26)<1)return false;
      for(i=0;i<Z3.lots.length;i++)if(Z3.lots[i].k!=='park'&&inPoly(x,z,Z3.lots[i].p))return false;
      return true;}
    var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;Z3P.concat(Z3.deck).forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);});
    for(var k=0,n=0;k<60000&&n<1700;k++){var x=x0+r3()*(x1-x0),z=z0+r3()*(z1-z0);if(!inZ3(x,z))continue;var s=2+r3()*1.3;if(!ok3(x,z,s))continue;T.push([x,z,s,r3(),2.7,0,0,z3Y(x,z)]);n++;}
    for(k=0,n=0;k<8000&&n<170;k++){x=x0+r3()*(x1-x0);z=z0+r3()*(z1-z0);if(!inPoly(x,z,Z3.deck)||inZ3(x,z)||lineD(x,z,Z3.deck.concat([Z3.deck[0]]))<4)continue;T.push([x,z,1.8+r3()*0.9,r3(),2.4,0,0,GY+Z3.RIM]);n++;}
  })();
  var nC=0,nL=0;T.forEach(function(t){if(t[6])return;if(t[3]<0.16)nC++;else nL++;});
  var leaf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,isM()?0:1),new THREE.MeshLambertMaterial({color:0xffffff}),nL),
      coni=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshLambertMaterial({color:0xffffff}),nC),
      trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5,0.65,1,5),new THREE.MeshLambertMaterial({color:0x6b5a45}),nC+nL);
  var G=[0x3f7d3f,0x4a8a45,0x579650,0x66a558,0x78b45f,0x8cbf63],CG=[0x2f6a45,0x377548,0x2a6040],o=new THREE.Object3D(),c=new THREE.Color(),iL=0,iC=0,iT=0;
  // 나무 키: 필로티(14m) 위 첫 세대에서 한강이 보이도록 단지 안은 약 10m 이하, 올림픽대로 변은 약 9m 이하, 한강공원은 강가로 갈수록 낮게(약 7m→3m)
  T.forEach(function(t,i){if(t[6])return;var cap=t[4],y0=(inSite(t[0],t[1])||(t[0]>33*K2&&t[0]<183*K2&&t[1]>117*K2&&t[1]<283*K2))?0:GY;if(t[7]!=null)y0=t[7];if(!cap){var ri=riverInfo(t[0],t[1]),off=ri.side>0?ri.d-HW:999;cap=off<128?0.9+Math.max(0,off)/128*1.7:(off<330&&!inSite(t[0],t[1])?3.1:3.6);}
    var s=Math.min(t[2],t[3]<0.16?cap*0.88:cap),th=s*0.75;
    o.rotation.set(0,0,0);o.position.set(t[0],y0+th/2,t[1]);o.scale.set(s*0.22,th,s*0.22);o.updateMatrix();trunk.setMatrixAt(iT++,o.matrix);
    if(t[3]<0.16){o.position.set(t[0],y0+th*0.5+s*1.45,t[1]);o.scale.set(s*0.78,s*2.9,s*0.78);o.updateMatrix();coni.setMatrixAt(iC,o.matrix);coni.setColorAt(iC++,c.setHex(CG[i%3]));}
    else{o.rotation.set(0,t[3]*6,0);o.position.set(t[0],y0+th+s*0.8,t[1]);o.scale.set(s,s*(0.95+t[3]*0.4),s);o.updateMatrix();leaf.setMatrixAt(iL,o.matrix);leaf.setColorAt(iL++,c.setHex(G[Math.floor(t[3]*97)%6]));}});
  [leaf,coni,trunk].forEach(function(m){m.castShadow=true;scene.add(m);});
})();
renderer.shadowMap.needsUpdate=true;

/* ───────── 조망 계산 ───────── */
function blocked(ex,ey,ez,tx,ty,tz){
  var rx=tx-ex,rz=tz-ez,sx0=Math.min(ex,tx),sx1=Math.max(ex,tx),sz0=Math.min(ez,tz),sz1=Math.max(ez,tz);
  for(var i=0;i<occ.length;i++){var o=occ[i];if(o.x1<sx0||o.x0>sx1||o.z1<sz0||o.z0>sz1)continue;var p=o.p;
    for(var a=0,b=p.length-1;a<p.length;b=a++){var ax=p[b][0],az=p[b][1],qx=p[a][0]-ax,qz=p[a][1]-az,den=rx*qz-rz*qx;if(Math.abs(den)<1e-9)continue;
      var wx=ax-ex,wz=az-ez,t=(wx*qz-wz*qx)/den;if(t<=0.0005||t>=1)continue;var u=(wx*rz-wz*rx)/den;if(u<0||u>1)continue;
      var yy=ey+(ty-ey)*t;if(yy<o.h&&yy>=o.b)return true;}}   // 필로티 아래로 지나는 시선은 막히지 않는다
  return false;
}
// 저층에서는 먼 강이 시가지 건물(평균 약 26m 가정)에 가린다
var GC=60,GR=6600,GN=Math.ceil(2*GR/GC),grid=new Uint8Array(GN*GN);
(function(){for(var a=0;a<GN;a++)for(var b=0;b<GN;b++){var x=-GR+(a+.5)*GC,z=-GR+(b+.5)*GC,u=1;
  var c=LU(x,z),w=c<0?LU2(x,z):-1;if(c>=16||(c>=0&&c!==7)||w>0)u=0;else if(c<0&&w<0&&riverInfo(x,z).d<HW+185)u=0;else if(x>-480&&x<340&&z>-430&&z<300)u=0;grid[a*GN+b]=u;}})();
function urban(x,z){var a=Math.floor((x+GR)/GC),b=Math.floor((z+GR)/GC);if(a<0||b<0||a>=GN||b>=GN)return 1;return grid[a*GN+b];}
function canopy(e,tx,tz){var dx=tx-e.x,dz=tz-e.z,L=Math.hypot(dx,dz);for(var s=100;s<L;s+=GC){var k=s/L;if(e.y*(1-k)>26)continue;if(urban(e.x+dx*k,e.z+dz*k))return true;}return false;}
// 강물 표본: 지도에서 물인 곳을 고르게 뽑는다 (가까운 곳 약 52m, 먼 곳 약 72m 간격). 지도 밖은 강 중심선 둘레
var rs=[];(function(){
  function fill(c,step,ok){var ax=c[1][0]-c[0][0],az=c[1][1]-c[0][1],bx=c[3][0]-c[0][0],bz=c[3][1]-c[0][1],n=Math.round(Math.hypot(ax,az)/step),m=Math.round(Math.hypot(bx,bz)/step);
    for(var i=0;i<n;i++)for(var j=0;j<m;j++){var x=c[0][0]+ax*(i+.5)/n+bx*(j+.5)/m,z=c[0][1]+az*(i+.5)/n+bz*(j+.5)/m;if(ok(x,z))rs.push({x:x,z:z});}}
  fill(BASE.corn,52,function(x,z){return (LU(x,z)&15)===1;});
  fill(WD.corn,72,function(x,z){return LU(x,z)<0&&LU2(x,z)===1&&Math.hypot(x,z)<6500;});
  for(var i=0;i<rp.length;i++){if(Math.hypot(rp[i].x,rp[i].z)>6000||LU2(rp[i].x,rp[i].z)>=0)continue;[-0.85,-0.45,0,0.45,0.85].forEach(function(k){rs.push({x:rp[i].x+rn[i].x*HW*k,z:rp[i].z+rn[i].z*HW*k});});}
})();
function eyeOf(U,f){var F=fc(U);return {x:F.ex,y:floorY(U.t,f)+1.6,z:F.ez};}
function riverSpan(e,fa,step){var bins={},n=0;
  for(var i=0;i<rs.length;i+=step){var vx=rs[i].x-e.x,vz=rs[i].z-e.z,a=Math.atan2(vz,vx)-fa;a=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI;
    if(Math.abs(a)>80)continue;var b=Math.floor(a/2);if(bins[b])continue;
    if(!blocked(e.x,e.y,e.z,rs[i].x,0,rs[i].z)&&!canopy(e,rs[i].x,rs[i].z)){bins[b]=1;n++;}}
  return n*2;}
function analyse(U,f){
  var e=eyeOf(U,f),fa=Math.atan2(fc(U).dz,fc(U).dx);
  var na=Math.atan2(NAMSAN.z-e.z,NAMSAN.x-e.x)-fa;na=Math.abs(Math.atan2(Math.sin(na),Math.cos(na))*180/Math.PI);
  return {river:riverSpan(e,fa,1),nam:na<=80&&!blocked(e.x,e.y,e.z,NAMSAN.x,NAMSAN.y,NAMSAN.z)};
}
/* 면마다 창가 자리 고르기: 그 면의 바깥벽 가운데 한강이 가장 넓게 보이는 자리(중간층 기준). 한강이 잘 보이는 면을 먼저 보여 준다. */
units.forEach(function(U){var y=floorY(U.t,mid(U))+1.6;
  U.fac.forEach(function(F){F.rv=0;if(!F.C||!F.C.length)return;var fa=Math.atan2(F.dz,F.dx),best=-1;
    F.C.forEach(function(c){var r=riverSpan({x:c.x,y:y,z:c.z},fa,4)+Math.min(c.l/K2,20)*0.1;if(r>best){best=r;F.ex=c.x;F.ez=c.z;}});F.rv=best;});
  U.fac.sort(function(a,b){return b.rv-a.rv||b.len-a.len;});});

/* ───────── 상태·카메라 ───────── */
var ALLV={yaw:-0.34,pitch:0.5,dist:3000,cx:430,cz:230};   // 여섯 구역이 다 보이는 자리
var st={mode:'over',u:null,f:20,yaw:ALLV.yaw,pitch:ALLV.pitch,dist:ALLV.dist,cx:ALLV.cx,cz:ALLV.cz,ly:0,lp:-0.1,fov:62};
var dirty=true;
function setCam(){
  if(st.mode==='unit'&&st.u){var U=st.u,e=eyeOf(U,st.f),a=Math.atan2(fc(U).dz,fc(U).dx)+st.ly,cp=Math.cos(st.lp);
    camera.fov=effFov(st.fov,92);camera.near=0.6;var lp=st.lp+((camera.aspect||1)<0.8?-0.09:0);cp=Math.cos(lp);   // 세로 화면은 하늘을 줄이려고 조금 내려다본다
    camera.position.set(e.x,e.y,e.z);camera.lookAt(e.x+Math.cos(a)*cp,e.y+Math.sin(lp),e.z+Math.sin(a)*cp);}
  else{var cp2=Math.cos(st.pitch);camera.fov=effFov(50,75);camera.near=5;
    camera.position.set(st.cx+st.dist*cp2*Math.sin(st.yaw),70+st.dist*Math.sin(st.pitch),st.cz+st.dist*cp2*Math.cos(st.yaw));camera.lookAt(st.cx,70,st.cz);}
  camera.updateProjectionMatrix();
}
/* 세로 화면(가로<세로)이면 좌우 시야가 f도 가까이 되도록 위아래 시야를 넓히되 cap도를 넘지 않게 */
function effFov(f,cap){var a=camera.aspect||1;if(a>=1)return f;var v=2*Math.atan(Math.tan(f*Math.PI/360)/a)*180/Math.PI;return Math.max(f,Math.min(cap,v));}
var labelBox=document.getElementById('labels'),v3=new THREE.Vector3();
landmarks.forEach(function(L){var d=document.createElement('div');d.className='lb'+(L.tw?' tw':'')+(L.wt?' wt':'')+(L.ho?' ho':'')+(L.ds?' ds':'')+(L.yh?' yh':'');d.textContent=L.n;labelBox.appendChild(d);L.el=d;});
function drawLabels(w,h){
  landmarks.forEach(function(L){v3.set(L.x,L.y,L.z).project(camera);
    var show=v3.z<1&&v3.z>-1&&Math.abs(v3.x)<1.05&&Math.abs(v3.y)<1.05;
    if(show&&L.tw&&st.mode==='unit'&&st.u&&L.tw===st.u.t)show=false;
    var farV=st.mode==='over'&&st.dist>1900;if(((L.tw||L.ho||L.sm3)&&farV)||(L.z2&&!farV))show=false;
    if(L.ho&&(st.mode!=='over'||L.ho.t!==curDong()))show=false;
    L.el.style.display=show?'block':'none';
    if(show){L.el.style.left=((v3.x+1)/2*w)+'px';L.el.style.top=((1-v3.y)/2*h)+'px';if(L.tw)L.el.classList.toggle('on',!!st.u&&st.u.t===L.tw);}});
}
function frame(){
  requestAnimationFrame(frame);
  var w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;dirty=true;}
  if(!dirty)return;dirty=false;
  setCam();renderer.render(scene,camera);drawLabels(w,h);drawMini();
  if(st.mode==='unit'&&st.u){var a=Math.atan2(fc(st.u).dz,fc(st.u).dx)+st.ly,b=bearing(Math.cos(a),Math.sin(a));$('sLook').lastChild.textContent=dirName(b)+' '+Math.round(b)+'°';}
}

/* ───────── 화면 ───────── */
function $(id){return document.getElementById(id);}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
var ui={tab:'D',zone:0,uz:2,dongs:{2:towers[7],3:towers3.filter(function(T){return T.id===121;})[0]||towers3[0]||null},areas:{2:197,3:150}};   // zone 0 = 전체, uz = 세대 목록을 보여 주는 구역(2 또는 3)
function hasUnits(z){return z===2||(z===3&&towers3.length>0);}      // 재건축 동·세대 자료가 있는 구역
function curDong(){return ui.dongs[ui.uz];}
function press(b,on){b.setAttribute('aria-pressed',on?'true':'false');}
function buildDongs(){var bx=$('dongs');bx.innerHTML='';towers.forEach(function(T){if(T.zone!==ui.uz)return;var b=el('button',null,T.id+'<small>'+T.f+'F</small>');b.type='button';press(b,curDong()===T);b.onclick=function(){ui.dongs[ui.uz]=T;render();dirty=true;};bx.appendChild(b);});}
function buildTypes(){var bx=$('types');bx.innerHTML='';var z3=ui.uz===3,C=z3?COL3:COL;Object.keys(z3?CNT3:PY).forEach(function(k){var b=el('button','chip',z3?'전용 '+k+'㎡<small>'+CNT3[k]+'세대</small>':k+'㎡ · '+PY[k]+'평<small>'+CNT[k]+'세대</small>');b.type='button';b.style.borderLeftColor=C[k];press(b,ui.areas[ui.uz]==k);b.onclick=function(){ui.areas[ui.uz]=+k;render();};bx.appendChild(b);});}
function buildList(){
  var list=$('list');list.innerHTML='';var arr,z3=ui.uz===3,D=curDong(),A=ui.areas[ui.uz];
  if(ui.tab==='D'){arr=D.units;$('listTitle').textContent=z3?D.id+'동 · 한 층 '+arr.length+'세대 · 누르면 그 세대 창가로 이동':D.id+'동 세대 · 누르면 그 세대 창가로 이동';}
  else{arr=units.filter(function(U){return U.t.zone===ui.uz&&U.area===A;});$('listTitle').textContent=z3?'전용 '+A+'㎡가 들어가는 자리 '+arr.length+'곳':A+'㎡ ('+PY[A]+'평형)이 들어가는 동·호 '+arr.length+'개 라인';}
  arr.forEach(function(U){var h=z3?'<b>'+(ui.tab==='D'?'전용 '+U.area+'㎡':U.t.id+'동')+'</b> <span>'+U.name+'</span>':'<b>'+(ui.tab==='D'?U.ho+'호':U.t.id+'동 '+U.ho+'호')+'</b> <span>'+U.type+' · '+PY[U.area]+'평형</span>';
    var b=el('button','row','<i style="background:'+colOf(U)+'"></i><div>'+h+'</div><em>'+dirName(U.fac[0].brg)+'향 · '+U.fl+'F</em>');
    b.type='button';press(b,st.u===U);b.onclick=function(){pick(U);};list.appendChild(b);});
}
/* 구역 바로가기. 재건축 동 자료가 있는 구역(2구역, 3구역)은 세대 목록을, 나머지는 안내를 보여 준다 */
var ZNAME={1:'미성1·2차',2:'신현대 9·11·12차',3:'현대1~7·10·13·14차 등(구현대)',4:'현대8차·한양3·4·6차',5:'한양1·2차',6:'한양5·7·8차'};
function zoneOf(z){for(var i=0;i<BASE.dist.length;i++)if(BASE.dist[i].id===z)return BASE.dist[i];return null;}
var tipTold=false;
function setSheet(on){$('side').classList.toggle('open',!!on);document.body.classList.toggle('sheet',!!on&&isM());
  if(!on&&isM()&&!tipTold&&st.mode==='over'){tipTold=true;setTimeout(function(){toast('한 손가락: 둘러보기 · 두 손가락: 확대·축소 · 건물을 누르면 그 세대 창가로',4500);},600);}}   // 휴대폰: 아래 창을 처음 닫고 지도를 볼 때 손짓 안내
var tq=0;function toast(m,ms){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tq);tq=setTimeout(function(){t.classList.remove('on');},ms||3500);}
function goZone(z){ui.zone=z;if(hasUnits(z))ui.uz=z;var d=zoneOf(z);
  if(z===0){st.cx=ALLV.cx;st.cz=ALLV.cz;st.dist=ALLV.dist;st.yaw=ALLV.yaw;st.pitch=ALLV.pitch;}
  else if(d){st.cx=d.c[0];st.cz=d.c[1];st.dist=Math.max(760,Math.sqrt(d.area)*2.7);st.pitch=0.6;}
  else{st.cx=30*K2;st.cz=20*K2;st.dist=1400;st.yaw=0.5;st.pitch=0.42;}
  mode('over');render();hud();if(isM()&&!hasUnits(z))setSheet(false);}
function buildZones(){['zones','zbar'].forEach(function(id){var bx=$(id);if(!bx)return;bx.innerHTML='';[0,1,2,3,4,5,6].forEach(function(z){var b=el('button',null,z?z+'구역':'전체');b.type='button';press(b,ui.zone===z);b.onclick=function(){goZone(z);};bx.appendChild(b);});});}   // zbar: 휴대폰에서 아래 창을 닫고 볼 때 쓰는 구역 이동 줄
function zoneInfo(){
  if(ui.zone===0){var a=[2,3].filter(hasUnits).map(function(z){return z+'구역';}),b=[1,2,3,4,5,6].filter(function(z){return !hasUnits(z);}).join('·');
    $('zinfo').innerHTML='<b>구역을 선택하세요</b><p class="k">위 버튼에서 구역을 누르면 그 구역으로 이동합니다.</p><p>'+a.join('과 ')+'은 재건축 후 모습으로, 동과 층을 골라 창가에서 본 한강 조망을 볼 수 있습니다. '+b+'구역은 현재 건물 모습입니다.</p>';return;}
  var d=zoneOf(ui.zone);if(!d)return;
  if(d.id===3&&hasUnits(3)){$('zinfo').innerHTML='<b>3구역 재건축 후 · 초안</b><p class="k">통합심의 신청안 단지 배치도 · 26개 동 · 최고 65층 · 5,229세대</p><p>동호수가 정해지기 전이라 동 · 타입(전용㎡) · 층으로 봅니다. 배치도 한 장을 동마다 확대해 읽은 것이라 세대 윤곽이 1m쯤 다를 수 있습니다.</p>';return;}
  var fl=(d.cx||[]).map(function(c){return c[0]+' '+c[1]+'층';}).join(' · ');
  $('zinfo').innerHTML='<b>'+d.id+'구역</b><p class="k">'+ZNAME[d.id]+'</p><p>지금 서 있는 건물 모습입니다. 건물 윤곽은 지도에서 땄습니다.</p><p class="k">넣은 층수: '+fl+'</p><p>구역 넓이는 지도에서 잰 값으로 약 '+Math.round(d.area/100)/100+'만㎡입니다(올림픽대로 쪽 녹지 포함). 재건축 배치도가 확정되면 이 구역의 동·호별 한강 조망을 넣습니다.</p>';}
function render(){var other=!hasUnits(ui.zone),info=other||(ui.zone===3&&hasUnits(3)),z3=ui.uz===3;   // 전체(0)와 동 자료가 없는 구역은 안내만, 세대 목록은 구역을 골라야 나온다
  buildZones();$('zinfo').hidden=!info;$('note').hidden=ui.zone===0&&isM();$('tabsBox').hidden=other;$('listTitle').hidden=other;$('list').hidden=other;if(info)zoneInfo();
  $('tabD').textContent=z3?'동으로 찾기':'동·호로 찾기';$('tabT').textContent=z3?'타입으로 찾기':'평형으로 찾기';var ts=document.querySelector('#paneT .sec');if(ts)ts.textContent=z3?'전용면적 · 세대수(배치도 범례)':'전용면적 · 평형 · 세대수';
  press($('tabD'),ui.tab==='D');press($('tabT'),ui.tab==='T');$('paneD').hidden=other||ui.tab!=='D';$('paneT').hidden=other||ui.tab!=='T';buildDongs();buildTypes();buildList();}
function mid(U){return U.t.zone===3?Math.round((U.fl+U.t.f0)/2):Math.max(2,Math.round(U.fl/2));}
function low(U){return U.t.f0;}   // 필로티(또는 판매시설) 바로 위 첫 세대층
function setStat(id,txt,cls){var s=$(id);s.className='stat'+(cls?' '+cls:'');s.lastChild.textContent=txt;}
function hud(){
  var U=st.u,hide=!U||(st.mode==='over'&&ui.zone!==U.t.zone);$('hud').hidden=hide;if(hide)return;var z3=U.t.zone===3;
  $('who').innerHTML=z3?'3구역 '+U.t.id+'동 · 전용 '+U.area+'㎡<small>'+U.name+' 세대 · 한 층 '+U.t.units.length+'세대 · 최고 '+U.t.f+'층</small>':U.t.id+'동 '+U.ho+'호<small>'+U.type+' · 전용 '+U.area+'㎡ · '+PY[U.area]+'평형</small>';
  $('fRange').min=low(U);$('fRange').max=U.fl;$('fRange').value=st.f;
  $('fLow').textContent='저층 '+low(U)+'F';$('fMid').textContent='중층 '+mid(U)+'F';$('fHigh').textContent='고층 '+U.fl+'F';
  press($('fLow'),st.f===low(U));press($('fMid'),st.f===mid(U));press($('fHigh'),st.f===U.fl);
  $('fl').textContent=st.f+'층 · 지상 약 '+Math.round(floorY(U.t,st.f)-(z3?GY:0))+'m'+(st.f===low(U)?(U.t.pod?' · 판매시설 바로 위':' · 필로티 바로 위'):'');
  var keep=U.cur,res=U.fac.map(function(F,i){U.cur=i;return analyse(U,st.f);});U.cur=keep;var r=res[keep];
  var fb=$('faces');fb.innerHTML='<span class="sec">창 방향</span>';
  U.fac.forEach(function(F,i){var b=el('button',null,dirName(F.brg)+'쪽 면 · 한강 '+res[i].river+'°');b.type='button';press(b,i===U.cur);b.onclick=function(){U.cur=i;st.ly=0;miniFocus();hud();dirty=true;};fb.appendChild(b);});
  setStat('sDir',dirName(fc(U).brg)+'향 '+Math.round(fc(U).brg)+'°');
  setStat('sRiver',r.river?r.river+'° '+(r.river>=60?'파노라마':r.river>=24?'넓게 보임':'일부 보임'):'안 보임',r.river>=24?'good':r.river?'warn':'bad');
  setStat('sNam',r.nam?'보임':'안 보임',r.nam?'good':'bad');
  var rc=r.river>=24?'g':r.river?'w':'b';
  $('hsum').innerHTML=st.f+'층 · '+dirName(fc(U).brg)+'향 · 한강 <em class="'+rc+'">'+(r.river?r.river+'° '+(r.river>=60?'파노라마':r.river>=24?'넓게':'일부'):'안 보임')+'</em> · 남산 <em class="'+(r.nam?'g':'b')+'">'+(r.nam?'보임':'안 보임')+'</em>';
}
var rotTold=false;
function mode(m){st.mode=(m==='unit'&&st.u)?'unit':'over';document.body.classList.toggle('unit',st.mode==='unit');if(st.mode==='unit'&&isM()&&!rotTold&&window.innerWidth<window.innerHeight){rotTold=true;setTimeout(function(){toast('가로로 돌리면 더 넓게 보여요 · 두 손가락으로 확대·축소');},400);}if(st.mode==='over')$('sLook').lastChild.textContent='단지 전체';press($('mOver'),st.mode==='over');press($('mUnit'),st.mode==='unit');dirty=true;}
function mark(U,on){U.side.emissive.setHex(on?0x3a3000:0);}
function pick(U,keepFloor){
  var zc=!st.u||st.u.t.zone!==U.t.zone;if(st.u)mark(st.u,false);
  st.u=U;U.cur=0;mark(U,true);ui.uz=ui.zone=U.t.zone;ui.dongs[ui.uz]=U.t;ui.areas[ui.uz]=U.area;if(zc)miniZone(ui.uz);miniFocus();
  if(!keepFloor||st.f>U.fl||st.f<low(U))st.f=mid(U);st.ly=0;st.lp=-0.1;st.fov=62;
  mode('unit');render();hud();setSheet(false);
}
function setFloor(f){if(!st.u)return;st.f=Math.max(low(st.u),Math.min(st.u.fl,f));hud();dirty=true;}
$('tabD').onclick=function(){ui.tab='D';render();};$('tabT').onclick=function(){ui.tab='T';render();};
$('mOver').onclick=function(){mode('over');};
$('mUnit').onclick=function(){if(st.u&&ui.zone!==st.u.t.zone){ui.uz=ui.zone=st.u.t.zone;render();}mode('unit');hud();};
$('menu').onclick=function(){setSheet(!$('side').classList.contains('open'));};
$('sideClose').onclick=function(){setSheet(false);};
$('hudMore').onclick=function(){var on=$('hud').classList.toggle('more');this.textContent=on?'접기 ▼':'층·방향 ▲';this.setAttribute('aria-expanded',on?'true':'false');};
$('miniBtn').onclick=function(){ui.mini=!ui.mini;press(this,ui.mini);dirty=true;};
MQ.addEventListener&&MQ.addEventListener('change',function(){if(!isM())setSheet(true);else setSheet(false);dirty=true;});
$('fLow').onclick=function(){setFloor(low(st.u));};$('fMid').onclick=function(){setFloor(mid(st.u));};$('fHigh').onclick=function(){setFloor(st.u.fl);};
$('fRange').oninput=function(){setFloor(+this.value);};

/* 작은 배치도: 지금 선 자리와 보는 방향. 휠·버튼으로 확대/축소, 끌어서 이동, 세대를 누르면 그 세대로 이동 */
var mm=$('mm'),mc=mm.getContext('2d'),MW=600,MH=682,MV={k:1,x:0,z:-44},mq=false;
var MVZ={2:{k:1,x:0,z:-44},3:{k:0.74,x:618,z:-66}};          // 구역별 '전체' 보기 자리
function miniZone(z){var v=MVZ[z]||MVZ[2];MV.k=v.k;MV.x=v.x;MV.z=v.z;}
function mpath(pts){mc.beginPath();pts.forEach(function(p,i){if(i)mc.lineTo(p[0],p[1]);else mc.moveTo(p[0],p[1]);});mc.closePath();}
function mvClamp(){MV.k=Math.max(0.22,Math.min(8,MV.k));MV.x=Math.max(-1300,Math.min(2100,MV.x));MV.z=Math.max(-1100,Math.min(1300,MV.z));}
function mvPt(e){var r=mm.getBoundingClientRect();return {sx:(e.clientX-r.left)/r.width*MW-MW/2,sz:(e.clientY-r.top)/r.height*MH-MH/2};}
function miniSoon(){if(mq)return;mq=true;requestAnimationFrame(function(){mq=false;drawMini();});}
function mvZoom(f,sx,sz){var k0=MV.k,k1=Math.max(0.22,Math.min(8,k0*f)),wx=MV.x+sx/k0,wz=MV.z+sz/k0;MV.k=k1;MV.x=wx-sx/k1;MV.z=wz-sz/k1;mvClamp();miniSoon();}
function miniFocus(){if(!st.u||MV.k<=1.05)return;var F=fc(st.u);if(Math.abs(F.ex-MV.x)>MW/2/MV.k*0.8||Math.abs(F.ez-MV.z)>MH/2/MV.k*0.8){MV.x=F.ex;MV.z=F.ez;mvClamp();}}
function drawMini(){
  var bx=$('mini'),on=st.mode==='unit'&&!!st.u&&(!isM()||!!ui.mini);bx.hidden=!on;if(!on)return;
  var w=mm.clientWidth,dpr=Math.min(window.devicePixelRatio||1,2);
  if(mm.width!==Math.round(w*dpr)){mm.width=Math.round(w*dpr);mm.height=Math.round(w*MH/MW*dpr);}
  var k=mm.width/MW,zk=MV.k,u=1/zk,s5=Math.sqrt(u),s7=Math.pow(u,0.75);
  mc.setTransform(1,0,0,1,0,0);mc.fillStyle='#b4bfae';mc.fillRect(0,0,mm.width,mm.height);
  mc.setTransform(k*zk,0,0,k*zk,k*(MW/2-MV.x*zk),k*(MH/2-MV.z*zk));
  var near=[];for(var i=0;i<rp.length;i++)if(Math.hypot(rp[i].x,rp[i].z)<2200)near.push(i);
  mpath(near.map(function(i){var q=rpt(i,HW);return [q.x,q.z];}).concat(near.slice().reverse().map(function(i){var q=rpt(i,-HW);return [q.x,q.z];})));mc.fillStyle='#3f7892';mc.fill();
  mc.beginPath();near.forEach(function(i,n){var q=rpt(i,HW+62);if(n)mc.lineTo(q.x,q.z);else mc.moveTo(q.x,q.z);});mc.strokeStyle='#7fae62';mc.lineWidth=125;mc.stroke();
  mc.beginPath();near.forEach(function(i,n){var q=rpt(i,HW+146);if(n)mc.lineTo(q.x,q.z);else mc.moveTo(q.x,q.z);});mc.strokeStyle='#6a7076';mc.lineWidth=40;mc.stroke();
  if(wmini){mc.save();var wx=WD.sc*BASE.S*WD.w/wmini.naturalWidth;   // 먼 곳 바탕 그림
    mc.transform(wx*CT,wx*ST,-wx*ST,wx*CT,((-WD.tx*WD.sc-BASE.U0)*CT-(-WD.ty*WD.sc-BASE.V0)*ST)*BASE.S,((-WD.tx*WD.sc-BASE.U0)*ST+(-WD.ty*WD.sc-BASE.V0)*CT)*BASE.S);mc.drawImage(wmini,0,0);mc.restore();}
  if(gmini){mc.save();var sx=BASE.S*BASE.W/gmini.width,sy=BASE.S*BASE.H/gmini.height;   // 지도에서 딴 바닥 그림
    mc.transform(sx*CT,sx*ST,-sy*ST,sy*CT,(-BASE.U0*CT+BASE.V0*ST)*BASE.S,(-BASE.U0*ST-BASE.V0*CT)*BASE.S);mc.drawImage(gmini,0,0);mc.restore();}
  mc.fillStyle='#e9e4d8';OLDB.forEach(function(o){if(o.gone)return;mpath(o.p);mc.fill();});
  mpath(SITE.map(function(p){return [p.x,p.z];}));mc.fillStyle='#d6e3c6';mc.fill();
  mc.fillStyle='rgba(126,186,92,.4)';lawns.forEach(function(e){mc.beginPath();mc.ellipse(e.x,e.z,e.rx,e.rz,-e.rot,0,6.3);mc.fill();});
  if(Z3){mpath(Z3P);mc.fillStyle='#d6e3c6';mc.fill();          // 3구역 재건축 땅·북측 단·덮개공원·새 길
    Z3.lots.forEach(function(l){mpath(l.p);mc.fillStyle=l.k==='park'?'#b7d6a0':'#e3dfd0';mc.fill();});
    mpath(Z3.rim);mc.fillStyle='#c3d9ae';mc.fill();mpath(Z3.deck);mc.fillStyle='#9fc98a';mc.fill();
    mc.lineJoin='round';mc.lineCap='butt';[[Z3.walk,22,'#e9e3d3']].concat(Z3.roads.map(function(r){return [r.p,r.w,'#8a9096'];})).forEach(function(q){mc.beginPath();q[0].forEach(function(p,i){if(i)mc.lineTo(p[0],p[1]);else mc.moveTo(p[0],p[1]);});mc.strokeStyle=q[2];mc.lineWidth=q[1];mc.stroke();});
    towers3.forEach(function(T){if(T.pod){mpath(T.pod);mc.fillStyle='#d8d2c6';mc.fill();}});}
  towers.forEach(function(T){T.links.forEach(function(L){mpath(L.pts);mc.fillStyle='#dedfda';mc.fill();});
    T.units.forEach(function(U){mpath(U.pts);mc.fillStyle=colOf(U);mc.fill();mc.strokeStyle='#2b2f33';mc.lineWidth=1.2*s5;mc.stroke();});
    T.cores.forEach(function(c){mpath(c);mc.fillStyle='#f4f4f1';mc.fill();mc.strokeStyle='#2b2f33';mc.lineWidth=1.2*s5;mc.stroke();});});
  var U=st.u,F=fc(U),a0=Math.atan2(F.dz,F.dx)+st.ly,half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect),R=300;
  var g=mc.createRadialGradient(F.ex,F.ez,0,F.ex,F.ez,R);g.addColorStop(0,'rgba(255,208,64,.85)');g.addColorStop(1,'rgba(255,208,64,0)');
  mc.beginPath();mc.moveTo(F.ex,F.ez);mc.arc(F.ex,F.ez,R,a0-half,a0+half);mc.closePath();mc.fillStyle=g;mc.fill();
  mpath(U.pts);mc.strokeStyle='#ffd040';mc.lineWidth=5*s7;mc.stroke();
  mc.beginPath();mc.arc(F.ex,F.ez,9*s7,0,6.3);mc.fillStyle='#ffd040';mc.fill();mc.strokeStyle='#0d1b26';mc.lineWidth=3*s7;mc.stroke();
  mc.textAlign='center';mc.textBaseline='middle';
  // 충분히 확대하면 세대 번호도 보여 준다
  if(15*s7*zk*w/MW>=7.5){mc.font='600 '+(15*s7)+'px sans-serif';towers.forEach(function(T){T.units.forEach(function(V){var t=uTag(V);mc.lineWidth=3.5*s7;mc.strokeStyle='rgba(255,255,255,.8)';mc.strokeText(t,V.lb[0],V.lb[1]);mc.fillStyle='#0d1b26';mc.fillText(t,V.lb[0],V.lb[1]);});});}
  mc.font='600 '+(22*s7)+'px sans-serif';
  towers.forEach(function(T){var t=String(T.id);mc.lineWidth=5*s7;mc.strokeStyle='rgba(255,255,255,.85)';mc.strokeText(t,T.x,T.z);mc.fillStyle='#0d1b26';mc.fillText(t,T.x,T.z);});
  BASE.dist.forEach(function(d){if(Z3&&d.id===3)return;var t=d.id+'구역';mc.lineWidth=5*s7;mc.strokeStyle='rgba(13,27,38,.75)';mc.strokeText(t,d.c[0],d.c[1]);mc.fillStyle='#f2c14e';mc.fillText(t,d.c[0],d.c[1]);});
  mc.fillStyle='#eaf1f6';mc.fillText('한강',-205,-520);
  // 방위표는 화면에 고정
  mc.setTransform(k,0,0,k,0,0);mc.font='600 22px sans-serif';
  mc.strokeStyle='#0d1b26';mc.lineWidth=4;mc.beginPath();mc.moveTo(542,67);mc.lineTo(571.2,24);mc.lineTo(571.8,43.1);mc.moveTo(571.2,24);mc.lineTo(555.6,31.9);mc.stroke();mc.fillStyle='#0d1b26';mc.fillText('N',536,29);
}
var mdrag=null;
mm.addEventListener('pointerdown',function(e){mdrag={x:e.clientX,y:e.clientY,moved:0};try{mm.setPointerCapture(e.pointerId);}catch(_){}});
mm.addEventListener('pointermove',function(e){if(!mdrag)return;var r=mm.getBoundingClientRect(),dx=e.clientX-mdrag.x,dy=e.clientY-mdrag.y;mdrag.x=e.clientX;mdrag.y=e.clientY;mdrag.moved+=Math.abs(dx)+Math.abs(dy);
  if(mdrag.moved>4){MV.x-=dx/r.width*MW/MV.k;MV.z-=dy/r.height*MH/MV.k;mvClamp();miniSoon();}});
mm.addEventListener('pointerup',function(e){var d=mdrag;mdrag=null;if(!d||d.moved>4)return;
  var q=mvPt(e),x=MV.x+q.sx/MV.k,z=MV.z+q.sz/MV.k;
  for(var i=0;i<units.length;i++)if(inPoly(x,z,units[i].pts)){pick(units[i],true);return;}});
mm.addEventListener('pointercancel',function(){mdrag=null;});
mm.addEventListener('wheel',function(e){e.preventDefault();var q=mvPt(e);mvZoom(e.deltaY>0?1/1.25:1.25,q.sx,q.sz);},{passive:false});
$('mzIn').onclick=function(){mvZoom(1.5,0,0);};
$('mzOut').onclick=function(){mvZoom(1/1.5,0,0);};
$('mzAll').onclick=function(){miniZone(st.u?st.u.t.zone:2);miniSoon();};
var drag=null,ray=new THREE.Raycaster(),m2=new THREE.Vector2();
var pts={},pinch=null;
function zoomBy(s){if(st.mode==='unit')st.fov=Math.max(20,Math.min(85,st.fov*s));else st.dist=Math.max(350,Math.min(9000,st.dist*s));dirty=true;}
function pdist(){var k=Object.keys(pts);if(k.length<2)return 0;var a=pts[k[0]],b=pts[k[1]];return Math.hypot(a.x-b.x,a.y-b.y)||1;}
canvas.addEventListener('pointerdown',function(e){pts[e.pointerId]={x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  if(Object.keys(pts).length>=2){pinch={d:pdist()};drag=null;}else drag={x:e.clientX,y:e.clientY,moved:0};});
canvas.addEventListener('pointermove',function(e){if(pts[e.pointerId]){pts[e.pointerId].x=e.clientX;pts[e.pointerId].y=e.clientY;}
  if(pinch){var d=pdist();if(d){zoomBy(pinch.d/d);pinch.d=d;}return;}
  if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
  if(st.mode==='unit'){var k=st.fov/62*0.004;st.ly=Math.max(-1.95,Math.min(1.95,st.ly-dx*k));st.lp=Math.max(-1.0,Math.min(0.6,st.lp+dy*k));}
  else{st.yaw-=dx*0.005;st.pitch=Math.max(0.08,Math.min(1.45,st.pitch+dy*0.004));}
  dirty=true;});
function ptrEnd(e){delete pts[e.pointerId];if(pinch&&Object.keys(pts).length<2)pinch=null;}
canvas.addEventListener('pointercancel',function(e){ptrEnd(e);drag=null;});
canvas.addEventListener('pointerup',function(e){var d=drag;drag=null;var wasPinch=!!pinch||Object.keys(pts).length>1;ptrEnd(e);if(wasPinch)return;if(!d||d.moved>6||st.mode!=='over')return;
  var r=canvas.getBoundingClientRect();m2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(m2,camera);
  var hit=ray.intersectObjects(wingMeshes)[0];if(hit)pick(hit.object.userData.u);});
canvas.addEventListener('wheel',function(e){e.preventDefault();zoomBy(e.deltaY>0?1.1:0.9);},{passive:false});
window.addEventListener('keydown',function(e){if(!st.u||st.mode!=='unit')return;if(e.target&&e.target.tagName==='INPUT')return;if(e.key==='ArrowUp'){setFloor(st.f+1);e.preventDefault();}if(e.key==='ArrowDown'){setFloor(st.f-1);e.preventDefault();}});

(function(){var U=units.filter(function(u){return u.t.id===108&&u.ho===3;})[0];st.u=U;mark(U,true);st.f=mid(U);ui.dong=U.t;ui.area=U.area;ui.zone=0;mode('over');render();hud();if(isM())setSheet(true);})();   // 처음에는 '전체'에서 구역을 고르게 한다. 휴대폰은 구역 버튼이 든 아래 창을 열어 둔다
window.__f=function(d){return units.filter(function(u){return u.t.id===d;}).map(function(U){return U.ho+'호 '+U.fac.map(function(F){return dirName(F.brg)+Math.round(F.len);}).join('/');}).join('  ');};
window.__t=function(d,h,f,m){var U=units.filter(function(u){return u.t.id===d&&u.ho===h;})[0];pick(U);if(f)setFloor(f);if(m)mode(m);return U.fac.map(function(F,i){U.cur=i;var r=analyse(U,st.f);U.cur=0;return dirName(F.brg)+':'+r.river+(r.nam?'N':'');}).join(' ');};
window.__mv=MV;
window.__v=function(y,p,d,t){st.yaw=y;st.pitch=p;st.dist=d;var T=t&&towers.filter(function(q){return q.id===t;})[0];st.cx=T?T.x:30*K2;st.cz=T?T.z:20*K2;dirty=true;};
window.__go=function(cx,cz,d,y,p){st.cx=cx;st.cz=cz;st.dist=d;if(y!=null)st.yaw=y;if(p!=null)st.pitch=p;mode('over');};
window.__zone=goZone;window.__st=st;window.__LU=LU;
window.__t3=function(d,k,f,m){var T=towers3.filter(function(q){return q.id===d;})[0],U=T.units[k||0];pick(U);if(f)setFloor(f);if(m)mode(m);return U.area+' '+U.name+' | '+U.fac.map(function(F,i){U.cur=i;var r=analyse(U,st.f);U.cur=0;return dirName(F.brg)+Math.round(F.len)+':'+r.river+(r.nam?'N':'');}).join(' ');};
frame();
}

/* 자료 불러오기: data/base.json(+ data/z3.json) → BASE */
(function(){
  var err=document.getElementById('err'),ld=document.getElementById('load');
  function fail(m){if(ld)ld.style.display='none';err.textContent=m;err.style.display='grid';}
  if(!window.THREE){fail('이 브라우저에서 3D(WebGL)를 켤 수 없습니다. 크롬이나 엣지 최신 버전에서 열어 주세요.');return;}
  fetch('data/base.json').then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(R){
    var B={apt:[],city:[],dist:[],bridges:{},ramps:[],depts:[],farb:[]};
    R.forEach(function(q){
      if(q.t==='meta'){for(var k in q)if(k!=='t')B[k]=q[k];}
      else if(q.t==='grid')B.grid=q.v;
      else if(q.t==='site'){B.site=q.p;B.z2={p:q.zone,area:q.area};}
      else if(q.t==='river'){B.rv=q.rv;B.hwc=q.hwc;}
      else if(q.t==='wide')B.wide=q;
      else if(q.t==='farbridge')B.farb.push(q);
      else if(q.t==='bridge')B.bridges[q.id]=q;
      else if(q.t==='ramp')B.ramps.push(q);
      else if(q.t==='dept')B.depts.push(q);
      else if(q.t==='dist')B.dist.push(q);
      else if(q.t==='apt')B.apt.push(q);
      else if(q.t==='city')B.city.push(q);});
    return B;
  },function(e){fail('지도 자료를 불러오지 못했습니다. 새로 고침해 주세요.');return null;}).then(function(B){
    if(!B)return null;      // 3구역 재건축 자료(없거나 못 받으면 3구역은 현재 건물로 보인다)
    return fetch('data/z3.json').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}).then(function(z){B.z3=z&&z.t&&z.t.length?z:null;return B;});
  }).then(function(B){
    if(!B)return;if(ld)ld.style.display='none';
    try{main(B);}catch(e){fail('화면을 그리는 중 문제가 생겼습니다. 새로 고침해 주세요.');throw e;}
  });
})();
