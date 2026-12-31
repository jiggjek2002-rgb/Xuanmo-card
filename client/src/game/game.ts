// @ts-nocheck
// Copied verbatim from the previous static Space (xuan-mo-qia-pai-dui-zhan v8),
// wrapped in startCopiedGame() so it bundles as a module. Only persistence
// (deck/sound -> backend actions via window.__XM_* hooks) and character art
// paths (window.__XM_IMGS__) were rewired; all rules/effects/AI/sound/layout
// code is the original.
export function startCopiedGame() {
"use strict";
/* ================= 資料 ================= */
var CHARS = [
  {id:"baiqin",  name:"白琴",   pow:2, hp:5, color:"#a8322e", img:(window.__XM_IMGS__||{}).baiqin||null},
  {id:"mohan",   name:"墨寒",   pow:3, hp:3, color:"#4c4356", img:(window.__XM_IMGS__||{}).mohan||null,
   portraitImg:(window.__XM_IMGS__||{}).mohanPortrait||null, portraitPos:"50% 0%", tilePos:"50% 5%", battlePos:"50% 14%"},
  {id:"qingluo", name:"青蘿", pow:1, hp:5, color:"#35755a", img:(window.__XM_IMGS__||{}).qingluo||null, artPos:"50% 8%",
   portraitImg:(window.__XM_IMGS__||{}).qingluoPortrait||null, portraitPos:"54% 0%", tilePos:"54% 5%", battlePos:"54% 10%",
   avatarImg:(window.__XM_IMGS__||{}).qingluoPortrait||null, avatarPos:"63% 1%", avatarSize:"160% auto"},
  /* portraitImg 為標準立繪（2026-12-29 九娘、墨寒，2026-12-30 青蘿主要人設圖）：
     組牌人物被動卡＋弟子介紹大立繪用 portraitPos 裁切；戰鬥畫面
     弟子格（準備區＋戰場格、敵我雙方）也換標準立繪，寬格以臉部
     為主用 tilePos／battlePos 裁切不切頭。白琴無 portraitImg，戰鬥格
     維持 img 原圖；菱形頭像除青蘿以 avatarImg 同步新圖外、一般卡圖
     仍用 img，不跟著換（卡牌專屬圖不動）。 */
  {id:"jiuniang",name:"九娘",   pow:2, hp:4, color:"#9a742f", img:(window.__XM_IMGS__||{}).jiuniang||null,
   portraitImg:(window.__XM_IMGS__||{}).jiuniangPortrait||null, portraitPos:"47% 0%", tilePos:"50% 3%", battlePos:"50% 12%"},
  {id:"shoujian",name:"守劍人", pow:2, hp:4, color:"#3d5a73", img:(window.__XM_IMGS__||{}).shoujian||null}
];
/* 人物被動（組牌卡池第一張人物卡只能看用，2026-12-29）：
   基礎身材取 CHARS 的 pow/hp；desc 為被動全文，awake 為覺醒牌
   追加的被動（小字附上）。不進牌組、不計張數。 */
var CHAR_PASSIVES = {
  baiqin:{name:"天地合一",
    desc:"天地合一，每次提升境界時獲得 1 層，共 13 層。\n累積3層：+1/+1。\n累積6層：+1/+1，獲得堅守。\n累積9層：+2/+2。\n累積13層：+3/+3，移入戰場獲得先攻。",
    awake:"覺醒追加：對敵方掌門造成傷害時 +1 層（每回合一次）。"},
  mohan:{name:"殘墨",
    desc:"每次攻擊後 +1 鼓舞（鼓舞於出擊時消耗，每點力量 +1）。",
    awake:"覺醒追加：每次造成傷害後 +1 鼓舞。"},
  qingluo:{name:"山色入懷",
    desc:"回合結束時，戰場我方弟子回復 1 點；滿血改為 +1 護甲。",
    awake:"覺醒《山色入懷》：+1/+1，立即我方全體弟子回復 2；被動強化：回合結束時戰場我方弟子回復 2；我方弟子溢出治療轉為等量護甲。"},
  jiuniang:{name:"議價",
    desc:"回合開始 +1 銀兩。",
    awake:"覺醒追加：每花 2 銀兩抽 1 張。"},
  shoujian:{name:"守劍",
    desc:"三架勢：破鋒、破法、破陣。自己回合開始選擇架勢；覺醒前每回合清除重選，覺醒後保留並可疊加。響應只在敵方回合發動，不耗靈火。",
    awake:"覺醒《真劍覺醒》：+3/+3。每個回合開始（含敵方回合）第一張斬牌瞬發。立即三選一獲得一張斬牌複製。"}
};
/* 弟子介紹專頁的介紹文字（2026-12-29）：四人皆為完整
   特色／打法／弱點／組牌建議全文。身材與被動分別取 CHARS 與
   CHAR_PASSIVES，不在此重複。 */
var CHAR_INTROS = {
  baiqin:'<p>白琴——後期成長型主 C＋前排牆，整隊圍繞她疊「天地合一」13 層運轉，疊滿就是一劍定勝負。</p>'
    +'<p><span class="rosterHead">特色</span><br>'
    +'・天地合一疊層：13 層累計里程碑——3 層 +1/+1、6 層再 +1/+1 且獲得堅守、9 層 +2/+2、13 層 +3/+3 且入場先攻。滿層基礎身材 9/12（覺醒後 10/13），越打越厚。<br>'
    +'・6 層手動站場：累積 6 層獲得堅守（未滿 6 層不能堅守），之後可手動拖曳堅守進場，不耗靈火、不佔出擊次數；升至 6 層當下、回合開始與重傷復活都不會自動進場，要自己拖，靈火全留給出牌——這是她從核心變成牆的轉折點。<br>'
    +'・疊層手段齊全：每提升一境 +1 層（含開局自動一境，開局即 1 層，升至三境共保底 3 層）、《太白出鞘》瞬發 +1 層抽戰鬥牌、《落雪劍意》站場回合結束 +1 層、《十二樓五城》入場 +1 層且打出立即進場、覺醒後打掌門 +1 層、《踏雪無痕》斬殺 +1 層、《玉京劍勢》追擊擊敗對方弟子 +1 層。<br>'
    +'・三境雙終結：《落雪十三劍》擲骰（3）投射 1 點物理傷害、共擲 13 次清場壓血；《一劍開天門》依層數貫穿／遠程／爆擊，13 層時每回合牌庫頂保證一張。</p>'
    +'<p><span class="rosterHead">打法思路</span><br>'
    +'・前期白琴開局自動一境，優先升她。形態站場疊層，隊友保護她養成，門戶別空。<br>'
    +'・中期二境覺醒《天上白玉京》立即 +1 層，之後打掌門也疊層；6 層後手動堅守站場，靈火拿去打其他三人的牌滾資源。<br>'
    +'・後期 9 層起《一劍開天門》帶爆擊，13 層先攻入場＋每回合保證天門；《落雪十三劍》先壓全場血量再天門收尾。</p>'
    +'<p><span class="rosterHead">弱點</span>：養成期長，6 層前只是普通弟子，被集火重傷斷節奏；怕封印和冰凍，被凍住時出擊、堅守與自己的牌全停擺；三境牌吃層數，沒疊起來強度打折；《落雪劍意》與《十二樓五城》同為形態互相覆蓋，要看缺牆還是缺攻。</p>'
    +'<p><span class="rosterHead">組牌建議</span>：覺醒×2、《太白出鞘》×2、《一劍開天門》×2，剩下在《十二樓五城》《落雪十三劍》《踏雪無痕》之間取捨。</p>',
  mohan:'<p>墨寒——鼓舞引擎＋法術點殺的進攻核心，越打越兇，靠攻擊滾出爆發回合。</p>'
    +'<p><span class="rosterHead">特色</span><br>'
    +'・殘墨鼓舞：每次攻擊後 +1 鼓舞，出擊時消耗全部鼓舞、每點 +1 力量。3/3 的身材打幾下就變成斬殺線，敵方不敢放她站場。<br>'
    +'・鼓舞不只自用：《掠鋒》依鼓舞總量打指定弟子（上限 7）且不消耗，《踏影》瞬發墨寒先 +1 鼓舞再把全部鼓舞轉給隊友還回手影畫——白琴吃鼓舞出擊一劍斬殺，墨寒自己也能掠鋒點人。<br>'
    +'・冰凍控制：《寒霜》墨寒先 +2 護甲再攻擊，打中弟子凍一回合（不能出擊不能用牌），追加 2 點法術再凍另一人；第一下打到掌門直接凍掌門，全隊一回合不能出擊。<br>'
    +'・全場爆發：《萬緒歸一》形態出擊消耗全部鼓舞，逐點隨機投射全場（含自己人與雙方掌門）；《殘墨盡染》全角色（墨寒本人除外）2 點法術、每打中一個 +2 鼓舞，清場同時把鼓舞灌滿。</p>'
    +'<p><span class="rosterHead">打法思路</span><br>'
    +'・前期一境《柳葉飛刀》點殺抽牌、《笑面書生》形態拿一閃免費出擊滾鼓舞，別讓她閒著——沒攻擊就沒鼓舞。<br>'
    +'・中期覺醒《殘墨萬緒抄》立即 +2 鼓舞，之後造成傷害也 +1，滾雪球加速；《寒霜》凍對方核心或凍掌門開門戶，配合白琴出擊打臉。<br>'
    +'・後期鼓舞攢到 5 點以上找機會——《掠鋒》點掉站場牆、《萬緒歸一》全場投射收殘血，或《踏影》全轉白琴一劍定勝負；《殘墨盡染》在雙方場面鋪滿時打出。</p>'
    +'<p><span class="rosterHead">弱點</span>：身材脆，3/3 被點殺就重傷，要靠青蘿奶和復活保；鼓舞怕拖，被冰凍、封印或不給攻擊機會引擎熄火；全場傷害不分敵我，血量管理不好是自殺；投射隨機，關鍵斬殺可能打偏。</p>'
    +'<p><span class="rosterHead">組牌建議</span>：覺醒×2、《掠鋒》×2、《寒霜》×2，剩下《踏影》《萬緒歸一》各 1——全押爆發就《殘墨盡染》帶滿，怕脆就多帶《柳葉飛刀》。</p>',
  qingluo:'<p>青蘿——控制＋續航的輔助核心，自己不打傷害，靠鎖場和奶量把對手耗死。</p>'
    +'<p><span class="rosterHead">特色</span><br>'
    +'・封印鎖場：《藤縛》一境可指定敵我任一弟子（零境未登場、重傷不可指定）：準備區的拖進所屬方戰場封印、已在戰場的原地封印，鎖住戰場格到下個該方回合結束，出擊手換不下來；解套只有召喚物擠回去，打出後還抽 1 張牌過牌。拖敵方脆皮站場挨打，或把自家坦克釘在戰場當牆。<br>'
    +'・護甲＋治療雙續航：《回春訣》回血帶護甲、《藤鞭》追擊自帶3護甲站場、《蒼翠結界》結界卡生成耐久 6 的結界、入場給護甲且每回合結束戰場回復 2，無唯一標籤可多個並存疊回復，覺醒後溢出治療全轉護甲，奶不浪費。<br>'
    +'・復活保險：《青囊》二境滿血復活、《萬木逢春》瞬發半血復活二選一全體回5，核心死了立刻拉回。<br>'
    +'・三境引擎：《萬物生輝》入場＋每回合結束全角色（含掌門）回3，站得住就是無限續航。</p>'
    +'<p><span class="rosterHead">打法思路</span><br>'
    +'・前期青蘿升一境優先，《藤縛》鎖對方準備區最弱的一境以上弟子，配合出擊打戰場格點掉（零境未登場，藤縛也不能指定），打出抽 1 張不虧手牌；自家戰場空著時也能把坦克拖進去封印站牆；《藤鞭》帶護甲追擊站場當牆。<br>'
    +'・中期覺醒後被動戰場回2＋溢出轉甲，站場弟子越打越厚；《青囊》留給白琴／墨寒核心重傷時滿血拉回。<br>'
    +'・後期《萬物生輝》開引擎，《萬木逢春》瞬發捏著救急，拖到白琴疊滿層或墨寒鼓舞成形收尾。</p>'
    +'<p><span class="rosterHead">弱點</span>：自己幾乎沒傷害，隊友被壓制翻不了盤；過牌只靠《藤縛》抽 1 張，手牌運轉仍靠九娘；怕爆發一回合打穿；《蒼翠結界》不佔形態、可與《萬物生輝》並存，但被動觸發時耐久 -1、掌門受傷同步扣耐久，門戶被打穿時結界跟著碎。</p>'
    +'<p><span class="rosterHead">組牌建議</span>：《藤縛》×2、《萬物生輝》×2、覺醒×1、《青囊》×1～2，剩下在《回春訣》《藤鞭》《萬木逢春》之間取捨。</p>',
  jiuniang:'<p>九娘——奸商資源流，全隊的錢包和抽牌引擎，自己不打人，靠銀兩把對手買到破產。</p>'
    +'<p><span class="rosterHead">特色</span><br>'
    +'・議價生銀：每回合開始 +1 銀兩，《鑑寶》擲骰再賺銀抽牌還可能 +1 臨時靈火，資源永遠比對方多一截。<br>'
    +'・銀兩換場面：《壓價》2 銀擲骰逼對方棄牌；三境《心理戰》共花 10 銀依序發動——先花 5 銀指定敵方弟子，敵手牌有其專屬牌就隨機一張洗回牌庫、該弟子 -2/-2（重傷後恢復），再花 5 銀指定我方弟子，牌庫有其專屬牌就抽一張、該弟子 +2/+2（同樣重傷後恢復），任一段沒成功銀照扣。覺醒後每花 2 銀還抽 1 張——花錢同時過牌，越花越有。<br>'
    +'・保鑣站場：《雇傭兵》召喚 2/2 保鑣進戰場守門戶，打人還回 2 銀；也是全隊唯一的召喚物，能把被《藤縛》封印的隊友擠回來解套。<br>'
    +'・黑市之主：三境形態 5/7，入場 +3 銀並花 3 銀三選一拍賣（落櫻訣全隊增益／誅仙劍 5 點點殺／番天印全體 2 點），之後每累計花 3 銀隨機 3 點法術打敵方；《坐地起價》一境法術，先花銀最多買兩張商品衍生牌《天機鏡》《金算盤》《乾坤袋》（銀不足買幾張算幾張），之後逐張打出各 +3 銀、買滿淨賺 4 銀。</p>'
    +'<p><span class="rosterHead">打法思路</span><br>'
    +'・前期一境《鑑寶》滾銀抽牌、《坐地起價》買商品占卜調牌序再賣回賺銀，《雇傭兵》保鑣守門戶，九娘本人躲準備區生錢，別讓她上戰場。<br>'
    +'・中期覺醒《萬寶閣主》+3 銀開花錢抽牌循環，《壓價》拆對方關鍵牌——對手手牌越少越被動；同時開始攢銀，為三境《心理戰》的 10 銀門檻做準備。<br>'
    +'・後期三境《黑市之主》上場，拍賣三選一解當下場面，之後每花 3 銀一發隨機砲；《心理戰》攢滿 10 銀依序退敵手牌削弱、抽我方專屬牌增益，覺醒在身時花 10 銀還順帶抽一波牌；《坐地起價》先花銀買衍生牌占卜調牌序、打出再三倍賣回淨賺銀，把黑市砲和拍賣一起餵滿。</p>'
    +'<p><span class="rosterHead">弱點</span>：本體脆，2/4 被點殺就斷銀兩來源，保鑣和青蘿要保她；節奏慢，銀兩要攢、花錢要兩張牌才觸發黑市砲，前期被快攻壓門戶來不及；鑑寶、壓價擲骰與黑市砲隨機目標不穩；怕棄牌和冰凍，手牌被拆或本人被凍引擎停擺。</p>'
    +'<p><span class="rosterHead">組牌建議</span>：覺醒×2、《鑑寶》×2、《黑市之主》×2，剩下《雇傭兵》《坐地起價》各 1——怕快攻就多帶保鑣，全押後期就《心理戰》帶滿（需攢滿 10 銀才打得出來）。</p>',
  shoujian:'<p>守劍人——架勢反擊的守勢核心，站上戰場後用破鋒、破法、破陣回應敵方回合。</p>'
    +'<p><span class="rosterHead">特色</span><br>'
    +'・三架勢：破鋒擋戰場攻擊並反擊，破法先手追擊施術者，破陣在對方回合結束時門戶大開則爆擊掌門。<br>'
    +'・斬牌：破鋒接斬地（必殺）、破法接斬天、破陣接斬人。斬牌也可當一般戰鬥牌打出。<br>'
    +'・橫劍形態可堅守站場；護劍陣給我方偏斜與進場護甲；萬劍共鳴讓破系列響應多打一次。</p>'
    +'<p><span class="rosterHead">打法思路</span><br>'
    +'・先讓守劍人上場，再依敵方習慣選架勢。保留靈火才能在響應時打出斬牌。<br>'
    +'・覺醒後架勢可疊加，第一張斬牌瞬發，零火也能響應。</p>'
    +'<p><span class="rosterHead">弱點</span>：沒有天生堅守，要靠橫劍、出擊或破陣站場；準備區吃不到破鋒與破法；遠程從準備區打來不觸發破鋒。</p>'
    +'<p><span class="rosterHead">組牌建議</span>：斬地、斬天、斬人與真劍覺醒優先，其餘在流轉、橫劍、護劍陣、萬劍共鳴之間取捨。</p>'
};
var FORMS = {
  "falling-snow":{name:"落雪劍意", pow:1, hp:7},
  "twelve-towers":{name:"十二樓五城", pow:2, hp:6},
  "smiling":{name:"笑面書生", pow:2, hp:4},
  "myriad":{name:"萬緒歸一", pow:3, hp:5},
  /* 萬物生輝：青蘿三境形態 3/8，入場全員回 3、回合結束被動
     全員回 3（2026-12-29 取代一境形態青藤衣） */
  "vine-armor":{name:"萬物生輝", pow:3, hp:8},
  "cunning-merchant":{name:"奸商本色", pow:2, hp:6},
  /* 黑市之主：SSR 形態身材 5/7＝九娘基礎 2/4＋形態期間 +3/+3，
     不是永久強化；覺醒等永久強化照一般形態規則疊加其上，
     形態被取代或重傷後 +3/+3 隨形態一併失效 */
  "black-market":{name:"黑市之主", pow:5, hp:7},
  "heng-jian":{name:"橫劍", pow:2, hp:6},
  "wan-jian":{name:"萬劍共鳴", pow:5, hp:4}
};
/* target: null | enemyChar | anyChar(藤縛指定敵我任一弟子，準備區或戰場) | allyChar | shadowStep(兩段) | frostSecond | mindWar(兩段指定：先敵方弟子、再我方弟子) | springAllChoice(萬木逢春二擇一，無重傷直接回復) | downAllyChoice(青囊指定重傷弟子，多名跳選擇) | blackMarketChoice(拍下商品三選一) */
/* num:[力量,護甲/生命]（2026-12-29 卡面數值統一）：戰鬥牌 +x/+x
   （力量/護甲，結算值見 playCard 各 case 的 bonus/armor，須同步）；
   覺醒牌 +x/+x（永久力量/生命，墨寒 +0/+2 照現行）；形態牌身材
   取 FORMS、人物被動卡取 CHARS，皆 x/x；法術牌不帶 num、不顯示數字。 */
var CARDS = [
  /* 白琴 */
  {id:"snow-sword", char:"baiqin", realm:1, type:"戰鬥", name:"踏雪無痕", num:[2,0], desc:"若擊敗敵方戰場弟子，獲得 1 層天地合一。"},
  {id:"taibai", char:"baiqin", realm:1, type:"法術", name:"太白出鞘", instant:1, desc:"瞬發。獲得 1 層天地合一，從牌庫抽 1 張戰鬥牌（沒有則抽 1 張任意牌）。"},
  {id:"falling-snow", char:"baiqin", realm:1, type:"形態", name:"落雪劍意", desc:"白琴在戰場時，回合結束獲得 1 層天地合一。"},
  {id:"jade-capital", char:"baiqin", realm:2, type:"法術", name:"天上白玉京", awake:1, num:[1,1], desc:"追加被動：對敵方掌門造成傷害時 +1 層（每回合 1 次）。立即 +1 層。"},
  {id:"twelve-towers", char:"baiqin", realm:2, type:"形態", name:"十二樓五城", desc:"打出時立即移入戰場（不攻擊）。白琴移入戰場時 +1 層天地合一（每回合一次）。"},
  {id:"jade-sword", char:"baiqin", realm:2, type:"戰鬥", name:"玉京劍勢", target:"enemyChar", num:[3,0], desc:"追擊：移入戰場後攻擊指定敵方弟子。若擊敗對方弟子，獲得 1 層天地合一。"},
  {id:"thirteen", char:"baiqin", realm:3, type:"法術", name:"落雪十三劍", desc:"擲骰（3）：投射 1 點物理傷害，共擲 13 次。"},
  {id:"heaven-gate", char:"baiqin", realm:3, type:"戰鬥", name:"一劍開天門", ssr:1, num:[0,0], desc:"依天地合一層數：3 層貫穿、6 層遠程、9 層爆擊、13 層每回合開始置於牌庫頂。"},
  /* 墨寒 */
  {id:"leaf-knife", char:"mohan", realm:1, type:"法術", name:"柳葉飛刀", target:"enemyChar", desc:"對指定敵方弟子造成 2 點法術傷害，抽 1 張牌。"},
  {id:"shadow-step", char:"mohan", realm:1, type:"法術", name:"踏影", instant:1, target:"shadowStep", desc:"瞬發。墨寒 +1 鼓舞，然後將一名我方弟子的全部鼓舞轉移給另一名我方弟子。影畫：再獲得一張踏影到手牌（回合結束消失）。"},
  {id:"smiling", char:"mohan", realm:1, type:"形態", name:"笑面書生", desc:"使用時立即獲得一閃（下一次出擊免費）。"},
  {id:"pluck", char:"mohan", realm:2, type:"法術", name:"掠鋒", target:"enemyChar", desc:"按我方鼓舞總值對指定敵方弟子造成法術傷害，最高 7 點。不消耗鼓舞。"},
  {id:"ink-awaken", char:"mohan", realm:2, type:"法術", name:"殘墨萬緒抄", awake:1, num:[0,2], desc:"追加被動：每次造成傷害後 +1 鼓舞。立即 +2 鼓舞。"},
  {id:"frost", char:"mohan", realm:2, type:"戰鬥", name:"寒霜", target:"frostSecond", num:[0,2], desc:"獲得 2 點護甲。造成傷害後冰凍目標（打中掌門則冰凍掌門）；再指定另一名敵方弟子受 2 點法術傷害，若造成傷害也冰凍。"},
  {id:"myriad", char:"mohan", realm:3, type:"形態", name:"萬緒歸一", desc:"出擊時消耗所有鼓舞，逐點隨機投射全場目標 1 點（含自己人與雙方掌門，墨寒本人除外）。"},
  {id:"ink-dye", char:"mohan", realm:3, type:"法術", name:"殘墨盡染", ssr:1, desc:"SSR法術：全場所有目標（含雙方掌門與自己人，墨寒本人除外）各受 2 點法術傷害，每命中一個 +2 鼓舞。"},
  /* 青蘿（一境 3、二境 3、三境 2；2026-12-29 三境戰鬥牌斷藤劍移除，
     換一境法術藤縛，卡池依境界排序） */
  {id:"spring", char:"qingluo", realm:1, type:"法術", name:"回春訣", target:"allyChar", desc:"指定我方弟子回復 3 點生命；擲骰 ≥3 再獲得 2 點護甲（護甲於己方回合開始時消散）。"},
  {id:"vine-whip", char:"qingluo", realm:1, type:"戰鬥", name:"藤鞭", target:"enemyChar", num:[0,3], desc:"追擊：移入戰場後攻擊指定敵方弟子（護甲於己方回合開始時消散）。"},
  {id:"vine-bind", char:"qingluo", realm:1, type:"法術", name:"藤縛", target:"anyChar", desc:"將指定弟子拖入其所屬方戰場封印。結算後，抽 1 張牌。"},
  {id:"mountain-awaken", char:"qingluo", realm:2, type:"法術", name:"山色入懷", awake:1, num:[1,1], desc:"被動強化：回合結束時戰場我方弟子回復 2 點；我方弟子溢出治療轉為等量護甲。立即我方全體弟子回復 2 點。"},
  {id:"herb-bag", char:"qingluo", realm:2, type:"法術", name:"青囊", target:"downAllyChoice", desc:"指定一名重傷調息中的我方弟子，立即以滿血復活至準備區。"},
  {id:"verdant", char:"qingluo", realm:2, type:"結界", name:"蒼翠結界", target:"allyChar", desc:"生成結界（6）。入場：指定我方弟子 +2 護甲。被動：回合結束，戰場我方弟子回復 2 生命。"},
  {id:"spring-all", char:"qingluo", realm:3, type:"法術", name:"萬木逢春", ssr:1, instant:1, target:"springAllChoice", desc:"瞬發。SSR法術，二擇一：我方全體弟子回復 5 點生命；或重傷調息中的我方弟子立即以半血復活至準備區。"},
  {id:"vine-armor", char:"qingluo", realm:3, type:"形態", name:"萬物生輝", desc:"入場：我方每個角色回復 3 點生命。被動：我方回合結束時，我方每個角色回復 3 點生命。"},
  /* 九娘（一境 3、二境 3、三境 2；2026-12-29 平衡調整：坐地起價
     三境→一境、最多買兩個商品；心理戰一境→三境、依序兩段共花
     10 銀，卡池依境界排序。crop 固定各卡原裁切，排序變動不漂移） */
  {id:"appraise", char:"jiuniang", realm:1, type:"法術", name:"鑑寶", crop:0, desc:"擲骰：1 獲得 1 銀兩；2–5 獲得 1 銀兩並抽 1 張；6 獲得 2 銀兩、抽 1 張並 +1 臨時靈火。"},
  {id:"mercenary", char:"jiuniang", realm:1, type:"法術", name:"雇傭兵", crop:1, desc:"在戰場召喚一個 2/2 保鑣（衍生物）佔據戰鬥區，擋攻擊並反擊；保鑣造成傷害時九娘 +2 銀兩。保鑣被擊敗或被我方弟子取代時消失，不回準備區。"},
  {id:"price-gouge", char:"jiuniang", realm:1, type:"法術", name:"坐地起價", instant:1, crop:3, desc:"瞬發。依序買牌 2 次，每次花 1 銀兩，隨機買入 1 張衍生牌進手牌；銀兩不足即終止後續購買。衍生牌打出時 +3 銀兩。"},
  {id:"wanbao-awaken", char:"jiuniang", realm:2, type:"法術", name:"萬寶閣主", awake:1, num:[1,1], crop:4, desc:"追加被動：每消耗 2 銀兩抽 1 張。立即 +3 銀兩。"},
  {id:"haggle", char:"jiuniang", realm:2, type:"法術", name:"壓價", crop:5, desc:"消耗 2 銀兩，擲骰：1 雙方各隨機棄 1 張手牌；2–5 敵方隨機棄 1 張；6 敵方隨機棄 1 張，我方抽 1 張。"},
  {id:"cunning-merchant", char:"jiuniang", realm:2, type:"形態", name:"奸商本色", crop:6, desc:"被動：雙方每打出一張牌，九娘 +1 銀兩。"},
  {id:"mind-war", char:"jiuniang", realm:3, type:"法術", name:"心理戰", target:"mindWar", crop:2, desc:"花費 5 銀兩指定敵方弟子：其一張專屬牌從敵方手牌洗回牌庫，該弟子 -2/-2。再花費 5 銀兩指定我方弟子：從牌庫抽其一張專屬牌，該弟子 +2/+2。"},
  {id:"black-market", char:"jiuniang", realm:3, type:"形態", name:"黑市之主", ssr:1, target:"blackMarketChoice", crop:7, desc:"被動：形態在場時，每花費 3 銀兩，隨機對敵方弟子或掌門彈射 3 點法術傷害。立即 +3 銀兩，並花 3 銀兩拍下商品三選一：功法《落櫻訣》／神器《誅仙劍》／神器《番天印》。"},
  /* 守劍人：一境 3、二境 2、三境 3 */
  {id:"zhan-di", char:"shoujian", realm:1, type:"戰鬥", name:"斬地", num:[0,0], desc:"必殺。破鋒響應時可自動打出。"},
  {id:"liu-zhuan", char:"shoujian", realm:1, type:"法術", name:"流轉", instant:1, desc:"瞬發。立即觸發一次被動，三選一架勢，並抽 1 張卡。"},
  {id:"heng-jian", char:"shoujian", realm:1, type:"形態", name:"橫劍", desc:"獲得堅守。"},
  {id:"zhan-tian", char:"shoujian", realm:2, type:"戰鬥", name:"斬天", num:[2,0], desc:"破法響應後可自動打出。響應時該次戰鬥免疫物理傷害。"},
  {id:"hu-jian-zhen", char:"shoujian", realm:2, type:"結界", name:"護劍陣", target:"allyChar", desc:"生成結界（6）。入場：指定我方弟子賦予偏斜。被動：我方弟子進入戰場時獲得 2 點護甲。"},
  {id:"zhan-ren", char:"shoujian", realm:3, type:"戰鬥", name:"斬人", num:[5,0], desc:"破陣響應後可自動打出並爆擊。主動打出不爆擊。"},
  {id:"true-sword", char:"shoujian", realm:3, type:"法術", name:"真劍覺醒", awake:1, ssr:1, num:[3,3], target:"slashCopy", desc:"追加被動：每個回合開始，含敵方回合，該回合第一張斬牌瞬發。立即三選一獲得一張斬牌。"},
  {id:"wan-jian", char:"shoujian", realm:3, type:"形態", name:"萬劍共鳴", desc:"入場：移入戰場。被動：破鋒、破法、破陣的響應多打一次。"},
];
/* 坐地起價的衍生牌（2026-12-29 平衡調整：一境法術、最多買兩個
   商品）：先花銀兩買牌——坐地起價打出時依序買 2 次，每次花 1 銀兩
   隨機買入 1 張進手牌，任一次銀兩不足即終止後續購買（已買到的
   保留）；買到的牌打出時 +3 銀兩、不再花銀（買滿 2 張共花 2 銀、
   打出賺回 6 銀、淨賺 4 銀）。買牌花費走 spendSilver，計入黑市之主
   累計與覺醒抽牌累計。不進牌組、不能組牌（受手牌上限 10）；無靈火
   消耗、不佔用本回合瞬發免費名額，藍色流光邊框常亮；打出後消失、不進棄牌
   堆，被隨機棄掉同樣消失。realm 1 只作卡面火苗顯示，打出不檢查
   境界（九娘重傷／零境仍不可打，與其他牌一致）。
   占卜（2）：查看牌庫頂 2 張，可選 0~2 張洗回牌庫，未選的留在牌庫頂，
   可拖曳調整先後順序（最左邊是牌庫頂、下一張抽到）。 */
var TOKEN_CARDS = [
  {id:"token-enemy-scry", char:"jiuniang", realm:1, type:"法術", name:"天機鏡", instant:1, token:1, free:1, crop:1,
   desc:"衍生牌・無消耗。打出時 +3 銀兩。占卜（2）：查看敵方牌庫最上面 2 張，可選任意張洗回敵方牌庫，未選的留在牌庫頂、可調整順序。"},
  {id:"token-ally-scry", char:"jiuniang", realm:1, type:"法術", name:"金算盤", instant:1, token:1, free:1, crop:5,
   desc:"衍生牌・無消耗。打出時 +3 銀兩。占卜（2）：查看自己牌庫最上面 2 張，可選任意張洗回自己牌庫，未選的留在牌庫頂、可調整順序。"},
  {id:"token-draw-shuffle", char:"jiuniang", realm:1, type:"法術", name:"乾坤袋", instant:1, token:1, free:1, crop:3,
   desc:"衍生牌・無消耗。打出時 +3 銀兩。抽 1 張牌，再從手牌選 1 張洗回自己牌庫。"}
];
var CARD_BY_ID = {}; CARDS.forEach(function(c){ CARD_BY_ID[c.id]=c; });
TOKEN_CARDS.forEach(function(c){ CARD_BY_ID[c.id]=c; });
/* 稀有度框色（2026-12-29 使用者裁決）：R＝藍框、SR＝紫框、
   SSR＝金框，且只有 SSR 可以是金框。SR 共 9 張逐張列明如下；
   SSR 沿用卡定義 ssr:1（每位弟子一張，共 4 張）；其餘所有卡
   （含衍生牌、選牌擬卡）一律 R。影畫複製卡用原卡 def，
   自動跟隨原卡稀有度。所有卡面（手牌／預覽／組牌池／已選
   托盤／選牌・占卜彈窗）共用 rarityClass，樣式見 gameCss
   末段「稀有度框色」。人物被動卡不是牌，不掛稀有度，
   改中性雙框。 */
var SR_CARD_IDS = {
  "thirteen":1, "jade-capital":1, "twelve-towers":1,   /* 白琴 */
  "ink-awaken":1, "pluck":1,                            /* 墨寒 */
  "mountain-awaken":1, "verdant":1,                     /* 青蘿 */
  "wanbao-awaken":1, "price-gouge":1,                   /* 九娘 */
  "liu-zhuan":1, "heng-jian":1, "hu-jian-zhen":1        /* 守劍人 */
};
function cardRarity(def){
  return def.ssr?"SSR":(SR_CARD_IDS[def.id]?"SR":"R");
}
function rarityClass(def){ return " rarity"+cardRarity(def); }
var CHAR_BY_ID = {}; CHARS.forEach(function(c){ CHAR_BY_ID[c.id]=c; });
var REALM_TXT = ["零境","一境","二境","三境"];
/* 卡面 UI 定版（2026-12-28）：插圖整張占滿、下半深色漸層透明化，文字疊在漸層上；
   境界＝左上角菱形徽章（2026-12-30 改版，見 realmDiamondHTML）。
   全部卡牌都耗 1 靈火，卡面不顯示費用；
   能免費瞬發的牌改以藍色流光邊框＋呼吸光暈表示（見 handHTML 與 gameCss 末段）。
   樣式見 gameCss.ts 末尾「卡面 UI 定版」段。 */
function flameSVG(){
  return '<svg class="flame" viewBox="0 0 24 32" aria-hidden="true">'
    +'<path class="fl-out" d="M12 1c1.2 5.4 8 9.2 8 17a8 8 0 1 1-16 0c0-5.6 4.6-8.6 6.2-13.2.9 2.4 2.2 3.9 3.8 4.8C13.4 6.4 12.7 3.4 12 1z"/>'
    +'<path class="fl-in" d="M12 12.5c.8 3.2 4.4 5.2 4.4 9a4.4 4.4 0 1 1-8.8 0c0-3 2.4-4.8 3.4-7.4.5 1.3 1.2 2.2 2.1 2.7-.4-1.6-.7-3-1.1-4.3z"/>'
    +'</svg>';
}
/* 境界火苗圖示（2026-12-28 採用三昧真火原圖）：一境＝上方最小那團、
   二境＝下方左右兩團大火、三境＝完整三火環，皆照原圖位置裁切、
   黑底轉透明（flame-r1/r2/r3.webp）；圖載不到時退回 SVG 火苗。 */
function realmFlameHTML(r){
  var src=(window.__XM_IMGS__||{})["flameR"+r];
  if(src) return '<img class="flameImg" src="'+src+'" alt="" draggable="false">';
  var s="";
  for(var i=0;i<r;i++) s+=flameSVG();
  return s;
}
/* 境界菱形徽章（2026-12-30 使用者）：牌框左上角菱形區塊，
   位置與其他徽章同一相對位置（約四分之一跨出上/左框邊，見 gameCss 末段），
   深色底＋稀有度色立體邊（斜面高光/暗面在 gameCss 末段），中間一團
   三昧真火（固定用一境那團單火，不再以火團數量表示境界），境界
   數字疊在火團上（1/2/3，描邊保可讀）；零境灰色菱形＋火團灰階
   熄滅感＋數字 0（復活擬卡等零境卡面）。整顆是 inline SVG，
   隨 --rd 尺寸等比縮放，小卡數字也清楚。手牌／預覽／組牌池／
   選牌・占卜彈窗／已選小卡共用；直式卡名下移避開菱形（gameCss
   末段 :has 規則）。戰場弟子格境界標示（realmTileBadgeHTML）不動。 */
function realmDiamondHTML(r){
  var src=(window.__XM_IMGS__||{}).flameR1;
  var flame=src
    ? '<image class="rdFlame" href="'+src+'" x="20" y="11" width="60" height="65" preserveAspectRatio="xMidYMid meet"/>'
    : '<g class="rdFlame" transform="translate(28.4,10) scale(1.8)">'
      +'<path class="fl-out" d="M12 1c1.2 5.4 8 9.2 8 17a8 8 0 1 1-16 0c0-5.6 4.6-8.6 6.2-13.2.9 2.4 2.2 3.9 3.8 4.8C13.4 6.4 12.7 3.4 12 1z"/>'
      +'<path class="fl-in" d="M12 12.5c.8 3.2 4.4 5.2 4.4 9a4.4 4.4 0 1 1-8.8 0c0-3 2.4-4.8 3.4-7.4.5 1.3 1.2 2.2 2.1 2.7-.4-1.6-.7-3-1.1-4.3z"/></g>';
  return '<span class="realmDiamond r'+r+'" role="img" aria-label="'+REALM_TXT[r]+'">'
    +'<svg viewBox="0 0 100 100" aria-hidden="true">'
    +'<polygon class="rdOuter" points="50,2.5 97.5,50 50,97.5 2.5,50"/>'
    +'<polygon class="rdInner" points="50,11 89,50 50,89 11,50"/>'
    +'<polygon class="rdSheen" points="50,11 89,50 11,50"/>'
    +'<polyline class="rdBevelLight" points="4.5,50 50,4.5 95.5,50"/>'
    +'<polyline class="rdBevelDark" points="95.5,50 50,95.5 4.5,50"/>'
    +flame
    +'<text class="rdNum" x="50" y="71">'+r+'</text>'
    +'</svg></span>';
}
/* 弟子格境界標示（2026-12-29）：只留三昧真火火苗，不顯示
   「零境／一境／二境／三境」文字；零境無火苗、不掛徽章（整格
   壓暗＋虛線邊框即是未上場狀態）。境界文字仍保留在格子的
   aria-label 供螢幕閱讀。 */
function realmTileBadgeHTML(r){
  if(r<1) return "";
  return '<span class="realmTileBadge r'+r+'" aria-hidden="true"><span class="rtFlames">'+realmFlameHTML(r)+'</span></span>';
}
/* 卡圖：白琴八張、九娘八張、墨寒《殘墨盡染》、青蘿八張（《回春訣》《藤鞭》《藤縛》《山色入懷》《青囊》《蒼翠結界》《萬木逢春》《萬物生輝》）用專屬插圖，其餘先用所屬弟子
   立繪裁切占滿，以不同裁切位置/色調區分同角色的卡，之後逐張補圖。 */
var CARD_ART = {
  "snow-sword":(window.__XM_IMGS__||{}).cardTaxue||null,
  "taibai":(window.__XM_IMGS__||{}).cardTaibai||null,
  "falling-snow":(window.__XM_IMGS__||{}).cardLuoxue||null,
  "twelve-towers":(window.__XM_IMGS__||{}).cardTwelveTowers||null,
  "jade-sword":(window.__XM_IMGS__||{}).cardYujing||null,
  "thirteen":(window.__XM_IMGS__||{}).cardThirteen||null,
  "heaven-gate":(window.__XM_IMGS__||{}).cardHeavenGate||null,
  "jade-capital":(window.__XM_IMGS__||{}).cardJadeCapital||null,
  "ink-dye":(window.__XM_IMGS__||{}).cardInkDye||null,
  "appraise":(window.__XM_IMGS__||{}).cardAppraise||null,
  "mercenary":(window.__XM_IMGS__||{}).cardMercenary||null,
  "price-gouge":(window.__XM_IMGS__||{}).cardPriceGouge||null,
  "wanbao-awaken":(window.__XM_IMGS__||{}).cardWanbaoAwaken||null,
  "haggle":(window.__XM_IMGS__||{}).cardHaggle||null,
  "cunning-merchant":(window.__XM_IMGS__||{}).cardCunningMerchant||null,
  "token-ally-scry":(window.__XM_IMGS__||{}).cardTokenAbacus||null,
  "token-enemy-scry":(window.__XM_IMGS__||{}).cardTokenMirror||null,
  "token-draw-shuffle":(window.__XM_IMGS__||{}).cardTokenPouch||null,
  "black-market":(window.__XM_IMGS__||{}).cardBlackMarket||null,
  "mind-war":(window.__XM_IMGS__||{}).cardMindWar||null,
  "spring":(window.__XM_IMGS__||{}).cardSpring||null,
  "vine-whip":(window.__XM_IMGS__||{}).cardVineWhip||null,
  "vine-bind":(window.__XM_IMGS__||{}).cardVineBind||null,
  "mountain-awaken":(window.__XM_IMGS__||{}).cardMountainAwaken||null,
  "herb-bag":(window.__XM_IMGS__||{}).cardHerbBag||null,
  "verdant":(window.__XM_IMGS__||{}).cardVerdant||null,
  "spring-all":(window.__XM_IMGS__||{}).cardSpringAll||null,
  "vine-armor":(window.__XM_IMGS__||{}).cardVineArmor||null,
  "auction-luoying":(window.__XM_IMGS__||{}).cardAuctionLuoying||null,
  "auction-zhuxian":(window.__XM_IMGS__||{}).cardAuctionZhuxian||null,
  "auction-fantian":(window.__XM_IMGS__||{}).cardAuctionFantian||null
};
/* 專屬插圖的裁切位置（未列者用 50% 42%）。踏雪無痕原圖橫式，
   人物偏左，38% 讓臉避開左上直式卡名、劍格留在右緣內。
   落雪劍意原圖人物偏左上，預裁左段保留全身與紅綾，45% 讓人物置右、臉避開卡名。
   十二樓五城預裁中段偏左（白琴左下背影＋右上仙城），45% 同時保留人物與高塔群；
   垂直 60% 只影響組牌橫式卡（手牌直式全高），讓左下背影浮出下半漸層。
   殘墨盡染原圖直式 2:3（墨寒仰頭吶喊、黑紅墨浪漩渦），臉在中央上段；
   垂直 18% 讓漩渦頂與臉完整入鏡，裁掉的是下段裂光地面，
   下半漸層文字區也更乾淨。鑑寶原圖已預裁 5:7（720×1008，九娘手持
   燃火玉璧、桌上銅錢算盤），與卡面同比例 cover 剛好填滿，
   臉／火焰／玉璧皆避開左上直式卡名與右側名牌，不需指定位置。雇傭兵原圖預裁
   5:7（720×1008，披甲保鑣持刀捧銀袋、九娘在右後），手牌直式全高；
   垂直 22% 只影響較寬的組牌卡，保留保鑣與九娘兩張臉。坐地起價原圖
   近 5:7（720×1008，九娘撥金算盤、銅錢飛舞、桌上天機鏡與乾坤袋），
   手牌直式全高；垂直 35% 只影響較寬的組牌卡，保留臉與飛錢。萬寶閣主原圖
   近 5:7（720×1008，九娘坐鎮萬寶閣、金色帳冊懸空、飛錢環繞、手持金算盤），
   手牌直式全高；垂直 30% 只影響較寬版面，保留金帳冊、臉與算盤。壓價原圖
   近 5:7（720×1008，九娘隔桌談判、指尖推銅錢、桌上骰子與燃火卷軸，
   對手背影在右緣），手牌直式全高，臉／推錢的手／骰子皆入鏡；垂直 40%
   只影響較寬版面，在臉與桌面骰子之間取中。奸商本色原圖 1140×1524
   非 5:7，置中裁 1080×1512 縮 720×1008（九娘站戰場中央撥金算盤、
   銅錢環繞、雙方交戰），手牌直式全高，臉／算盤／環繞銅錢皆入鏡；
   垂直 35% 只影響較寬版面，保留臉與算盤。
   三件商品衍生牌自坐地起價原圖裁切放大（金算盤＋手／左下銅鏡／
   右下錢袋，720×1008、放大後銳化），主體置中偏下，垂直 45%
   讓較寬版面仍保留主體。黑市之主原圖 1195×1596，置中裁
   1140×1596 縮 720×1008（九娘立黑市拍賣場中央，落櫻卷軸／
   誅仙劍／番天印三件拍品懸空環繞），手牌直式全高，臉與三件
   拍品皆入鏡；垂直 30% 只影響較寬版面，保留臉與拍品。拍賣
   三選一商品卡自黑市之主原圖裁切放大三件拍品（左上落櫻卷軸
   ＋手／右上誅仙劍＋持金幣的手／右下番天印，720×1008、放大
   後銳化），主體置中偏上，垂直 45% 讓較寬版面仍保留主體。
   心理戰原圖 1174×1569，置中裁 1121×1569 縮 720×1008（九娘
   背影雙手操控紅線、金光卷軸與令牌、兩名男子對峙），手牌直式
   全高，九娘背影與兩側人物皆入鏡；垂直 35% 只影響較寬版面，
   保留兩名男子臉與九娘髮髻雙手。回春訣原圖 1728×2304，置中裁
   1646×2304+41+0（5:7，保留青蘿臉、掌心治療綠光與右下受傷同伴）
   縮 720×1008，手牌直式全高；垂直 35% 只影響較寬版面，
   保留臉與治療綠光。藤鞭原圖 1220×1632，置中裁
   1166×1632+27+0（5:7，保留青蘿臉、持鞭手與左右藤鞭弧線）
   縮 720×1008，手牌直式全高；垂直 28% 只影響較寬版面，
   保留臉與藤鞭上弧。藤縛原圖 1157×1547，裁 1036×1450+60+0
   （5:7，俯瞰青蘿右上操控藤蔓、被困敵人左側、藤蔓封印陣置中，
   收掉下方暗坑）縮 720×1008，手牌直式全高；垂直 30% 只影響
   較寬版面，保留青蘿與被困敵人。山色入懷（覺醒）原圖
   1133×1515，置中裁 1080×1512+27+1（5:7，青蘿居中、綠光
   環繞四位同伴全體治療）縮 720×1008，手牌直式全高；垂直
   35% 只影響較寬版面，保留青蘿與同伴臉。組牌被動卡
   《山色入懷》不吃 CARD_ART，維持主人設圖。青囊原圖
   1176×1572，置中裁 1120×1568+28+2（5:7，保留左上青蘿
   與右下倒地重傷同伴、胸口治療綠光）縮 720×1008，手牌
   直式全高；垂直 35% 只影響較寬版面，保留兩人臉與綠光。
   蒼翠結界原圖 1107×1480，置中裁 1055×1477+26+1（5:7，
   結界幾乎占滿原圖寬、僅收兩側最外緣光暈，保留結界全貌
   與右下結界外施法的青蘿）縮 720×1008，手牌直式全高；
   垂直 42% 只影響較寬版面，在結界中心與青蘿之間取中。
   萬木逢春（SSR）原圖 1190×1591，置中裁 1136×1591+27+0
   （5:7，保留參天藤蔓巨樹全貌、右下施法的青蘿與左下
   受治同伴，僅收兩側最外緣藤蔓光暈）縮 720×1008，手牌
   直式全高；垂直 40% 只影響較寬版面，在藤蔓巨樹光芒
   與青蘿之間取中。萬物生輝（形態）原圖 1062×1420，
   置中裁 1014×1420+24+0（5:7，俯瞰青蘿居中、綠色
   藤光網絡連結全場眾人，僅收兩側最外緣建築與藤光）
   縮 720×1008，手牌直式全高；垂直 38% 只影響較寬
   版面，保留居中的青蘿與上下藤光網絡。青蘿八張齊。 */
var CARD_ART_POS = { "snow-sword":"38% 30%", "jade-sword":"48% 30%", "taibai":"60% 30%", "falling-snow":"45% 30%", "twelve-towers":"45% 60%", "ink-dye":"50% 18%", "mercenary":"50% 22%", "price-gouge":"50% 35%", "wanbao-awaken":"50% 30%", "haggle":"50% 40%", "cunning-merchant":"50% 35%", "token-ally-scry":"50% 45%", "token-enemy-scry":"50% 45%", "token-draw-shuffle":"50% 45%", "black-market":"50% 30%", "mind-war":"50% 35%", "spring":"50% 35%", "vine-whip":"50% 28%", "vine-bind":"50% 30%", "mountain-awaken":"50% 35%", "herb-bag":"50% 35%", "verdant":"50% 42%", "spring-all":"50% 40%", "vine-armor":"50% 38%", "auction-luoying":"50% 45%", "auction-zhuxian":"50% 45%", "auction-fantian":"50% 45%" };
var ART_CROPS = [
  {pos:"50% 10%", filter:"none"},
  {pos:"38% 22%", filter:"saturate(1.12)"},
  {pos:"62% 16%", filter:"hue-rotate(-8deg) saturate(1.05)"},
  {pos:"50% 34%", filter:"brightness(1.04)"},
  {pos:"42% 8%",  filter:"hue-rotate(8deg)"},
  {pos:"58% 28%", filter:"saturate(.88) brightness(1.03)"},
  {pos:"50% 18%", filter:"contrast(1.06)"},
  {pos:"46% 42%", filter:"hue-rotate(-14deg) saturate(1.1)"}
];
function cardArtStyle(def){
  /* def.art/artPos/crop：選牌彈窗擬卡（拍賣商品、二擇一、復活弟子）
     指定自己的圖與裁切；一般卡不帶這三欄，行為不變。 */
  var img=def.art||CARD_ART[def.id]||CHAR_BY_ID[def.char].img;
  if(!img) return "";
  var idx=(def.token||def.crop!=null)?(def.crop||0):CARDS.filter(function(c){return c.char===def.char;}).indexOf(def);
  var crop=def.art?{pos:def.artPos||"50% 18%",filter:def.artFilter||"none"}
    :CARD_ART[def.id]?{pos:CARD_ART_POS[def.id]||"50% 42%",filter:"none"}
    :ART_CROPS[Math.max(0,idx)%ART_CROPS.length];
  return 'style="background-image:url('+img+');background-position:'+crop.pos+';filter:'+crop.filter+'"';
}
var KEYWORDS = ["結界","唯一","耐久","天地合一","出擊","追擊","冰凍","封印","影畫","瞬發","一閃","堅守","先攻","貫穿","遠程","爆擊","投射","鼓舞","覺醒","形態","護甲","擲骰","銀兩","臨時靈火","靈火","保鑣","召喚物","召喚","衍生物","衍生牌","占卜","入場","落櫻訣","誅仙劍","番天印","拍下商品","彈射","必殺","偏斜","響應","破鋒","破法","破陣","破甲","眩暈","不屈","帷幕","SSR"];
function colorDesc(desc){
  return desc.replace(new RegExp(KEYWORDS.join("|"),"g"),function(k){
    return '<b class="kw">'+k+'</b>';
  });
}
/* 完整卡面（左側放大預覽與組牌共用）：全圖占滿＋下半漸層＋左上菱形境界徽章。
   不顯示費用（全部 1 靈火）；瞬發狀態由藍色流光特效表示（手牌
   instantGlow、組牌 instantCard，class 與 .flowFx 由呼叫端加在卡片外層）。
   extraHTML 疊在效果文字下方（影畫/不可用原因）。
   一般手牌不用完整卡面，改 handCardFaceHTML 簡化顯示（2026-12-29）。 */
/* 卡面數值分置兩角（2026-12-29，依百聞牌卡面參考修正）：
   力量（深墨水滴襯底）固定左下角；戰鬥牌護甲改冰藍盾牌形
   襯底、形態／人物身材／覺醒生命維持緋紅水滴，固定右下角；
   兩角徽章往外移壓在卡框邊線上、約四分之一出框（位置見
   gameCss 末段，手牌步距由 layoutHand 保證整顆露出），
   白字壓在襯底中央；數字大小約原版 1.25 倍、徽章寬約卡寬
   18%（上一版 1.6 倍太大了），數字下方不掛「力量／護甲／
   生命」小字（含義由水滴顏色與 aria-label 說明）；
   類型標籤（只留法術／戰鬥／形態／結界）置中，與兩角數字拉開間距
   不重疊（所有畫面皆置中底部、與兩角徽章同一列，見 gameCss 末段）。
   戰鬥牌 +力量/+護甲（本次戰鬥加成，寒霜 +0/+2 靠冰凍、
   一劍開天門 +0/+0 靠層數關鍵字）；形態牌 x/x 形態身材；人物被動卡
   x/x 基礎身材（passiveCardHTML 共用 numPairHTML）；覺醒牌
   +x/+x 永久力量/生命（墨寒 +0/+2）；法術牌不顯示數字、只留
   類型標籤。組牌卡池／手牌簡化面／左側預覽／選牌彈窗（含占卜、
   乾坤袋、擬卡）全部走 cardNumHTML，位置格式一致。擬卡可帶 num
   （如落櫻訣 +3/+3，右數為生命走愛心
   襯底）或 stats（復活弟子目前身材）。 */
function numBadgeSVG(kind,stretch){
  /* 百聞牌式襯底：力量深墨水滴、生命緋紅水滴（尖端朝上、
     圓肚在下）；戰鬥牌護甲改盾牌形（上緣中央微凹、兩側
     收至底部尖角，內圈描邊壓出盾面層次），冰藍盾面。
     三者共用同一徽章框（寬約卡寬 18%），填色/描邊在
     gameCss 末段；數字由 CSS 壓到襯底中央。 */
  var cls=kind==="shield"?"armorArt":kind==="heart"?"lifeArt":"powerArt";
  if(kind==="shield")
    return '<svg class="numBadgeArt '+cls+'" viewBox="0 0 48 60" aria-hidden="true">'
      +'<path d="M24 10 C18 6 11 4.5 4.5 5.5 C5 18 6.5 31 11 42 '
      +'C15 51 19.5 55.5 24 58.5 C28.5 55.5 33 51 37 42 '
      +'C41.5 31 43 18 43.5 5.5 C37 4.5 30 6 24 10 Z"/>'
      +'<path class="badgeInner" d="M24 15 C19.5 12 14 10.8 9.5 11.3 '
      +'C10 21 11.3 31 15 39.5 C17.8 46 20.8 49.8 24 52 '
      +'C27.2 49.8 30.2 46 33 39.5 C36.7 31 38 21 38.5 11.3 '
      +'C34 10.8 28.5 12 24 15 Z"/></svg>';
  return '<svg class="numBadgeArt '+cls+'" viewBox="0 0 48 60" aria-hidden="true"'
    +(stretch?' preserveAspectRatio="none"':"")+'>'
    +'<path d="M24 2 C29.5 15 43 27.5 43 39.5 C43 50.5 34.5 58 24 58 '
    +'C13.5 58 5 50.5 5 39.5 C5 27.5 18.5 15 24 2 Z"/>'
    +'<ellipse class="badgeShine" cx="16.5" cy="34" rx="4.5" ry="7"/></svg>';
}
function numPairHTML(left,right,rightKind,leftLabel,rightLabel,aria,extraClass){
  /* leftLabel/rightLabel 不再印在數字下方（小字擠在一起、與劍／
     水滴顏色重複）；參數保留給呼叫端語意與 aria 說明。 */
  var cls="formStats"+(extraClass?" "+extraClass:"");
  return '<span class="'+cls+' statLeft" role="img" aria-label="'+aria+'">'
    +'<span class="numBadge">'+numBadgeSVG("sword")+'<b>'+left+'</b></span></span>'
    +'<span class="'+cls+' statRight" aria-hidden="true">'
    +'<span class="numBadge'+(rightKind==="shield"?" shieldBadge":"")+'">'
    +numBadgeSVG(rightKind)+'<b>'+right+'</b></span></span>';
}
function signedNum(n){ return (n>=0?"+":"")+n; }
function cardNumHTML(def){
  var form=FORMS[def.id]||def.stats;
  if(form)
    return numPairHTML(form.pow,form.hp,"heart","力量","生命",
      (def.stats?"目前身材":"形態身材")+" 力量 "+form.pow+" 生命 "+form.hp);
  if(def.num){
    var armor=def.type==="戰鬥";
    return numPairHTML(signedNum(def.num[0]),signedNum(def.num[1]),
      armor?"shield":"heart","力量",armor?"護甲":"生命",
      armor?("本次戰鬥力量 "+signedNum(def.num[0])+"、護甲 "+signedNum(def.num[1]))
        :((def.awake?"覺醒永久":"永久")+"力量 "+signedNum(def.num[0])+"、生命 "+signedNum(def.num[1])));
  }
  return "";
}
/* 卡面標籤只留類型四種（法術／戰鬥／形態／結界，2026-12-29；結界 2026-12-30 新增）：
   瞬發／覺醒／SSR 等標籤全移除（瞬發免費仍以藍色流光邊框＋呼吸光暈表示，
   稀有度以內框色表示：R 藍／SR 紫／SSR 金，外框統一白色）；擬卡的二擇一／復活／功法／神器也不掛標籤，
   靠卡名、效果文字與彈窗標題說明。類型標籤置中底部，夾在
   左下力量與右下護甲／生命之間。 */
function typeTagHTML(def){
  if(def.type!=="法術"&&def.type!=="戰鬥"&&def.type!=="形態"&&def.type!=="結界") return "";
  return '<span class="typeTag cardTypeTag">'+def.type+'</span>';
}
/* 流光特效層（2026-12-30 使用者提供 card-glow.css）：卡面
   ::before/::after 已是雙層牌框、弟子格也要同一套，故另加一層
   .flowFx（::before 流光邊框掃動、::after 外擴光暈呼吸），顏色
   由外層 class 的 --glow-* 變數決定：瞬發藍流光（instantGlow／
   instantCard）、一般可打出淡金靜光（playableGlow，邊框不掃動、
   只呼吸明暗）、堅守碧綠（holdReady）。只在判定成立時由呼叫端
   插入，不可打出／無堅守可用都不出現（樣式見 gameCss 末段）。 */
function flowFxHTML(){ return '<span class="flowFx" aria-hidden="true"></span>'; }
function cardFaceHTML(def,extraHTML){
  /* def.plate/def.stats：選牌彈窗擬卡覆寫右側名牌與身材
     （如復活弟子卡名牌寫《青囊》、身材寫該弟子攻/血）。 */
  var owner=CHAR_BY_ID[def.char];
  return '<span class="cardArt" '+cardArtStyle(def)+'></span>'
    +'<span class="cardShade"></span>'
    +realmDiamondHTML(def.realm)
    +'<span class="ownerPlate" style="border-color:'+owner.color+'">'+(def.plate||owner.name)+'</span>'
    +'<span class="cnameVert">'+def.name+'</span>'
    +cardNumHTML(def)
    +'<span class="cardBody">'
    +'<span class="desc">'+colorDesc(def.desc)+'</span>'
    +(extraHTML||"")
    +'</span>'
    +typeTagHTML(def);
}
/* 簡化手牌卡面（2026-12-29）：扇形堆疊時只留全幅圖、左上直式卡名、
   左上菱形境界徽章、右側弟子名牌，底部左下力量、右下護甲／生命、
   中央只留類型標籤（法術／戰鬥／形態／結界）；瞬發／覺醒／SSR／影畫／
   衍生與不可用短字（未升境／未上場／重傷中…）標籤全移除，
   不可用只壓暗（.unplayable），原因懸停／點選時看左側放大預覽
   的提示。換牌階段的「換掉」是操作狀態標記，保留。完整效果
   看左側放大預覽（cardFaceHTML），組牌頁維持完整卡面不變。 */
function handCardFaceHTML(def,inst,st){
  var owner=CHAR_BY_ID[def.char];
  return '<span class="cardArt" '+cardArtStyle(def)+'></span>'
    +'<span class="cardShade"></span>'
    +realmDiamondHTML(def.realm)
    +'<span class="ownerPlate" style="border-color:'+owner.color+'">'+owner.name+'</span>'
    +'<span class="cnameVert">'+def.name+'</span>'
    +cardNumHTML(def)
    +'<span class="handTags">'
    +typeTagHTML(def)
    +(st.marked?'<span class="mulliganTag">換掉</span>':"")
    +'</span>';
}

/* ================= 組牌（玩家卡組） =================
   每名角色 8 種卡各選 0–2 張、合計正好 8 張，共 32 張。
   共四套牌組（牌組1–4）各自獨立保存於後端資料庫（不使用瀏覽器儲存），
   當前選中的一套供編輯與首頁開戰；未完成也可保存，切換不遺失，
   但當前牌組未滿每人 8 張共 32 張不可開戰。NPC 不受影響。 */
var DECK_SLOT_COUNT = 4;
var deckTab = "baiqin";
function defaultDeckCounts(){
  var o={}; CARDS.forEach(function(c){ o[c.id]=c.char==="shoujian"?0:1; }); return o;
}
function rosterFromCounts(counts){
  return CHARS.filter(function(c){ return countsCharTotal(counts,c.id)===8; }).map(function(c){ return c.id; });
}
function activeRoster(){
  var ids=rosterFromCounts(deckCounts);
  return ids.length===4 ? ids : ["baiqin","mohan","qingluo","jiuniang"];
}
/* 把一份存檔張數正規化：舊卡 id 改名沿用、夾在 0–2、缺的補預設 1 張。
   傳入 null/非物件回 null，呼叫端決定退路（複製牌組1或預設）。 */
function normalizeDeckCounts(saved){
  if(!saved || typeof saved!=="object") return null;
  /* 銀兩鏢已換成雇傭兵、落櫻訣已換成心理戰、神兵出鞘已換成奸商本色、
     萬寶齊出已換成黑市之主、傾家蕩產已換成坐地起價、青藤衣已換成
     萬物生輝、斷藤劍已換成藤縛：舊存檔該格張數沿用 */
  if(typeof saved["mercenary"]!=="number" && typeof saved["silver-dart"]==="number")
    saved["mercenary"]=saved["silver-dart"];
  if(typeof saved["mind-war"]!=="number" && typeof saved["sakura"]==="number")
    saved["mind-war"]=saved["sakura"];
  if(typeof saved["cunning-merchant"]!=="number" && typeof saved["divine-sword"]==="number")
    saved["cunning-merchant"]=saved["divine-sword"];
  if(typeof saved["black-market"]!=="number" && typeof saved["wanbao-all"]==="number")
    saved["black-market"]=saved["wanbao-all"];
  if(typeof saved["price-gouge"]!=="number" && typeof saved["all-in"]==="number")
    saved["price-gouge"]=saved["all-in"];
  if(typeof saved["vine-armor"]!=="number" && typeof saved["vine-cloth"]==="number")
    saved["vine-armor"]=saved["vine-cloth"];
  if(typeof saved["vine-bind"]!=="number" && typeof saved["broken-vine"]==="number")
    saved["vine-bind"]=saved["broken-vine"];
  var o=defaultDeckCounts();
  CARDS.forEach(function(c){
    var v=saved[c.id];
    if(typeof v==="number" && isFinite(v))
      o[c.id]=Math.max(0,Math.min(2,Math.round(v)));
  });
  return o;
}
/* 四套牌組載入：以後端 boot 為準（舊單套已在後端遷移為牌組1、牌組2–4
   複製牌組1）；後端讀不到時用預設各 1 張（不使用瀏覽器儲存快取，
   以免分享副本被外部儲存整合擋下）。回傳 {slots, active}，
   active 為 0-based 當前牌組索引。 */
function loadDeckSlots(){
  var boot=window.__XM_BOOT__||{};
  var rawDecks=null, rawActive=1;
  if(Array.isArray(boot.decks) && boot.decks.length){
    rawDecks=boot.decks; rawActive=boot.activeDeck||1;
  }
  var first=(rawDecks&&normalizeDeckCounts(rawDecks[0]))||defaultDeckCounts();
  var slots=[];
  for(var i=0;i<DECK_SLOT_COUNT;i++){
    var norm=rawDecks?normalizeDeckCounts(rawDecks[i]):null;
    slots.push(norm||Object.assign({},first));
  }
  var active=Math.max(0,Math.min(DECK_SLOT_COUNT-1,(rawActive|0)-1));
  return {slots:slots, active:active};
}
var deckState = loadDeckSlots();
var deckSlots = deckState.slots;
var activeDeckIdx = deckState.active;
/* deckCounts 永遠指向當前牌組那一份，編輯與開戰都用它；
   切換牌組時換指向，不複製內容。 */
var deckCounts = deckSlots[activeDeckIdx];
/* 編輯只存回當前牌組（未完成也存，切換不遺失）；完成驗證在開戰時。
   保存只走後端 action，不寫瀏覽器儲存。 */
function saveDeckCounts(){
  if(window.__XM_SAVE_DECK__)
    window.__XM_SAVE_DECK__(activeDeckIdx+1, Object.assign({}, deckCounts));
}
function countsCharTotal(counts,charId){
  return CARDS.reduce(function(s,c){ return s+(c.char===charId?(counts[c.id]||0):0); },0);
}
function countsTotal(counts){
  return CHARS.reduce(function(s,c){ return s+countsCharTotal(counts,c.id); },0);
}
function countsProblems(counts){
  var out=[], ready=0;
  CHARS.forEach(function(c){
    var t=countsCharTotal(counts,c.id);
    if(t===0) return;
    if(t<8) out.push(c.name+"還差 "+(8-t)+" 張");
    else if(t>8) out.push(c.name+"超出 "+(t-8)+" 張");
    else ready++;
  });
  if(ready!==4) out.push("需選定 4 名弟子各滿 8 張（目前 "+ready+" 名）");
  return out;
}
function charDeckTotal(charId){ return countsCharTotal(deckCounts,charId); }
function deckTotal(){ return countsTotal(deckCounts); }
function deckProblems(){ return countsProblems(deckCounts); }
function deckValid(){ return deckProblems().length===0; }

/* ================= 狀態 ================= */
var G = null, uidSeq = 1;
/* 對局世代：回首頁／開新局時 +1，進行中的 NPC 行動與結算 sleep 會中止，
   背景不再繼續跑，也不會誤傷新局狀態。 */
var gameSeq = 0;
var ABORT_ERR = {aborted:true};
function sleep(ms){
  var seq = gameSeq;
  return new Promise(function(r,rej){ setTimeout(function(){
    if(seq!==gameSeq) rej(ABORT_ERR); else r();
  },ms); });
}
function rand(n){ return Math.floor(Math.random()*n); }
function dice(){ return 1+rand(6); }
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=rand(i+1),t=a[i];a[i]=a[j];a[j]=t; } return a; }
function other(sk){ return sk==="player" ? "npc" : "player"; }
function sideName(sk){ return sk==="player" ? "你" : (typeof onlineMode!=="undefined"&&onlineMode ? "うしお" : "對方"); }

/* ================= 音效（WebAudio 合成，不載外部音檔） =================
   AudioContext 只在首次使用者互動後建立／恢復（自動播放政策）。
   每種音效各自節流，多重觸發（十三劍逐劍、全場傷害）不會爆音疊加；
   總輸出再經壓縮器限幅。靜音設定存後端資料庫（不使用瀏覽器儲存）。 */
var soundOn = true;
try{
  var bootSound=(window.__XM_BOOT__||{}).soundOn;
  soundOn = typeof bootSound==="boolean" ? bootSound : true;
}catch(e){}
var audioCtx = null, masterGain = null, noiseBuf = null, sfxLast = {};
function ensureAudio(){
  if(audioCtx){
    if(audioCtx.state==="suspended") audioCtx.resume();
    decodeVoices();
    decodeDrawSfx();
    decodeSwordSfx();
    decodeCoinSfx();
    return true;
  }
  try{
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return false;
    audioCtx = new AC();
    var comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 8;
    comp.attack.value = 0.003; comp.release.value = 0.18;
    comp.connect(audioCtx.destination);
    masterGain = audioCtx.createGain();
    masterGain.gain.value = soundOn ? 0.35 : 0;
    masterGain.connect(comp);
    noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for(var i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    if(audioCtx.state==="suspended") audioCtx.resume();
    decodeVoices();
    decodeDrawSfx();
    decodeSwordSfx();
    decodeCoinSfx();
    return true;
  }catch(e){ audioCtx = null; return false; }
}
function sfxGate(name, minGapMs){
  if(!soundOn) return false;
  var now = Date.now();
  if(sfxLast[name] && now - sfxLast[name] < minGapMs) return false;
  sfxLast[name] = now;
  return ensureAudio();
}
/* ================= 角色語音（白琴 13 條＋十三劍兩段、青蘿／九娘／墨寒各 15 條日語，2026-12-30） =================
   走與其他遊戲音效相同的 WebAudio 路徑：載入時先 fetch 音檔 bytes，
   首次點擊 ensureAudio 建立／解鎖 AudioContext 後 decodeAudioData 成
   buffer，觸發時以 BufferSource 播放（不用 HTMLAudioElement 非手勢
   play()，避免 iframe autoplay 政策擋下無聲；與一劍開天門奧義音
   修復同一口徑）。守音效開關（masterGain＋soundOn 檢查，靜音即停）。
   玩家／NPC／うしお連線共用結算路徑（levelUp／sortie／damageChar／
   killChar／startTurn／playCard），三邊四名角色都播；衍生牌
   playVoice 直接略過（不以其他音檔代替）；一劍開天門維持
   既有奧義語音與演出，不走這裡。
   升境只播一條：0→1 entry、1→2 realm2、2→3 realm3，不連播。白琴
   開局自動一境、不經 levelUp，入場語音改在新對局開始時播一條
   （雙方同時登場，同一條不重複播兩次；連線續局不重播）。
   落雪十三劍是兩段一條：thirteen（skill01.wav）播完以 chain 接播
   thirteen-2（skill02.mp3），同一佇列依序播；chain
   掛在 current／queued／pending 上，排隊或等解碼時都不遺失第二段，
   被新語音壓低（見下）時第二段一併取消。
   不硬切（使用者 2026-12-30 指示）：四人共用同一佇列，同一時間
   只有一條全音量；新觸發在現行語音開始 900ms 內先排隊一條
   （播完接播，如手牌語音後接復活），超過則新語音立即全音量
   進來、上一條平滑壓到約 1/4 音量自然播完（ducking，不 stop）；
   重傷語音永遠立即進來（優先），上一條同樣只壓低不切斷。
   回首頁／開新局／靜音停播也走短淡出，不瞬間切斷。
   受擊語音最低優先：有語音播放中不播，且每角色 3.5 秒冷卻，
   連續傷害不連播。解碼未就緒的觸發先掛 pending，4 秒內解碼
   完成補播（首次點擊即升境入場也不漏）。 */
var VOICE_SRC = (function(){
  var imgs = window.__XM_IMGS__ || {};
  return {
    baiqin: {
      "entry": imgs.baiqinVoiceEntry || null,
      "realm2": imgs.baiqinVoiceRealm2 || null,
      "realm3": imgs.baiqinVoiceRealm3 || null,
      "attack": imgs.baiqinVoiceAttack || null,
      "hit": imgs.baiqinVoiceHit || null,
      "defeat": imgs.baiqinVoiceDefeat || null,
      "revive": imgs.baiqinVoiceRevive || null,
      /* heaven-gate（一劍開天門）走既有奧義語音，不登記。 */
      "snow-sword": imgs.baiqinVoiceSnowSword || null,
      "taibai": imgs.baiqinVoiceTaibai || null,
      "jade-capital": imgs.baiqinVoiceJadeCapital || null,
      "falling-snow": imgs.baiqinVoiceFallingSnow || null,
      "jade-sword": imgs.baiqinVoiceJadeSword || null,
      "twelve-towers": imgs.baiqinVoiceTwelveTowers || null,
      /* 落雪十三劍兩段：thirteen＝skill01.wav 先播，播完 chain
         接 thirteen-2＝skill02.mp3（見 playVoice）。 */
      "thirteen": imgs.baiqinVoiceThirteen01 || null,
      "thirteen-2": imgs.baiqinVoiceThirteen02 || null
    },
    qingluo: {
      "entry": imgs.qingluoVoiceEntry || null,
      "realm2": imgs.qingluoVoiceRealm2 || null,
      "realm3": imgs.qingluoVoiceRealm3 || null,
      "attack": imgs.qingluoVoiceAttack || null,
      "hit": imgs.qingluoVoiceHit || null,
      "defeat": imgs.qingluoVoiceDefeat || null,
      "revive": imgs.qingluoVoiceRevive || null,
      "spring": imgs.qingluoVoiceSpring || null,
      "vine-whip": imgs.qingluoVoiceVineWhip || null,
      "vine-bind": imgs.qingluoVoiceVineBind || null,
      "mountain-awaken": imgs.qingluoVoiceMountainAwaken || null,
      "herb-bag": imgs.qingluoVoiceHerbBag || null,
      "verdant": imgs.qingluoVoiceVerdant || null,
      "spring-all": imgs.qingluoVoiceSpringAll || null,
      "vine-armor": imgs.qingluoVoiceVineArmor || null
    },
    jiuniang: {
      "entry": imgs.jiuniangVoiceEntry || null,
      "realm2": imgs.jiuniangVoiceRealm2 || null,
      "realm3": imgs.jiuniangVoiceRealm3 || null,
      "attack": imgs.jiuniangVoiceAttack || null,
      "hit": imgs.jiuniangVoiceHit || null,
      "defeat": imgs.jiuniangVoiceDefeat || null,
      "revive": imgs.jiuniangVoiceRevive || null,
      "appraise": imgs.jiuniangVoiceAppraise || null,
      "mercenary": imgs.jiuniangVoiceMercenary || null,
      "mind-war": imgs.jiuniangVoiceMindWar || null,
      "wanbao-awaken": imgs.jiuniangVoiceWanbaoAwaken || null,
      "haggle": imgs.jiuniangVoiceHaggle || null,
      "cunning-merchant": imgs.jiuniangVoiceCunningMerchant || null,
      "black-market": imgs.jiuniangVoiceBlackMarket || null,
      "price-gouge": imgs.jiuniangVoicePriceGouge || null
    },
    mohan: {
      "entry": imgs.mohanVoiceEntry || null,
      "realm2": imgs.mohanVoiceRealm2 || null,
      "realm3": imgs.mohanVoiceRealm3 || null,
      "attack": imgs.mohanVoiceAttack || null,
      "hit": imgs.mohanVoiceHit || null,
      "defeat": imgs.mohanVoiceDefeat || null,
      "revive": imgs.mohanVoiceRevive || null,
      /* 手牌 key＝牌 id：柳葉飛刀「逃がしはしない」、掠鋒
         「刃を交えた時点で、もう遅い」（使用者 2026-12-30 確認對應）。 */
      "leaf-knife": imgs.mohanVoiceWillowKnife || null,
      "shadow-step": imgs.mohanVoiceShadowStep || null,
      "smiling": imgs.mohanVoiceSmilingScholar || null,
      "pluck": imgs.mohanVoiceEdgeSnatch || null,
      "ink-awaken": imgs.mohanVoiceAwaken || null,
      "frost": imgs.mohanVoiceFrost || null,
      "myriad": imgs.mohanVoiceAllThreads || null,
      "ink-dye": imgs.mohanVoiceInkDye || null
    }
  };
})();
function voiceSrc(charId, key){
  var m = VOICE_SRC[charId];
  return m ? (m[key] || null) : null;
}
function voiceId(charId, key){ return charId + ":" + key; }
var vBytes = {}, vBuffers = {}, vDecoding = {};
var vCurrent = null, vQueued = null, vPending = null;
var vDucked = []; /* 被新語音壓低、仍在播到自然結束的上一條（可多條） */
var VOICE_GAIN = 2.4; /* masterGain 0.35，語音拉到與奧義語音相近音量 */
var VOICE_DUCK_RATIO = 0.25; /* 被壓低時剩約 1/4 音量 */
var vLastHitAt = {}, vLastPlay = null, vLastError = null;
function preloadVoices(){
  Object.keys(VOICE_SRC).forEach(function(charId){
    Object.keys(VOICE_SRC[charId]).forEach(function(key){
      var id = voiceId(charId, key), src = VOICE_SRC[charId][key];
      if(!src || vBytes[id]) return;
      vBytes[id] = fetch(src).then(function(res){
        if(!res.ok) throw new Error("HTTP " + res.status);
        return res.arrayBuffer();
      }).catch(function(err){
        vLastError = "fetch " + id + ": " + String(err);
        return null;
      });
    });
  });
}
function decodeVoices(){
  if(!audioCtx) return;
  preloadVoices();
  Object.keys(VOICE_SRC).forEach(function(charId){
    Object.keys(VOICE_SRC[charId]).forEach(function(key){
      var id = voiceId(charId, key);
      if(!VOICE_SRC[charId][key] || vBuffers[id] || vDecoding[id]) return;
      vDecoding[id] = true;
      var bytesPromise = vBytes[id];
      if(!bytesPromise){ vDecoding[id] = false; return; }
      bytesPromise.then(function(bytes){
        if(!bytes || !audioCtx) return null;
        return audioCtx.decodeAudioData(bytes.slice(0));
      }).then(function(buffer){
        if(buffer) vBuffers[id] = buffer;
        vDecoding[id] = false;
        if(buffer && vPending && vPending.charId === charId && vPending.key === key){
          var pending = vPending; vPending = null;
          if(Date.now() - pending.at < 4000) playVoice(charId, key, pending.chain || null);
        }
      }).catch(function(err){
        vDecoding[id] = false;
        vLastError = "decode " + id + ": " + String(err);
      });
    });
  });
}
/* 把一條語音的 gain 平滑滑到 target（約 150ms 收斂），不硬切、
   不出 click 聲。 */
function rampVoiceGain(entry, target){
  if(!entry.gain || !audioCtx) return;
  var t = audioCtx.currentTime, param = entry.gain.gain;
  try{
    /* cancelAndHoldAtTime 鎖住當下實際音量再滑，避免已壓低的
       條目淡出時先跳回全音量。 */
    if(param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
    else{
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
    }
    param.setTargetAtTime(target, t, 0.045);
  }catch(e){ param.value = target; }
}
/* 新語音進來時壓低上一條：不 stop，壓到約 1/4 音量播到自然結束；
   它的 chain（十三劍第二段）取消，避免稍後全音量冒出來蓋新語音。 */
function duckVoice(entry){
  if(!entry || entry.ducked) return;
  entry.ducked = true;
  entry.chain = null;
  vDucked.push(entry);
  rampVoiceGain(entry, VOICE_GAIN * VOICE_DUCK_RATIO);
}
/* 停播（回首頁／開新局／靜音）：短淡出後才 stop，不瞬間切斷。 */
function fadeOutVoice(entry){
  entry.chain = null;
  entry.source.onended = null;
  if(entry.gain && audioCtx){
    rampVoiceGain(entry, 0);
    try{ entry.source.stop(audioCtx.currentTime + 0.2); }catch(e){}
  } else {
    try{ entry.source.stop(); }catch(e){}
  }
}
function stopVoice(){
  vQueued = null; vPending = null;
  if(vCurrent){
    var cur = vCurrent; vCurrent = null;
    fadeOutVoice(cur);
  }
  var ducked = vDucked; vDucked = [];
  ducked.forEach(fadeOutVoice);
  refreshBgmDuck();
}
function playVoice(charId, key, chainKey){
  /* chainKey：本條播完後接播的同角色 key（落雪十三劍 thirteen→
     thirteen-2）。未傳時依預設表帶入；內部接播／排隊／pending
     補播都明傳（含 null），避免第二段再觸發預設 chain 迴圈。 */
  if(chainKey === undefined)
    chainKey = (charId === "baiqin" && key === "thirteen") ? "thirteen-2" : null;
  if(!soundOn || !voiceSrc(charId, key)) return false;
  var now = Date.now();
  if(key === "hit"){
    if(vCurrent) return false;
    if(now - (vLastHitAt[charId] || 0) < 3500) return false;
  }
  if(!ensureAudio()) return false;
  decodeVoices();
  var buffer = vBuffers[voiceId(charId, key)];
  if(!buffer){
    vPending = {charId:charId, key:key, at:now, chain:chainKey};
    /* pending 逾時未補播時讓 BGM 壓低狀態重新評估，不卡在壓低 */
    setTimeout(refreshBgmDuck, 4500);
    return false;
  }
  if(vCurrent){
    if(key === "hit") return false;
    if(key !== "defeat" && now - vCurrent.startedAt < 900){
      vQueued = {charId:charId, key:key, chain:chainKey};
      vLastPlay = {char:charId, key:key, via:"webaudio-queued", at:now};
      return true;
    }
    /* 不硬切上一條：壓低音量讓它自然播完，新語音全音量進來。 */
    var cur = vCurrent; vCurrent = null;
    duckVoice(cur);
  }
  var source = audioCtx.createBufferSource();
  source.buffer = buffer;
  var gain = audioCtx.createGain();
  gain.gain.value = VOICE_GAIN;
  source.connect(gain); gain.connect(masterGain);
  var entry = {charId:charId, key:key, source:source, gain:gain,
    startedAt:now, chain:chainKey, ducked:false};
  vCurrent = entry;
  if(key === "hit") vLastHitAt[charId] = now;
  vLastPlay = {char:charId, key:key, via:"webaudio", at:now};
  source.onended = function(){
    var duckedIdx = vDucked.indexOf(entry);
    if(duckedIdx >= 0) vDucked.splice(duckedIdx, 1);
    /* 被壓低的上一條自然結束：不觸發 chain／佇列接播，
       接播只由全音量的現行條目結束時觸發。 */
    if(vCurrent !== entry){ refreshBgmDuck(); return; }
    vCurrent = null;
    if(entry.chain && soundOn){
      /* 同一條的第二段優先於排隊中的其他語音；第二段等解碼
         （pending）時排隊條目先留著，等第二段播完再接。 */
      var chained = playVoice(entry.charId, entry.chain, null);
      if(chained || (vPending && vPending.charId === entry.charId
          && vPending.key === entry.chain)) return;
      /* 第二段音檔缺失時落回佇列，不卡住後續語音 */
    }
    if(vQueued && soundOn){
      var next = vQueued; vQueued = null;
      playVoice(next.charId, next.key, next.chain || null);
    }
    refreshBgmDuck();
  };
  source.start();
  refreshBgmDuck(); /* 語音進來，BGM 壓低讓人聲清楚 */
  return true;
}
function voiceState(charId){
  function label(item){
    if(!item) return null;
    return (charId && item.charId === charId) ? item.key : voiceId(item.charId, item.key);
  }
  var loaded;
  if(charId && VOICE_SRC[charId]){
    loaded = Object.keys(VOICE_SRC[charId]).filter(function(k){
      return !!vBuffers[voiceId(charId, k)];
    });
  } else {
    loaded = Object.keys(vBuffers);
  }
  return {
    on: soundOn,
    ctx: audioCtx ? audioCtx.state : null,
    buffersLoaded: loaded,
    current: label(vCurrent),
    currentGain: (vCurrent && vCurrent.gain)
      ? Math.round(vCurrent.gain.gain.value * 100) / 100 : null,
    ducked: vDucked.map(label),
    duckedGains: vDucked.map(function(item){
      return item.gain ? Math.round(item.gain.gain.value * 100) / 100 : null;
    }),
    queued: label(vQueued),
    pending: label(vPending),
    chain: (vCurrent && vCurrent.chain) ? voiceId(vCurrent.charId, vCurrent.chain) : null,
    lastPlay: vLastPlay,
    lastError: vLastError
  };
}
function baiqinVoiceState(){ return voiceState("baiqin"); }
function qingluoVoiceState(){ return voiceState("qingluo"); }
function jiuniangVoiceState(){ return voiceState("jiuniang"); }
function mohanVoiceState(){ return voiceState("mohan"); }
preloadVoices();
/* ================= BGM（Lanterns in the Falling Snow，2026-12-30） =================
   使用者上傳整首 2:57（結尾自然淡出），首頁／組牌／戰鬥全程循環，
   回首頁／開新局不中斷。走與角色語音／音效相同的 WebAudio 路徑：
   載入時先 fetch 音檔 bytes，首次點擊／按鍵手勢建立／解鎖
   AudioContext 後 decodeAudioData 成 buffer，BufferSource loop 播放。
   原本用 HTMLAudioElement 串流 play()，使用者回報「沒音樂」——
   HTMLAudio 在本 iframe 的媒體自動播放政策下不可靠（奧義音先前
   無聲也是同一原因、已改 WebAudio 修復），故 BGM 一併改走
   WebAudio，不再用 HTMLAudioElement。淡入約 2.5 秒不突兀；守音效
   開關：關閉淡出後停、開啟淡入續播（不硬切，續播位置保留）。
   角色語音或一劍開天門演出＋語音尾巴期間壓到約 4 成音量讓人聲
   清楚，結束平滑回復（同語音 ducking 口徑）。切到背景分頁暫停、
   回前景淡入續播。 */
var BGM_BASE_VOLUME = 0.2; /* 原曲偏響（-11.4 LUFS），壓到背景級別 */
var BGM_DUCK_RATIO = 0.4; /* 語音／奧義期間剩約 4 成 */
var bgmBytes = null, bgmBuffer = null, bgmDecoding = false;
var bgmSource = null, bgmGain = null;
var bgmWantPlay = false, bgmEverPlayed = false;
var bgmDucked = false, bgmUltActive = false, bgmUltToken = 0;
var bgmOffset = 0, bgmStartedAtCtx = 0, bgmLastError = null;
function bgmTargetVolume(){
  if(!bgmWantPlay || !soundOn) return 0;
  return BGM_BASE_VOLUME * (bgmDucked ? BGM_DUCK_RATIO : 1);
}
/* 音量平滑滑向目標：tau 為 setTargetAtTime 時間常數
   （淡入慢、壓低快、淡出最快），不硬切、不出 click 聲。 */
function rampBgmVolume(tau){
  if(!bgmGain || !audioCtx) return;
  var t = audioCtx.currentTime, param = bgmGain.gain;
  try{
    if(param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
    else{
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
    }
    param.setTargetAtTime(bgmTargetVolume(), t, tau || 0.3);
  }catch(e){ param.value = bgmTargetVolume(); }
}
function preloadBgm(){
  if(bgmBytes) return bgmBytes;
  var src = (window.__XM_IMGS__ || {}).bgm;
  if(!src){ bgmLastError = "bgm src missing"; return null; }
  bgmBytes = fetch(src).then(function(res){
    if(!res.ok) throw new Error("HTTP " + res.status);
    return res.arrayBuffer();
  }).catch(function(err){
    bgmLastError = "fetch bgm: " + String(err);
    bgmBytes = null; /* 下次手勢重試，不卡死在失敗狀態 */
    return null;
  });
  return bgmBytes;
}
function decodeBgm(){
  if(bgmBuffer || bgmDecoding || !audioCtx) return;
  var bytesPromise = preloadBgm();
  if(!bytesPromise) return;
  bgmDecoding = true;
  bytesPromise.then(function(bytes){
    if(!bytes || !audioCtx) return null;
    return audioCtx.decodeAudioData(bytes.slice(0));
  }).then(function(buffer){
    bgmDecoding = false;
    if(buffer){
      bgmBuffer = buffer;
      /* 解碼在手勢之後才完成也沒關係：AudioContext 已由手勢解鎖，
         BufferSource 隨時可 start（HTMLAudio play() 才受手勢時機限制）。 */
      if(bgmWantPlay && soundOn) startBgmSource();
    }
  }).catch(function(err){
    bgmDecoding = false;
    bgmLastError = "decode bgm: " + String(err);
  });
}
function bgmCurrentTime(){
  if(!bgmBuffer) return null;
  var t = bgmOffset;
  if(bgmSource && audioCtx)
    t += audioCtx.currentTime - bgmStartedAtCtx;
  return t % bgmBuffer.duration;
}
function startBgmSource(){
  if(bgmSource || !bgmBuffer || !audioCtx) return false;
  if(audioCtx.state === "suspended") audioCtx.resume();
  var source = audioCtx.createBufferSource();
  source.buffer = bgmBuffer;
  source.loop = true;
  var gain = audioCtx.createGain();
  gain.gain.value = 0; /* 從 0 淡入，不突兀 */
  source.connect(gain);
  /* 直連 destination，不經 masterGain（0.35）二次壓低；
     BGM 音量只由 bgmGain 控制，靜音由 stopBgm 淡出停播。 */
  gain.connect(audioCtx.destination);
  bgmSource = source;
  bgmGain = gain;
  bgmStartedAtCtx = audioCtx.currentTime;
  source.start(0, bgmOffset % bgmBuffer.duration);
  bgmEverPlayed = true;
  rampBgmVolume(0.8); /* 約 2.5 秒淡入到基準音量 */
  return true;
}
function startBgm(){
  if(!soundOn) return false;
  if(!ensureAudio()) return false;
  bgmWantPlay = true;
  decodeBgm();
  if(bgmSource){
    if(audioCtx.state === "suspended") audioCtx.resume();
    rampBgmVolume(0.3);
    return true;
  }
  /* buffer 未就緒時先記下意圖，decodeBgm 完成後自動開播 */
  startBgmSource();
  return true;
}
function stopBgm(){
  bgmWantPlay = false;
  if(!bgmSource) return;
  var source = bgmSource, gain = bgmGain;
  bgmOffset = bgmCurrentTime() || 0; /* 續播位置保留 */
  bgmSource = null;
  bgmGain = null;
  if(gain && audioCtx){
    var t = audioCtx.currentTime;
    try{
      if(gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(t);
      else{
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
      }
      gain.gain.setTargetAtTime(0, t, 0.09);
    }catch(e){ gain.gain.value = 0; }
    try{ source.stop(t + 0.45); }catch(e){}
  } else {
    try{ source.stop(); }catch(e){}
  }
}
/* 語音（現行或被壓低條目）／奧義演出進行中就壓低 BGM，結束回復。 */
function refreshBgmDuck(){
  var duck = !!(vCurrent || vDucked.length || bgmUltActive);
  if(duck === bgmDucked) return;
  bgmDucked = duck;
  rampBgmVolume(duck ? 0.12 : 0.35);
}
function bgmState(){
  var t = bgmCurrentTime();
  return {
    on: soundOn,
    started: bgmEverPlayed,
    playing: !!bgmSource,
    wantPlay: bgmWantPlay,
    ducked: bgmDucked,
    decoded: !!bgmBuffer,
    ctx: audioCtx ? audioCtx.state : null,
    volume: bgmGain ? Math.round(bgmGain.gain.value * 1000) / 1000 : null,
    targetVolume: Math.round(bgmTargetVolume() * 1000) / 1000,
    currentTime: t === null ? null : Math.round(t * 10) / 10,
    duration: bgmBuffer ? Math.round(bgmBuffer.duration * 10) / 10 : null,
    loop: true,
    lastError: bgmLastError
  };
}
document.addEventListener("visibilitychange", function(){
  if(document.hidden){
    if(bgmSource){
      var want = bgmWantPlay;
      stopBgm();
      bgmWantPlay = want; /* 背景暫停不取消播放意圖，回前景續播 */
    }
  } else if(soundOn && bgmWantPlay){
    startBgm(); /* 回前景淡入續播 */
  }
});
preloadBgm();
/* ================= 抽牌音效（使用者提供音檔，2026-12-30） =================
   0.36 秒拿牌聲（draw-card.mp3），取代原合成紙牌滑動聲。走既有
   WebAudio 路徑：開機先 fetch bytes，首次互動 ensureAudio 後
   decodeAudioData 成 buffer，觸發以 BufferSource 經 masterGain
   播放（受音效開關控制、經壓縮器限幅；BGM ducking 照舊由語音／
   奧義觸發，抽牌聲短促不另壓 BGM）。音檔峰值 0dB，gain 0.85
   經 masterGain 0.35 後與其他音效同級。連續抽多張（換牌補抽、
   萬寶閣主連抽、開局發牌）以 140ms 間隔排程、音量逐張遞減
   （×0.75），不疊爆音；解碼未就緒的觸發先掛 pending（最多 3
   聲、1 秒內），解碼完成補播，首次開局發牌也不漏。 */
var drawSfxBytes = null, drawSfxBuffer = null, drawSfxDecoding = false;
var drawSfxPending = [], drawSfxNextAt = 0, drawSfxBurst = 0, drawSfxLastAt = 0;
function preloadDrawSfx(){
  if(drawSfxBytes) return drawSfxBytes;
  var src = (window.__XM_IMGS__ || {}).drawSfx;
  if(!src) return null;
  drawSfxBytes = fetch(src).then(function(res){
    if(!res.ok) throw new Error("HTTP " + res.status);
    return res.arrayBuffer();
  }).catch(function(){
    drawSfxBytes = null; /* 下次手勢重試，不卡死在失敗狀態 */
    return null;
  });
  return drawSfxBytes;
}
function decodeDrawSfx(){
  if(drawSfxBuffer || drawSfxDecoding || !audioCtx) return;
  var bytesPromise = preloadDrawSfx();
  if(!bytesPromise) return;
  drawSfxDecoding = true;
  bytesPromise.then(function(bytes){
    if(!bytes || !audioCtx) return null;
    return audioCtx.decodeAudioData(bytes.slice(0));
  }).then(function(buffer){
    drawSfxDecoding = false;
    if(!buffer) return;
    drawSfxBuffer = buffer;
    var pending = drawSfxPending; drawSfxPending = [];
    pending.forEach(function(at){
      if(Date.now() - at < 1000 && soundOn) playDrawSfxBuffer();
    });
  }).catch(function(){ drawSfxDecoding = false; });
}
function playDrawSfxBuffer(){
  if(!drawSfxBuffer || !audioCtx || !masterGain) return;
  var now = audioCtx.currentTime;
  if(now - drawSfxLastAt > 0.6){ drawSfxBurst = 0; drawSfxNextAt = now; }
  var startAt = Math.max(now, drawSfxNextAt);
  drawSfxNextAt = startAt + 0.14;
  drawSfxLastAt = startAt;
  var gain = audioCtx.createGain();
  gain.gain.value = 0.85 * Math.pow(0.75, Math.min(drawSfxBurst, 5));
  drawSfxBurst++;
  var source = audioCtx.createBufferSource();
  source.buffer = drawSfxBuffer;
  source.connect(gain); gain.connect(masterGain);
  source.start(startAt);
}
preloadDrawSfx();
/* ================= 劍擊命中音效（使用者提供音檔，2026-12-30） =================
   sword-hit-01.wav／sword-hit-02.wav（各 0.67 秒，與一劍開天門劍氣
   既有兩檔逐位元一致，共用同一資產）。出擊／反擊／物理投射
   （落雪十三劍逐劍、萬緒歸一逐點）命中時兩顆輪流播放、微調
   playbackRate（±4%）避免單調，取代原合成劍風聲；法術命中
   （spell 旗標）維持合成輕擊 sfxAttack(true)，不套劍聲。
   走既有 WebAudio 路徑：開機 fetch bytes、首次互動 ensureAudio
   後 decodeAudioData、BufferSource 經 masterGain 播放（守音效
   開關、壓縮器限幅；BGM ducking 照舊由語音／奧義觸發，劍擊
   短促不另壓 BGM）。峰值 0.748／0.634，2026-12-31 砍擊音量
   提高約 1.5 倍：一般命中 gain 0.8→1.2、投射輕擊 0.5→0.75。
   峰值控制：1.2×0.748≈0.90（masterGain 前），經 masterGain
   0.35 後約 0.31 進既有壓縮器（threshold −20dB、ratio 8、
   attack 3ms，兼作 limiter），遠低於破音；連續命中
   （十三劍 210ms 一劍）音量逐聲遞減（×0.82）不疊爆音。
   解碼未就緒的觸發掛 pending（最多 3 聲、1 秒內）補播；
   音檔載入失敗退回合成 sfxAttack，不靜默無聲。 */
var swordSfxBytes = [null, null], swordSfxBuffers = [null, null];
var swordSfxDecoding = false, swordSfxPending = [];
var swordSfxNextIdx = Math.random() < 0.5 ? 0 : 1;
var swordSfxBurst = 0, swordSfxLastAt = 0, swordSfxPlays = 0, swordSfxLastIdx = -1;
function swordSfxSrc(idx){
  var imgs = window.__XM_IMGS__ || {};
  return idx === 0 ? imgs.swordHit01 : imgs.swordHit02;
}
function preloadSwordSfx(){
  for(var i = 0; i < 2; i++){
    if(swordSfxBytes[i] || swordSfxBuffers[i]) continue;
    var src = swordSfxSrc(i);
    if(!src) continue;
    (function(idx){
      swordSfxBytes[idx] = fetch(src).then(function(res){
        if(!res.ok) throw new Error("HTTP " + res.status);
        return res.arrayBuffer();
      }).catch(function(){
        swordSfxBytes[idx] = null; /* 下次觸發重試，不卡死在失敗狀態 */
        return null;
      });
    })(i);
  }
}
function decodeSwordSfx(){
  if(swordSfxDecoding || !audioCtx) return;
  if(swordSfxBuffers[0] && swordSfxBuffers[1]) return;
  preloadSwordSfx();
  var jobs = [0, 1].filter(function(i){ return !swordSfxBuffers[i] && swordSfxBytes[i]; });
  if(!jobs.length) return;
  swordSfxDecoding = true;
  Promise.all(jobs.map(function(idx){
    return swordSfxBytes[idx].then(function(bytes){
      if(!bytes || !audioCtx) return null;
      return audioCtx.decodeAudioData(bytes.slice(0));
    }).then(function(buffer){
      if(buffer) swordSfxBuffers[idx] = buffer;
    }).catch(function(){});
  })).then(function(){
    swordSfxDecoding = false;
    var pending = swordSfxPending; swordSfxPending = [];
    if(!swordSfxBuffers[0] && !swordSfxBuffers[1]){
      /* 載入／解碼失敗：掛著的命中退回合成聲，不靜默無聲 */
      pending.forEach(function(item){
        if(Date.now() - item.at < 1000 && soundOn) sfxAttack(item.light);
      });
      return;
    }
    pending.forEach(function(item){
      if(Date.now() - item.at < 1000 && soundOn) playSwordSfxBuffer(item.light);
    });
  });
}
function playSwordSfxBuffer(light){
  if(!audioCtx || !masterGain) return false;
  var idx = swordSfxNextIdx;
  if(!swordSfxBuffers[idx]) idx = 1 - idx;
  if(!swordSfxBuffers[idx]) return false;
  swordSfxNextIdx = 1 - idx; /* 兩顆輪流，不連播同一顆 */
  swordSfxLastIdx = idx; swordSfxPlays++;
  var now = audioCtx.currentTime;
  if(now - swordSfxLastAt > 0.6) swordSfxBurst = 0;
  swordSfxLastAt = now;
  var gain = audioCtx.createGain();
  gain.gain.value = (light ? 0.75 : 1.2) *
    Math.pow(0.82, Math.min(swordSfxBurst, 4));
  swordSfxBurst++;
  var source = audioCtx.createBufferSource();
  source.buffer = swordSfxBuffers[idx];
  source.playbackRate.value = 0.96 + Math.random() * 0.08;
  source.connect(gain); gain.connect(masterGain);
  source.start(now);
  return true;
}
preloadSwordSfx();
/* ================= 銀兩消耗錢幣音效（使用者提供音檔，2026-12-31） =================
   clinking-coins.wav（1.02 秒錢幣聲，峰值 0.84）。只在銀兩消耗時
   播放（spendSilver 實際扣銀 >0 才觸發：壓價、坐地起價買牌、
   黑市之主、心理戰等所有花費皆經 spendSilver），獲得銀兩
   （議價／鑑寶／衍生牌賣出／保鑣等 gainSilver）不播。
   走既有 WebAudio 路徑：開機 fetch bytes、首次互動 ensureAudio
   後 decodeAudioData、BufferSource 經 masterGain 播放（守音效
   開關、壓縮器限幅）。gain 0.8 經 masterGain 0.35 後與其他
   音效同級；連續花費（坐地起價連買兩件）以 180ms 間隔排程、
   音量逐聲遞減（×0.75）不疊爆音；解碼未就緒掛 pending
   （最多 3 聲、1 秒內）補播。 */
var coinSfxBytes = null, coinSfxBuffer = null, coinSfxDecoding = false;
var coinSfxPending = [], coinSfxNextAt = 0, coinSfxBurst = 0, coinSfxLastAt = 0, coinSfxPlays = 0;
function preloadCoinSfx(){
  if(coinSfxBytes) return coinSfxBytes;
  var src = (window.__XM_IMGS__ || {}).coinSfx;
  if(!src) return null;
  coinSfxBytes = fetch(src).then(function(res){
    if(!res.ok) throw new Error("HTTP " + res.status);
    return res.arrayBuffer();
  }).catch(function(){
    coinSfxBytes = null; /* 下次手勢重試，不卡死在失敗狀態 */
    return null;
  });
  return coinSfxBytes;
}
function decodeCoinSfx(){
  if(coinSfxBuffer || coinSfxDecoding || !audioCtx) return;
  var bytesPromise = preloadCoinSfx();
  if(!bytesPromise) return;
  coinSfxDecoding = true;
  bytesPromise.then(function(bytes){
    if(!bytes || !audioCtx) return null;
    return audioCtx.decodeAudioData(bytes.slice(0));
  }).then(function(buffer){
    coinSfxDecoding = false;
    if(!buffer) return;
    coinSfxBuffer = buffer;
    var pending = coinSfxPending; coinSfxPending = [];
    pending.forEach(function(at){
      if(Date.now() - at < 1000 && soundOn) playCoinSfxBuffer();
    });
  }).catch(function(){ coinSfxDecoding = false; });
}
function playCoinSfxBuffer(){
  if(!coinSfxBuffer || !audioCtx || !masterGain) return;
  var now = audioCtx.currentTime;
  if(now - coinSfxLastAt > 0.8){ coinSfxBurst = 0; coinSfxNextAt = now; }
  var startAt = Math.max(now, coinSfxNextAt);
  coinSfxNextAt = startAt + 0.18;
  coinSfxLastAt = startAt;
  var gain = audioCtx.createGain();
  gain.gain.value = 0.8 * Math.pow(0.75, Math.min(coinSfxBurst, 5));
  coinSfxBurst++; coinSfxPlays++;
  var source = audioCtx.createBufferSource();
  source.buffer = coinSfxBuffer;
  source.connect(gain); gain.connect(masterGain);
  source.start(startAt);
}
preloadCoinSfx();
function sfxTone(delay, dur, type, f0, f1, gain){
  var t = audioCtx.currentTime + delay;
  var osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30,f1), t+dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t); osc.stop(t+dur+0.05);
}
function sfxNoise(delay, dur, type, f0, f1, gain, q){
  var t = audioCtx.currentTime + delay;
  var src = audioCtx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  var flt = audioCtx.createBiquadFilter();
  flt.type = type; flt.Q.value = q || 0.8;
  flt.frequency.setValueAtTime(f0, t);
  flt.frequency.exponentialRampToValueAtTime(Math.max(40,f1), t+dur);
  var g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t+Math.min(0.03, dur*0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  src.connect(flt); flt.connect(g); g.connect(masterGain);
  src.start(t, Math.random()*0.5); src.stop(t+dur+0.05);
}
function sfxClick(){
  if(!sfxGate("click", 70)) return;
  sfxNoise(0, 0.035, "bandpass", 3200, 2400, 0.05, 1.2);
  sfxTone(0, 0.045, "sine", 920, 760, 0.035);
}
/* 選取牌：與通用 click 同音色，增益約 2 倍（使用者 2026-12-31
   反應選牌聲太小聲）。只用在選牌情境——手牌點選／換牌標記、
   組牌加減牌、選牌彈窗（choiceCard／占卜／乾坤袋）點選；
   一般 UI 按鈕仍走 sfxClick 原音量。峰值：噪聲 0.10＋正弦
   0.07＝0.17（masterGain 前），經 masterGain 0.35 後約 0.06，
   遠低於削波，且總輸出仍經壓縮器限幅，不爆音。 */
function sfxCardSelect(){
  if(!sfxGate("cardSelect", 70)) return;
  sfxNoise(0, 0.035, "bandpass", 3200, 2400, 0.1, 1.2);
  sfxTone(0, 0.045, "sine", 920, 760, 0.07);
}
function sfxConfirm(){
  if(!sfxGate("confirm", 120)) return;
  sfxTone(0, 0.16, "sine", 659, 659, 0.07);
  sfxTone(0.09, 0.22, "sine", 880, 880, 0.07);
}
/* 抽牌：使用者提供的拿牌聲（見上方抽牌音效段）。每次抽牌都播
   （回合抽牌、卡牌效果抽牌、換牌補抽皆經 drawCard／sfxDraw）；
   連抽由 playDrawSfxBuffer 排程間隔＋音量遞減，不在此節流擋掉。 */
function sfxDraw(){
  if(!soundOn) return;
  if(!ensureAudio()) return;
  if(drawSfxBuffer){ playDrawSfxBuffer(); return; }
  decodeDrawSfx();
  if(drawSfxPending.length < 3) drawSfxPending.push(Date.now());
}
/* 開局發牌：適量三聲（排程間隔＋遞減，入場語音同時播不蓋過）。 */
function sfxDrawOpening(){
  sfxDraw(); sfxDraw(); sfxDraw();
}
/* 銀兩消耗：錢幣聲（見上方銀兩消耗錢幣音效段）。只由 spendSilver
   在實際扣銀時呼叫；獲得銀兩不播。連續花費由 playCoinSfxBuffer
   排程間隔＋音量遞減，不在此節流擋掉。 */
function sfxCoinSpend(){
  if(!soundOn) return;
  if(!ensureAudio()) return;
  if(coinSfxBuffer){ playCoinSfxBuffer(); return; }
  decodeCoinSfx();
  if(coinSfxPending.length < 3) coinSfxPending.push(Date.now());
}
/* 出牌：紙牌落桌 */
function sfxPlayCard(){
  if(!sfxGate("play", 130)) return;
  sfxNoise(0, 0.16, "bandpass", 650, 1700, 0.14, 0.7);
  sfxTone(0.1, 0.09, "sine", 230, 145, 0.07);
  sfxNoise(0.1, 0.05, "lowpass", 900, 500, 0.06);
}
/* 法術命中：合成輕擊（light）；物理命中走 sfxPhysicalHit 劍擊樣本 */
function sfxAttack(light){
  if(!sfxGate(light ? "attackLight" : "attack", light ? 95 : 160)) return;
  var v = 0.94 + Math.random()*0.12;
  sfxNoise(0, 0.2, "bandpass", 3300*v, 650*v, light ? 0.1 : 0.18, 1.1);
  sfxTone(0.11, 0.18, "sine", (light?205:175)*v, 58, light ? 0.12 : 0.22);
  sfxNoise(0.11, 0.1, "lowpass", 950, 420, light ? 0.08 : 0.13);
  sfxTone(0.11, 0.07, "triangle", 2450*v, 1850*v, 0.028);
}
/* 物理命中：劍擊樣本兩顆輪流（見上方劍擊命中音效段）。
   light 為物理投射（十三劍逐劍、萬緒歸一逐點），音量較輕；
   一般出擊／反擊全音量。解碼未就緒掛 pending 補播；
   音檔缺失／載入失敗退回合成 sfxAttack。 */
function sfxPhysicalHit(light){
  if(!sfxGate(light ? "swordHitLight" : "swordHit", light ? 90 : 140)) return;
  if(playSwordSfxBuffer(light)) return;
  if(!swordSfxSrc(0) && !swordSfxSrc(1)){ sfxAttack(light); return; }
  decodeSwordSfx();
  if(swordSfxPending.length < 3)
    swordSfxPending.push({at: Date.now(), light: !!light});
  else sfxAttack(light);
}
/* 掌門受傷：沉重低音衝擊；玩家掌門更沉更長 */
function sfxMasterDamage(isPlayer){
  if(!sfxGate("master", 210)) return;
  sfxTone(0, isPlayer ? 0.58 : 0.46, "sine", isPlayer ? 80 : 98, isPlayer ? 33 : 40, isPlayer ? 0.52 : 0.42);
  sfxNoise(0, 0.36, "lowpass", 320, 110, 0.3);
  sfxTone(0.02, 0.3, "triangle", isPlayer ? 160 : 196, 82, 0.12);
}
function sfxHeal(){
  if(!sfxGate("heal", 300)) return;
  sfxTone(0, 0.26, "sine", 659, 659, 0.065);
  sfxTone(0.1, 0.32, "sine", 880, 880, 0.065);
}
/* 升境：上升三音＋火焰竄起的氣流聲，境界越高尾音越高 */
function sfxRealmUp(realm){
  if(!sfxGate("realmUp", 200)) return;
  sfxNoise(0, 0.42, "bandpass", 700, 2600, 0.1, 0.8);
  sfxTone(0, 0.34, "triangle", 523, 523, 0.09);
  sfxTone(0.11, 0.38, "triangle", 659, 659, 0.09);
  sfxTone(0.22, 0.5, "triangle", realm>=3?1047:realm===2?880:784, realm>=3?1047:realm===2?880:784, 0.11);
  sfxTone(0.22, 0.5, "sine", (realm>=3?1047:realm===2?880:784)*2, (realm>=3?1047:realm===2?880:784)*2, 0.03);
}
function sfxFreeze(){
  if(!sfxGate("freeze", 220)) return;
  sfxNoise(0, 0.32, "highpass", 5200, 7200, 0.045);
  sfxTone(0, 0.3, "triangle", 1568, 1568, 0.055);
  sfxTone(0.09, 0.3, "triangle", 1319, 1319, 0.05);
  sfxTone(0.18, 0.36, "triangle", 1047, 1047, 0.05);
}
function sfxDice(){
  if(!sfxGate("dice", 130)) return;
  for(var i=0;i<3;i++)
    sfxNoise(i*0.06, 0.03, "bandpass", 2300+Math.random()*700, 1800, 0.085, 2.2);
}
/* 擲骰演出：單骰中央翻滾定格、十三劍小骰排依序翻出（fx.ts）。
   演出結束才繼續結算（順序不變）；回首頁／開新局（gameSeq 改變）中止舊流程。 */
async function showDiceRoll(value,label,result,tone){
  var seq=gameSeq;
  sfxDice();
  setTimeout(function(){ if(seq===gameSeq) sfxDice(); },420);
  if(window.__XM_FX__ && window.__XM_FX__.dice)
    await window.__XM_FX__.dice(value,{label:label,result:result,tone:tone});
  else await sleep(300);
  if(seq!==gameSeq) throw ABORT_ERR;
}
async function showDiceRow(values,hitMax,label){ /* 擲出 1～hitMax 命中（擲骰（X）定義） */
  var seq=gameSeq;
  sfxDice();
  [480,960,1440].forEach(function(ms){
    setTimeout(function(){ if(seq===gameSeq) sfxDice(); },ms);
  });
  if(window.__XM_FX__ && window.__XM_FX__.diceRow)
    await window.__XM_FX__.diceRow(values,hitMax,label);
  else await sleep(300);
  if(seq!==gameSeq) throw ABORT_ERR;
}
/* 一劍開天門奧義演出（fx.ts heavenGate）：正式遊戲 ultimate.mp4
   全屏 cut-in＋BaiqinUltimateVideoCutin 上下分片切開＋斬擊音效
   ＋奧義語音同步播放（無台詞字幕，守音效開關，點擊跳過語音一併停）。
   切開揭幕後對本次攻擊目標畫劍氣。玩家／NPC／うしお連線共用
   playCard 同一結算路徑，三邊都播；演出 await 完成後 doAttack 才
   結算傷害與貫穿溢出，連線模式的行動 ack／revision 保存也在
   playCard 完成後才進行（executeUshioQueueItem）。
   語音 3.5 秒不 await，不拖住結算與佇列。跳過 cut-in 時劍氣一併略過。 */
async function showHeavenGateCutin(aim){
  var seq=gameSeq;
  var imgs=window.__XM_IMGS__||{};
  /* 奧義演出＋語音期間 BGM 壓低；cut-in 約 1.43 秒、語音 3.5 秒
     不 await，演出後再壓約 1.8 秒等語音尾巴，跳過時提早回復也無妨 */
  var ultToken=++bgmUltToken;
  bgmUltActive=true; refreshBgmDuck();
  if(window.__XM_FX__ && window.__XM_FX__.heavenGate)
    await window.__XM_FX__.heavenGate({
      videoSrc:imgs.ultimateVideo||null,
      voiceSrc:imgs.ultimateVoice||null,
      slashSrc:imgs.ultimateSlash||null,
      hit01Src:imgs.ultimateHit01||null,
      hit02Src:imgs.ultimateHit02||null,
      soundOn:soundOn,
      casterSide:aim&&aim.casterSide,
      casterId:aim&&aim.casterId,
      targetSide:aim&&aim.targetSide,
      targetCharId:aim?aim.targetCharId:undefined});
  else await sleep(300);
  setTimeout(function(){
    if(ultToken!==bgmUltToken) return;
    bgmUltActive=false; refreshBgmDuck();
  },1800);
  if(seq!==gameSeq) throw ABORT_ERR;
}
function stopUltimateVoice(){
  if(window.__XM_FX__ && window.__XM_FX__.stopHeavenGateVoice)
    window.__XM_FX__.stopHeavenGateVoice();
}
function sfxDown(){
  if(!sfxGate("down", 320)) return;
  sfxTone(0, 0.52, "triangle", 392, 185, 0.15);
  sfxNoise(0.04, 0.32, "lowpass", 520, 180, 0.09);
}
function sfxEnd(kind){
  if(!sfxGate("end", 600)) return;
  var notes = kind==="win" ? [523,659,784,1047]
            : kind==="lose" ? [392,330,262,196] : [440,440];
  notes.forEach(function(f,i){
    sfxTone(i*0.15, 0.46, "triangle", f, f, 0.12);
    sfxTone(i*0.15, 0.46, "sine", f*2, f*2, 0.035);
  });
}
function updateSoundButtons(){
  var hb = document.getElementById("soundBtn");
  if(hb) hb.textContent = soundOn ? "音效：開" : "音效：關";
  var home = document.getElementById("homeSoundBtn");
  if(home) home.textContent = soundOn ? "音效：開" : "音效：關";
}
function toggleSound(){
  soundOn = !soundOn;
  if(window.__XM_SAVE_SOUND__) window.__XM_SAVE_SOUND__(soundOn);
  updateSoundButtons();
  if(soundOn){
    if(ensureAudio() && masterGain) masterGain.gain.value = 0.35;
    startBgm(); /* BGM 淡入續播 */
    sfxConfirm();
  } else {
    if(masterGain) masterGain.gain.value = 0;
    stopBgm(); /* BGM 淡出後暫停 */
    stopUltimateVoice(); /* 靜音時奧義語音一併停 */
    stopVoice(); /* 角色語音一併停 */
  }
}

/* 全螢幕（2026-12-29）：Fullscreen API 進入/退出，Esc 為瀏覽器原生退出；
   版面以 1920×1080（16:9）為設計基準，大螢幕等比鋪滿、非 16:9 由
   #app max-width letterbox 置中（見 gameCss 大螢幕段）。
   按鈕永遠顯示（首頁＋戰鬥頂欄）：iframe 未授權 fullscreen 時
   fullscreenEnabled 為 false，舊版因此把按鈕藏掉、使用者找不到入口；
   改為點擊時嘗試 requestFullscreen，失敗跳提示說明，不靜默消失。 */
function fullscreenEl(){
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}
function fullscreenSupported(){
  var el = document.documentElement;
  return !!(el.requestFullscreen || el.webkitRequestFullscreen) &&
    document.fullscreenEnabled !== false;
}
function updateFullscreenButtons(){
  var on = !!fullscreenEl();
  var hb = document.getElementById("fullscreenBtn");
  if(hb) hb.textContent = on ? "退出全螢幕" : "全螢幕";
  var home = document.getElementById("homeFullscreenBtn");
  if(home) home.textContent = on ? "退出全螢幕" : "全螢幕";
}
var fsToastTimer = null;
function showFullscreenHint(){
  var t = document.getElementById("fsToast");
  if(!t){
    t = document.createElement("div");
    t.id = "fsToast";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    document.body.appendChild(t);
  }
  t.textContent = "此環境不支援全螢幕，請改用瀏覽器／裝置的全螢幕功能（電腦可按 F11）。";
  t.classList.add("show");
  if(fsToastTimer) clearTimeout(fsToastTimer);
  fsToastTimer = setTimeout(function(){ t.classList.remove("show"); }, 3400);
}
function toggleFullscreen(){
  try{
    if(fullscreenEl()){
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if(exit){
        var ep = exit.call(document);
        if(ep && ep.catch) ep.catch(function(){});
      }
      return;
    }
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if(!req){ showFullscreenHint(); return; }
    var p = req.call(el);
    if(p && p.catch) p.catch(function(){
      updateFullscreenButtons();
      showFullscreenHint();
    });
  }catch(e){ showFullscreenHint(); }
}

function openingCharId(roster){
  return roster.indexOf("baiqin")>=0 ? "baiqin" : roster[0];
}
function newChar(def, openingId){
  /* 開局照百聞牌：全員零境，開局指定弟子自動一境。白琴若在陣中仍優先自動一境。 */
  var open=def.id===(openingId||"baiqin");
  return {id:def.id, realm:open?1:0, hp:def.hp, permPow:0, permHp:0, mindDebuff:0, mindBuff:0, form:null, armor:0,
    frozen:false, sealed:false, sealedSkipExpiry:false, flash:false, hold:false, sortied:false, down:0, reviveReady:false,
    layers:(open && def.id==="baiqin")?1:0, drum:0, silver:0, awakened:false, formUsed:false, layerMasterUsed:false,
    stanceFeng:false, stanceFa:false, stanceZhen:false, deflect:0, immunePhys:0, immuneSpell:0};
}
function newSide(key){
  var roster=activeRoster();
  var opening=openingCharId(roster);
  var deck = [];
  CARDS.forEach(function(c){
    if(roster.indexOf(c.char)<0) return;
    /* 玩家依組牌張數生成實體卡（2 張就是兩張）；NPC 維持各 1 張，
       連線對戰うしお用伺服器保存的自組牌組（npcDeckCountsOverride） */
    var n = key==="player" ? (deckCounts[c.id]||0)
      : (typeof npcDeckCountsOverride!=="undefined"&&npcDeckCountsOverride
        ? (npcDeckCountsOverride[c.id]||0) : 1);
    for(var i=0;i<n;i++) deck.push({uid:uidSeq++, cardId:c.id, shadow:false});
  });
  shuffle(deck);
  return {key:key, masterHp:30, masterShield:key==="npc"?5:0, masterFrozen:false, spirit:0, tempSpirit:0, instantUsed:false, sortieUsed:false,
    slashInstantUsed:false, deck:deck, hand:[], discard:[],
    chars:roster.map(function(id){ return newChar(CHAR_BY_ID[id], opening); }), battle:null, guard:null, barriers:[],
    firstTurn:true, silverSpentAcc:0, blackSpentAcc:0};
}
function resetGame(){
  /* 開局先進換牌階段（phase:"mulligan"）：雙方抽 5 張後，玩家點選手牌
     標記要換掉的牌、確認後才 startTurn("player") 進第一回合。 */
  G = {round:1, turn:"player", phase:"mulligan", realmPicksLeft:1, busy:false, over:false,
    sides:{player:newSide("player"), npc:newSide("npc")}, targeting:null, mulliganMarked:{},
    started:false}; /* 開機 resetGame 只在首頁後方預渲染，started 後才顯示換牌條 */
  ["player","npc"].forEach(function(sk){
    for(var i=0;i<5;i++) drawCard(sk,true);
  });
}
function S(sk){ return G.sides[sk]; }
/* 臨時靈火（2026-12-31 使用者定案）：額外靈火一律是臨時的——
   spirit 是可用總量、tempSpirit 是其中臨時 portion（恆 ≤ spirit）。
   消耗先扣臨時火；回合結束未用靈火保留到下個己方回合開始
   （2026-12-31 靈火保留：不歸零、雙方可見，見 masterSpiritHTML），
   屆時臨時火消失（未用完不保留），基礎照常回復 2、不累積
   （先手第一回合 1）。UI 以金色火焰區分（masterSpiritHTML／gameCss），
   藍色瞬發火維持最下方。NPC 與連線うしお同規則，快照含
   tempSpirit（onlineSnapshot 全 G 序列化、hints 另報）。 */
function tempSpiritOf(s){ return Math.min(s.tempSpirit||0, s.spirit); }
function gainTempSpirit(sk,n){
  var s=S(sk); s.spirit+=n; s.tempSpirit=(s.tempSpirit||0)+n;
}
function spendSpirit(sk,n){
  var s=S(sk); if(n<=0) return;
  s.tempSpirit=Math.max(0,(s.tempSpirit||0)-n); /* 先扣臨時火 */
  s.spirit-=n;
}
function ch(sk,id){ return S(sk).chars.filter(function(c){return c.id===id;})[0]||null; }
function alive(C){ return !!(C && C.down===0 && !C.reviveReady && C.hp>0); }
/* 重傷調息中的弟子（含調息完畢待復活 reviveReady）：青囊／萬木逢春復活對象 */
function downAllies(sk){ return S(sk).chars.filter(function(c){ return !alive(c); }); }
/* 指定目標（2026-12-29 定原則）：零境＝角色未登場，不能被指定為
   目標——法術點殺、追擊、寒霜追加、回春／護甲／增益指定、踏影兩段、
   拍賣指定、青囊指定復活，敵我雙方皆排除零境，《藤縛》也不例外
   （敵我弟子皆可指定、準備區或戰場皆可，見 vineBindTargets）。戰場格的一般
   出擊戰鬥結算照常（doAttack 打戰場弟子不經此判定），全場／隨機
   效果非指定選擇，亦不受此限。玩家與 NPC 同規則。 */
function targetable(C){ return alive(C) && C.realm>=1; }
/* 青囊可指定復活：重傷且已上場（一境以上）；零境重傷不可被指定，
   等自然調息復活（萬木逢春非指定、全體復活不受此限） */
function reviveTargets(sk){ return downAllies(sk).filter(function(c){ return c.realm>=1; }); }
/* 心理戰屬性修正（2026-12-30 定版）：-2/-2 與 +2/+2 都不是永久——
   各以層數 mindDebuff／mindBuff 記錄（可疊加），該弟子重傷
   （killChar）時清除，復活回來恢復原值；復活路徑（青囊／萬木逢春／
   自然調息）也先清除再算生命上限，涵蓋修正施加時已重傷的邊界。
   力量最低 0、生命上限最低 1，避免負值結算。舊連線存檔無此欄位，
   以 ||0 相容。 */
function effPow(C){ var f=C.form?FORMS[C.form]:null; return Math.max(0,(f?f.pow:CHAR_BY_ID[C.id].pow)+C.permPow+2*(C.mindBuff||0)-2*(C.mindDebuff||0)); }
function maxHp(C){ var f=C.form?FORMS[C.form]:null; return Math.max(1,(f?f.hp:CHAR_BY_ID[C.id].hp)+C.permHp+2*(C.mindBuff||0)-2*(C.mindDebuff||0)); }
function totalDrum(sk){ return S(sk).chars.reduce(function(s,c){return s+c.drum;},0); }
/* 封印（藤縛）：被拖進戰場的弟子 sealed=true，戰場格被鎖——回合開始
   不回準備區、不能被出擊／堅守／戰鬥牌進場換下；唯一提前解套是召喚物
   （雇傭兵保鑣）進戰場把他擠回準備區。到期＝被封印方下個回合結束
   （endTurnEffects），重傷（killChar）也解除。封自己人時是在自己回合
   施加，sealedSkipExpiry 讓本回合結束先不解除、撐滿下個自己回合，
   與封敵人（撐滿敵方下個回合）同為「下個該方回合結束」。 */
function sealedBattleChar(sk){
  var s=S(sk); if(!s.battle) return null;
  var c=ch(sk,s.battle); return (c&&c.sealed)?c:null;
}
/* 藤縛可指定目標（2026-12-29 改版）：敵我任一弟子，準備區或已在
   戰場皆可；零境未登場、重傷調息中不可指定（targetable）。已封印者
   不重複指定；準備區弟子若所屬方戰場已被封印，拖入會把被封印者
   換出，不列入（戰場被封印者本人也已排除）。回傳 {sk,c} 條目，
   sk 為弟子所屬方。 */
/* 冰凍（2026-12-29 加強）：被冰凍的弟子一回合無法出擊、也無法
   使用自己的卡牌（法術／形態／戰鬥牌全不能打，堅守也不行；
   playableCheck／出擊／堅守入口統一擋，被動照常）。可以冰凍掌門：
   掌門被冰凍時該方一回合無法使用出擊動作（全隊不能出擊），
   弟子卡牌與堅守仍可使用。兩者都持續到被冰凍方下個回合結束
   （endTurnEffects 解除）；重傷（killChar）也解除弟子冰凍。 */
function freezeChar(sk,C){
  if(!alive(C)) return;
  C.frozen=true; sfxFreeze();
  floatText(sk,C.id,"冰凍","buff");
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>被冰凍，一回合無法出擊，也無法使用自己的卡牌。","big");
}
function freezeMaster(sk){
  if(S(sk).masterHp<=0) return;
  S(sk).masterFrozen=true; sfxFreeze();
  floatText(sk,null,"冰凍","buff");
  log(sideName(sk)+"的<b>掌門</b>被冰凍，一回合無法使用出擊動作（全隊不能出擊，弟子卡牌仍可使用）。","big");
}
function vineBindTargets(sk){
  var list=[];
  ["player","npc"].forEach(function(side){
    var sealed=sealedBattleChar(side);
    S(side).chars.forEach(function(c){
      if(!targetable(c)||c.sealed) return;
      if(S(side).battle!==c.id&&sealed) return;
      list.push({sk:side,c:c});
    });
  });
  return list;
}

/* ================= 日誌與浮字 ================= */
function log(html, cls){
  var el=document.getElementById("log");
  var d=document.createElement("div");
  d.className="e "+(cls||""); d.innerHTML=html;
  el.appendChild(d);
  while(el.children.length>220) el.removeChild(el.firstChild);
  el.scrollTop=el.scrollHeight;
}
function floatText(sk, charId, txt, cls){
  if(!battleScreenVisible()) return; /* 非對戰畫面不浮字（見覆蓋層生命週期段） */
  var sel = charId ? '[data-tile="'+sk+"-"+charId+'"]' : '[data-master="'+sk+'"]';
  var el=document.querySelector(sel);
  if(!el) return;
  var f=document.createElement("div");
  f.className="float "+(cls||""); f.textContent=txt;
  /* 一律掛 body 固定定位（弟子與掌門同）：掛在弟子格上會被
     緊接著的 render() 重建 innerHTML 洗掉，傷害浮字根本看不到
     （落雪十三劍逐劍 damage 後立刻 render 即此情形）。 */
  var r=el.getBoundingClientRect();
  f.style.position="fixed";
  f.style.left=(r.left+r.width/2)+"px";
  f.style.top=(charId?r.top+r.height*0.3:r.top-6)+"px";
  f.style.zIndex="70";
  document.body.appendChild(f);
  if(charId){ el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  setTimeout(function(){ if(f.parentNode) f.parentNode.removeChild(f); },1200);
}

/* ================= 階段中央顯示 =================
   每個階段切換時畫面中央大字書法顯示並淡入淡出（約 1.15 秒），
   pointer-events:none 不擋操作。主階段（換牌階段／你的回合／敵方
   回合）與子階段（抽牌／升境／行動／回合結束）全部依觸發順序排隊
   顯示，每個階段完整顯示約 1 秒（間隔 1000ms）才換下一個，不跳過、
   不被後續階段吞掉；不擋操作，流程照常推進。 */
var phaseBannerAt = 0, phaseBannerQueue = [], phaseBannerTimer = null, phaseBannerLast = "";
function displayPhaseBanner(text, kind){
  if(!battleScreenVisible()) return; /* 排隊期間離開對戰，橫幅不再彈出 */
  var el = document.getElementById("phaseBanner");
  if(!el) return;
  document.getElementById("phaseBannerText").textContent = text;
  el.className = ""; void el.offsetWidth; /* 重啟 CSS 動畫 */
  el.className = "show " + kind;
  phaseBannerAt = Date.now(); phaseBannerLast = text;
}
function pumpPhaseBanner(){
  if(phaseBannerTimer || !phaseBannerQueue.length) return;
  var wait = Math.max(0, 1000 - (Date.now() - phaseBannerAt));
  phaseBannerTimer = setTimeout(function(){
    phaseBannerTimer = null;
    if(phaseBannerQueue.length){
      var item = phaseBannerQueue.shift();
      displayPhaseBanner(item.text, item.kind);
    }
    pumpPhaseBanner();
  }, wait);
}
function showPhaseBanner(text, kind){
  if(!battleScreenVisible()) return;
  kind = kind || "sub";
  if(text === phaseBannerLast && Date.now() - phaseBannerAt < 900
      && !phaseBannerQueue.length) return;
  if(phaseBannerQueue.some(function(q){ return q.text === text; })) return;
  phaseBannerQueue.push({text:text, kind:kind, at:Date.now()});
  pumpPhaseBanner();
}
function hidePhaseBanner(){
  phaseBannerQueue = [];
  if(phaseBannerTimer){ clearTimeout(phaseBannerTimer); phaseBannerTimer = null; }
  var el = document.getElementById("phaseBanner");
  if(el) el.className = "";
  phaseBannerLast = "";
}

/* ================= 開局換牌 =================
   選中的牌先從手牌移除、從牌庫抽同張數補回，最後才把選中的洗回
   牌庫隨機位置——保證不會抽回剛換掉的同一張實體。只能換一次：
   確認後 phase 離開 mulligan，cardClick 不再標記。 */
function mulliganSwap(sk, marked, silent){
  var s = S(sk);
  if(!marked.length) return 0;
  var uids = {}; marked.forEach(function(inst){ uids[inst.uid] = 1; });
  s.hand = s.hand.filter(function(h){ return !uids[h.uid]; });
  for(var i = 0; i < marked.length; i++) drawCard(sk, silent);
  marked.forEach(function(inst){ s.deck.splice(rand(s.deck.length + 1), 0, inst); });
  return marked.length;
}
/* NPC 簡單策略：換掉手中全部三境牌（前期打不出來），只報張數不報牌名 */
function npcMulligan(){
  var marked = S("npc").hand.filter(function(h){ return CARD_BY_ID[h.cardId].realm >= 3; });
  var n = mulliganSwap("npc", marked, true);
  log(n ? "換牌階段：對方換掉 " + n + " 張三境牌。" : "換牌階段：對方不換牌。", "sys");
}
function confirmMulligan(){
  if(!G || !G.started || G.phase !== "mulligan" || G.busy || G.over) return;
  var marked = S("player").hand.filter(function(h){ return G.mulliganMarked[h.uid]; });
  /* 中央已選牌先一起飛向我方牌庫消失（洗回牌庫方向），飛完才
     結算補抽（新牌照原抽牌演出進手牌）。演出期間 busy 鎖輸入，
     回首頁／開新局（gameSeq 改變）中止結算。 */
  var tray=document.getElementById("mulliganCenter");
  var centerCards=tray?tray.querySelectorAll(".mulliganCenterCard"):[];
  var reduced=window.matchMedia
    &&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(marked.length&&centerCards.length&&battleScreenVisible()&&!reduced){
    G.busy=true;
    tray.classList.add("flying");
    var pile=document.querySelector(".pile-player")
      ||document.getElementById("playerInfo");
    var tx=window.innerWidth-70, ty=window.innerHeight-90;
    if(pile){
      var pr=pile.getBoundingClientRect();
      tx=pr.left+pr.width/2; ty=pr.top+pr.height/2;
    }
    centerCards.forEach(function(el,i){
      var r=el.getBoundingClientRect();
      el.style.transitionDelay=(i*50)+"ms";
      el.style.transform="translate("+(tx-(r.left+r.width/2))+"px,"
        +(ty-(r.top+r.height/2))+"px) scale(.18) rotate(8deg)";
      el.style.opacity="0";
    });
    var cap=tray.querySelector(".mulliganCenterCaption");
    if(cap) cap.style.opacity="0";
    var seq=gameSeq;
    setTimeout(function(){
      if(seq!==gameSeq||!G||G.phase!=="mulligan"||G.over) return;
      G.busy=false;
      finishConfirmMulligan(marked);
    },480+Math.max(0,centerCards.length-1)*50);
    return;
  }
  finishConfirmMulligan(marked);
}
function finishConfirmMulligan(marked){
  G.mulliganMarked = {};
  clearCardPreview();
  if(marked.length){
    log("換牌階段：你換掉 " + marked.length + " 張（"
      + marked.map(function(h){ return "「" + CARD_BY_ID[h.cardId].name + "」"; }).join("、")
      + "），洗回牌庫並補抽。", "pl");
    mulliganSwap("player", marked, false);
  } else {
    log("換牌階段：你不換牌，保留起手。", "pl");
  }
  if(onlineMode){
    /* 連線：玩家換完先存快照鎖定，等うしお送 mulligan 才開第一回合 */
    G.awaitUshioMulligan=true;
    G.busy=true;
    onlineStatus="waiting_ushio";
    log("換牌確認。等待うしお換牌——在聊天室跟她說一聲，她會來下棋。","sys");
    render();
    showUshioWait("うしお換牌思考中…");
    saveOnlineSnapshot("waiting_ushio",null,null);
    startOnlinePolling();
    return;
  }
  startTurn("player"); /* 換牌完成才進第一回合（升境階段） */
  afterStartTurn("player");
  log("選擇一名零境弟子提升至一境（點發光弟子）。", "sys");
}

/* ================= 抽牌 ================= */
function drawCard(sk, silent){
  var s=S(sk);
  if(s.deck.length===0){
    if(s.discard.length===0){ if(!silent) log(sideName(sk)+"的牌庫與棄牌皆空，無牌可抽。","sys"); return null; }
    s.deck=shuffle(s.discard.splice(0));
    pileMarkShuffle(sk);
    if(!silent) log(sideName(sk)+"將棄牌洗回牌庫。","sys");
  }
  var inst=s.deck.pop();
  if(s.hand.length>=10){
    s.discard.push(inst);
    if(!silent) pileMarkDraw(sk);
    log(sideName(sk)+"手牌已滿，抽到的「"+CARD_BY_ID[inst.cardId].name+"」直接棄掉。", sk==="player"?"pl":"np");
    return null;
  }
  s.hand.push(inst);
  if(!silent){ sfxDraw(); pileMarkDraw(sk); if(window.__XM_FX__) window.__XM_FX__.draw(sk); }
  if(!silent && sk==="player") log("你抽到「<b>"+CARD_BY_ID[inst.cardId].name+"</b>」。","pl");
  return inst;
}
function drawSpecificCombat(sk){
  var s=S(sk);
  for(var i=s.deck.length-1;i>=0;i--){
    if(CARD_BY_ID[s.deck[i].cardId].type==="戰鬥"){
      var inst=s.deck.splice(i,1)[0];
      if(s.hand.length>=10){ s.discard.push(inst); pileMarkDraw(sk); log("手牌已滿，戰鬥牌「"+CARD_BY_ID[inst.cardId].name+"」棄掉。","sys"); return; }
      s.hand.push(inst);
      sfxDraw(); pileMarkDraw(sk); if(window.__XM_FX__) window.__XM_FX__.draw(sk);
      log(sideName(sk)+"從牌庫抽到戰鬥牌"+(sk==="player"?"「<b>"+CARD_BY_ID[inst.cardId].name+"</b>」":"")+"。", sk==="player"?"pl":"np");
      return;
    }
  }
  drawCard(sk);
}

/* ================= 生牌中央展示（2026-12-31） =================
   所有「生成新牌進手牌」的動作（《坐地起價》衍生牌、《踏影》影畫
   複製，以及未來任何生牌效果）統一走這裡：同一次生牌動作生成
   幾張，中央就同時並排顯示幾張（完整卡面放大高亮），停留約
   1 秒後整批一起縮小飛向手牌區收進手牌（飛入帶極短錯落，
   視覺上是同一批），展示完成才繼續後續結算（呼叫端 await
   本函式；生成 1 張就中央單張）。一般從牌庫抽牌／檢索抽牌／
   換牌不算生牌，維持 drawCard 原演出。
   呼叫前牌已 push 進手牌占位（手牌上限與花費觸發抽牌的順序不變），
   展示期間以 inst.pendingReveal 標記，handHTML 過濾不顯示、不可
   點打出，飛入完成才解除標記 render 進手牌。敵方（NPC／うしお
   連線）生牌同時顯示相同張數的卡背高亮，不洩漏牌名，飛向敵方
   牌庫方向；只有我方生成的牌顯示正面。演出不攔截結算邏輯本身，
   規則、費用與存檔不變（pendingReveal 在展示結束即移除，
   不進存檔快照）。回首頁／開新局時 sleep 擲 ABORT_ERR，
   finally 清掉展示層。 */
async function revealGeneratedCards(sk,insts){
  if(!insts||!insts.length) return;
  /* 非對戰畫面（規則／選牌彈窗開啟中等）不中央展示，牌直接進手牌 */
  if(!battleScreenVisible()){
    insts.forEach(function(inst){ delete inst.pendingReveal; });
    return;
  }
  insts.forEach(function(inst){ inst.pendingReveal=true; });
  render();
  var old=document.getElementById("genReveal");
  if(old) old.remove();
  var wrap=document.createElement("div");
  wrap.id="genReveal";
  wrap.setAttribute("aria-hidden","true");
  wrap.style.setProperty("--gen-n",String(insts.length));
  var back=(window.__XM_IMGS__||{}).cardBack;
  var items=insts.map(function(inst){
    var face;
    if(sk==="player"){
      var def=CARD_BY_ID[inst.cardId];
      var extra=(inst.shadow?'<span class="shadowTag">影畫 · 回合結束消失</span>':"")
        +(inst.token?'<span class="tokenTag">衍生牌 · 打出 +3 銀兩</span>':"");
      face='<div class="card genCard realm'+def.realm+rarityClass(def)
        +(inst.shadow?" shadowCard":"")+(inst.token?" tokenCard":"")+'">'
        +cardFaceHTML(def,extra)+'</div>';
    }else{
      face='<div class="card genCard genCardBack">'
        +(back?'<img src="'+back+'" alt="" draggable="false">':"")+'</div>';
    }
    return '<div class="genItem">'+face+'</div>';
  }).join("");
  var caption=sk==="player"
    ? "生成"+insts.map(function(inst){
        return "「"+CARD_BY_ID[inst.cardId].name+"」"; }).join("")
    : oppName()+"生成"+(insts.length>1?insts.length+" 張牌":"一張牌");
  wrap.innerHTML='<div class="genStage"><div class="genRow">'+items+'</div>'
    +'<div class="genCaption">'+caption+'</div></div>';
  document.body.appendChild(wrap);
  sfxDraw();
  try{
    await sleep(1000);
    /* 停留約 1 秒後整批一起縮小飛向手牌區（我方飛向手牌、敵方
       飛向其牌庫），每張帶 60ms 極短錯落，視覺上是同一批 */
    var targetEl=sk==="player"
      ? (document.getElementById("hand")||document.getElementById("handWrap"))
      : (document.querySelector(".pile-npc")||document.getElementById("npcInfo"));
    if(targetEl){
      var tr=targetEl.getBoundingClientRect();
      var tx=sk==="player" ? tr.left+tr.width*0.72 : tr.left+tr.width/2;
      var ty=tr.top+tr.height/2;
      wrap.classList.add("genFly");
      var itemEls=wrap.querySelectorAll(".genItem");
      itemEls.forEach(function(el,i){
        var r=el.getBoundingClientRect();
        var dx=tx-(r.left+r.width/2), dy=ty-(r.top+r.height/2);
        el.style.transitionDelay=(i*60)+"ms";
        el.style.transform="translate("+dx+"px,"+dy+"px) scale(.2) rotate("
          +(sk==="player"?6:-6)+"deg)";
        el.style.opacity="0";
      });
      var cap=wrap.querySelector(".genCaption");
      if(cap) cap.style.opacity="0";
    }
    await sleep(460+Math.max(0,insts.length-1)*60);
  }finally{
    wrap.remove();
    insts.forEach(function(inst){ delete inst.pendingReveal; });
  }
  render();
}

/* ================= 傷害 / 治療 / 資源 ================= */
function gainLayers(sk, n){
  var b=ch(sk,"baiqin"); if(!b) return;
  var old=b.layers;
  if(b.realm<1) return; /* 零境被動不觸發 */
  b.layers=Math.min(13,b.layers+n);
  if(b.layers>old){
    log(sideName(sk)+"的<b>白琴</b>天地合一 "+b.layers+" 層。", sk==="player"?"pl":"np");
    floatText(sk,"baiqin","天地合一 "+b.layers+" 層","buff");
    [[3,1,1],[6,1,1],[9,2,2],[13,3,3]].forEach(function(m){
      if(old<m[0] && b.layers>=m[0]){
        b.permPow+=m[1]; b.permHp+=m[2]; if(alive(b)) b.hp+=m[2];
        log("里程碑 "+m[0]+" 層：白琴永久 +"+m[1]+"/+"+m[2]+(m[0]===6?"，獲得堅守（可手動堅守進場）":"")+(m[0]===13?"，移入戰場時先攻":"")+"。","big");
      }
    });
    /* 6 層獲得堅守（2026-12-30 使用者定案：堅守全改手動）：堅守
       不是開局有的，累積 6 層才獲得。所有疊層來源（升境／覺醒／
       太白／踏雪擊殺／十二樓進場／落雪劍意回合結束／覺醒後打掌門／
       十三劍逐劍）都走 gainLayers，跨過 6 層當下只發堅守可用
       （hold 旗標），不自動進場——要站場自己拖曳堅守（不耗靈火、
       不算出擊、不佔出擊次數）；未滿 6 層不能堅守。之後每回合
       開始由 startTurn 刷新一次可用，復活後仍保有資格（見
       baiqinReviveHold）。玩家／NPC／連線同規則。 */
    if(old<6 && b.layers>=6) b.hold=true;
  }
}
function gainDrum(sk,n){
  var m=ch(sk,"mohan"); if(!m) return; m.drum+=n;
  floatText(sk,"mohan","鼓舞 +"+n+"（"+m.drum+"）","buff");
}
function gainSilver(sk,n){
  var j=ch(sk,"jiuniang"); if(!j) return; j.silver+=n;
  floatText(sk,"jiuniang","銀兩 +"+n+"（"+j.silver+"）","buff");
}
/* 奸商本色被動：雙方每打出一張牌，形態中的九娘 +1 銀兩（自己打的也算，
   影畫複本也算）。在出牌結算前觸發——打出奸商本色本身時形態尚未生效，
   不算；之後每張都算（第二張複本打出時形態已生效，照算）。
   形態被取代或九娘重傷（form 清除）後失效；雙方同形態各自 +1。
   提示只用浮字，不寫日誌避免洗版。 */
function merchantPassiveOnCardPlayed(){
  ["player","npc"].forEach(function(k){
    var j=ch(k,"jiuniang");
    if(j && alive(j) && j.form==="cunning-merchant") gainSilver(k,1);
  });
}
/* 黑市之主被動：形態在場時，每花 3 銀兩隨機彈射 3 點法術傷害
   （隨機敵方弟子或敵掌門，3 點一次結算；不打保鑣）。
   花費累計、餘數保留（blackSpentAcc）；形態不在場時的花費不累計，
   形態被取代／重傷後被動失效且累計歸零（applyForm／killChar）。 */
function blackMarketBounce(sk){
  var ek=other(sk), j=ch(sk,"jiuniang");
  var pool=S(ek).chars.filter(alive).map(function(c){return {c:c};});
  pool.push({c:null}); /* 敵掌門 */
  var t=pool[rand(pool.length)];
  log("<b>黑市之主</b>：花費累計滿 3 銀兩，隨機彈射 3 點法術傷害！","big");
  sfxAttack(true);
  if(t.c) damageChar(ek,t.c,3,{spell:true,sourceChar:j,sourceSide:sk});
  else damageMaster(ek,3,{spell:true,sourceChar:j,sourceSide:sk});
  render();
}
function spendSilver(sk,n){
  var j=ch(sk,"jiuniang"); if(!j) return; var actual=Math.min(n,j.silver);
  j.silver-=actual;
  if(actual>0) sfxCoinSpend(); /* 錢幣聲：只在消耗銀兩時播，獲得不播 */
  log(sideName(sk)+"的九娘消耗 "+actual+" 銀兩（剩 "+j.silver+"）。", sk==="player"?"pl":"np");
  if(j.awakened){
    S(sk).silverSpentAcc+=actual;
    while(S(sk).silverSpentAcc>=2){ S(sk).silverSpentAcc-=2; log("萬寶閣主：消耗銀兩，抽 1 張。","sys"); drawCard(sk); }
  }
  if(alive(j) && j.form==="black-market"){
    S(sk).blackSpentAcc+=actual;
    while(S(sk).blackSpentAcc>=3 && alive(j) && j.form==="black-market" && !G.over){
      S(sk).blackSpentAcc-=3;
      blackMarketBounce(sk);
      if(checkOver()) break;
    }
  }
}
function killChar(sk,C){
  C.hp=0; C.down=3; C.reviveReady=false; C.form=null; C.armor=0;
  C.deflect=0; C.immunePhys=0; C.immuneSpell=0;
  /* 心理戰 -2/-2／+2/+2 非永久：重傷即清除，復活恢復原值 */
  C.mindDebuff=0; C.mindBuff=0;
  /* 九娘重傷：黑市之主形態與 +3/+3 一併失效，彈射累計歸零 */
  if(C.id==="jiuniang") S(sk).blackSpentAcc=0;
  C.frozen=false; C.sealed=false; C.sealedSkipExpiry=false; C.flash=false; C.hold=false;
  if(S(sk).battle===C.id) S(sk).battle=null;
  sfxDown();
  playVoice(C.id,"defeat");
  log("<b>"+CHAR_BY_ID[C.id].name+"</b>（"+sideName(sk)+"）重傷調息 3 回合。","big");
}
/* ================= 保鑣（雇傭兵衍生物） =================
   第一版裁決：2/2 佔據我方戰鬥區（與弟子互斥，battle 為弟子 id、
   guard 為保鑣，兩者不會同時存在）；會擋攻擊並以 2 力量反擊，
   造成傷害時九娘 +2 銀兩（九娘重傷／零境也照常累積）；
   被擊敗直接消失、不進重傷調息；我方弟子出擊／堅守／戰鬥牌進場
   取代它時消失；回合開始不自動回準備區，留在戰場直到被取代或擊敗。
   指定弟子的法術／追擊不能指定保鑣；全場與隨機投射會命中保鑣。 */
var GUARD_POW = 2, GUARD_HP = 2;
function summonGuard(sk){
  var s=S(sk);
  if(s.battle){
    var displaced=ch(sk,s.battle);
    /* 召喚物擠人是封印唯一提前解套：被封印弟子被擠回準備區、封印解除 */
    if(displaced && displaced.sealed){
      displaced.sealed=false; displaced.sealedSkipExpiry=false;
      log("<b>保鑣</b>擠進戰場，"+sideName(sk)+"的<b>"+CHAR_BY_ID[displaced.id].name
        +"</b>被擠回準備區，封印解除！","big");
    } else {
      log(sideName(sk)+"的<b>"+CHAR_BY_ID[s.battle].name+"</b>退回準備區，保鑣接替戰場。", sk==="player"?"pl":"np");
    }
    s.battle=null;
  }
  if(s.guard) log(sideName(sk)+"的舊保鑣退場，新保鑣接替戰場。","sys");
  s.guard={hp:GUARD_HP};
  log(sideName(sk)+"的九娘雇傭<b>保鑣</b>進駐戰場（"+GUARD_POW+"/"+GUARD_HP+"），門戶有人守了。","big");
}
function damageGuard(sk,amt,o){
  o=o||{};
  var s=S(sk);
  if(!s.guard||amt<=0) return {dealt:0,killed:false,hpLost:0};
  var a=amt;
  s.guard.hp-=a;
  if(o.spell) sfxAttack(true);
  floatText(sk,"guard","-"+a,o.spell?"spell":"phys");
  log(sideName(sk)+"的<b>保鑣</b>受到 "+a+" 點傷害，剩 "+Math.max(0,s.guard.hp)+" 血。", sk==="player"?"np":"pl");
  var killed=false;
  if(s.guard.hp<=0){
    s.guard=null; killed=true; sfxDown();
    log(sideName(sk)+"的<b>保鑣</b>被擊敗，直接消失（不進重傷調息）。","big");
  }
  return {dealt:a,killed:killed,hpLost:a};
}
/* ================= 結界（蒼翠結界，2026-12-30 改版） =================
   結界卡打出後在場上生成獨立物件 side.barriers=[{id,durability}]，
   不是形態（不改變青蘿身材、不佔形態槽）、不是召喚物（不佔
   戰場位置、不擠出弟子、不可被攻擊、不可被指定）。耐久 6。
   結界通用規則（2026-12-30 定案兩條）：
   ①除非卡面特別註明何時扣耐久，否則耐久固定在被動效果觸發
     時 -1（endTurnEffects 回復結算後扣；即使戰場沒有目標，
     被動也會在觸發時點觸發，耐久照樣 -1）。
   ②除非卡面效果帶「唯一」標籤，否則結界不覆蓋——同名結界
     也可多個並存，各自耐久、各自觸發被動（《蒼翠結界》無
     唯一，再打一張是新增一個，不是刷新）；帶唯一者同方同時
     只能有一個，再打改為刷新耐久並再次結算生成效果。
   我方掌門實際受傷（穿透護盾的傷害）時，依序扣結界耐久：
   先扣最新生成的那個，歸零消失後溢出再扣次新，依序往舊
   扣（總點數與實際受傷相同），掌門傷害照常承受、不減免
   （護盾抵擋的部分不扣）。
   耐久歸零該結界消失。效果與原形態一模一樣：生成時指定一位
   我方弟子 +2 護甲；結界在場期間，我方回合結束每個結界各讓
   戰場我方弟子回復 2（青蘿重傷也不影響，結界是獨立物件）。
   舊連線存檔單一 barrier 欄位在 barriersOf／resumeOnlineMatch
   遷移成 barriers 陣列；舊存檔青蘿形態 verdant 轉成結界。 */
var BARRIER_MAX_DURABILITY = 6;
function barriersOf(sk){
  var s=S(sk);
  if(!Array.isArray(s.barriers)){
    s.barriers=(s.barrier && typeof s.barrier.durability==="number")
      ? [{id:s.barrier.id||"verdant", durability:s.barrier.durability}] : [];
    s.barrier=null;
  }
  return s.barriers.filter(function(b){ return b && b.durability>0; });
}
function barrierOf(sk){ return barriersOf(sk)[0]||null; }
function barrierTileId(sk,b){
  var i=barriersOf(sk).indexOf(b);
  return "barrier"+(i>0?"-"+(i+1):"");
}
function reduceBarrier(sk,b,amt,reason){
  if(!b||amt<=0) return;
  var list=S(sk).barriers||[];
  var before=list.length;
  floatText(sk,barrierTileId(sk,b),"耐久 -"+amt,"spell");
  b.durability-=amt;
  if(b.durability<=0){
    var i=list.indexOf(b);
    if(i>=0) list.splice(i,1);
    log(sideName(sk)+"的<b>"+(b.id==="hu-jian-zhen"?"護劍陣":"蒼翠結界")+"</b>"+reason+"，耐久歸零，結界消失"
      +(before>1?"（場上剩 "+list.length+" 個）":"")+"。","big");
  } else {
    log(sideName(sk)+"的<b>"+(b.id==="hu-jian-zhen"?"護劍陣":"蒼翠結界")+"</b>"+reason+"，耐久 -"+amt+"（剩 "+b.durability+"）"
      +(before>1?"（場上共 "+before+" 個）":"")+"。","sys");
  }
}
function damageChar(sk,C,amt,o){
  o=o||{};
  if(!alive(C)||amt<=0) return {dealt:0,killed:false,hpLost:0};
  var a=amt;
  /* 偏斜：受到的所有傷害 −1／層，先於護甲。 */
  if(C.deflect){
    var cut=Math.min(a,C.deflect);
    a-=cut;
    if(cut>0) log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>偏斜，傷害 −"+cut+"。","sys");
  }
  /* 破鋒／斬天：物理免疫；破法：法術免疫。免傷時實際扣血為 0。 */
  if(a>0 && !o.spell && C.immunePhys) a=0;
  if(a>0 && o.spell && C.immuneSpell) a=0;
  if(a<=0){
    floatText(sk,C.id,"免疫",o.spell?"spell":"phys");
    log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>免疫這次傷害。","sys");
    return {dealt:0,killed:false,hpLost:0};
  }
  var absorbed=Math.min(C.armor,a); C.armor-=absorbed;
  var hpLost=a-absorbed;
  C.hp-=hpLost;
  if(o.spell) sfxAttack(true);
  floatText(sk,C.id,"-"+a,o.spell?"spell":"phys");
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>受到 "+a+" 點傷害"+(absorbed?"（護甲抵擋 "+absorbed+"）":"")+"，剩 "+Math.max(0,C.hp)+" 血。", sk==="player"?"np":"pl");
  var killed=false;
  if(C.hp<=0){ killChar(sk,C); killed=true; }
  else if(hpLost>0) playVoice(C.id,"hit");
  /* 墨寒覺醒：造成傷害 +1 鼓舞。免傷或未實際造成傷害不給。 */
  if(hpLost>0 && o.sourceChar && o.sourceChar.id==="mohan" && o.sourceSide && !o.noDrum){
    var m=ch(o.sourceSide,"mohan");
    if(m && m.awakened && m.realm>=1){ log("殘墨萬緒抄：墨寒造成傷害，+1 鼓舞。","sys"); gainDrum(o.sourceSide,1); }
  }
  return {dealt:a,killed:killed,hpLost:hpLost};
}
function damageMaster(sk,amt,o){
  o=o||{};
  if(amt<=0||G.over) return 0;
  var s=S(sk), absorbed=Math.min(s.masterShield,amt);
  s.masterShield-=absorbed; s.masterHp-=(amt-absorbed);
  sfxMasterDamage(sk==="player");
  floatText(sk,null,"-"+amt,o.spell?"spell":"phys");
  log(sideName(sk)+"的<b>掌門</b>受到 "+amt+" 點傷害"+(absorbed?"（護盾抵擋 "+absorbed+"）":"")+"，剩 "+Math.max(0,s.masterHp)+" 血。","big");
  /* 結界同步扣耐久（2026-12-30 定案）：掌門穿透護盾實際受傷
     多少，結界耐久就依序扣多少——先扣最新生成的那個，扣完
     歸零消失後溢出再扣次新的，依序往舊扣（傷害照常承受、
     不減免；護盾全擋下時不扣） */
  var barrierDmg=amt-absorbed;
  if(barrierDmg>0){
    var ordered=barriersOf(sk).slice().reverse();
    for(var bi=0;bi<ordered.length && barrierDmg>0;bi++){
      var take=Math.min(barrierDmg,ordered[bi].durability);
      reduceBarrier(sk,ordered[bi],take,"因掌門受傷同步受損");
      barrierDmg-=take;
    }
  }
  if(o.sourceChar && o.sourceChar.id==="baiqin" && o.sourceSide && o.sourceSide!==sk){
    var b=ch(o.sourceSide,"baiqin");
    /* 覺醒後打掌門疊層：一般每回合一次（layerMasterUsed）；
       《落雪十三劍》逐劍打中掌門每劍 +1 層（o.layerEachHit），
       不受每回合一次限制、也不消耗該次名額（2026-12-29 改版）。
       護盾全吸收仍算打中，與一般打掌門疊層同一口徑。 */
    if(b && b.awakened && b.realm>=1){
      if(o.layerEachHit) gainLayers(o.sourceSide,1);
      else if(!b.layerMasterUsed){ b.layerMasterUsed=true; gainLayers(o.sourceSide,1); }
    }
  }
  return amt;
}
function healChar(sk,C,amt){
  if(!alive(C)||amt<=0) return;
  var before=C.hp; C.hp=Math.min(maxHp(C),C.hp+amt);
  var healed=C.hp-before, overflow=amt-healed;
  if(healed>0){ sfxHeal(); if(window.__XM_FX__) window.__XM_FX__.heal(sk,C.id,healed,"heal"); else floatText(sk,C.id,"+"+healed,"heal");
    log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>回復 "+healed+" 點生命（"+C.hp+"/"+maxHp(C)+"）。", sk==="player"?"pl":"np"); }
  /* 山色入懷覺醒：我方弟子溢出治療轉為等量護甲（所有治療適用，
     滿血時全數轉護甲、只缺 1 血時剩餘部分轉護甲） */
  if(overflow>0){
    var q=ch(sk,"qingluo");
    if(q && q.awakened && q.realm>=1 && alive(q)){ C.armor+=overflow;
      if(window.__XM_FX__) window.__XM_FX__.heal(sk,C.id,overflow,"armor");
      log("山色入懷：溢出治療轉為 "+overflow+" 點護甲。","sys"); }
  }
}
function healMaster(sk,amt){
  var s=S(sk), before=s.masterHp;
  s.masterHp=Math.min(30,s.masterHp+amt);
  if(s.masterHp>before){ sfxHeal(); if(window.__XM_FX__) window.__XM_FX__.heal(sk,null,s.masterHp-before,"heal"); else floatText(sk,null,"+"+(s.masterHp-before),"heal");
    log(sideName(sk)+"的掌門回復 "+(s.masterHp-before)+" 點生命（"+s.masterHp+"/30）。", sk==="player"?"pl":"np"); }
}
function checkOver(){
  if(G.over) return true;
  var p=S("player").masterHp<=0, n=S("npc").masterHp<=0;
  if(!p && !n) return false;
  G.over=true; G.phase="over"; G.busy=false;
  hidePhaseBanner();
  var title = p&&n ? "平局" : (n ? "勝" : "敗");
  document.getElementById("overTitle").textContent=title;
  document.getElementById("overStats").innerHTML =
    (p&&n?"雙方掌門同時倒下。":(n?oppName()+"掌門倒下，玄墨門勝。":"你的掌門倒下……"))+
    "<br>共進行 "+G.round+" 回合 · 你的掌門 "+Math.max(0,S("player").masterHp)+" 血 · "+oppName()+"掌門 "+Math.max(0,S("npc").masterHp)+" 血";
  log("對局結束："+title+"。","big");
  hideChoice();
  var seq=gameSeq;
  setTimeout(function(){ if(seq===gameSeq) sfxEnd(title==="勝"?"win":(title==="敗"?"lose":"draw")); },320);
  render();
  setTimeout(function(){ if(seq!==gameSeq) return;
    document.getElementById("overOverlay").classList.add("show");
    /* 結算畫面出現即卸載對戰覆蓋層（結界已由 render 守衛清掉，
       這裡再清浮字／生牌展示／階段橫幅／特效層等殘留；
       うしお對話泡泡保留在結算畫面，離開結算時才清） */
    clearBattleTransients();
  },650);
  /* 連線：玩家回合內分出勝負也存 finished（うしお步內由該步保存處理） */
  if(onlineMode&&!onlineExecuting&&!onlineFinishedSaved){
    onlineFinishedSaved=true;
    hideUshioWait(); stopOnlinePolling();
    saveOnlineSnapshot("finished",null,null).then(refreshOnlineEntry);
  }
  return true;
}

/* ================= 戰鬥 ================= */
function moveToBattle(sk,C){
  var s=S(sk);
  /* 封印鎖格：戰場弟子被封印時，其他弟子出擊／堅守／戰鬥牌進場
     都不能把他換下（playableCheck／AI／按鈕已先擋，這裡是最後防線；
     被封印弟子自己進場＝已在戰場，不受影響）。召喚物擠人走
     summonGuard，是唯一提前解套，不經此路。 */
  var sealed=sealedBattleChar(sk);
  if(sealed && sealed.id!==C.id){
    log(sideName(sk)+"的<b>"+CHAR_BY_ID[sealed.id].name+"</b>被封印在戰場，無法被換下。","sys");
    return false;
  }
  if(s.guard){
    s.guard=null;
    log(sideName(sk)+"的<b>保鑣</b>退場消失，<b>"+CHAR_BY_ID[C.id].name+"</b>接替戰場。", sk==="player"?"pl":"np");
  }
  if(s.battle && s.battle!==C.id){
    log(sideName(sk)+"的<b>"+CHAR_BY_ID[s.battle].name+"</b>退回準備區。", sk==="player"?"pl":"np");
  }
  var entering = s.battle!==C.id;
  s.battle=C.id;
  if(entering && C.id==="baiqin" && C.realm>=1 && C.form==="twelve-towers" && !C.formUsed){
    C.formUsed=true; log("十二樓五城：白琴移入戰場，+1 層。","sys"); gainLayers(sk,1);
  }
  if(entering) triggerHuJianZhen(sk,C);
  return true;
}
/* 藤縛結算：指定敵我任一弟子（entry={sk:所屬方,c:弟子}）。準備區
   弟子拖進所屬方戰場並封印，不走 moveToBattle——拖入不觸發戰鬥、
   也不觸發移入戰場效果（如十二樓五城 +1 層）；所屬方戰場已有弟子
   時兩者交換位置（原戰場弟子退回準備區），戰場是保鑣時保鑣退場
   消失（照弟子進場取代保鑣的既有規則）。已在戰場的弟子原地封印、
   不移動。封印持續到下個該方回合結束（endTurnEffects 到期解除）。 */
function applyVineBind(sk,entry){
  var valid=entry&&vineBindTargets(sk).some(function(e){
    return e.sk===entry.sk&&e.c===entry.c; });
  if(!valid){
    log("<b>藤縛</b>：指定目標不可被指定（零境未登場／重傷調息中／已封印），或所屬方戰場已被封印，無效。","sys");
    return;
  }
  var side=entry.sk, T=S(side), target=entry.c;
  var inBattle=T.battle===target.id;
  if(!inBattle){
    if(T.guard){
      T.guard=null;
      log(sideName(side)+"的<b>保鑣</b>被藤蔓擠出戰場，退場消失。", side==="player"?"pl":"np");
    }
    if(T.battle){
      log(sideName(side)+"的<b>"+CHAR_BY_ID[T.battle].name+"</b>被換回準備區。", side==="player"?"pl":"np");
    }
    T.battle=target.id;
  }
  target.sealed=true;
  target.sealedSkipExpiry=(G.turn===side);
  sfxFreeze();
  floatText(side,target.id,"封印","buff");
  log("<b>藤縛</b>："+sideName(side)+"的<b>"+CHAR_BY_ID[target.id].name
    +"</b>"+(inBattle?"在戰場被<b>封印</b>":"被拖進戰場並<b>封印</b>")
    +"，無法移出戰場，持續到下個"
    +(side==="player"?"你的":"對方")+"回合結束。","big");
}
function afterAttackPassive(sk,C){
  if(C.id==="mohan" && C.realm>=1){ log("殘墨：墨寒攻擊後 +1 鼓舞。","sys"); gainDrum(sk,1); }
}
/* o: {bonus,pierce,crit,ranged,chaseTarget,sortie,onDamage(dealt,targetChar,hitMaster),onKill(targetChar)} */
async function doAttack(sk,C,o){
  o=o||{};
  var ek=other(sk), E=S(ek);
  var bonus=o.bonus||0;
  if(o.sortie && C.form==="myriad" && C.drum>0){
    var fxFromM = window.__XM_FX__ ? window.__XM_FX__.captureTile(sk,C.id) : null;
    moveToBattle(sk,C);
    var pts=C.drum; C.drum=0;
    log("<b>萬緒歸一</b>：墨寒消耗 "+pts+" 鼓舞，全場投射！","big");
    render();
    if(window.__XM_FX__) window.__XM_FX__.sortie(sk,C.id,fxFromM,ek,null,false);
    await sleep(420);
    for(var i=0;i<pts;i++){
      if(checkOver()) break;
      var pool=[];
      ["player","npc"].forEach(function(k){
        S(k).chars.forEach(function(c){ if(alive(c) && !(k===sk&&c.id==="mohan")) pool.push({sk:k,c:c}); });
        if(S(k).guard) pool.push({sk:k,c:null,guard:true});
        pool.push({sk:k,c:null});
      });
      var t=pool[rand(pool.length)];
      sfxPhysicalHit(true);
      if(t.guard) damageGuard(t.sk,1,{sourceChar:C,sourceSide:sk});
      else if(t.c) damageChar(t.sk,t.c,1,{sourceChar:C,sourceSide:sk,noDrum:true});
      else damageMaster(t.sk,1,{sourceChar:C,sourceSide:sk});
      render(); await sleep(240);
    }
    afterAttackPassive(sk,C); render();
    return {dealt:pts,killed:false};
  }
  if(o.sortie && C.drum>0){
    bonus+=C.drum;
    log(CHAR_BY_ID[C.id].name+"消耗 "+C.drum+" 鼓舞，本次力量 +"+C.drum+"。", sk==="player"?"pl":"np");
    C.drum=0;
  }
  var fxFrom = window.__XM_FX__ ? window.__XM_FX__.captureTile(sk,C.id) : null;
  if(!o.ranged) moveToBattle(sk,C);
  var targetChar = o.chaseTarget || (E.battle ? ch(ek,E.battle) : null);
  if(targetChar && !alive(targetChar)) targetChar=null;
  if(!o.responseSlash && targetChar && targetChar.id==="shoujian"){
    var pofeng=await tryPofeng(sk,C,targetChar,o);
    if(pofeng) return pofeng;
  }
  /* 戰鬥區無弟子但有保鑣：保鑣擋下攻擊（追擊指定弟子時不擋） */
  var targetGuard = (!targetChar && !o.chaseTarget && E.guard) ? E.guard : null;
  var power=effPow(C)+bonus;
  if(o.crit) power*=2;
  var firstStrike = C.id==="baiqin" && C.layers>=13;
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>"+(o.ranged?"遠程攻擊":"出擊")+"（力量 "+power+(o.crit?"，爆擊":"")+(firstStrike?"，先攻":"")+"）→ "+
      (targetChar?sideName(ek)+"的<b>"+CHAR_BY_ID[targetChar.id].name+"</b>"
        :(targetGuard?sideName(ek)+"的<b>保鑣</b>":sideName(ek)+"的<b>掌門</b>"))+"。",
      sk==="player"?"pl":"np");
  render();
  /* 奧義 cut-in（一劍開天門）：影片＋斬開＋滑開露出戰場，再對
     指定目標畫劍氣，之後才接出擊演出與傷害／貫穿溢出結算。 */
  if(o.cutin) await o.cutin({
    casterSide:sk, casterId:C.id, targetSide:ek,
    targetCharId:targetChar?targetChar.id:(targetGuard?"guard":null)});
  if(window.__XM_FX__) window.__XM_FX__.sortie(sk,C.id,fxFrom,ek,targetChar?targetChar.id:(targetGuard?"guard":null),!!o.ranged);
  await sleep(380);
  sfxPhysicalHit(false);
  var dealt=0, killed=false;
  if(targetChar||targetGuard){
    var counterPow=targetChar?effPow(targetChar):GUARD_POW;
    var prePool=targetChar?(targetChar.hp+targetChar.armor):targetGuard.hp;
    var res=targetChar?damageChar(ek,targetChar,power,{sourceChar:C,sourceSide:sk})
                      :damageGuard(ek,power,{sourceChar:C,sourceSide:sk});
    dealt=res.dealt; killed=res.killed;
    if(o.pierce && res.dealt>prePool){
      log("貫穿：溢出 "+(res.dealt-prePool)+" 點打向掌門。","sys");
      damageMaster(ek,res.dealt-prePool,{sourceChar:C,sourceSide:sk});
    } else if(o.pierce && res.dealt<=0){
      log("貫穿：本次未造成傷害，溢出為 0。","sys");
    }
    render(); await sleep(320);
    if(!o.ranged && !(firstStrike&&killed) && alive(C) && !checkOver()){
      log(sideName(ek)+"的<b>"+(targetChar?CHAR_BY_ID[targetChar.id].name:"保鑣")+"</b>反擊（力量 "+counterPow+"）。", ek==="player"?"pl":"np");
      if(window.__XM_FX__) window.__XM_FX__.slash(ek,targetChar?targetChar.id:"guard",sk,C.id);
      sfxPhysicalHit(false);
      var counterRes=damageChar(sk,C,counterPow,{sourceChar:targetChar,sourceSide:ek});
      if(targetGuard && counterRes.dealt>0){
        log("保鑣造成傷害，九娘 +2 銀兩。","sys");
        gainSilver(ek,2);
      }
      render(); await sleep(320);
    }
  } else {
    dealt=damageMaster(ek,power,{sourceChar:C,sourceSide:sk});
    render(); await sleep(320);
  }
  if(dealt>0 && o.onDamage) o.onDamage(dealt,targetChar,!targetChar&&!targetGuard);
  if(o.execute && dealt>0){
    if(targetChar && alive(targetChar)){
      log("必殺：斬地造成傷害，"+CHAR_BY_ID[targetChar.id].name+"重傷。","big");
      killChar(ek,targetChar); killed=true;
    } else if(targetGuard && S(ek).guard){
      log("必殺：斬地造成傷害，保鑣被擊敗。","big");
      S(ek).guard=null; killed=true;
    }
  }
  if(killed && o.onKill) o.onKill(targetChar);
  afterAttackPassive(sk,C);
  render();
  return {dealt:dealt,killed:killed,targetChar:targetChar};
}
async function sortie(sk,C){
  playVoice(C.id,"attack");
  var s=S(sk);
  if(C.flash){ C.flash=false; log(CHAR_BY_ID[C.id].name+"一閃：本次出擊免費。","sys"); }
  else spendSpirit(sk,1);
  /* 全隊每回合只能出擊一次：一閃免費出擊也算這一次 */
  s.sortieUsed=true;
  C.sortied=true;
  render();
  await doAttack(sk,C,{sortie:true});
}
function holdDeploy(sk,C){
  /* 堅守不算出擊、不消耗本回合出擊次數 */
  C.hold=false;
  moveToBattle(sk,C);
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>堅守部署進戰場（不攻擊）。", sk==="player"?"pl":"np");
  render();
}
/* 白琴復活保有堅守資格（2026-12-30 使用者定案：堅守全改手動）：
   堅守不是開局有的，累積 6 層獲得；重傷復活當下（自然調息／
   青囊／萬木逢春，所有復活路徑共用此入口）若層數 ≥6，只發堅守
   可用（hold 旗標），不自動進場——回準備區，要站場自己拖曳
   堅守（不耗靈火、不算出擊、不攻擊）。層數 <6 復活不給堅守。
   玩家／NPC／連線同規則（連線走同一引擎結算）。 */
function baiqinReviveHold(sk,C){
  if(!C || C.id!=="baiqin" || C.realm<1 || C.layers<6 || !alive(C)) return;
  C.hold=true;
  log("天地合一 "+C.layers+" 層："+sideName(sk)+"的<b>白琴</b>復活後保有堅守，可手動堅守進場。","sys");
}
function applyForm(sk,C,formId){
  /* 黑市之主彈射累計只在形態存續期間保留：被其他形態取代時歸零；
     從非黑市形態（重新）進入黑市之主也從 0 起算（離開時已歸零，
     此處防呆）；已在黑市之主再打第二張不離開形態，累計延續。 */
  if(C.id==="jiuniang" && C.form!==formId && (C.form==="black-market" || formId==="black-market"))
    S(sk).blackSpentAcc=0;
  C.form=formId; C.hp=maxHp(C);
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>展開形態「<b>"+FORMS[formId].name+"</b>」（"+effPow(C)+"/"+maxHp(C)+"，生命回滿）。",
      sk==="player"?"pl":"np");
  floatText(sk,C.id,FORMS[formId].name,"buff");
}

/* ================= 出牌 ================= */
/* 全部 32 種卡統一耗 1 靈火（含落雪十三劍、殘墨盡染）；
   坐地起價的衍生牌無消耗（free） */
function cardCost(def){ return def.free ? 0 : 1; }
/* 瞬發：每回合第一張瞬發牌免費，第二張起照常消耗；
   無消耗衍生牌永遠 0，也不佔用瞬發免費名額 */
function isSlashCard(def){
  return def && (def.id==="zhan-di"||def.id==="zhan-tian"||def.id==="zhan-ren");
}
function slashInstantReady(sk,def){
  var sj=ch(sk,"shoujian");
  return !!(isSlashCard(def) && sj && sj.awakened && sj.realm>=1 && !S(sk).slashInstantUsed);
}
function effectiveCost(sk,def){
  if(def.free) return 0;
  if(slashInstantReady(sk,def)) return 0;
  return (def.instant && !S(sk).instantUsed) ? 0 : cardCost(def);
}
function playableCheck(sk,inst){
  var def=CARD_BY_ID[inst.cardId], s=S(sk), C=ch(sk,def.char);
  if(G.over) return {ok:false,reason:"對局已結束"};
  if(!alive(C)) return {ok:false,reason:CHAR_BY_ID[def.char].name+"重傷調息中"};
  if(C.realm<1) return {ok:false,reason:CHAR_BY_ID[def.char].name+"零境尚未上場，不能使用其卡牌"};
  if(!def.token && C.realm<def.realm) return {ok:false,reason:"需"+CHAR_BY_ID[def.char].name+"達"+REALM_TXT[def.realm]};
  if(C.frozen) return {ok:false,reason:CHAR_BY_ID[def.char].name+"被冰凍，無法使用卡牌"};
  if(s.spirit<effectiveCost(sk,def)) return {ok:false,reason:"靈火不足（需 "+effectiveCost(sk,def)+"）"};
  if(def.id==="pluck" && totalDrum(sk)===0) return {ok:false,reason:"我方鼓舞為 0"};
  /* 指定敵方弟子（點殺／追擊）：敵方全員零境或重傷時無可指定目標，不可打出 */
  if(def.target==="enemyChar" && !S(other(sk)).chars.some(targetable))
    return {ok:false,reason:"敵方沒有可指定的弟子（零境不可被指定）"};
  /* 青囊（2026-12-29 改版）：無重傷調息中的我方弟子不可打出，原因顯示於手牌預覽 */
  if(def.id==="herb-bag" && reviveTargets(sk).length===0)
    return {ok:false,reason:"沒有重傷調息中可指定復活的我方弟子（零境不可被指定）"};
  /* 藤縛：敵我任一弟子皆可指定（準備區拖入所屬方戰場、戰場原地
     封印）；完全沒有可指定弟子（全員零境／重傷／已封印）才不可打出 */
  if(def.id==="vine-bind"&&vineBindTargets(sk).length===0)
    return {ok:false,reason:"沒有可指定的弟子（零境未登場、重傷調息中不可被指定）"};
  /* 封印鎖格：我方戰場弟子被封印時，其他弟子的戰鬥牌進場（含追擊）
     與十二樓五城立即進場都不能把他換下；被封印弟子自己的牌照常
     （已在戰場），一劍開天門遠程不進場也照常，雇傭兵召喚保鑣擠人
     是唯一提前解套、照常可打。 */
  var sealedOwn=sealedBattleChar(sk);
  if(sealedOwn && sealedOwn.id!==C.id){
    if(def.type==="戰鬥" && !(def.id==="heaven-gate" && C.layers>=6))
      return {ok:false,reason:"戰場被封印，"+CHAR_BY_ID[def.char].name+"無法進場換下"
        +CHAR_BY_ID[sealedOwn.id].name};
    if(def.id==="twelve-towers")
      return {ok:false,reason:"戰場被封印，白琴無法進場換下"
        +CHAR_BY_ID[sealedOwn.id].name};
  }
  /* 心理戰（三境）：依序兩段各花 5 銀、共 10 銀，銀不足 10 不可打出；
     兩段都要指定已登場弟子（零境不可被指定），敵方無可指定者也擋下
     （我方至少九娘本人三境在場，恆有可指定者） */
  if(def.id==="mind-war"){
    if(ch(sk,"jiuniang").silver<10)
      return {ok:false,reason:"銀兩不足（需 10，目前 "+ch(sk,"jiuniang").silver+"）"};
    if(!S(other(sk)).chars.some(targetable))
      return {ok:false,reason:"敵方沒有可指定的弟子（零境不可被指定）"};
    if(!s.chars.some(targetable))
      return {ok:false,reason:"我方沒有可指定的弟子（零境不可被指定）"};
  }
  if(def.id==="haggle" && ch(sk,"jiuniang").silver<2)
    return {ok:false,reason:"銀兩不足（需 2，目前 "+ch(sk,"jiuniang").silver+"）"};
  if(def.id==="shadow-step"){
    /* 強化（2026-12-29）：墨寒先 +1 鼓舞再轉移，墨寒 0 鼓舞也能
       當交出者（轉出剛獲得的 1 點）；只需另一名可指定弟子接收 */
    var dst=s.chars.filter(targetable);
    if(dst.length<2) return {ok:false,reason:"需要另一名弟子接收鼓舞"};
  }
  return {ok:true};
}
/* ================= 占卜（標籤能力） / 乾坤袋 =================
   占卜（N）＝查看指定牌庫最上面 N 張，可選任意張洗回牌庫，
   未選的留在牌庫頂、並可調整先後順序（最左邊是牌庫頂＝下一張
   抽到，往右依序往下）。通用機制 resolveScry(sk,targetSk,n,label)
   供未來卡牌重用：sk 為占卜發動方、targetSk 為被看的牌庫所屬方，
   卡面寫「占卜（N）」標籤即可。
   牌庫頂＝陣列尾端（drawCard 用 pop）；不足 N 張看全部，牌庫空而棄牌
   有牌時先把棄牌洗回（與抽牌同規則）；選中的隨機插入牌庫其餘部分，
   未選的依 orderIdx（peek 索引、牌庫頂在前）放回牌庫頂。
   玩家走全屏調暗彈窗：揭示的牌一排展示，點選下放＝洗回、再點取消下放，
   未下放的牌左右拖曳調整順序（拖曳時其他牌即時讓位預覽落點；
   被標記洗回的牌下放不參與排序），確認結算。NPC 不調順序（維持
   原順序）；うしお連線可附 orderedUids 調整未洗回牌的順序。
   NPC 策略：看敵方牌庫洗回三境（含 SSR），看自己牌庫
   洗回低境（一境，且頂上有更高境時才洗，避免白洗）。
   NPC 占卜日誌不寫牌名，不洩漏雙方牌庫內容給玩家。 */
function aiScrySelect(isOwn,peek){
  var defs=peek.map(function(inst){ return CARD_BY_ID[inst.cardId]; });
  var out=[];
  if(isOwn){
    var hasHigher=defs.some(function(d){ return d.realm>=2; });
    if(hasHigher) defs.forEach(function(d,i){ if(d.realm<=1) out.push(i); });
  } else {
    defs.forEach(function(d,i){ if(d.realm>=3) out.push(i); });
  }
  return out;
}
/* orderIdx：未洗回牌的 peek 索引、牌庫頂在前（拖曳調整後的順序）；
   省略或不完整時，未列到的未選牌依原順序補在後面（防呆，
   NPC／舊版うしお行動不帶順序也照常結算）。 */
function applyScry(targetSk,peek,selectedIdx,orderIdx){
  var ts=S(targetSk);
  var below=ts.deck.slice(0,ts.deck.length-peek.length);
  var selected=[], unselectedIdx=[];
  peek.forEach(function(inst,i){
    if(selectedIdx.indexOf(i)>=0) selected.push(inst); else unselectedIdx.push(i);
  });
  var ordered=[];
  (orderIdx||[]).forEach(function(i){
    if(unselectedIdx.indexOf(i)>=0 && ordered.indexOf(i)<0) ordered.push(i);
  });
  unselectedIdx.forEach(function(i){
    if(ordered.indexOf(i)<0) ordered.push(i);
  });
  shuffle(selected).forEach(function(inst){
    below.splice(rand(below.length+1),0,inst);
  });
  ts.deck=below.concat(ordered.map(function(i){ return peek[i]; }).reverse());
  return selected;
}
/* 未洗回牌的順序是否偏離原順序（日誌措辭用） */
function scryReordered(peek,selectedIdx,orderIdx){
  if(!orderIdx) return false;
  var orig=[];
  peek.forEach(function(inst,i){ if(selectedIdx.indexOf(i)<0) orig.push(i); });
  return orig.length!==orderIdx.length
    || orig.some(function(v,i){ return v!==orderIdx[i]; });
}
async function resolveScry(sk,targetSk,n,label){
  var ts=S(targetSk);
  if(ts.deck.length===0 && ts.discard.length>0){
    ts.deck=shuffle(ts.discard.splice(0));
    pileMarkShuffle(targetSk);
    log(sideName(targetSk)+"將棄牌洗回牌庫。","sys");
  }
  n=Math.min(n,ts.deck.length);
  if(n===0){ log("<b>"+label+"</b>："+sideName(targetSk)+"的牌庫已空，無牌可占卜。","sys"); return; }
  var peek=ts.deck.slice(ts.deck.length-n).reverse(); /* 牌庫頂在前 */
  var selectedIdx, orderIdx=null;
  if(onlineMode&&sk==="npc"){
    /* 連線：占卜抉擇由うしお本人送 scryChoice，不用 NPC 策略代打 */
    onlinePendingChoice={kind:"scry",label:label,
      targetSide:targetSk==="npc"?"ushio":"player",
      peek:peek.map(function(inst){return {uid:inst.uid,cardId:inst.cardId};}),
      hint:"送 scryChoice，selectedUids 為要洗回牌庫的 uid 陣列（可空陣列＝全留在牌庫頂）；orderedUids 可選，為未洗回牌放回牌庫頂的順序（牌庫頂在前、最先抽到），省略＝原順序"};
    log("<b>"+label+"</b>：うしお查看"+(targetSk===sk?"自己":"你的")+"牌庫頂 "+n+" 張，思考中…","big");
    render();
    showUshioWait("うしお占卜抉擇中…");
    await saveOnlineSnapshot("waiting_ushio",onlineCurrentItemId,onlineRevision);
    onlineCurrentItemId=null;
    var peekUids=peek.map(function(inst){return inst.uid;});
    var scryAction=await awaitUshioPendingChoice(function(a){
      var sel=a.selectedUids||[], ord=a.orderedUids||[];
      for(var i=0;i<sel.length;i++)
        if(peekUids.indexOf(sel[i])<0)
          return "selectedUids 含不在占卜揭示中的 uid "+sel[i];
      for(var j=0;j<ord.length;j++){
        if(peekUids.indexOf(ord[j])<0)
          return "orderedUids 含不在占卜揭示中的 uid "+ord[j];
        if(sel.indexOf(ord[j])>=0)
          return "orderedUids 含已洗回的 uid "+ord[j]+"（洗回的牌不參與排序）";
      }
      return null;
    });
    selectedIdx=(scryAction.selectedUids||[]).map(function(u){
      return peekUids.indexOf(u); });
    if(scryAction.orderedUids) orderIdx=scryAction.orderedUids.map(function(u){
      return peekUids.indexOf(u); });
    onlinePendingChoice=null;
    showUshioWait("うしお思考中…");
  } else if(sk==="player"){
    var choice=await showScryChoice(label,targetSk,peek);
    if(choice===null) throw ABORT_ERR; /* 回首頁／開新局中止 */
    selectedIdx=choice.selected; orderIdx=choice.order;
  } else {
    selectedIdx=aiScrySelect(targetSk===sk,peek);
    render(); await sleep(560);
  }
  var reordered=scryReordered(peek,selectedIdx,orderIdx);
  var selected=applyScry(targetSk,peek,selectedIdx,orderIdx);
  if(sk==="player"){
    var keptNames=(orderIdx||peek.map(function(inst,i){return i;})
      .filter(function(i){ return selectedIdx.indexOf(i)<0; }))
      .map(function(i){ return "「"+CARD_BY_ID[peek[i].cardId].name+"」"; });
    log("<b>"+label+"</b>：查看"+(targetSk===sk?"自己":"敵方")+"牌庫頂 "+n+" 張"
      +(selected.length
        ? "，洗回"+selected.map(function(inst){
            return "「"+CARD_BY_ID[inst.cardId].name+"」"; }).join("、")
          +(keptNames.length
            ? "，其餘"+(reordered?"依調整後順序":"")+"留在牌庫頂（"
              +keptNames.join("→")+"）。"
            : "。")
        : (reordered
            ? "，全留在牌庫頂，順序調整為"+keptNames.join("→")+"（左邊先抽）。"
            : "，全留在牌庫頂原順序。")),"big");
  } else {
    log("<b>"+label+"</b>：對方查看"+(targetSk===sk?"自己":"你的")+"牌庫頂 "+n+" 張，洗回 "
      +selected.length+" 張，其餘"+(reordered?"依調整後順序":"")+"留在牌庫頂。","big");
  }
  render();
}
/* NPC 乾坤袋挑洗回的牌：優先洗回現在打不出的高境牌，其次一境牌；
   衍生牌（打出 +3 銀）最後才洗。 */
function aiPickShuffleBack(sk){
  var s=S(sk);
  var scored=s.hand.map(function(inst){
    var def=CARD_BY_ID[inst.cardId], C=ch(sk,def.char);
    var unplayable=(!def.token && C.realm<def.realm) || !alive(C) || C.realm<1 || C.frozen;
    var score=unplayable ? 100+def.realm : (def.token ? -10 : 10-def.realm);
    return {inst:inst,score:score};
  });
  scored.sort(function(a,b){ return b.score-a.score; });
  return scored.length?scored[0].inst:null;
}
async function resolveDrawShuffle(sk){
  drawCard(sk);
  var s=S(sk);
  if(s.hand.length===0){
    log("<b>乾坤袋</b>：沒有手牌可洗回牌庫。","sys");
    return;
  }
  var pick;
  if(onlineMode&&sk==="npc"){
    /* 連線：乾坤袋洗回哪張由うしお本人送 shuffleBackChoice */
    onlinePendingChoice={kind:"shuffleBack",label:"乾坤袋",
      hint:"送 shuffleBackChoice，uid 為要洗回自己牌庫的手牌 uid"};
    log("<b>乾坤袋</b>：うしお抽 1 張，思考要洗回哪張…","big");
    render();
    showUshioWait("うしお抉擇中…");
    await saveOnlineSnapshot("waiting_ushio",onlineCurrentItemId,onlineRevision);
    onlineCurrentItemId=null;
    var shuffleAction=await awaitUshioPendingChoice(function(a){
      return s.hand.some(function(h){return h.uid===a.uid;})
        ?null:("うしお手牌中沒有 uid "+a.uid+" 的牌");
    });
    pick=s.hand.filter(function(h){return h.uid===shuffleAction.uid;})[0];
    onlinePendingChoice=null;
    showUshioWait("うしお思考中…");
  } else if(sk==="player"){
    var uid=await showShuffleBackChoice();
    if(uid===null) throw ABORT_ERR;
    pick=s.hand.filter(function(h){ return h.uid===uid; })[0];
  } else {
    pick=aiPickShuffleBack(sk);
    render(); await sleep(480);
  }
  if(!pick) return;
  s.hand=s.hand.filter(function(h){ return h.uid!==pick.uid; });
  s.deck.splice(rand(s.deck.length+1),0,pick);
  if(sk==="player")
    log("<b>乾坤袋</b>：將手牌「"+CARD_BY_ID[pick.cardId].name+"」洗回自己牌庫。","big");
  else
    log("<b>乾坤袋</b>：對方將 1 張手牌洗回自己牌庫。","big");
  render();
}
/* 衍生牌打出：進貨的 1 銀兩已在坐地起價買牌時花掉，打出三倍賣出
   +3 銀兩，不再花銀（也不計入花費累計）。 */
function sellToken(sk){
  gainSilver(sk,3);
  var j=ch(sk,"jiuniang");
  log("賣出商品：+3 銀兩（現 "+(j?j.silver:0)+" 銀兩）。","sys");
}
async function playCard(sk,inst,targets,choice){
  targets=targets||{};
  var def=CARD_BY_ID[inst.cardId], s=S(sk), ek=other(sk), C=ch(sk,def.char);
  var slashFree=slashInstantReady(sk,def);
  var cost=effectiveCost(sk,def), instantFree=!!def.instant && !def.free && !s.instantUsed;
  if(slashFree) s.slashInstantUsed=true;
  else if(def.instant && !def.free) s.instantUsed=true;
  spendSpirit(sk,cost);
  s.hand=s.hand.filter(function(h){return h.uid!==inst.uid;});
  if(!inst.shadow && !inst.token) s.discard.push(inst);
  log(sideName(sk)+"打出「<b>"+def.name+"</b>」（"+CHAR_BY_ID[def.char].name+" · "+REALM_TXT[def.realm]+def.type+
      (def.free?" · 衍生牌，無靈火消耗"
        :(def.instant?(instantFree?" · 瞬發，本回合第一張免費":" · 瞬發，本回合已用過，耗 "+cost+" 靈火"):""))+"）。",
      sk==="player"?"pl":"np");
  sfxPlayCard();
  playVoice(def.char,def.id);
  render(); await sleep(360);
  /* 奸商本色被動在結算前觸發（見 merchantPassiveOnCardPlayed） */
  merchantPassiveOnCardPlayed();

  var pofaCtx=null;
  if(def.type==="法術" && !G.responding){
    pofaCtx=await beginPofa(sk,C);
    if(pofaCtx.failed){
      log("<b>"+def.name+"</b>已打出，但施術者被破法擊敗，效果失效。","big");
      await finishPofa(pofaCtx);
      render(); checkOver();
      return;
    }
  }

  switch(def.id){
    case "snow-sword": {
      var wasBattle = S(ek).battle;
      await doAttack(sk,C,{bonus:2,onKill:function(t){
        if(t && t.id===wasBattle){ log("踏雪無痕擊敗戰場弟子，+1 層。","sys"); gainLayers(sk,1); }
      }}); break; }
    case "taibai": gainLayers(sk,1); drawSpecificCombat(sk); break;
    case "twelve-towers": {
      /* 十二樓五城追加（2026-12-29）：打出時立即移入戰場，堅守式進場
         不發起戰鬥、不算出擊；原戰鬥區我方弟子退回準備區、保鑣消失
         （moveToBattle 取代規則）。進場觸發本身 +1 層（每回合一次額度
         照算，moveToBattle 內結算）。已在戰場時打出不重複進場：本回合
         尚未觸發過進場 +1 層則照常給，已觸發過不額外給。 */
      var wasBattleTT = s.battle===C.id;
      applyForm(sk,C,def.id);
      if(!wasBattleTT){
        moveToBattle(sk,C);
        log("<b>十二樓五城</b>：白琴立即移入戰場（不攻擊）。","big");
      } else if(!C.formUsed){
        C.formUsed=true;
        log("十二樓五城：白琴已在戰場，+1 層。","sys");
        gainLayers(sk,1);
      } else {
        log("十二樓五城：白琴已在戰場，本回合進場 +1 層已觸發，不重複。","sys");
      }
      break; }
    case "falling-snow": case "myriad":
    case "cunning-merchant":
      applyForm(sk,C,def.id); break;
    case "verdant": {
      /* 蒼翠結界（2026-12-30 改結界卡）：不再是青蘿形態——打出後
         在場上生成獨立結界物件（耐久 6，不佔戰場、不可被攻擊
         或指定，見 barriersOf／reduceBarrier）；效果與原形態
         一模一樣：生成時指定一位我方弟子 +2 護甲（暫時護甲，
         撐過敵方回合、己方下個回合開始清除），結界在場期間
         我方回合結束每個結界各讓戰場我方弟子回復 2
         （endTurnEffects）。無「唯一」標籤，不覆蓋——再打一張
         新增一個結界並存，各自耐久與被動觸發，入場護甲照常。
         青蘿身材與形態槽完全不受影響。 */
      barriersOf(sk);
      var newBarrier={id:"verdant", durability:BARRIER_MAX_DURABILITY};
      s.barriers.push(newBarrier);
      var barrierCount=s.barriers.length;
      var vt2=(targets.t1 && targetable(targets.t1)) ? targets.t1 : C;
      vt2.armor+=2;
      render();
      floatText(sk,barrierTileId(sk,newBarrier),"蒼翠結界 耐久 "+BARRIER_MAX_DURABILITY,"buff");
      if(window.__XM_FX__) window.__XM_FX__.heal(sk,vt2.id,2,"armor");
      else floatText(sk,vt2.id,"護甲 +2","buff");
      log("<b>蒼翠結界</b>生成，耐久 "+BARRIER_MAX_DURABILITY
        +(barrierCount>1?"（場上共 "+barrierCount+" 個結界並存）":"")
        +"："+sideName(sk)+"的<b>"+CHAR_BY_ID[vt2.id].name
        +"</b>獲得 2 點護甲（共 "+vt2.armor+"，己方回合開始時消散）。","big");
      break; }
    case "smiling": applyForm(sk,C,def.id); C.flash=true;
      log("笑面書生：墨寒獲得一閃。","sys"); break;
    case "vine-armor": {
      /* 萬物生輝入場：先換形態回滿青蘿，再全體弟子與掌門各回 3
         （healChar 處理重傷不回、覺醒溢出轉護甲；掌門上限 30、
         溢出不轉護甲） */
      applyForm(sk,C,def.id);
      log("<b>萬物生輝</b>入場：我方每個角色回復 3 點生命。","big");
      s.chars.forEach(function(c){ healChar(sk,c,3); });
      healMaster(sk,3);
      break; }
    case "jade-capital": {
      var wasAwakeB=C.awakened;
      C.awakened=true; C.permPow+=1; C.permHp+=1; C.hp+=1;
      log(wasAwakeB
        ? "<b>天上白玉京</b>（第二張）：白琴已覺醒，被動不重複追加，僅 +1/+1 與立即 +1 層。"
        : "<b>白琴覺醒・天上白玉京</b>：+1/+1，攻擊掌門可疊層，立即 +1 層。","big");
      gainLayers(sk,1); break; }
    case "ink-awaken": {
      var wasAwakeM=C.awakened;
      C.awakened=true; C.permHp+=2; C.hp+=2;
      log(wasAwakeM
        ? "<b>殘墨萬緒抄</b>（第二張）：墨寒已覺醒，被動不重複追加，僅 +0/+2 與立即 +2 鼓舞。"
        : "<b>墨寒覺醒・殘墨萬緒抄</b>：+0/+2，造成傷害 +1 鼓舞。","big");
      gainDrum(sk,2); break; }
    case "mountain-awaken": {
      /* 山色入懷覺醒（2026-12-29 最終版）：+1/+1，立即我方全體弟子
         回復 2；被動強化——回合結束戰場我方弟子回復 2（原 1，
         endTurnEffects 依 awakened 結算）；且我方弟子溢出治療轉為
         等量護甲（所有治療適用，awakened 先設 true，本次全隊回復
         的溢出即轉護甲）。第二張複本同 +1/+1 與全隊回復 2，
         被動強化不疊加。NPC 同規則。 */
      var wasAwakeQ=C.awakened;
      C.awakened=true; C.permPow+=1; C.permHp+=1; C.hp+=1;
      log(wasAwakeQ
        ? "<b>山色入懷</b>（第二張）：青蘿已覺醒，被動強化不疊加，僅 +1/+1 與全隊回復 2。"
        : "<b>青蘿覺醒・山色入懷</b>：+1/+1，全隊回復 2，被動強化為回合結束戰場弟子回復 2，溢出治療轉護甲。","big");
      s.chars.forEach(function(c){ healChar(sk,c,2); }); break; }
    case "wanbao-awaken": {
      var wasAwakeJ=C.awakened;
      C.awakened=true; C.permPow+=1; C.permHp+=1; C.hp+=1;
      log(wasAwakeJ
        ? "<b>萬寶閣主</b>（第二張）：九娘已覺醒，被動不重複追加，僅 +1/+1 與立即 +3 銀兩。"
        : "<b>九娘覺醒・萬寶閣主</b>：+1/+1，每消耗 2 銀兩抽 1 張。","big");
      gainSilver(sk,3); break; }
    case "jade-sword": {
      /* 玉京劍勢（2026-12-29 強化）：追擊 +3 不變，本次戰鬥擊敗
         對方弟子（重傷調息）時白琴 +1 層天地合一，沒擊敗不獲得；
         擊敗判定走 doAttack onKill（與踏雪無痕同類，保鑣／掌門
         不算弟子、不給層）。NPC 與連線共用此結算。 */
      await doAttack(sk,C,{bonus:3,
        chaseTarget:targetable(targets.t1)?targets.t1:null,
        onKill:function(t){
          if(t){ log("玉京劍勢擊敗對方弟子，+1 層。","sys"); gainLayers(sk,1); }
        }});
      break; }
    case "thirteen": {
      /* 落雪十三劍（2026-12-30 改版）：「擲骰（3）」擲出 1–3 命中
         （每劍 3/6，共擲 13 次，期望約 6.5 點）；每劍命中投射 1 點
         物理傷害（不帶 spell 旗標，照一般物理傷害結算：護甲／護盾
         先抵擋），逐點先打戰場弟子、再保鑣、再掌門（投射順序不寫
         卡面）；覺醒後每劍打中敵方掌門 +1 層天地合一，逐劍結算、
         不受每回合一次限制（damageMaster 的 layerEachHit）——
         隱藏連動，卡面與說明不寫，讓玩家自己發掘。
         NPC／連線同規則（同一結算路徑）。 */
      log("<b>落雪十三劍</b>：擲骰（3），共擲 13 次（擲出 1–3 命中）！","big");
      var rolls=[], hitCount=0;
      for(var ri=0;ri<13;ri++){ var rd=dice(); rolls.push(rd); if(rd<=3) hitCount++; }
      render();
      await showDiceRow(rolls,3,(sk==="npc"?"對方・":"")+"落雪十三劍擲骰（3）（擲出 1–3 命中）");
      log("落雪十三劍：命中 "+hitCount+" ／ 13 劍，逐劍投射 1 點物理傷害！","big");
      for(var i=1;i<=13;i++){
        if(checkOver()) break;
        var d=rolls[i-1], hit=d<=3;
        log("第 "+i+" 劍：擲出 "+d+"，"+(hit?"命中":"落空")+"。","dice");
        if(hit){
          sfxPhysicalHit(true);
          var bc=S(ek).battle?ch(ek,S(ek).battle):null;
          if(bc&&alive(bc)) damageChar(ek,bc,1,{sourceChar:C,sourceSide:sk});
          else if(S(ek).guard) damageGuard(ek,1,{sourceChar:C,sourceSide:sk});
          else damageMaster(ek,1,{sourceChar:C,sourceSide:sk,layerEachHit:true});
        }
        render(); await sleep(hit?210:70);
      } break; }
    case "heaven-gate":
      /* 效果／數值不變，只加奧義演出（cutin 在傷害結算前播完） */
      await doAttack(sk,C,{pierce:C.layers>=3, ranged:C.layers>=6, crit:C.layers>=9,
        cutin:function(aim){ return showHeavenGateCutin(aim); }}); break;
    case "leaf-knife":
      if(targetable(targets.t1)){
        damageChar(ek,targets.t1,2,{spell:true,sourceChar:C,sourceSide:sk});
        drawCard(sk);
      } else log("<b>柳葉飛刀</b>：指定目標不可被指定（零境／已倒下），落空。","sys");
      break;
    case "shadow-step": {
      var src=targets.t1, dst=targets.t2;
      if(!targetable(src) || !targetable(dst) || src===dst){
        log("<b>踏影</b>：指定目標不可被指定（零境／已倒下），無效。","sys"); break;
      }
      /* 強化（2026-12-29）：先 +1 再全部轉移——墨寒先獲得 1 鼓舞，
         交出者是墨寒時這 1 點一併轉出（0 鼓舞打出，接收者得 1、
         墨寒歸 0）；交出者是隊友時墨寒保留這 1 點。影畫複本同規則。 */
      gainDrum(sk,1);
      log("踏影：墨寒先 +1 鼓舞（共 "+ch(sk,"mohan").drum+"）。","sys");
      var amt=src.drum;
      src.drum=0; dst.drum+=amt;
      log("踏影："+CHAR_BY_ID[src.id].name+"的 "+amt+" 鼓舞轉移給"+CHAR_BY_ID[dst.id].name+"。","sys");
      if(s.hand.length<10){
        var shadowInst={uid:uidSeq++,cardId:"shadow-step",shadow:true,
          pendingReveal:true};
        s.hand.push(shadowInst);
        log("影畫：獲得一張踏影到手牌（回合結束消失）。","sys");
        /* 生牌中央展示：停留約 1 秒再收進手牌，展示完成才繼續結算 */
        await revealGeneratedCards(sk,[shadowInst]);
      } else log("手牌已滿，影畫踏影無法獲得。","sys");
      break; }
    case "pluck": {
      var pamt=Math.min(7,totalDrum(sk));
      if(targetable(targets.t1)){
        log("掠鋒：按鼓舞總值造成 "+pamt+" 點傷害。","sys");
        damageChar(ek,targets.t1,pamt,{spell:true,sourceChar:C,sourceSide:sk});
      } else log("<b>掠鋒</b>：指定目標不可被指定（零境／已倒下），落空。","sys");
      break; }
    case "frost": {
      /* 寒霜（冰凍加強＋2026-12-29 護甲）：墨寒打出時先獲得
         2 點護甲（寫入 c.armor 暫時欄位，與藤鞭同一欄位，
         反擊結算前生效、撐過敵方回合，startTurn 於己方下個
         回合開始清除），再戰鬥攻擊：打中戰場弟子冰凍該弟子、
         打中掌門冰凍掌門（保鑣擋下不冰凍）——冰凍掌門只發生
         在這第一下；追加 2 點法術傷害只能指定另一名敵方弟子
         （不能選掌門），造成傷害即冰凍該弟子。NPC 同規則。 */
      var second=targets.t1;
      C.armor+=2;
      if(window.__XM_FX__) window.__XM_FX__.heal(sk,C.id,2,"armor");
      else floatText(sk,C.id,"護甲 +2","buff");
      log("<b>寒霜</b>："+sideName(sk)+"的<b>墨寒</b>獲得 2 點護甲（共 "+C.armor+"，己方回合開始時消散）。", sk==="player"?"pl":"np");
      await doAttack(sk,C,{onDamage:function(dealt,t,hitMaster){
        if(t && alive(t)) freezeChar(ek,t);
        else if(hitMaster) freezeMaster(ek);
      }});
      if(second && targetable(second) && !checkOver()){
        log("寒霜追加：對"+CHAR_BY_ID[second.id].name+"造成 2 點法術傷害。","sys");
        render(); await sleep(340);
        var r=damageChar(ek,second,2,{spell:true,sourceChar:C,sourceSide:sk});
        if(r.dealt>0 && alive(second)) freezeChar(ek,second);
      }
      break; }
    case "ink-dye": {
      /* 全角色 2 點法術、墨寒本人除外（2026-12-29 使用者更正）：
         我方其他弟子、敵方弟子、保鑣與雙方掌門照打，鼓舞依
         實際打中數；玩家與 NPC 共用此結算，同規則。 */
      log("<b>殘墨盡染</b>：全場 2 點法術傷害（墨寒本人除外）！","big");
      var hits=0, snapshot=[];
      ["player","npc"].forEach(function(k){
        S(k).chars.forEach(function(c){ if(alive(c) && c!==C) snapshot.push({sk:k,c:c}); });
        if(S(k).guard) snapshot.push({sk:k,c:null,guard:true});
      });
      snapshot.forEach(function(t){
        if(t.guard) damageGuard(t.sk,2,{spell:true,sourceChar:C,sourceSide:sk});
        else damageChar(t.sk,t.c,2,{spell:true,sourceChar:C,sourceSide:sk,noDrum:true});
        hits++;
      });
      damageMaster("npc",2,{spell:true,sourceChar:C,sourceSide:sk}); hits++;
      damageMaster("player",2,{spell:true,sourceChar:C,sourceSide:sk}); hits++;
      log("殘墨盡染命中 "+hits+" 個目標，墨寒 +"+(hits*2)+" 鼓舞。","big");
      gainDrum(sk,hits*2);
      break; }
    case "spring": {
      /* 回春訣（2026-12-29 改版）：回 3；擲骰 ≥3 再 +2 護甲（取代舊
         ≥4 再回 3）。護甲是暫時值：寫入 c.armor，撐過敵方回合，
         startTurn 於己方下個回合開始時清除（與山色入懷滿血 +1 護甲、
         覺醒溢出治療轉護甲同一欄位、同一消散時點），不常駐累積。 */
      if(!targetable(targets.t1)){ log("<b>回春訣</b>：指定目標不可被指定（零境／已倒下），無效。","sys"); break; }
      healChar(sk,targets.t1,3);
      var sd=dice();
      log("回春訣擲骰："+sd+(sd>=3?"，再獲得 2 點護甲！":"，未達 3。"),"dice");
      render();
      await showDiceRoll(sd,(sk==="npc"?"對方・":"")+"回春訣擲骰 ≥3",
        sd>=3?"成功・再獲得 2 點護甲":"未達 3", sd>=3?"success":"fail");
      if(sd>=3 && alive(targets.t1)){
        targets.t1.armor+=2;
        if(window.__XM_FX__) window.__XM_FX__.heal(sk,targets.t1.id,2,"armor");
        else floatText(sk,targets.t1.id,"護甲 +2","buff");
        log(sideName(sk)+"的<b>"+CHAR_BY_ID[targets.t1.id].name+"</b>獲得 2 點護甲（共 "+targets.t1.armor+"，己方回合開始時消散）。", sk==="player"?"pl":"np");
      }
      break; }
    case "vine-whip": {
      /* 藤鞭（2026-12-29 改版）：追擊 +0/+3 護甲，取代舊「力量 +1、
         造成傷害後掌門回 2」。3 點護甲在戰鬥結算前先加上，能擋
         本次反擊；寫入 c.armor 暫時欄位（與回春訣、山色入懷同一
         欄位），撐過敵方回合，startTurn 於己方下個回合開始清除。 */
      C.armor+=3;
      if(window.__XM_FX__) window.__XM_FX__.heal(sk,C.id,3,"armor");
      else floatText(sk,C.id,"護甲 +3","buff");
      log("<b>藤鞭</b>："+sideName(sk)+"的<b>青蘿</b>獲得 3 點護甲（共 "+C.armor+"，己方回合開始時消散），追擊！", sk==="player"?"pl":"np");
      await doAttack(sk,C,{bonus:0,chaseTarget:targetable(targets.t1)?targets.t1:null});
      break; }
    case "herb-bag": {
      /* 青囊（2026-12-29 改版）：指定一名重傷調息中的我方弟子立即
         滿血復活至準備區，取代舊「抽 2 隨機棄 1」。滿血＝含永久強化
         （permHp）的生命上限；形態不保留（先清 form 再算 maxHp，
         killChar 重傷時本已清形態，此處防呆）。playableCheck 已擋
         無重傷弟子，targets.t1 由玩家選擇／NPC AI 指定，缺省取
         第一名重傷弟子防呆。NPC 同規則。 */
      var rt=(targets.t1 && !alive(targets.t1) && targets.t1.realm>=1) ? targets.t1 : reviveTargets(sk)[0];
      if(!rt){ log("<b>青囊</b>：沒有可指定復活的重傷弟子（零境不可被指定），無效。","sys"); break; }
      rt.down=0; rt.reviveReady=false; rt.form=null; rt.armor=0;
      rt.mindDebuff=0; rt.mindBuff=0; /* 心理戰修正重傷後恢復 */
      rt.hp=maxHp(rt);
      if(window.__XM_FX__) window.__XM_FX__.heal(sk,rt.id,rt.hp,"heal");
      else floatText(sk,rt.id,"滿血復活","buff");
      log("<b>青囊</b>："+sideName(sk)+"的<b>"+CHAR_BY_ID[rt.id].name
        +"</b>立即以滿血（"+rt.hp+"／"+maxHp(rt)+"）復活至準備區。","big");
      playVoice(rt.id,"revive");
      baiqinReviveHold(sk,rt); /* 白琴 ≥6 層復活保有堅守資格（手動進場，不自動） */
      break; }
    case "spring-all": {
      /* 萬木逢春（2026-12-29 改版）：瞬發二擇一，只結算選的一項。
         choice 由玩家選擇流程決定（有重傷弟子才跳二擇一、無重傷
         直接 heal 不跳無意義選擇），NPC AI 有重傷選 revive、否則
         heal；choice 缺省 heal。復活＝全部重傷調息中弟子半血回
         準備區（形態清除，照舊），回復＝存活全體各回復 5 點。 */
      if(choice==="revive"){
        log("<b>萬木逢春</b>：選擇復活重傷弟子！","big");
        var revivedBaiqin=null;
        s.chars.forEach(function(c){
          if(alive(c)) return;
          c.down=0; c.reviveReady=false; c.form=null; c.mindDebuff=0; c.mindBuff=0; c.hp=Math.ceil(maxHp(c)/2);
          if(window.__XM_FX__) window.__XM_FX__.heal(sk,c.id,c.hp,"heal");
          log("<b>"+CHAR_BY_ID[c.id].name+"</b>立即以半血（"+c.hp+"）復活至準備區。","big");
          playVoice(c.id,"revive");
          if(c.id==="baiqin") revivedBaiqin=c;
        });
        /* 全員復活結算完才發堅守資格：白琴 ≥6 層保有堅守（手動進場，不自動） */
        if(revivedBaiqin) baiqinReviveHold(sk,revivedBaiqin);
      } else {
        log("<b>萬木逢春</b>：選擇全隊回復 5 點！","big");
        s.chars.forEach(function(c){ if(alive(c)) healChar(sk,c,5); });
      }
      break; }
    case "vine-bind": {
      /* 藤縛（一境法術）：指定敵我任一弟子（targets.t1={sk,c}），
         準備區拖進所屬方戰場封印、戰場原地封印，結算見
         applyVineBind。playableCheck 已擋無可指定目標；targets.t1
         缺省或不合法時取第一名可指定弟子防呆。 */
      var vbList=vineBindTargets(sk);
      var vt=(targets.t1&&vbList.some(function(e){
          return e.sk===targets.t1.sk&&e.c===targets.t1.c; }))
        ? targets.t1 : vbList[0];
      /* 2026-12-29 強化：封印結算後抽 1 張（打出 -1、抽 +1，
         淨手牌不變；牌庫抽完／手牌上限照 drawCard 既有規則，
         玩家抽到的牌名日誌由伺服器遮蔽、NPC 抽牌不寫牌名）。
         無有效目標（防呆路徑）不抽，避免無效打出免費過牌。 */
      if(vt){ applyVineBind(sk,vt); drawCard(sk); }
      else applyVineBind(sk,vt);
      break; }
    case "appraise": {
      var ad=dice(); log("鑑寶擲骰："+ad+"。","dice");
      render();
      await showDiceRoll(ad,(sk==="npc"?"對方・":"")+"鑑寶擲骰",
        ad===1?"+1 銀兩":(ad<=5?"+1 銀兩・抽 1 張":"大成功・+2 銀兩・抽 1 張 +1 臨時靈火"),
        ad===1?"fail":"success");
      if(ad===1) gainSilver(sk,1);
      else if(ad<=5){ gainSilver(sk,1); drawCard(sk); }
      else { gainSilver(sk,2); drawCard(sk); gainTempSpirit(sk,1);
        log("鑑寶大成功：+1 臨時靈火（現 "+s.spirit+"，含臨時 "+tempSpiritOf(s)+"）。","big"); }
      break; }
    case "mercenary": {
      summonGuard(sk);
      render();
      floatText(sk,"guard","保鑣 "+GUARD_POW+"/"+GUARD_HP,"buff");
      sfxPlayCard();
      break; }
    case "mind-war": {
      /* 心理戰（三境法術，2026-12-29 改版）：依序發動兩段、共花 10 銀
         （playableCheck 已擋銀 <10 與無可指定敵弟子；耗 1 靈火、非瞬發）。
         第一段花 5 銀指定敵方已登場弟子（targets.t1）：敵方手牌中有該
         弟子專屬牌（def.char 相同，不含衍生牌／影畫複本）則隨機一張洗回
         敵方牌庫（隨機位置，日誌不寫牌名），成功該弟子 -2/-2
         （mindDebuff 層數、當前生命同步 -2，可致重傷；非永久，
         重傷後清除、復活恢復，力量最低 0、生命上限最低 1 照
         effPow/maxHp 下限）；手牌中沒有則失敗、
         無數值變化，5 銀照扣。第二段再花 5 銀指定我方已登場弟子
         （targets.t2）：我方牌庫中有該弟子專屬牌則隨機抽一張到手牌
         （手牌已滿照抽牌規則直接棄掉，仍算成功；牌名只寫給抽牌方
         自己看，連線 recentLog 由 server 遮蔽），成功該弟子 +2/+2
         （mindBuff 層數，同樣非永久、重傷後清除）；牌庫中沒有則
         失敗、無數值變化，5 銀照扣。兩段花費
         各走 spendSilver，覺醒每花 2 銀抽 1、黑市之主累計彈射照常
         依序觸發（覺醒抽牌可能先抽走第二段要找的牌、彈射可能先
         打倒第一段指定弟子——指定已成立，洗牌照結算，-2/-2 照給，
         重傷中只記層數、當前生命不動，復活時清除）。花費觸發使對局結束
         （彈射打倒掌門）時後續段落不再發動。 */
      var foeT=(targets.t1 && targetable(targets.t1)) ? targets.t1
        : S(ek).chars.filter(targetable)[0];
      var allyT=(targets.t2 && targetable(targets.t2)) ? targets.t2 : C;
      log("<b>心理戰</b>：依序發動，共消耗 10 銀兩！","big");
      spendSilver(sk,5);
      if(!checkOver() && foeT){
        var foeName=CHAR_BY_ID[foeT.id].name;
        var foeHand=S(ek).hand.filter(function(h){
          return !h.token && !h.shadow && CARD_BY_ID[h.cardId].char===foeT.id; });
        if(foeHand.length){
          var back=foeHand[rand(foeHand.length)];
          S(ek).hand=S(ek).hand.filter(function(h){ return h.uid!==back.uid; });
          S(ek).deck.splice(rand(S(ek).deck.length+1),0,back);
          var foeWasAlive=alive(foeT);
          foeT.mindDebuff=(foeT.mindDebuff||0)+1;
          if(foeWasAlive) foeT.hp-=2;
          floatText(ek,foeT.id,"-2/-2","spell");
          log("心理戰："+sideName(ek)+"的一張<b>"+foeName+"</b>的牌被洗回牌庫，"
            +foeName+" -2/-2（現 "+effPow(foeT)+"/"+maxHp(foeT)+"）。","big");
          if(foeWasAlive && foeT.hp<=0) killChar(ek,foeT);
        } else {
          log("心理戰："+sideName(ek)+"的手牌中沒有"+foeName
            +"的專屬牌，未能退回，"+foeName+"不 -2/-2（5 銀兩照扣）。","big");
        }
        render(); await sleep(420);
      }
      if(checkOver()) break;
      spendSilver(sk,5);
      if(!checkOver() && allyT){
        var allyName=CHAR_BY_ID[allyT.id].name;
        var deckCands=[];
        s.deck.forEach(function(inst,di){
          if(!inst.token && !inst.shadow
              && CARD_BY_ID[inst.cardId].char===allyT.id) deckCands.push(di);
        });
        if(deckCands.length){
          var drawn=s.deck.splice(deckCands[rand(deckCands.length)],1)[0];
          allyT.mindBuff=(allyT.mindBuff||0)+1;
          if(alive(allyT)) allyT.hp+=2;
          floatText(sk,allyT.id,"+2/+2","buff");
          if(s.hand.length>=10){
            s.discard.push(drawn);
            log("心理戰：從牌庫抽到一張<b>"+allyName
              +"</b>的專屬牌，但手牌已滿直接棄掉，"+allyName
              +" +2/+2（現 "+effPow(allyT)+"/"+maxHp(allyT)+"）。","big");
          } else {
            s.hand.push(drawn);
            sfxDraw(); pileMarkDraw(sk); if(window.__XM_FX__) window.__XM_FX__.draw(sk);
            log(sk==="player"
              ? "心理戰：從牌庫抽到一張<b>"+allyName+"</b>的專屬牌「<b>"
                +CARD_BY_ID[drawn.cardId].name+"</b>」，"+allyName
                +" +2/+2（現 "+effPow(allyT)+"/"+maxHp(allyT)+"）。"
              : "心理戰："+sideName(sk)+"從牌庫抽到一張<b>"+allyName
                +"</b>的專屬牌，"+allyName+" +2/+2（現 "
                +effPow(allyT)+"/"+maxHp(allyT)+"）。","big");
          }
        } else {
          log("心理戰："+sideName(sk)+"的牌庫中沒有"+allyName
            +"的專屬牌，未能抽牌，"+allyName+"不 +2/+2（5 銀兩照扣）。","big");
        }
        render(); await sleep(420);
      }
      break; }
    case "haggle": {
      /* 壓價：花 2 銀擲骰（覺醒被動每花 2 銀抽 1 由 spendSilver 照常觸發，
         6 點本身的抽 1 與之疊加）。1 雙方各隨機棄 1；2–5 敵方棄 1；
         6 敵方棄 1、我方抽 1。 */
      spendSilver(sk,2);
      var hd=dice(); log("壓價擲骰："+hd+"。","dice");
      render();
      await showDiceRoll(hd,(sk==="npc"?"對方・":"")+"壓價擲骰",
        hd===1?"雙方各棄 1 張手牌":(hd<=5?"敵方棄 1 張手牌":"大成功・敵方棄 1 張・我方抽 1 張"),
        hd===1?"fail":"success");
      var discardRandom=function(k){
        var side=S(k);
        if(side.hand.length>0){
          var di2=rand(side.hand.length), dinst2=side.hand.splice(di2,1)[0];
          if(!dinst2.shadow && !dinst2.token) side.discard.push(dinst2);
          log("壓價："+sideName(k)+"隨機棄掉「"+CARD_BY_ID[dinst2.cardId].name+"」。","sys");
        } else log("壓價："+sideName(k)+"沒有手牌可棄。","sys");
      };
      if(hd===1){ discardRandom(ek); discardRandom(sk); }
      else if(hd<=5){ discardRandom(ek); }
      else { discardRandom(ek); drawCard(sk); }
      break; }
    case "black-market": {
      /* 黑市之主（SSR形態 5/7）：+3/+3 是形態期間身材（九娘基礎 2/4），
         不是永久強化——照一般形態規則換形態並回復至形態生命上限，
         覺醒等永久強化（permPow/permHp）疊加其上；形態被取代或重傷後
         +3/+3 與被動一併失效、累計歸零（applyForm／killChar）。
         第二張複本只是重新進入形態刷新身材，不疊加第二份 +3/+3，
         立即 +3 銀兩與拍下商品照常再次結算（choice 由玩家選擇流程
         或 NPC AI 決定，targets 為指定目標）；拍下商品的花費同樣觸發
         黑市彈射被動與覺醒每花 2 銀抽 1（spendSilver 累計規則）。 */
      var wasBlack=C.form==="black-market";
      applyForm(sk,C,"black-market");
      log("<b>黑市之主</b>（SSR形態）：九娘進入形態（現 "+effPow(C)+"/"+maxHp(C)+"，生命回滿）"
        +(wasBlack?"；第二張複本重新進入形態，身材刷新、不疊加":"")
        +"；形態被取代或重傷後失效。","big");
      gainSilver(sk,3);
      render(); await sleep(420);
      log("拍下商品：消耗 3 銀兩，三選一結算。","sys");
      spendSilver(sk,3);
      render(); await sleep(360);
      if(!checkOver()){
        if(choice==="auction-buff"){
          var bt=(targets.t1&&targetable(targets.t1))?targets.t1:C;
          bt.permPow+=3; bt.permHp+=3; bt.hp+=3; bt.flash=true;
          log("<b>落櫻訣</b>（功法）："+sideName(sk)+"的<b>"+CHAR_BY_ID[bt.id].name+"</b>永久 +3/+3（現 "
            +effPow(bt)+"/"+maxHp(bt)+"），獲得一閃（下一次出擊免費）。","big");
          floatText(sk,bt.id,"落櫻訣 +3/+3 一閃","buff");
        } else if(choice==="auction-blast"){
          if(targets.master){
            log("<b>誅仙劍</b>（神器）：對"+sideName(ek)+"的<b>掌門</b>造成 5 點法術傷害。","big");
            floatText(ek,null,"誅仙劍 -5","buff spell");
            sfxAttack(true);
            damageMaster(ek,5,{spell:true,sourceChar:C,sourceSide:sk});
          } else if(targets.t1&&targetable(targets.t1)){
            log("<b>誅仙劍</b>（神器）：對"+sideName(ek)+"的<b>"+CHAR_BY_ID[targets.t1.id].name+"</b>造成 5 點法術傷害。","big");
            floatText(ek,targets.t1.id,"誅仙劍 -5","buff spell");
            damageChar(ek,targets.t1,5,{spell:true,sourceChar:C,sourceSide:sk});
          } else log("<b>誅仙劍</b>（神器）：指定目標不可被指定（零境／已倒下），5 點法術傷害落空。","sys");
        } else {
          /* 敵方全體弟子（不含保鑣與掌門）各 2 點法術傷害 */
          var aoe=S(ek).chars.filter(alive);
          log("<b>番天印</b>（神器）：敵方全體弟子（"+aoe.length+" 名）各受 2 點法術傷害。","big");
          aoe.forEach(function(c){ floatText(ek,c.id,"番天印 -2","buff spell"); damageChar(ek,c,2,{spell:true,sourceChar:C,sourceSide:sk}); });
        }
      }
      break; }
    case "price-gouge": {
      /* 坐地起價（2026-12-29 平衡調整：一境、最多買兩個商品）：
         先花銀兩買牌，依序買 2 次，
         每次花 1 銀兩隨機買入 1 張衍生牌進手牌（每張獨立隨機、可重複）；
         任一次銀兩不足即終止後續購買，已買到的保留。買牌花費走
         spendSilver，計入黑市之主累計與覺醒每花 2 銀抽 1。手牌已滿時
         不花銀、終止後續購買（買不進手牌不收錢）。衍生牌打出時 +3 銀兩。
         NPC 買到的衍生牌種類不寫進日誌，不洩漏其手牌。 */
      log("<b>坐地起價</b>：先花銀兩進貨，逐件買入！","big");
      var bought=0, boughtInsts=[];
      for(var gi=0;gi<2;gi++){
        if(ch(sk,"jiuniang").silver<1){
          log("<b>坐地起價</b>：銀兩不足，買牌終止（本次買入 "+bought+" 張）。","sys");
          break;
        }
        if(s.hand.length>=10){
          log("<b>坐地起價</b>：手牌已滿，買牌終止（本次買入 "+bought+" 張，未再花銀兩）。","sys");
          break;
        }
        var tdef=TOKEN_CARDS[rand(TOKEN_CARDS.length)];
        /* 先把買到的牌放進手牌占位，再花銀：覺醒抽牌不會把這張擠掉；
           pendingReveal 先標記，中央展示前不先出現在手牌裡 */
        var tokenInst={uid:uidSeq++,cardId:tdef.id,shadow:false,token:true,
          pendingReveal:true};
        s.hand.push(tokenInst);
        boughtInsts.push(tokenInst);
        bought++;
        spendSilver(sk,1);
        log(sk==="player"
          ? "花 1 銀兩買入衍生牌「<b>"+tdef.name+"</b>」（打出 +3 銀兩）。"
          : "對方花 1 銀兩買入 1 張衍生牌。", sk==="player"?"pl":"np");
        if(checkOver()) break;
      }
      /* 生牌中央展示：本次買到幾張就中央並排顯示幾張（買 2 張
         兩張一起高亮停留約 1 秒），再整批一起飛收進手牌，展示
         完成才繼續後續結算；敵方同張數卡背，不洩漏牌名 */
      await revealGeneratedCards(sk,boughtInsts);
      break; }
    case "token-enemy-scry":
      sellToken(sk);
      render(); await sleep(320);
      if(!checkOver()) await resolveScry(sk,ek,2,"天機鏡");
      break;
    case "token-ally-scry":
      sellToken(sk);
      render(); await sleep(320);
      if(!checkOver()) await resolveScry(sk,sk,2,"金算盤");
      break;
    case "token-draw-shuffle":
      sellToken(sk);
      render(); await sleep(320);
      if(!checkOver()) await resolveDrawShuffle(sk);
      break;
    case "zhan-di":
      await doAttack(sk,C,{bonus:0, execute:true}); break;
    case "zhan-tian":
      await doAttack(sk,C,{bonus:2}); break;
    case "zhan-ren":
      await doAttack(sk,C,{bonus:5}); break;
    case "liu-zhuan":
      await pickStance(sk,"流轉：再選一次架勢", true);
      drawCard(sk); break;
    case "heng-jian":
      applyForm(sk,C,"heng-jian"); refreshShoujianHold(sk); break;
    case "wan-jian":
      applyForm(sk,C,"wan-jian");
      moveToBattle(sk,C);
      log("<b>萬劍共鳴</b>：守劍人移入戰場。","big");
      break;
    case "hu-jian-zhen": {
      var hz=targets.t1;
      if(!hz || !targetable(hz) || S(sk).chars.indexOf(hz)<0){
        log("<b>護劍陣</b>：只能指定我方已登場弟子。","sys"); break;
      }
      s.barriers.push({id:"hu-jian-zhen", durability:6});
      hz.deflect=(hz.deflect||0)+1;
      log("<b>護劍陣</b>生成，"+CHAR_BY_ID[hz.id].name+"獲得偏斜（"+hz.deflect+"）。","big");
      break; }
    case "true-sword": {
      var wasAwake=C.awakened;
      C.awakened=true; C.permPow+=3; C.permHp+=3; C.hp+=3;
      log(wasAwake
        ? "<b>真劍覺醒</b>（第二張）：僅 +3/+3 與獲得斬牌。"
        : "<b>真劍覺醒</b>：+3/+3。每個回合開始（含敵方回合）第一張斬牌瞬發。","big");
      var copyId=choice==="zhan-tian"||choice==="zhan-ren"?choice:"zhan-di";
      if(sk==="player" && !choice){
        copyId=await askSlashCopy();
      }
      if(s.hand.length<10){
        s.hand.push({uid:uidSeq++, cardId:copyId, shadow:false});
        log("真劍覺醒：獲得「"+CARD_BY_ID[copyId].name+"」複製。","sys");
      } else log("手牌已滿，無法獲得斬牌複製。","sys");
      break; }
  }
  if(pofaCtx) await finishPofa(pofaCtx);
  render();
  checkOver();
}
function askSlashCopy(){
  return new Promise(function(resolve){
    showChoice("真劍覺醒：選擇一張斬牌", [
      {label:"斬地", sub:"一境戰鬥 +0/+0 必殺", fn:function(){ resolve("zhan-di"); }},
      {label:"斬天", sub:"二境戰鬥 +2/+0", fn:function(){ resolve("zhan-tian"); }},
      {label:"斬人", sub:"三境戰鬥 +5/+0", fn:function(){ resolve("zhan-ren"); }}
    ]);
  });
}

/* ================= 守劍人：架勢與響應 ================= */
var STANCE_INFO = {
  feng:{key:"stanceFeng", name:"破鋒", desc:"她在戰場且攻擊者在戰場時，免疫本次物理傷害並反擊。"},
  fa:{key:"stanceFa", name:"破法", desc:"她在戰場時，敵方法術先被追擊；施術者倒下則該法術失效。"},
  zhen:{key:"stanceZhen", name:"破陣", desc:"對方回合結束且對方戰場無目標時，爆擊對方掌門。"}
};
function stanceCount(C){
  return (C.stanceFeng?1:0)+(C.stanceFa?1:0)+(C.stanceZhen?1:0);
}
function resonanceTimes(sk){
  var sj=ch(sk,"shoujian");
  return (sj && sj.form==="wan-jian") ? 2 : 1;
}
function refreshShoujianHold(sk){
  var sj=ch(sk,"shoujian");
  if(sj && alive(sj) && sj.realm>=1 && sj.form==="heng-jian" && !sj.frozen){
    sj.hold=true;
    log("橫劍：守劍人堅守可用（手動拖曳進場）。","sys");
  }
}
function triggerHuJianZhen(sk,C){
  barriersOf(sk).slice().forEach(function(bar){
    if(bar.id!=="hu-jian-zhen") return;
    if(C && alive(C)){
      C.armor+=2;
      log("護劍陣：進入戰場的"+CHAR_BY_ID[C.id].name+"獲得 2 點護甲。","sys");
    } else log("護劍陣：戰場無我方弟子，被動照常觸發。","sys");
    reduceBarrier(sk,bar,1,"被動觸發");
  });
}
function canRespondBase(sk,sj){
  return !!(sj && alive(sj) && sj.realm>=1 && S(sk).battle===sj.id && !G.responding && G.turn!==sk);
}
async function showResponseDemo(title, detail){
  log("<b>"+title+"</b>："+detail,"big");
  floatText(G.turn==="player"?"npc":"player","shoujian",title,"buff");
  render(); await sleep(520);
}
function findHandCard(sk, cardId){
  return S(sk).hand.filter(function(h){ return h.cardId===cardId; })[0]||null;
}
async function autoPlaySlash(sk, cardId, targetChar, asResponse){
  var inst=findHandCard(sk, cardId);
  var sj=ch(sk,"shoujian");
  if(!inst || !sj || !alive(sj) || sj.frozen) return false;
  var def=CARD_BY_ID[cardId];
  var free=slashInstantReady(sk,def);
  if(!free && S(sk).spirit<1) return false;
  if(free) S(sk).slashInstantUsed=true;
  else spendSpirit(sk,1);
  S(sk).hand=S(sk).hand.filter(function(h){ return h.uid!==inst.uid; });
  if(!inst.shadow) S(sk).discard.push(inst);
  log(sideName(sk)+"響應打出「<b>"+def.name+"</b>」"+(free?"（瞬發，不耗靈火）":"（耗 1 靈火）")+"。","big");
  merchantPassiveOnCardPlayed();
  var bonus=cardId==="zhan-tian"?2:(cardId==="zhan-ren"?5:0);
  var crit=cardId==="zhan-ren" && asResponse;
  if(cardId==="zhan-tian" && asResponse) sj.immunePhys=1;
  var ek=other(sk);
  var aim=targetChar && alive(targetChar) ? targetChar : null;
  if(!aim && S(ek).battle) aim=ch(ek,S(ek).battle);
  await doAttack(sk,sj,{bonus:bonus, crit:crit, chaseTarget:aim, responseSlash:true,
    execute:cardId==="zhan-di"});
  if(cardId==="zhan-tian") sj.immunePhys=0;
  return true;
}
async function responseFight(sk, sj, foeSk, foe){
  if(!alive(sj) || !foe || !alive(foe)) return;
  var pow=effPow(sj);
  if(sj.form==="wan-jian"){ /* 多打一次由外層迴圈處理 */ }
  log(sideName(sk)+"的<b>守劍人</b>響應攻擊<b>"+CHAR_BY_ID[foe.id].name+"</b>（力量 "+pow+"）。","big");
  var res=damageChar(foeSk,foe,pow,{sourceChar:sj,sourceSide:sk});
  render(); await sleep(280);
  if(alive(sj) && alive(foe) && !checkOver()){
    log(sideName(foeSk)+"的<b>"+CHAR_BY_ID[foe.id].name+"</b>打回守劍人（力量 "+effPow(foe)+"） 。","sys");
    damageChar(sk,sj,effPow(foe),{sourceChar:foe,sourceSide:foeSk});
    render(); await sleep(280);
  }
  return res;
}
async function tryPofeng(atkSk, attacker, target, o){
  var defSk=other(atkSk);
  var sj=target;
  if(!canRespondBase(defSk,sj) || !sj.stanceFeng) return null;
  if(S(atkSk).battle!==attacker.id) return null; /* 攻擊者須在戰場 */
  G.responding=true;
  sj.immunePhys=1;
  await showResponseDemo("破鋒","守劍人免疫本次物理傷害並反擊。");
  var times=resonanceTimes(defSk);
  for(var i=0;i<times;i++){
    if(!alive(sj) || !alive(attacker) || checkOver()) break;
    await responseFight(defSk,sj,atkSk,attacker);
  }
  var aim=alive(attacker)?attacker:null;
  await autoPlaySlash(defSk,"zhan-di",aim,true);
  sj.immunePhys=0;
  G.responding=false;
  return {dealt:0,killed:false,targetChar:target};
}
async function beginPofa(casterSk, caster){
  var defSk=other(casterSk);
  var sj=ch(defSk,"shoujian");
  if(!canRespondBase(defSk,sj) || !sj.stanceFa) return {triggered:false, failed:false};
  G.responding=true;
  sj.immuneSpell=1;
  await showResponseDemo("破法","守劍人追擊施術者。");
  var times=resonanceTimes(defSk);
  for(var i=0;i<times;i++){
    if(!alive(sj) || !alive(caster) || checkOver()) break;
    await responseFight(defSk,sj,casterSk,caster);
  }
  return {triggered:true, failed:!alive(caster), sj:sj, defSk:defSk, caster:caster};
}
async function finishPofa(ctx){
  if(!ctx || !ctx.triggered) return;
  var aim=alive(ctx.caster)?ctx.caster:null;
  await autoPlaySlash(ctx.defSk,"zhan-tian",aim,true);
  if(ctx.sj) ctx.sj.immuneSpell=0;
  G.responding=false;
}
async function tryPozhen(endingSk){
  var sjSk=other(endingSk);
  var sj=ch(sjSk,"shoujian");
  if(!sj || !alive(sj) || sj.realm<1 || !sj.stanceZhen || sj.frozen) return;
  if(S(endingSk).battle || S(endingSk).guard) return;
  if(sealedBattleChar(sjSk) && sealedBattleChar(sjSk).id!==sj.id) return;
  G.responding=true;
  await showResponseDemo("破陣","對方戰場無目標，守劍人爆擊掌門。");
  moveToBattle(sjSk,sj);
  var times=resonanceTimes(sjSk);
  for(var i=0;i<times;i++){
    if(checkOver()) break;
    var pow=effPow(sj)*2;
    log("破陣：守劍人爆擊對方掌門（力量 "+pow+"）。","big");
    damageMaster(endingSk,pow,{sourceChar:sj,sourceSide:sjSk});
    render(); await sleep(280);
  }
  await autoPlaySlash(sjSk,"zhan-ren",null,true);
  G.responding=false;
}
function applyStance(sj, stance){
  if(stance==="feng"){
    if(sj.awakened && sj.stanceFeng){ log("守劍人已持有破鋒，無事發生。","sys"); return; }
    sj.stanceFeng=true;
  } else if(stance==="fa"){
    if(sj.awakened && sj.stanceFa){ log("守劍人已持有破法，無事發生。","sys"); return; }
    sj.stanceFa=true;
  } else if(stance==="zhen"){
    if(sj.awakened && sj.stanceZhen){ log("守劍人已持有破陣，無事發生。","sys"); return; }
    sj.stanceZhen=true;
  }
  log("守劍人架勢："+[sj.stanceFeng?"破鋒":"",sj.stanceFa?"破法":"",sj.stanceZhen?"破陣":""].filter(Boolean).join("、")+"。","big");
}
async function pickStance(sk, reason, keep){
  var sj=ch(sk,"shoujian");
  if(!sj || !alive(sj) || sj.realm<1) return;
  if(!sj.awakened && !keep){ sj.stanceFeng=false; sj.stanceFa=false; sj.stanceZhen=false; }
  var choice="feng";
  if(sk==="npc" || onlineMode && sk==="npc"){
    if(S(sk).battle==="shoujian") choice="feng";
    else if(!S(other(sk)).battle && !S(other(sk)).guard) choice="zhen";
    else choice="fa";
    if(sj.awakened && sj.stanceFeng && choice==="feng") choice=sj.stanceFa?"zhen":"fa";
  } else if(sk==="player"){
    choice=await askStance(reason||"選擇架勢");
  }
  applyStance(sj, choice||"feng");
  render();
}
function askStance(title){
  return new Promise(function(resolve){
    showChoice(title, ["feng","fa","zhen"].map(function(id){
      return {label:STANCE_INFO[id].name, sub:STANCE_INFO[id].desc, fn:function(){ resolve(id); }};
    }));
  });
}
async function afterStartTurn(sk){
  await pickStance(sk, "守劍人選擇架勢");
}

/* ================= 回合流程 ================= */
function realmEligible(sk){
  var s=S(sk), minR=Math.min.apply(null,s.chars.map(function(c){return c.realm;}));
  if(minR>=3) return [];
  return s.chars.filter(function(c){return c.realm===minR;});
}
function levelUp(sk,C){
  var wasRealm=C.realm;
  C.realm+=1;
  playVoice(C.id, wasRealm===0?"entry":wasRealm===1?"realm2":"realm3");
  log(sideName(sk)+"的<b>"+CHAR_BY_ID[C.id].name+"</b>提升至"+REALM_TXT[C.realm]+"。", sk==="player"?"pl":"np");
  /* 白琴被動：每提升一境 +1 層天地合一（零→一、一→二、二→三皆然，
     開局自動一境在 newChar 已給 1 層）；玩家選擇升境與 NPC 共用此入口，
     里程碑由 gainLayers 照常觸發 */
  if(C.id==="baiqin") gainLayers(sk,1);
  /* 升境特效（fx.ts）：光柱＋光環＋三昧真火燃起＋境界大字，約 0.85 秒
     不擋操作；敵我共用此入口，NPC 升境也播。fx 不在時退回浮字。 */
  sfxRealmUp(C.realm);
  if(window.__XM_FX__ && window.__XM_FX__.realmUp) window.__XM_FX__.realmUp(sk,C.id,C.realm);
  else floatText(sk,C.id,REALM_TXT[C.realm],"buff");
}
function startTurn(sk){
  var s=S(sk);
  G.turn=sk;
  showPhaseBanner(sk==="player" ? "你的回合" : (onlineMode?"うしお回合":"敵方回合"),
    sk==="player" ? "main" : "mainNpc");
  if(s.battle){
    if(sealedBattleChar(sk)){
      /* 封印期間回合開始不回準備區，留在戰場（到期＝本回合結束） */
      log(sideName(sk)+"的<b>"+CHAR_BY_ID[s.battle].name+"</b>被封印在戰場，無法回準備區。","sys");
    } else {
      log(sideName(sk)+"的<b>"+CHAR_BY_ID[s.battle].name+"</b>從戰場回準備區。","sys");
      s.battle=null;
    }
  }
  s.chars.forEach(function(c){
    c.armor=0; c.sortied=false; c.formUsed=false; c.layerMasterUsed=false;
    if(c.reviveReady){
      c.reviveReady=false; c.down=0; c.form=null; c.mindDebuff=0; c.mindBuff=0; c.hp=maxHp(c);
      log("<b>"+CHAR_BY_ID[c.id].name+"</b>（"+sideName(sk)+"）調息完畢，滿血回準備區。","big");
      playVoice(c.id,"revive");
      /* 自然調息復活同規則：白琴 ≥6 層保有堅守資格，只發可用、
         不自動進場（下方回合開始刷新亦覆蓋，手動拖曳才站場） */
      baiqinReviveHold(sk,c);
    }
  });
  /* 臨時靈火到期：維持到下個我方回合開始時消失，未用完不保留；
     基礎靈火照常回復（先手第一回合 1 點，之後每回合 2 點；
     後手第一回合照常 2 點）。 */
  if(tempSpiritOf(s)>0)
    log(sideName(sk)+"的臨時靈火 "+tempSpiritOf(s)+" 點到期消失。","sys");
  s.tempSpirit=0;
  s.spirit=(sk==="player" && s.firstTurn) ? 1 : 2;
  s.instantUsed=false;
  s.sortieUsed=false;
  S("player").slashInstantUsed=false;
  S("npc").slashInstantUsed=false;
  var j=ch(sk,"jiuniang");
  if(j && alive(j) && j.realm>=1){ j.silver+=1; log("議價：九娘 +1 銀兩（"+j.silver+"）。","sys"); }
  var b=ch(sk,"baiqin");
  /* 堅守全手動（2026-12-30 定案）：回合開始只刷新堅守可用
     （每回合一次），不自動進場；未滿 6 層不發、不能堅守。 */
  if(b && alive(b) && b.realm>=1 && b.layers>=6 && !b.frozen){ b.hold=true; log("天地合一 "+b.layers+" 層：白琴堅守可用（手動拖曳進場）。","sys"); }
  refreshShoujianHold(sk);
  if(b && alive(b) && b.realm>=1 && b.layers>=13){
    var placed=false;
    for(var i=0;i<s.discard.length;i++)
      if(s.discard[i].cardId==="heaven-gate"){ s.deck.push(s.discard.splice(i,1)[0]); placed=true; break; }
    if(!placed) for(var k=0;k<s.deck.length;k++)
      if(s.deck[k].cardId==="heaven-gate"){ s.deck.push(s.deck.splice(k,1)[0]); placed=true; break; }
    log(placed?"天地合一 13 層：一劍開天門置於牌庫頂。":"天地合一 13 層：一劍開天門已在手牌。","big");
  }
  if(s.firstTurn){ s.firstTurn=false; }
  else { drawCard(sk);
    showPhaseBanner("抽牌階段", sk==="player" ? "sub" : "subNpc"); }
  /* 每回合選 1 名境界最低的弟子升一境；後手（NPC）第 3 回合、先手（玩家）第 7 回合多一次 */
  var extraPick = (sk==="npc" && G.round===3) || (sk==="player" && G.round===7);
  G.realmPicksLeft = realmEligible(sk).length ? (extraPick?2:1) : 0;
  if(extraPick && G.realmPicksLeft>1)
    log((sk==="player"?"先手第 7 回合":"後手第 3 回合")+"：本回合可升境界兩次。","big");
  G.phase = G.realmPicksLeft>0 ? "realm" : "action";
  showPhaseBanner(G.phase==="realm" ? "升境階段" : "行動階段",
    sk==="player" ? "sub" : "subNpc");
  render();
}
function endTurnEffects(sk){
  showPhaseBanner("回合結束", sk==="player" ? "sub" : "subNpc");
  var s=S(sk);
  var q=ch(sk,"qingluo");
  if(s.battle){
    var bc=ch(sk,s.battle);
    if(q && alive(q) && q.realm>=1 && alive(bc)){
      /* 山色入懷被動：回合結束戰場我方弟子回復 1、滿血改 +1 護甲；
         覺醒後被動強化為回復 2，溢出治療由 healChar 轉為等量護甲
         （滿血全轉 +2、只缺 1 血則回 1 並轉 1 護甲）。NPC 同規則。 */
      var mtnAmt=q.awakened?2:1;
      if(!q.awakened && bc.hp>=maxHp(bc)){ bc.armor+=1; if(window.__XM_FX__) window.__XM_FX__.heal(sk,bc.id,1,"armor"); log("山色入懷：戰場"+CHAR_BY_ID[bc.id].name+"滿血，+1 護甲。","sys"); }
      else { log("山色入懷：戰場弟子回復 "+mtnAmt+" 點。","sys"); healChar(sk,bc,mtnAmt); }
    }
    var b=ch(sk,"baiqin");
    if(b && s.battle==="baiqin" && alive(b) && b.realm>=1 && b.form==="falling-snow"){
      log("落雪劍意：白琴在戰場，回合結束 +1 層。","sys"); gainLayers(sk,1);
    }
  }
  /* 結界是獨立物件：青蘿重傷／換形態都不影響，結界在場就觸發。
     結界通用規則（2026-12-30）：除非卡面特別註明何時扣耐久，
     否則耐久固定在被動效果觸發時 -1——每個結界各自觸發：
     先結算該結界的回復再扣它 1 耐久，耐久 6 共觸發 6 次；
     即使戰場沒有目標（無我方弟子／弟子重傷），被動也會在
     觸發時點觸發、耐久照樣 -1，只是沒有回復對象
     （掌門受傷的同步扣除走 damageMaster）。 */
  barriersOf(sk).slice().forEach(function(bar){
    if(bar.id==="hu-jian-zhen") return; /* 護劍陣被動在弟子進場時觸發，不在回合結束 */
    var bc2=s.battle?ch(sk,s.battle):null;
    if(bc2&&alive(bc2)){ log("蒼翠結界：戰場弟子回復 2 點。","sys"); healChar(sk,bc2,2); }
    else log("蒼翠結界：戰場無我方弟子，被動照常觸發。","sys");
    reduceBarrier(sk,bar,1,"被動觸發");
  });
  /* 萬物生輝被動：我方回合結束全體弟子與掌門各回 3（不看戰場位置；
     形態被取代或青蘿重傷後 form 清除，被動自然失效） */
  if(q && alive(q) && q.realm>=1 && q.form==="vine-armor"){
    log("萬物生輝：我方每個角色回復 3 點生命。","sys");
    s.chars.forEach(function(c){ healChar(sk,c,3); });
    healMaster(sk,3);
  }
  if(s.masterFrozen){ s.masterFrozen=false;
    log(sideName(sk)+"的<b>掌門</b>冰凍解除，可再次出擊。","sys"); }
  s.chars.forEach(function(c){
    if(c.frozen){ c.frozen=false; log(sideName(sk)+"的"+CHAR_BY_ID[c.id].name+"冰凍解除。","sys"); }
    /* 封印到期：被封印方下個回合結束解除（人留在戰場，再下個己方
       回合開始照常回準備區；期間召喚物擠人／重傷已先解除者不在此列）。
       封自己人是在自己回合施加，sealedSkipExpiry 先跳過本回合結束，
       撐滿下個自己回合才到期。 */
    if(c.sealed&&c.sealedSkipExpiry){ c.sealedSkipExpiry=false; }
    else if(c.sealed){ c.sealed=false;
      log(CHAR_BY_ID[c.id].name+"的封印到期解除。","sys"); }
    if(c.down>0){ c.down-=1; if(c.down===0) c.reviveReady=true; }
  });
  var shadows=s.hand.filter(function(h){return h.shadow;});
  if(shadows.length){
    s.hand=s.hand.filter(function(h){return !h.shadow;});
    log("影畫卡回合結束消失（"+shadows.length+" 張）。","sys");
  }
  /* 靈火保留（2026-12-31）：回合結束未用靈火不歸零，保留至
     下個己方回合開始（雙方可見，masterSpiritHTML 顯示等待方保留量）；
     startTurn 照常重設 2（先手第一回合 1）、不累積，臨時火
     屆時到期消失。tempSpirit 先夾回 ≤ spirit 防漂移。 */
  s.tempSpirit=tempSpiritOf(s);
  if(s.spirit>0)
    log(sideName(sk)+"保留 "+s.spirit+" 點靈火至下個己方回合開始。","sys");
}
async function playerEndTurn(){
  if(G.busy||G.over||G.turn!=="player"||G.phase!=="action") return;
  G.busy=true; G.targeting=null;
  try{
    log("—— 你結束回合 ——","sys");
    endTurnEffects("player"); render();
    await tryPozhen("player");
    await sleep(650);
    if(checkOver()){
      if(onlineMode) await saveOnlineSnapshot("finished",null,null);
      return;
    }
    if(onlineMode){
      /* 連線：うしお回合開始（抽牌／靈火／升境次數照常結算）後存快照
         鎖定輸入，等うしお在聊天室一步一步送行動，輪詢依序演出 */
      log("—— うしお回合 ——","sys");
      startTurn("npc");
      await afterStartTurn("npc");
      G.busy=true;
      onlineStatus="waiting_ushio";
      render();
      showUshioWait("うしお思考中…");
      log("你的回合結束，對局已存到伺服器。うしお在聊天室思考下棋中——跟她說一聲，她會來行動。","sys");
      await saveOnlineSnapshot("waiting_ushio",null,null);
      startOnlinePolling();
      return;
    }
    log("—— 對方回合 ——","sys");
    startTurn("npc");
    await afterStartTurn("npc");
    await npcTurn();
    if(G.over) return;
    G.round+=1;
    log("—— 第 "+G.round+" 回合，你的回合 ——","sys");
    G.busy=false;
    startTurn("player");
    await afterStartTurn("player");
    if(G.phase==="realm") log("選擇一名境界最低的弟子提升境界"+(G.realmPicksLeft>1?"（本回合可升兩次）":"")+"。","sys");
  }catch(e){
    if(e===ABORT_ERR) return; /* 已回首頁／開新局，舊流程直接停 */
    /* 結算異常時把操作權還給玩家，避免畫面卡死點不動 */
    if(onlineMode&&G.turn==="npc"){
      log("連線保存異常，仍在等待うしお，稍後自動重試。","sys");
      G.busy=true; startOnlinePolling(); render(); return;
    }
    log("回合結算異常，已恢復你的回合。","sys");
    G.busy=false;
    if(!G.over){ G.round+=1; startTurn("player"); afterStartTurn("player"); }
    render();
  }
}

/* ================= NPC AI ================= */
function aiPickEnemyTarget(sk){
  var ek=other(sk);
  var cs=S(ek).chars.filter(targetable);
  if(!cs.length) return null;
  cs.sort(function(a,b){ return (a.hp+a.armor)-(b.hp+b.armor); });
  return cs[0];
}
function aiChooseAction(){
  var sk="npc", ek="player", s=S(sk), E=S(ek);
  var opts=[];
  s.hand.forEach(function(inst){
    if(!playableCheck(sk,inst).ok) return;
    var def=CARD_BY_ID[inst.cardId], C=ch(sk,def.char), score=-1, targets={}, choice=null;
    var enemyLow=aiPickEnemyTarget(sk);
    switch(def.id){
      case "jade-capital": case "ink-awaken": case "mountain-awaken": case "wanbao-awaken":
        score=92; break;
      case "thirteen": score=88; break;
      case "ink-dye": {
        /* 殘墨盡染不打墨寒自己，殘血顧慮只算其他我方弟子 */
        var ownLow=s.chars.filter(function(c){return alive(c)&&c.id!=="mohan"&&c.hp<=2;}).length;
        score=(s.masterHp>8 && ownLow<=1)?74:-1; break; }
      case "myriad": score=C.drum>=3?80:(C.form? -1:34); break;
      case "twelve-towers": {
        /* 打出即堅守式進場（2/6 站場）＋進場 +1 層：戰鬥區空著最划算，
           取代自家戰場弟子／保鑣價值略低；已在戰場且滿血、本回合
           +1 層已觸發時不浪費第二張 */
        if(C.form===def.id && C.hp>=maxHp(C) && s.battle===C.id && C.formUsed) score=-1;
        else {
          score=(C.form?46:58)+(C.hp<=maxHp(C)-3?12:0);
          if(s.battle!==C.id) score+=(s.battle||s.guard)?2:10;
          if(!C.formUsed) score+=6;
        }
        break; }
      case "falling-snow": case "smiling":
      case "cunning-merchant":
        score = (C.form===def.id && C.hp>=maxHp(C)) ? -1 : (C.form? 46 : 58) + (C.hp<=maxHp(C)-3?12:0);
        break;
      case "verdant": {
        /* 結界卡：生成耐久 6 的獨立結界＋入場指定我方弟子 +2 護甲
           ＋在場期間回合結束戰場回復 2（不佔形態、青蘿身材不變）。
           護甲優先給戰場弟子（正挨打），其次血＋甲最低者；零境
           不可被指定。無唯一標籤、可多個並存疊回復，第二個仍有
           價值但遞減；已有兩個以上且耐久都還高時不浪費（除非
           有人急需護甲）。 */
        var vCands=s.chars.filter(targetable).slice().sort(function(a,b){
          var va=(s.battle===a.id?30:0)+Math.max(0,7-(a.hp+a.armor))*3
            +effPow(a);
          var vb=(s.battle===b.id?30:0)+Math.max(0,7-(b.hp+b.armor))*3
            +effPow(b);
          return vb-va; });
        targets.t1=vCands[0]||C;
        var vNeed=s.battle || (targets.t1.hp+targets.t1.armor<=4);
        var vBarriers=barriersOf(sk);
        var vMinDur=vBarriers.length
          ? Math.min.apply(null,vBarriers.map(function(x){return x.durability;})) : 0;
        if(vBarriers.length>=2 && vMinDur>=5 && !(s.battle===targets.t1.id && targets.t1.hp+targets.t1.armor<=3))
          score=-1;
        else {
          score=vBarriers.length===0 ? 56 : (vBarriers.length===1 ? 48 : 40);
          if(vBarriers.length && vMinDur<=2) score+=6;
          if(s.battle===targets.t1.id) score+=6;
          if(targets.t1.hp+targets.t1.armor<=3) score+=6;
          if(!vNeed) score-=6;
        }
        break; }
      case "vine-armor": {
        /* 三境形態 3/8＋入場弟子與掌門各回 3＋回合結束被動各回 3：
           全隊缺血越多越值；已在形態且全隊近滿血不浪費第二張 */
        var missingVA=s.chars.reduce(function(sum,c){return sum+(alive(c)?maxHp(c)-c.hp:0);},0)
          +Math.min(3,Math.max(0,30-s.masterHp));
        score=(C.form===def.id && C.hp>=maxHp(C) && missingVA<3) ? -1
          : (C.form?50:60)+(missingVA>=6?10:(missingVA>=3?5:0))+(C.hp<=maxHp(C)-3?8:0);
        break; }
      case "snow-sword": score=62; break;
      case "vine-whip": {
        /* 追擊 +0/+3 護甲：無敵方弟子可指定不打；優先斬殺力量
           最高的可殺目標，否則打血量最低者。護甲能擋本次反擊——
           加甲後不被反擊打死加分，加甲仍會死扣分（換掉對方扣得少），
           青蘿殘血時護甲站場更值，戰鬥區空著進場站場也加分 */
        if(!enemyLow){ score=-1; break; }
        var vwPow=effPow(C);
        var vwKill=E.chars.filter(targetable)
          .filter(function(c){ return c.hp+c.armor<=vwPow; })
          .sort(function(a,b){ return effPow(b)-effPow(a); });
        targets.t1=vwKill[0]||enemyLow;
        score=56+(vwKill.length?14:0);
        var vwCounter=effPow(targets.t1);
        if(vwCounter>=C.hp+C.armor && vwCounter<C.hp+C.armor+3) score+=10;
        else if(vwCounter>=C.hp+C.armor+3) score-=vwKill.length?8:18;
        else if(C.hp<=3) score+=6;
        if(!s.battle && !s.guard) score+=4;
        break; }
      case "mercenary":
        /* 戰鬥區空著時保鑣守門＋反擊賺銀兩最划算；已有保鑣只是刷新，
           取代自家戰場弟子則要看值不值得。自家戰場弟子被封印時，
           保鑣擠人是唯一提前解套（被擠回準備區、封印解除），優先打出；
           被封印者越弱越急著解套。 */
        if(sealedBattleChar(sk)){
          var sealedOwnAI=sealedBattleChar(sk);
          score=72+(sealedOwnAI.hp<=2?6:0)
            -Math.min(8,effPow(sealedOwnAI)*2);
        }
        else score = s.guard ? 22 : (s.battle ? 36 : (E.battle||E.guard ? 68 : 60));
        break;
      case "heaven-gate": score=68; break;
      case "jade-sword":
        if(!enemyLow){ score=-1; break; }
        /* 追擊挑最低血目標；本次力量（白琴力量 +3）夠擊敗時
           額外 +1 層天地合一，加分優先打出收頭 */
        score=66+(effPow(C)+3>=enemyLow.hp+enemyLow.armor?10:0);
        targets.t1=enemyLow; break;
      case "vine-bind": {
        /* 藤縛：敵我任一弟子皆可指定（零境／重傷／已封印已排除，
           vineBindTargets），打出抽 1 張。逐一估值：
           敵準備區弱弟子拖進敵戰場站場挨打、換掉敵強戰場弟子更值；
           敵戰場弟子原地封印鎖住換人；我方坦克拖進／釘在自家戰場
           當牆（戰場空著最值，換掉自家戰場弟子扣分），我方脆皮
           封印站場估值低、不亂封自己人。 */
        var vbCands=vineBindTargets(sk);
        if(!vbCands.length){ score=-1; break; }
        var vbBest=null, vbBestVal=-999;
        vbCands.forEach(function(e){
          var c=e.c, tank=c.hp+c.armor, v;
          if(e.sk===ek&&E.battle!==c.id){
            var vbBattle=E.battle?ch(ek,E.battle):null;
            v=(3-c.realm)*7+Math.max(0,6-tank)*2-effPow(c)*3
              +(vbBattle?(effPow(vbBattle)-effPow(c))*3:4)
              +(E.guard?5:0);
          } else if(e.sk===ek){
            v=2+effPow(c)*2+Math.max(0,5-tank)*2;
          } else if(s.battle!==c.id){
            v=-14+tank*2+effPow(c)*2+(c.form?4:0)
              +(!s.battle&&!s.guard?8:(s.guard?2:-6));
          } else {
            v=-6+tank*1.5+effPow(c)+(c.form?3:0);
          }
          if(v>vbBestVal){ vbBestVal=v; vbBest=e; }
        });
        targets.t1=vbBest;
        score=Math.max(30,Math.min(84,50+vbBestVal));
        break; }
      case "frost": {
        /* 追加只能指定敵弟子（不能選掌門）；敵戰場空著時第一下
           打中掌門冰凍掌門、對方下回合全隊不能出擊，價值更高加分 */
        score=72+(!E.battle&&!E.guard&&!E.masterFrozen?8:0);
        var cand=E.chars.filter(function(c){return targetable(c)&&c.id!==E.battle&&!c.frozen;});
        cand.sort(function(a,b){return effPow(b)-effPow(a);});
        targets.t1=cand[0]||null; break; }
      case "leaf-knife": score=!enemyLow?-1:((enemyLow.hp+enemyLow.armor<=2)?84:52); targets.t1=enemyLow; break;
      case "pluck": { var amt=Math.min(7,totalDrum(sk));
        score=!enemyLow?-1:((enemyLow.hp+enemyLow.armor<=amt)?86:(amt>=3?56:30)); targets.t1=enemyLow; break; }
      case "shadow-step": {
        /* 先 +1 再轉移：墨寒 0 鼓舞也能交出（有效轉移量 +1） */
        var srcs=s.chars.filter(function(c){return targetable(c)&&(c.drum>0||c.id==="mohan");})
          .sort(function(a,b){return b.drum-a.drum;});
        var mohan=ch(sk,"mohan"), baiqin=ch(sk,"baiqin");
        if(srcs.length && (srcs[0].drum+(srcs[0].id==="mohan"?1:0))>=(s.instantUsed?2:1)){
          if(srcs[0].id!=="mohan" && targetable(mohan)){ targets.t1=srcs[0]; targets.t2=mohan; score=48; }
          else if(srcs[0].id==="mohan" && targetable(baiqin)){ targets.t1=mohan; targets.t2=baiqin; score=44; }
        } break; }
      case "spring": {
        /* 改版後擲骰成功給護甲，缺 2 血也值得打（回滿＋可能 +2 甲）；
           目標仍挑缺血最多者 */
        var hurt=s.chars.filter(function(c){return targetable(c)&&maxHp(c)-c.hp>=2;})
          .sort(function(a,b){return (maxHp(b)-b.hp)-(maxHp(a)-a.hp);});
        if(hurt.length){ targets.t1=hurt[0];
          score=(maxHp(hurt[0])-hurt[0].hp>=3)?60:54; } break; }
      case "herb-bag": {
        /* 青囊滿血復活一名重傷弟子：playableCheck 已擋無重傷。
           挑調息剩餘久、境界高、身材大的弟子；剩餘越久省下的
           回合越多分數越高，即將自然復活（reviveReady／剩 1 回合）
           價值較低但仍能提早站場出擊。 */
        var downs=reviveTargets(sk).slice().sort(function(a,b){
          return (b.down*10+b.realm*4+effPow(b)*2+maxHp(b))
               - (a.down*10+a.realm*4+effPow(a)*2+maxHp(a)); });
        if(downs.length){
          targets.t1=downs[0];
          score=Math.min(88, 64+Math.min(18,downs[0].down*6)+downs[0].realm*2
            +(downs.length>1?4:0));
        }
        break; }
      case "appraise": case "taibai": score=57; break;
      case "haggle": {
        /* playableCheck 已擋銀兩 <2；敵方沒手牌不打（白花 2 銀），
           敵手牌越多越值，銀兩剛好 2 時分數略低留給更急的牌 */
        if(E.hand.length===0) score=-1;
        else score=(ch(sk,"jiuniang").silver>=3?57:50)+(E.hand.length>=4?6:0);
        break; }
      case "mind-war": {
        /* 心理戰（三境、共花 10 銀依序兩段）：playableCheck 已擋銀 <10
           與無可指定敵弟子。第一段指定敵弟子不偷看玩家手牌——用公開
           資訊估成功率：每名弟子牌組共 8 張，扣掉棄牌堆已公開的該
           弟子牌，未見張數 k 散在玩家手牌＋牌庫共 U 張中，手牌 h 張
           至少一張該弟子牌的機率 p=1-Π(U-k-i)/(U-i)。第二段指定我方
           弟子看自己牌庫實數（自己的牌庫可知），有牌即成功（覺醒抽牌
           可能先抽走，張數越多越穩、只給小折扣）。兩段期望價值太低
           不浪費 10 銀；銀兩有餘裕、覺醒花銀抽牌、黑市形態彈射都加分，
           銀剛好 10–11 花完見底扣分。 */
        var j=ch(sk,"jiuniang");
        var unseen=E.hand.length+E.deck.length, pHand=E.hand.length;
        var foeBest=null, foeBestExp=-1;
        E.chars.filter(targetable).forEach(function(c){
          var seen=E.discard.filter(function(inst){
            return CARD_BY_ID[inst.cardId].char===c.id; }).length;
          var k=Math.max(0,8-seen), pNone=1;
          if(k===0||pHand===0) pNone=1;
          else if(unseen-k<pHand) pNone=0;
          else for(var i=0;i<pHand;i++) pNone*=(unseen-k-i)/(unseen-i);
          var val=18+effPow(c)*3+c.realm*2
            +(c.hp<=2?22:(c.hp<=4?8:0))+(E.battle===c.id?5:0);
          var exp=val*(1-pNone);
          if(exp>foeBestExp){ foeBestExp=exp; foeBest=c; }
        });
        var allyBest=null, allyBestExp=-1;
        s.chars.filter(targetable).forEach(function(c){
          var inDeck=s.deck.filter(function(inst){
            return !inst.token && !inst.shadow
              && CARD_BY_ID[inst.cardId].char===c.id; }).length;
          var p2=inDeck===0?0:(j.awakened&&inDeck===1?0.75:1);
          var val2=16+effPow(c)*3+c.realm*2+(s.battle===c.id?6:0)
            +(c.hp<=3?5:0);
          var exp2=val2*p2;
          if(exp2>allyBestExp){ allyBestExp=exp2; allyBest=c; }
        });
        if(!foeBest||!allyBest){ score=-1; break; }
        targets.t1=foeBest; targets.t2=allyBest;
        var expect=foeBestExp+allyBestExp;
        if(expect<16){ score=-1; break; }
        score=18+expect*0.9
          +(j.awakened?14:0)
          +(j.form==="black-market"?10:0)
          +(j.silver>=15?6:(j.silver<=11?-8:0))
          -((j.awakened&&s.hand.length>=8)?6:0);
        score=Math.min(92,Math.round(score));
        break; }
      case "spring-all": {
        /* 二擇一：有重傷弟子選復活，否則選回復（回復仍看缺血量，
           缺血太少不浪費 SSR；瞬發免費加分由下方 instant 規則給） */
        var anyDown=s.chars.some(function(c){return !alive(c);});
        if(anyDown){ choice="revive"; score=80; }
        else {
          choice="heal";
          var missing=s.chars.reduce(function(sum,c){return sum+(alive(c)?maxHp(c)-c.hp:0);},0);
          score=missing>=8?80:-1;
        }
        break; }
      case "black-market": {
        /* SSR形態 5/7（形態期間 +3/+3，非永久）＋拍下商品三選一，依場面挑最划算的一件。
           斬殺掌門優先；其次比較落櫻訣增益、5 點指定、全體 2 點的價值。 */
        score=(C.form==="black-market"?78:86);
        var foeAlive2=E.chars.filter(alive), ownAlive2=s.chars.filter(targetable);
        var buffT=ownAlive2.slice().sort(function(a,b){
          return (effPow(b)+(b.flash?-2:0)+(b.frozen?-3:0))
               - (effPow(a)+(a.flash?-2:0)+(a.frozen?-3:0)); })[0];
        var buffScore=buffT?30+effPow(buffT)*2:0;
        var blastT=foeAlive2.filter(targetable).slice().sort(function(a,b){
          var ka=(a.hp+a.armor<=5?40+effPow(a)*3:effPow(a));
          var kb=(b.hp+b.armor<=5?40+effPow(b)*3:effPow(b));
          return kb-ka; })[0];
        var blastScore=blastT?((blastT.hp+blastT.armor<=5)?55+effPow(blastT)*3:26):0;
        var masterScore=(E.masterHp+E.masterShield<=5)?200:30;
        var aoeKills=foeAlive2.filter(function(c){return c.hp+c.armor<=2;}).length;
        var aoeScore=foeAlive2.length*14+aoeKills*18;
        if(masterScore>=Math.max(buffScore,blastScore,aoeScore)){
          choice="auction-blast"; targets={master:true};
        } else if(blastScore>=Math.max(buffScore,aoeScore)){
          choice="auction-blast"; targets={t1:blastT};
        } else if(aoeScore>=buffScore){
          choice="auction-aoe"; targets={};
        } else {
          choice="auction-buff"; targets={t1:buffT};
        }
        break; }
      case "price-gouge": {
        /* 先花銀買牌共 2 次，銀不足即終止：買得到幾張值幾張；
           銀兩 0（奸商本色被動也補不到）時打出買不到牌，不打。
           買不滿 2 張時分數低於衍生牌，先賣手上衍生牌 +3 銀再買 */
        var room=10-s.hand.length;
        var jn=ch(sk,"jiuniang");
        var funds=jn.silver+((alive(jn)&&jn.form==="cunning-merchant")?1:0);
        var buys=Math.min(2,room,funds);
        score=buys<=0?-1:(50+buys*8);
        break; }
      case "true-sword": score=90; choice="zhan-di"; break;
      case "liu-zhuan": score=62; break;
      case "heng-jian": case "wan-jian":
        score=(C.form===def.id && C.hp>=maxHp(C)) ? -1 : 60; break;
      case "hu-jian-zhen": {
        var hzC=s.chars.filter(targetable);
        if(!hzC.length) score=-1;
        else { targets.t1=hzC[0]; score=58; }
        break; }
      case "zhan-di": case "zhan-tian": case "zhan-ren":
        score=S(sk).spirit>0?54:40; break;
      case "token-enemy-scry": case "token-ally-scry": case "token-draw-shuffle":
        /* 無靈火消耗、打出 +3 銀兩，優先賣出（也替坐地起價攢買牌銀） */
        score=90; break;
    }
    if(inst.shadow) score=-1; /* 影畫複製本回合已非免費，NPC 不打，避免鼓舞來回轉移 */
    else if(def.instant && !def.free && !s.instantUsed && score>0) score+=18; /* 免費瞬發優先利用（衍生牌不佔名額，不加分） */
    if(score>0) opts.push({kind:"card",inst:inst,targets:targets,choice:choice,score:score});
  });
  /* 出擊：全隊每回合只能出擊一次，AI 自行選擇由誰出擊 */
  s.chars.forEach(function(C){
    if(s.masterFrozen) return; /* 掌門被冰凍：全隊無法使用出擊動作（卡牌照打） */
    if(s.sortieUsed) return; /* 本回合已出擊 */
    if(!alive(C)||C.realm<1||C.frozen) return; /* 零境不能出擊 */
    /* 戰場被封印：只有被封印弟子自己能出擊（已在戰場），
       其他弟子出擊進場換不下他，不列入選項 */
    if(sealedBattleChar(sk) && s.battle!==C.id) return;
    var cost=C.flash?0:1;
    if(s.spirit<cost) return;
    /* 戰鬥牌進場不佔用出擊次數：已在戰場的角色同樣可出擊 */
    var score=38+effPow(C)*4;
    if(!E.battle && !E.guard) score+=26;           /* 門戶大開打掌門（保鑣守門不算） */
    if(!s.battle && !s.guard && (E.battle||E.guard)) score+=14; /* 需要人站場 */
    if(C.id==="mohan" && C.form==="myriad" && C.drum>=4) score=90;
    else if(C.id==="mohan" && C.drum>=3 && E.battle) score-=16; /* 留鼓舞給掠鋒 */
    if(C.id==="baiqin" && C.layers>=6 && C.hold && E.battle) score-=10; /* 可堅守省靈火 */
    opts.push({kind:"sortie",char:C,score:score});
  });
  /* 堅守（手動決策，不自動強制；白琴未滿 6 層不能堅守） */
  s.chars.forEach(function(C){
    if(!alive(C)||C.realm<1||!C.hold||C.frozen||s.battle===C.id) return; /* 零境／冰凍不能堅守；堅守不消耗出擊次數 */
    if(C.id==="baiqin" && C.layers<6) return;
    if(sealedBattleChar(sk)) return; /* 戰場被封印，堅守進場換不下被封印弟子 */
    var score=(s.battle||s.guard)?30:52;
    if(E.battle && effPow(ch(ek,E.battle))>=4) score+=8;
    opts.push({kind:"hold",char:C,score:score});
  });
  if(!opts.length) return null;
  opts.sort(function(a,b){return b.score-a.score;});
  return opts[0].score>20 ? opts[0] : null;
}
async function npcTurn(){
  await sleep(700);
  /* 升境界：每次選境界最低者，核心優先（白琴>墨寒>青蘿>九娘）；
     後手第 3 回合有兩次（G.realmPicksLeft 由 startTurn 設定） */
  while(G.realmPicksLeft>0){
    var elig=realmEligible("npc");
    if(!elig.length){ G.realmPicksLeft=0; break; }
    var prio=["baiqin","mohan","qingluo","jiuniang","shoujian"];
    elig.sort(function(a,b){return prio.indexOf(a.id)-prio.indexOf(b.id);});
    levelUp("npc",elig[0]); G.realmPicksLeft-=1; render(); await sleep(880); /* 等升境特效播完再行動 */
  }
  G.phase="action"; showPhaseBanner("行動階段","subNpc"); render();
  for(var step=0; step<14; step++){
    if(checkOver()) return;
    var act=aiChooseAction();
    if(!act) break;
    if(act.kind==="card") await playCard("npc",act.inst,act.targets,act.choice);
    else if(act.kind==="sortie") await sortie("npc",act.char);
    else if(act.kind==="hold"){ holdDeploy("npc",act.char); await sleep(500); }
    render();
    if(checkOver()) return;
    await sleep(620);
  }
  log("—— 對方結束回合 ——","sys");
  endTurnEffects("npc"); render();
  await tryPozhen("npc");
  await sleep(550);
}


/* ================= うしお連線對戰 =================
   對手是うしお本人（Muse 在聊天室思考下棋），不是 NPC AI：
   玩家回合照常即時操作；換牌確認／回合結束時把完整快照存到伺服器、
   鎖定輸入並顯示「うしお思考中」，每 2 秒輪詢うしお送出的行動，
   用既有引擎與演出依序執行，每步執行完存回新快照推進 revision。
   占卜（天機鏡／金算盤）與乾坤袋的抉擇不由 NPC 策略代打：結算暫停、
   pendingChoice 寫入快照，うしお讀局面後送 scryChoice／
   shuffleBackChoice 才繼續。非法行動不改變局面，原因寫入 lastError
   並維持等待，讓うしお修正重送。對局存伺服器，關閉再開可續打。 */
var onlineMode=false, onlineRevision=0, onlineStatus="none";
var onlinePollTimer=null, onlineExecuting=false, onlineCurrentItemId=null;
var onlinePendingChoice=null, onlinePendingResolver=null, onlinePendingAckId=null;
var onlineLastError=null, onlineLastResult=null, onlineLastComment=null;
var onlineSaveChain=Promise.resolve(), onlineFinishedSaved=false;
var onlineLastExecutedItemId=null, onlinePendingSaveRetry=null;
var npcDeckCountsOverride=null; /* 連線開局時うしお自組牌組（null＝固定各 1） */
var onlineDeckCustom=false;

function onlineApi(){ return window.__XM_ONLINE__||null; }
function oppName(){ return onlineMode?"うしお":"對方"; }

/* 被彈回首頁的修復：首頁 overlay 是頁面載入的預設畫面，頁面只要被
   外層重載（例如うしお行動存檔觸發的資料失效通知），玩家就會落在
   雲來客棧、得重新點進對戰。對策：開機時若有進行中的連線對局，
   直接回到對戰畫面續局（autoResumeOnlineOnBoot）；玩家自己按
   「回首頁（保留對局）」／開 NPC 局／進組牌時記下意圖，本次
   重載／重新打開就尊重意圖、留在首頁，不硬拉回對戰。意圖存
   後端資料庫（settings.online_home_intent，boot 帶入、變更經
   saveOnlineHomeIntent action 保存），不使用瀏覽器儲存。 */
var onlineHomeIntentFlag=!!((window.__XM_BOOT__||{}).onlineHomeIntent);
function setOnlineHomeIntent(on){
  onlineHomeIntentFlag=!!on;
  if(window.__XM_SAVE_HOME_INTENT__)
    window.__XM_SAVE_HOME_INTENT__(onlineHomeIntentFlag);
}
function onlineHomeIntent(){
  return onlineHomeIntentFlag;
}

function showUshioWait(text){
  if(!battleScreenVisible()) return; /* 回對戰畫面時 syncBattleOverlays 依狀態補顯 */
  var el=document.getElementById("ushioWait");
  if(!el) return;
  document.getElementById("ushioWaitText").textContent=text||"うしお思考中…";
  el.classList.add("show");
}
function hideUshioWait(){
  var el=document.getElementById("ushioWait");
  if(el) el.classList.remove("show");
}
function showUshioBubble(comment){
  if(!battleScreenVisible()) return;
  var el=document.getElementById("ushioBubble");
  if(!el||!comment) return;
  el.innerHTML='<span class="ushioBubbleName">うしお</span>'+esc(comment);
  el.classList.add("show");
}
function hideUshioBubble(){
  var el=document.getElementById("ushioBubble");
  if(el) el.classList.remove("show");
}

/* うしお合法行動提示：隨快照上傳，讓うしお在聊天室讀局面時直接看到
   現在能升誰、哪些牌能打（含合法目標與二選一）、能出擊／堅守誰，
   以及不能打的原因。合法性最終仍由執行時的引擎驗證把關。 */
function ushioTargetOptions(def){
  function list(sk,filter){
    return S(sk).chars.filter(filter).map(function(c){
      return {side:sk==="npc"?"ushio":"player",charId:c.id,
        name:CHAR_BY_ID[c.id].name};
    });
  }
  switch(def.target){
    case "enemyChar": return {target:list("player",targetable)};
    case "anyChar": return {target:vineBindTargets("npc").map(function(e){
        return {side:e.sk==="npc"?"ushio":"player",charId:e.c.id,
          name:CHAR_BY_ID[e.c.id].name,
          inBattle:S(e.sk).battle===e.c.id}; }),
      note:"藤縛可指定敵我任一弟子（side: player=玩家弟子／ushio=うしお弟子；零境／重傷／已封印不可指定）：準備區弟子拖進所屬方戰場封印（所屬方戰場已有弟子時交換位置），已在戰場（inBattle）原地封印；封印持續到下個該方回合結束，打出後抽 1 張"};
    case "allyChar": return {target:list("npc",targetable)};
    case "shadowStep": return {
      target:list("npc",function(c){return targetable(c)&&(c.drum>0||c.id==="mohan");}),
      target2:list("npc",targetable),
      note:"打出時墨寒先 +1 鼓舞，再把 target 的全部鼓舞轉給 target2（target 為墨寒時含剛獲得的 1 點，墨寒 0 鼓舞也可當 target）；兩者不可同一人"};
    case "frostSecond": return {
      target:list("player",function(c){
        return targetable(c)&&c.id!==S("player").battle; }),
      optional:true,note:"寒霜打出時墨寒先 +2 護甲再攻擊（反擊先扣護甲）；target 是追加 2 點法術＋冰凍的對象，可不指定（target 省略）"};
    case "downAllyChoice": return {target:reviveTargets("npc").map(function(c){
      return {side:"ushio",charId:c.id,name:CHAR_BY_ID[c.id].name}; })};
    case "mindWar": return {
      target:list("player",targetable),
      target2:list("npc",targetable),
      note:"心理戰依序發動、共花 10 銀（不需 choice）：target 指定敵方（玩家）已登場弟子——玩家手牌中有其專屬牌則隨機一張洗回其牌庫（不公開是哪張）、該弟子 -2/-2（非永久，重傷後恢復），沒有則失敗；target2 指定我方（うしお）已登場弟子——牌庫中有其專屬牌則抽一張到手牌、該弟子 +2/+2（同樣非永久，重傷後恢復），沒有則失敗；任一段失敗不給數值變化、該段 5 銀照扣"};
    case "springAllChoice": return {
      choices:S("npc").chars.some(function(c){return !alive(c);})
        ?["heal","revive"]:["heal"],
      note:"heal 全體回復 5／revive 重傷弟子半血復活"};
    case "blackMarketChoice": return {
      choices:["auction-buff","auction-blast","auction-aoe"],
      note:"auction-buff 需 target 我方弟子 +3/+3 一閃；auction-blast 需 target 敵弟子或 {master:true} 打掌門 5 點；auction-aoe 敵全體 2 點免目標",
      target:list("npc",targetable),targetEnemy:list("player",targetable)};
    default: return {};
  }
}
function computeUshioHints(){
  if(!G||!G.started) return null;
  var s=S("npc");
  var hints={awaiting:null};
  if(G.over){ hints.awaiting="finished"; return hints; }
  if(G.awaitUshioMulligan){
    hints.awaiting="mulligan";
    hints.mulliganHand=s.hand.map(function(inst){
      var def=CARD_BY_ID[inst.cardId];
      return {uid:inst.uid,cardId:inst.cardId,name:def.name,
        char:def.char,realm:def.realm,type:def.type,desc:def.desc};
    });
    hints.note="送 mulligan，uids 為要換掉的牌（可空陣列不換）";
    return hints;
  }
  if(G.turn!=="npc"){ hints.awaiting="playerTurn"; return hints; }
  hints.spirit=s.spirit; hints.tempSpirit=tempSpiritOf(s); hints.instantUsed=s.instantUsed;
  hints.playerSpirit=S("player").spirit; /* 玩家保留靈火（回合結束不歸零，雙方可見） */
  hints.sortieUsed=s.sortieUsed; hints.realmPicksLeft=G.realmPicksLeft;
  if(G.phase==="realm"){
    hints.awaiting="upgrade";
    hints.upgradeEligible=realmEligible("npc").map(function(c){
      return {charId:c.id,name:CHAR_BY_ID[c.id].name,realm:c.realm}; });
    hints.note="先送 upgrade 升境（共 "+G.realmPicksLeft+" 次），升完才能出牌／出擊";
    return hints;
  }
  hints.awaiting="action";
  hints.playable=[]; hints.unplayable=[];
  s.hand.forEach(function(inst){
    var def=CARD_BY_ID[inst.cardId];
    var entry={uid:inst.uid,cardId:inst.cardId,name:def.name,char:def.char,
      realm:def.realm,type:def.type,desc:def.desc,
      cost:effectiveCost("npc",def),shadow:!!inst.shadow,token:!!inst.token};
    var chk=playableCheck("npc",inst);
    if(chk.ok){
      var opts=ushioTargetOptions(def);
      for(var k in opts) entry[k]=opts[k];
      hints.playable.push(entry);
    } else {
      entry.reason=chk.reason;
      hints.unplayable.push(entry);
    }
  });
  hints.sortieOptions=s.chars.filter(function(c){
    return alive(c)&&c.realm>=1&&!c.frozen&&!s.masterFrozen&&!s.sortieUsed
      &&s.spirit>=(c.flash?0:1)
      &&(!sealedBattleChar("npc")||s.battle===c.id);
  }).map(function(c){ return {charId:c.id,name:CHAR_BY_ID[c.id].name,
    pow:effPow(c),flash:!!c.flash,drum:c.drum}; });
  hints.holdOptions=s.chars.filter(function(c){
    return alive(c)&&c.realm>=1&&c.hold&&!c.frozen&&s.battle!==c.id
      &&!(c.id==="baiqin"&&c.layers<6) /* 白琴未滿 6 層不能堅守 */
      &&!sealedBattleChar("npc");
  }).map(function(c){ return {charId:c.id,name:CHAR_BY_ID[c.id].name}; });
  hints.note="一步一送：playCard（uid＋target/target2/choice）／sortie／hold（charId）／endTurn；每步可附 comment";
  return hints;
}

function onlineSnapshot(){
  var g=JSON.parse(JSON.stringify(G));
  delete g.targeting;
  var logEl=document.getElementById("log");
  var entries=[];
  if(logEl){
    for(var i=0;i<logEl.children.length;i++){
      var d=logEl.children[i];
      entries.push({html:d.innerHTML,
        cls:d.className.replace(/^e\s*/,"")});
    }
  }
  return {v:1,g:g,uidSeq:uidSeq,log:entries.slice(-90),
    pendingChoice:onlinePendingChoice,lastError:onlineLastError,
    lastResult:onlineLastResult,lastComment:onlineLastComment,
    hints:computeUshioHints()};
}

/* 保存快照（串行化，避免快速連續保存亂序）。ackId 表示該うしお行動
   已執行完畢、從伺服器佇列移除。 */
function saveOnlineSnapshot(status,ackId,expectedRevision){
  var api=onlineApi();
  if(!api||!onlineMode) return Promise.resolve(null);
  var state=JSON.stringify(onlineSnapshot());
  onlineSaveChain=onlineSaveChain.then(function(){
    return api.save(status,state,ackId||null,
      expectedRevision!=null?expectedRevision:null).then(function(res){
      if(res&&res.saved){ onlineRevision=res.revision; onlineStatus=status; }
      else if(res){ onlineRevision=res.revision;
        log("連線對局保存未成功（"+(res.reason||"未知原因")+"），稍後自動重試。","sys"); }
      return res;
    }).catch(function(){
      log("連線對局保存失敗（網路？），稍後自動重試。","sys");
      return null;
    });
  });
  return onlineSaveChain;
}

function onlineErr(reason){ var e=new Error(reason); e.onlineError=reason; return e; }

function resolveUshioTarget(t,expectSide){
  if(!t||!t.charId) throw onlineErr("缺少指定目標（target.charId）");
  var sk=(t.side==="ushio"||t.side==="npc")?"npc":"player";
  if(expectSide&&sk!==expectSide)
    throw onlineErr("目標陣營不對：這張牌要指定"+(expectSide==="npc"?"我方":"敵方")+"弟子");
  var C=ch(sk,t.charId);
  if(!C) throw onlineErr("找不到弟子 "+t.charId);
  return {sk:sk,C:C};
}

/* 依卡牌 target 規格驗證うしお的指定與抉擇，組出引擎 targets/choice。
   非法直接丟 onlineErr，局面不動。 */
function buildUshioPlayArgs(def,action){
  var targets={},choice=null;
  function needTargetable(t,expectSide,label){
    var r=resolveUshioTarget(t,expectSide);
    if(!targetable(r.C))
      throw onlineErr((label||"指定目標")+"不可被指定（零境未登場／重傷調息中）："
        +CHAR_BY_ID[r.C.id].name);
    return r.C;
  }
  switch(def.target){
    case "enemyChar":
      targets.t1=needTargetable(action.target,"player"); break;
    case "anyChar": {
      /* 藤縛敵我皆可：target.side 決定所屬方（player=玩家弟子、
         ushio=うしお弟子），準備區或戰場皆可 */
      var vr=resolveUshioTarget(action.target,null);
      if(!targetable(vr.C))
        throw onlineErr("藤縛目標不可被指定（零境未登場／重傷調息中）："
          +CHAR_BY_ID[vr.C.id].name);
      var ve=vineBindTargets("npc").filter(function(e){
        return e.sk===vr.sk&&e.c===vr.C; })[0];
      if(!ve)
        throw onlineErr("藤縛不能指定已封印的弟子，或所屬方戰場已被封印時不能再拖入準備區弟子");
      targets.t1=ve; break; }
    case "allyChar":
      targets.t1=needTargetable(action.target,"npc"); break;
    case "shadowStep": {
      var src=needTargetable(action.target,"npc","踏影交出鼓舞者");
      var dst=needTargetable(action.target2,"npc","踏影接收鼓舞者");
      if(src===dst) throw onlineErr("踏影的交出與接收不可同一人");
      if(src.drum<=0 && src.id!=="mohan") throw onlineErr(CHAR_BY_ID[src.id].name+"沒有鼓舞可轉移（墨寒先 +1，0 鼓舞可當交出者）");
      targets.t1=src; targets.t2=dst; break; }
    case "frostSecond":
      if(action.target&&action.target.charId){
        var ft=needTargetable(action.target,"player","寒霜追加目標");
        if(ft.id===S("player").battle)
          throw onlineErr("寒霜追加不能指定敵方戰場弟子（第一下已打他）");
        targets.t1=ft;
      } else targets.t1=null;
      break;
    case "downAllyChoice": {
      var r2=resolveUshioTarget(action.target,"npc");
      if(reviveTargets("npc").indexOf(r2.C)<0)
        throw onlineErr("青囊只能指定重傷調息中一境以上的我方弟子");
      targets.t1=r2.C; break; }
    case "mindWar":
      if(action.choice)
        throw onlineErr("心理戰已改依序發動兩段（共 10 銀），不需 choice：請送 target 指定敵方（玩家）弟子、target2 指定我方（うしお）弟子");
      targets.t1=needTargetable(action.target,"player","心理戰第一段目標");
      targets.t2=needTargetable(action.target2,"npc","心理戰第二段目標");
      break;
    case "springAllChoice":
      if(action.choice!=="heal"&&action.choice!=="revive")
        throw onlineErr("萬木逢春需 choice: heal 或 revive");
      if(action.choice==="revive"
          &&!S("npc").chars.some(function(c){return !alive(c);}))
        throw onlineErr("目前沒有重傷弟子可復活，萬木逢春請選 heal");
      choice=action.choice; break;
    case "blackMarketChoice":
      if(action.choice==="auction-buff"){
        targets.t1=needTargetable(action.target,"npc","落櫻訣目標");
      } else if(action.choice==="auction-blast"){
        if(action.target&&action.target.master) targets.master=true;
        else targets.t1=needTargetable(action.target,"player","誅仙劍目標");
      } else if(action.choice!=="auction-aoe"){
        throw onlineErr("黑市之主需 choice: auction-buff／auction-blast／auction-aoe");
      }
      choice=action.choice; break;
    default:
      break;
  }
  return {targets:targets,choice:choice};
}

/* 執行一步うしお行動。回傳 {nextStatus, summary}；非法丟 onlineErr。 */
async function executeUshioAction(action){
  var s=S("npc");
  if(onlinePendingChoice
      &&action.type!=="scryChoice"&&action.type!=="shuffleBackChoice")
    throw onlineErr("正在等待抉擇（"+(onlinePendingChoice.label||onlinePendingChoice.kind)
      +"），請先送 "+(onlinePendingChoice.kind==="scry"?"scryChoice":"shuffleBackChoice"));
  switch(action.type){
    case "mulligan": {
      if(!G.awaitUshioMulligan)
        throw onlineErr("現在不是換牌階段（或已換過牌）");
      var uids=action.uids||[];
      var seen={},marked=[];
      for(var i=0;i<uids.length;i++){
        if(seen[uids[i]]) throw onlineErr("換牌清單有重複 uid "+uids[i]);
        seen[uids[i]]=1;
        var inst=s.hand.filter(function(h){return h.uid===uids[i];})[0];
        if(!inst) throw onlineErr("手牌中沒有 uid "+uids[i]+" 的牌");
        marked.push(inst);
      }
      mulliganSwap("npc",marked,true);
      G.awaitUshioMulligan=false;
      log(marked.length?("換牌階段：うしお換掉 "+marked.length+" 張。")
        :"換牌階段：うしお不換牌，保留起手。","np");
      log("—— 第 1 回合，你的回合 ——","sys");
      startTurn("player");
      await afterStartTurn("player");
      if(G.phase==="realm")
        log("選擇一名零境弟子提升至一境（點發光弟子）。","sys");
      return {nextStatus:"waiting_player",
        summary:"うしお換牌完成（換 "+marked.length+" 張），玩家第一回合開始"};
    }
    case "upgrade": {
      if(G.turn!=="npc"||G.phase!=="realm"||G.realmPicksLeft<=0)
        throw onlineErr("現在不是うしお的升境階段");
      var C=realmEligible("npc").filter(function(c){
        return c.id===action.charId; })[0];
      if(!C) throw onlineErr("只能升境界最低的弟子："
        +realmEligible("npc").map(function(c){
          return CHAR_BY_ID[c.id].name; }).join("、"));
      levelUp("npc",C);
      G.realmPicksLeft-=1;
      if(G.realmPicksLeft<=0||!realmEligible("npc").length){
        G.realmPicksLeft=0; G.phase="action";
        showPhaseBanner("行動階段","subNpc");
      }
      render(); await sleep(700);
      return {nextStatus:"waiting_ushio",
        summary:CHAR_BY_ID[C.id].name+"提升至"+REALM_TXT[C.realm]
          +(G.phase==="realm"?"（還有一次升境）":"，進入行動階段")};
    }
    case "playCard": {
      if(G.turn!=="npc"||G.phase!=="action")
        throw onlineErr(G.phase==="realm"
          ?"還在升境階段，先送 upgrade":"現在不是うしお的行動階段");
      var pinst=s.hand.filter(function(h){return h.uid===action.uid;})[0];
      if(!pinst) throw onlineErr("うしお手牌中沒有 uid "+action.uid+" 的牌");
      var def=CARD_BY_ID[pinst.cardId];
      var chk=playableCheck("npc",pinst);
      if(!chk.ok) throw onlineErr("「"+def.name+"」現在不能打出："+chk.reason);
      var args=buildUshioPlayArgs(def,action);
      await playCard("npc",pinst,args.targets,args.choice);
      render();
      return {nextStatus:G.over?"finished":"waiting_ushio",
        summary:"打出「"+def.name+"」"};
    }
    case "sortie": {
      if(G.turn!=="npc"||G.phase!=="action")
        throw onlineErr("現在不是うしお的行動階段");
      var sc=ch("npc",action.charId);
      if(!sc) throw onlineErr("找不到弟子 "+action.charId);
      if(s.masterFrozen) throw onlineErr("うしお掌門被冰凍，全隊無法出擊");
      if(s.sortieUsed) throw onlineErr("本回合已出擊過（全隊每回合一次）");
      if(!alive(sc)) throw onlineErr(CHAR_BY_ID[sc.id].name+"重傷調息中，無法出擊");
      if(sc.realm<1) throw onlineErr(CHAR_BY_ID[sc.id].name+"零境尚未上場，無法出擊");
      if(sc.frozen) throw onlineErr(CHAR_BY_ID[sc.id].name+"被冰凍，無法出擊");
      if(sealedBattleChar("npc")&&s.battle!==sc.id)
        throw onlineErr("戰場被封印，無法換下被封印弟子出擊");
      if(s.spirit<(sc.flash?0:1)) throw onlineErr("靈火不足，無法出擊");
      await sortie("npc",sc);
      render();
      return {nextStatus:G.over?"finished":"waiting_ushio",
        summary:CHAR_BY_ID[sc.id].name+"出擊"};
    }
    case "hold": {
      if(G.turn!=="npc"||G.phase!=="action")
        throw onlineErr("現在不是うしお的行動階段");
      var hc=ch("npc",action.charId);
      if(!hc) throw onlineErr("找不到弟子 "+action.charId);
      if(!alive(hc)||hc.realm<1) throw onlineErr(CHAR_BY_ID[hc.id].name+"尚未上場或重傷中，無法堅守");
      if(hc.id==="baiqin"&&hc.layers<6) throw onlineErr("白琴天地合一未滿 6 層，尚無堅守（累積 6 層獲得，手動進場）");
      if(!hc.hold) throw onlineErr(CHAR_BY_ID[hc.id].name+"目前沒有堅守可用");
      if(hc.frozen) throw onlineErr(CHAR_BY_ID[hc.id].name+"被冰凍，無法堅守");
      if(s.battle===hc.id) throw onlineErr(CHAR_BY_ID[hc.id].name+"已在戰場");
      if(sealedBattleChar("npc")) throw onlineErr("戰場被封印，無法堅守進場");
      holdDeploy("npc",hc);
      render(); await sleep(450);
      return {nextStatus:"waiting_ushio",
        summary:CHAR_BY_ID[hc.id].name+"堅守部署"};
    }
    case "endTurn": {
      if(G.turn!=="npc")
        throw onlineErr("現在不是うしお的回合");
      if(G.phase==="realm")
        throw onlineErr("還在升境階段，先送 upgrade 升境完才能結束回合");
      if(G.phase!=="action")
        throw onlineErr("現在不能結束回合（phase="+G.phase+"）");
      log("—— うしお結束回合 ——","sys");
      endTurnEffects("npc"); render();
      await tryPozhen("npc");
      await sleep(550);
      if(checkOver()) return {nextStatus:"finished",summary:"對局結束"};
      G.round+=1;
      log("—— 第 "+G.round+" 回合，你的回合 ——","sys");
      startTurn("player");
      await afterStartTurn("player");
      if(G.phase==="realm")
        log("選擇一名境界最低的弟子提升境界"
          +(G.realmPicksLeft>1?"（本回合可升兩次）":"")+"。","sys");
      return {nextStatus:"waiting_player",
        summary:"うしお結束回合，玩家第 "+G.round+" 回合開始"};
    }
    case "scryChoice": {
      /* 續局後 pendingChoice 已還原、但結算流程不在記憶體：直接套用 */
      if(!onlinePendingChoice||onlinePendingChoice.kind!=="scry")
        throw onlineErr("目前沒有等待中的占卜抉擇");
      var peekUids=onlinePendingChoice.peek.map(function(p){return p.uid;});
      var sel=action.selectedUids||[], ord=action.orderedUids||[];
      for(var j=0;j<sel.length;j++)
        if(peekUids.indexOf(sel[j])<0)
          throw onlineErr("selectedUids 含不在占卜揭示中的 uid "+sel[j]);
      for(var k=0;k<ord.length;k++){
        if(peekUids.indexOf(ord[k])<0)
          throw onlineErr("orderedUids 含不在占卜揭示中的 uid "+ord[k]);
        if(sel.indexOf(ord[k])>=0)
          throw onlineErr("orderedUids 含已洗回的 uid "+ord[k]+"（洗回的牌不參與排序）");
      }
      var targetSk=onlinePendingChoice.targetSide==="ushio"?"npc":"player";
      var ts=S(targetSk);
      var peek=onlinePendingChoice.peek.map(function(p){
        return ts.deck.filter(function(d){return d.uid===p.uid;})[0];
      });
      if(peek.some(function(p){return !p;}))
        throw onlineErr("占卜揭示的牌已不在牌庫頂，無法結算");
      var idx=sel.map(function(u){return peekUids.indexOf(u);});
      var orderIdx=action.orderedUids
        ? ord.map(function(u){return peekUids.indexOf(u);}) : null;
      var label=onlinePendingChoice.label;
      var reordered=scryReordered(peek,idx,orderIdx);
      var selected=applyScry(targetSk,peek,idx,orderIdx);
      onlinePendingChoice=null;
      log("<b>"+label+"</b>：うしお查看"+(targetSk==="npc"?"自己":"你的")
        +"牌庫頂 "+peek.length+" 張，洗回 "+selected.length+" 張，其餘"
        +(reordered?"依調整後順序":"")+"留在牌庫頂。","big");
      render(); await sleep(400);
      return {nextStatus:"waiting_ushio",summary:label+"占卜結算完成"};
    }
    case "shuffleBackChoice": {
      if(!onlinePendingChoice||onlinePendingChoice.kind!=="shuffleBack")
        throw onlineErr("目前沒有等待中的乾坤袋抉擇");
      var pick=s.hand.filter(function(h){return h.uid===action.uid;})[0];
      if(!pick) throw onlineErr("うしお手牌中沒有 uid "+action.uid+" 的牌");
      s.hand=s.hand.filter(function(h){return h.uid!==pick.uid;});
      s.deck.splice(rand(s.deck.length+1),0,pick);
      onlinePendingChoice=null;
      log("<b>乾坤袋</b>：うしお將 1 張手牌洗回自己牌庫。","big");
      render(); await sleep(400);
      return {nextStatus:"waiting_ushio",summary:"乾坤袋結算完成"};
    }
    default:
      throw onlineErr("未知行動類型 "+action.type);
  }
}

function displayUshioComment(action){
  if(action&&action.comment){
    onlineLastComment=action.comment;
    showUshioBubble(action.comment);
    log("うしお：「"+esc(action.comment)+"」","np");
  }
}

async function executeUshioQueueItem(item){
  if(onlineExecuting) return;
  onlineExecuting=true;
  onlineCurrentItemId=item.id;
  var action=item.action||{};
  var nextStatus="waiting_ushio";
  try{
    displayUshioComment(action);
    var result=await executeUshioAction(action);
    nextStatus=result.nextStatus;
    onlineLastError=null;
    onlineLastResult={action:action.type,summary:result.summary,
      at:new Date().toISOString()};
  }catch(e){
    if(e===ABORT_ERR){ onlineExecuting=false; onlineCurrentItemId=null; return; }
    var reason=(e&&e.onlineError)||("執行異常："+(e&&e.message||e));
    onlineLastError={action:action.type,reason:reason,
      at:new Date().toISOString()};
    log("うしお的行動無效："+esc(reason)+"（局面不變，等她修正重送）","sys");
    nextStatus=G&&G.over?"finished":"waiting_ushio";
  }
  var ackId=onlinePendingAckId||item.id;
  onlinePendingAckId=null;
  onlineCurrentItemId=null;
  if(nextStatus==="waiting_player"||nextStatus==="finished"){
    G.busy=false; hideUshioWait(); stopOnlinePolling();
  } else {
    G.busy=true;
    showUshioWait(G.awaitUshioMulligan?"うしお換牌思考中…":"うしお思考中…");
  }
  render();
  onlineLastExecutedItemId=item.id;
  var savedRes=await saveOnlineSnapshot(nextStatus,ackId,onlineRevision);
  for(var retry=0;retry<2&&!(savedRes&&savedRes.saved);retry++){
    await sleep(1200);
    savedRes=await saveOnlineSnapshot(nextStatus,ackId,onlineRevision);
  }
  if(!(savedRes&&savedRes.saved)){
    /* 保存仍失敗：記住待補存，輪詢只補存不重複執行同一步 */
    onlinePendingSaveRetry={status:nextStatus,ackId:ackId,itemId:item.id};
    if(nextStatus!=="waiting_ushio") startOnlinePolling();
  }
  if(nextStatus==="finished") onlineFinishedSaved=true;
  onlineExecuting=false;
  refreshOnlineEntry();
}

/* 占卜／乾坤袋暫停點：pendingChoice 已寫入快照並 ack 當前行動，
   等うしお送抉擇行動（輪詢交付）。非法抉擇寫 lastError 後繼續等。 */
function waitForUshioChoice(types){
  return new Promise(function(resolve){
    onlinePendingResolver={types:types,resolve:resolve};
  });
}
async function awaitUshioPendingChoice(validate){
  for(;;){
    var delivered=await waitForUshioChoice(
      [onlinePendingChoice.kind==="scry"?"scryChoice":"shuffleBackChoice"]);
    var action=delivered.action;
    var problem=validate(action);
    if(!problem){
      onlinePendingAckId=delivered.id;
      displayUshioComment(action);
      onlineLastError=null;
      return action;
    }
    onlineLastError={action:action.type,reason:problem,
      at:new Date().toISOString()};
    log("うしお的抉擇無效："+esc(problem)+"（等她修正重送）","sys");
    await saveOnlineSnapshot("waiting_ushio",delivered.id,onlineRevision);
  }
}

function startOnlinePolling(){
  stopOnlinePolling();
  onlinePollTick();
  onlinePollTimer=setInterval(onlinePollTick,2000);
}
function stopOnlinePolling(){
  if(onlinePollTimer){ clearInterval(onlinePollTimer); onlinePollTimer=null; }
}
async function onlinePollTick(){
  var api=onlineApi();
  if(!api||!onlineMode) return;
  var row;
  try{ row=await api.poll(); }catch(e){ return; }
  if(!onlineMode) return;
  if(row.status==="none"){
    stopOnlinePolling(); hideUshioWait();
    log("連線對局已被清除。","sys");
    return;
  }
  onlineRevision=row.revision;
  var item=row.queue&&row.queue[0];
  if(onlinePendingResolver){
    if(item){
      if(onlinePendingResolver.types.indexOf(item.action.type)>=0){
        var resolver=onlinePendingResolver;
        onlinePendingResolver=null;
        resolver.resolve(item);
      } else if(!onlineExecuting||true){
        /* 等抉擇時送了別的行動：拒絕並寫 lastError，不打斷等待 */
        onlineLastError={action:item.action.type,
          reason:"正在等待抉擇（"+(onlinePendingChoice
            ?(onlinePendingChoice.label||onlinePendingChoice.kind):"")
            +"），請先送抉擇行動",
          at:new Date().toISOString()};
        log("うしお的行動無效："+esc(onlineLastError.reason),"sys");
        await saveOnlineSnapshot("waiting_ushio",item.id,onlineRevision);
      }
    }
    return;
  }
  if(onlineExecuting) return;
  if(item&&onlinePendingSaveRetry&&item.id===onlinePendingSaveRetry.itemId){
    var retrySave=onlinePendingSaveRetry;
    var res=await saveOnlineSnapshot(retrySave.status,retrySave.ackId,onlineRevision);
    if(res&&res.saved){
      onlinePendingSaveRetry=null;
      if(retrySave.status!=="waiting_ushio") stopOnlinePolling();
      refreshOnlineEntry();
    }
    return;
  }
  if(item){ executeUshioQueueItem(item); return; }
  /* 本地已進入等待、伺服器卻還停在玩家回合（保存曾失敗）：補存快照 */
  if(onlineStatus==="waiting_ushio"&&row.status==="waiting_player"){
    await saveOnlineSnapshot("waiting_ushio",null,null);
  }
}

function refreshOnlineEntry(){
  var api=onlineApi();
  var sub=document.getElementById("onlineEntrySub");
  if(!api||!sub) return;
  api.load().then(function(row){
    if(!row) return;
    var deckTxt=row.ushioDeckCustom
      ?"うしお使用自組牌組（內容不公開）"
      :"うしお尚未設定自組牌組，使用固定牌組（每位角色 8 種各 1 張）";
    if(row.status==="waiting_player"||row.status==="waiting_ushio"){
      var round=1;
      try{ round=JSON.parse(row.state).g.round||1; }catch(e){}
      sub.textContent="進行中：第 "+round+" 回合，點此續打同一局（"
        +(row.status==="waiting_ushio"
          ?"等待うしお行動中":"輪到你行動")
        +"）。對手是うしお本人，"+deckTxt+"。";
    } else if(row.status==="finished"){
      sub.textContent="上一局已結束，點此開新局。對手是うしお本人（Muse），"
        +deckTxt+"；你的回合結束後換她在聊天室思考下棋。";
    } else {
      sub.textContent="對手是うしお本人（Muse），不是 NPC。你的回合照常打，"
        +"回合結束後換うしお在聊天室思考下棋，需稍等她行動。"
        +deckTxt+"，你用目前啟用的牌組槽。";
    }
  }).catch(function(){});
}

function hideAllOverlaysForOnline(){
  ["startOverlay","overOverlay","deckOverlay"].forEach(function(id){
    document.getElementById(id).classList.remove("show");
  });
  hideChoice(); hideRules(); closeRoster(); closeTags();
}

async function startOnlineGame(){
  var api=onlineApi();
  if(!api){ showDeployToast("連線對戰暫時無法連上伺服器"); return; }
  var row;
  try{ row=await api.load(); }
  catch(e){ showDeployToast("連線對戰暫時無法連上伺服器"); return; }
  if((row.status==="waiting_player"||row.status==="waiting_ushio")
      &&row.state){
    resumeOnlineMatch(row);
    return;
  }
  if(!deckValid()){ openDeck(); return; }
  clearCardPreview();
  gameSeq++;
  cancelPendingChoice();
  hideAllOverlaysForOnline();
  setOnlineHomeIntent(false);
  document.getElementById("log").innerHTML="";
  onlineMode=true;
  onlineDeckCustom=!!row.ushioDeckCustom;
  npcDeckCountsOverride=row.ushioDeckCustom?row.ushioDeck:null;
  onlinePendingChoice=null; onlinePendingResolver=null;
  onlineLastError=null; onlineLastResult=null; onlineLastComment=null;
  onlineFinishedSaved=false;
  resetGame();
  G.started=true;
  pileMarkShuffle("player"); pileMarkShuffle("npc"); /* 開局洗牌抖動 */
  sfxDrawOpening(); /* 開局發牌聲（適量三聲） */
  /* 白琴開局自動一境：入場語音播一條（續局走 resumeOnlineMatch，
     不經這裡、不重播）。 */
  playVoice("baiqin","entry");
  log("うしお連線對戰開始：你先手，うしお後手、掌門 +5 護盾。雙方同陣容、32 張卡（你使用牌組"
    +(activeDeckIdx+1)+"，うしお使用"+(onlineDeckCustom?"自組牌組":"固定牌組（每位角色 8 種各 1 張）")+"）。","big");
  log("開局全員零境，只有最左側的白琴自動一境，天地合一 +1 層。換牌由你先決定，確認後等うしお換牌，才進入第一回合；你第一回合只有 1 點靈火。","sys");
  log("你的回合結束後對局會存到伺服器、鎖定輸入，うしお在聊天室思考下棋，行動會依序在畫面演出。","sys");
  log("換牌階段：點選手牌，選中的牌會移到中央（任意張，也可不換，點中央牌取消），按「確認換牌」後等うしお換牌。","sys");
  clearBattleTransients(); /* 新局不帶上一局的演出殘留 */
  render();
  showPhaseBanner("換牌階段","main");
  var state=JSON.stringify(onlineSnapshot());
  try{
    var res=await api.start("waiting_player",state);
    if(res&&res.started){ onlineRevision=res.revision;
      onlineStatus="waiting_player"; }
    else {
      var again=await api.load();
      if(again.state&&(again.status==="waiting_player"
          ||again.status==="waiting_ushio")) resumeOnlineMatch(again);
    }
  }catch(e){
    log("連線對局保存失敗，請檢查網路後回首頁再進來。","sys");
  }
  refreshOnlineEntry();
}

function resumeOnlineMatch(row){
  var state;
  try{ state=JSON.parse(row.state); }
  catch(e){ showDeployToast("連線對局存檔讀取失敗"); return; }
  clearCardPreview();
  gameSeq++;
  cancelPendingChoice();
  hideAllOverlaysForOnline();
  setOnlineHomeIntent(false);
  onlineMode=true;
  onlineRevision=row.revision;
  onlineStatus=row.status;
  onlineDeckCustom=!!row.ushioDeckCustom;
  G=state.g;
  G.targeting=null;
  /* 舊存檔相容：《蒼翠結界》已改結界卡，舊局青蘿形態 verdant
     轉成場上結界（耐久 6 起算）、形態清除、生命夾回基礎上限；
     單一 barrier 欄位的舊存檔遷移成 barriers 陣列。 */
  ["player","npc"].forEach(function(k){
    var side=G.sides[k];
    if(!side) return;
    if(!Array.isArray(side.barriers)){
      side.barriers=(side.barrier && typeof side.barrier.durability==="number")
        ? [{id:side.barrier.id||"verdant", durability:side.barrier.durability}] : [];
    }
    side.barrier=null;
    /* 舊存檔相容：臨時靈火欄位缺省 0、夾回不超過總量 */
    side.tempSpirit=Math.min(side.tempSpirit||0, side.spirit||0);
    /* 耐久上限 8 改 6（2026-12-30）：既有結界夾回 6 */
    side.barriers.forEach(function(b){
      b.durability=Math.min(b.durability,BARRIER_MAX_DURABILITY);
    });
    (side.chars||[]).forEach(function(c){
      if(c.form==="verdant"){
        c.form=null;
        if(!side.barriers.length)
          side.barriers.push({id:"verdant", durability:BARRIER_MAX_DURABILITY});
        c.hp=Math.min(c.hp,maxHp(c));
      }
    });
  });
  uidSeq=state.uidSeq||uidSeq;
  onlinePendingChoice=state.pendingChoice||null;
  onlinePendingResolver=null;
  onlineLastError=state.lastError||null;
  onlineLastResult=state.lastResult||null;
  onlineLastComment=state.lastComment||null;
  onlineFinishedSaved=row.status==="finished";
  var logEl=document.getElementById("log");
  logEl.innerHTML="";
  (state.log||[]).forEach(function(e){
    var d=document.createElement("div");
    /* 快照來自伺服器儲存、視為不可信：日誌只允許 <b> 強調，
       其餘標籤（含帶屬性的 b）一律剝除，避免儲存型 XSS */
    var cls=String(e.cls||"").replace(/[^a-zA-Z0-9 _-]/g,"");
    d.className="e "+cls;
    d.innerHTML=String(e.html||"").replace(/<(?!(\/?b>))[^>]*>/g,"");
    logEl.appendChild(d);
  });
  logEl.scrollTop=logEl.scrollHeight;
  clearBattleTransients(); /* 續局只重繪對局狀態，不帶離開前的演出殘留 */
  if(onlineLastComment) showUshioBubble(onlineLastComment);
  if(row.status==="waiting_ushio"){
    G.busy=true;
    showUshioWait(G.awaitUshioMulligan?"うしお換牌思考中…":"うしお思考中…");
    log("續局：第 "+G.round+" 回合，等待うしお行動中（在聊天室跟她說一聲）。","sys");
    render();
    startOnlinePolling();
  } else {
    G.busy=false;
    hideUshioWait();
    log("續局：第 "+G.round+" 回合，輪到你行動。","sys");
    render();
  }
}

/* 開機自動續局：頁面被重載（或重新打開 Space）且有進行中的連線
   對局時，直接回到對戰畫面——等待うしお時續上輪詢、佇列裡的行動
   照常演出，輪到玩家時直接可操作，不必再從首頁點進去。玩家本次
   session 已主動回首頁／開 NPC 局／進組牌（onlineHomeIntent）則
   不拉回；載入期間玩家已自己進了別的畫面也不搶畫面。 */
async function autoResumeOnlineOnBoot(){
  var api=onlineApi();
  if(!api||onlineHomeIntent()) return;
  var row;
  try{ row=await api.load(); }catch(e){ return; }
  if(!row||!row.state) return;
  if(row.status!=="waiting_player"&&row.status!=="waiting_ushio") return;
  if(onlineMode||(G&&G.started)) return;
  var home=document.getElementById("startOverlay");
  if(!home||!home.classList.contains("show")) return;
  var busy=["deckOverlay","rosterOverlay","tagsOverlay","rulesOverlay"]
    .some(function(id){
      var el=document.getElementById(id);
      return el&&el.classList.contains("show");
    });
  if(busy) return;
  resumeOnlineMatch(row);
}

async function abandonOnlineMatch(){
  var api=onlineApi();
  stopOnlinePolling();
  gameSeq++;
  cancelPendingChoice();
  onlinePendingResolver=null;
  onlinePendingChoice=null;
  hideUshioWait(); hideUshioBubble();
  /* 放棄即離開對戰：本地對局標記結束並卸載覆蓋層，
     之後開新局／回首頁都不會殘留結界等對戰 UI */
  if(G){ G.over=true; G.busy=false; G.phase="over"; G.targeting=null; }
  clearBattleTransients();
  syncBattleOverlays();
  if(api){ try{ await api.clear(); }catch(e){} }
  onlineStatus="none";
  refreshOnlineEntry();
}

/* ================= 渲染 ================= */
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
/* 堅守可用判定唯一入口：準備區「堅守可用」chip 與碧綠流光特效
   （tileHTML 的 holdReady class）共用同一判定，兩者永遠同步——
   每回合堅守可用（hold 旗標）且未重傷／未冰凍／不在戰場，
   白琴需天地合一 ≥6 層（未滿 6 層不能堅守）。 */
function holdReadyFor(sk,C){
  return !!(C.hold && alive(C) && !C.frozen && S(sk).battle!==C.id
    && !(C.id==="baiqin"&&C.layers<6));
}
function chipsFor(sk,C){
  var out=[];
  /* 特殊資源（天地合一／鼓舞／銀兩／黑市彈射累計）不再放底部 chip：
     原本與右下生命水滴同排、互相遮擋，改右上角獨立徽章
     （resourceBadgesHTML）。零境不放提示 chip：只靠整格壓暗＋
     無火苗境界徽章表示尚未上場 */
  if(C.awakened) out.push('<span class="chip gold">覺醒</span>');
  if(C.frozen) out.push('<span class="chip cold">冰凍</span>');
  if(C.sealed && alive(C)) out.push('<span class="chip sealedChip">封印・無法移出戰場</span>');
  if(C.flash) out.push('<span class="chip">一閃</span>');
  if(holdReadyFor(sk,C)) out.push('<span class="chip">堅守可用</span>');
  if(C.sortied && G.turn===sk && alive(C)) out.push('<span class="chip">已出擊</span>');
  /* 重傷倒數改由 tile 中央大號數字顯示（downOverlay），不再放小 chip */
  return out.length?'<div class="chips">'+out.join("")+'</div>':"";
}
/* 統一拖曳判定（2026-12-29 使用者定版）：放開位置決定動作——
   拖到我方戰場放開＝堅守（部署進戰場、不攻擊，免費、不佔
   出擊次數，需有堅守可用，如白琴天地合一累積 6 層獲得、每回合
   開始刷新一次，未滿 6 層不能堅守；堅守全手動，不自動進場；
   靈火不足／本回合已出擊／掌門冰凍都不擋堅守），拖到敵方
   戰場（目標戰場）放開＝出擊（耗 1 靈火、一閃免費、全隊
   每回合一次）。準備區與已在戰場（堅守部署／十二樓五城
   進場／被藤縛封印／留場）的弟子同一套判定；已在戰場拖回
   我方戰場＝堅守不可重複觸發，給提示不誤觸；封印中本人
   出擊依引擎照常允許，UI 不額外擋。兩區之外放開＝取消。
   deployPlan 回傳 hold／sortie 兩個子判定供拖曳雙區高亮與
   落點執行；ok＝任一可執行（鍵盤 Enter 沿用有堅守先堅守、
   否則出擊），兩者皆不可時 reason 取出擊側原因（封印／
   冰凍等共通原因兩側一致）。 */
function deployPlan(C,isBattle){
  var name=CHAR_BY_ID[C.id].name;
  function blocked(reason,short){ return {ok:false,reason:reason,short:short}; }
  var common=null;
  if(!G||G.over||G.turn!=="player"||G.phase!=="action"||G.busy)
    common=blocked("現在不是你的行動階段，無法部署。","非行動階段");
  else if(G.targeting)
    common=blocked("先完成目前的指定目標，或按取消後再部署。","指定目標中");
  else if(!alive(C))
    common=blocked(name+"重傷調息中，無法部署。","重傷調息中");
  else if(C.realm<1)
    common=blocked(name+"零境尚未登場，無法部署。","零境未登場");
  else if(C.frozen)
    common=blocked(name+"被冰凍，無法出擊也無法堅守。","冰凍中");
  if(common){
    common.hold=common; common.sortie=common;
    return common;
  }
  var sealed=sealedBattleChar("player");
  var hold;
  if(isBattle)
    hold=blocked(name+"已在戰場，堅守不重複觸發；拖到敵方戰場放開即出擊。","已在戰場");
  else if(C.id==="baiqin" && C.layers<6)
    hold=blocked("白琴天地合一未滿 6 層，尚無堅守（累積 6 層獲得）；拖到敵方戰場放開則出擊。","未滿6層");
  else if(C.id==="baiqin" && !C.hold)
    hold=blocked("白琴本回合堅守已使用，下個我方回合開始再獲得；拖到敵方戰場放開則出擊。","本回合已用");
  else if(!C.hold)
    hold=blocked(name+"目前沒有堅守可用（白琴天地合一累積 6 層獲得堅守）；拖到敵方戰場放開則出擊。","無堅守可用");
  else if(sealed)
    hold=blocked(CHAR_BY_ID[sealed.id].name+"被封印在戰場，"+name+"無法堅守進場換下他。","戰場封印中");
  else
    hold={ok:true,kind:"hold",label:"堅守",dropLabel:"放開・堅守"};
  var sortie, cost=C.flash?0:1;
  if(sealed&&!isBattle)
    sortie=blocked(CHAR_BY_ID[sealed.id].name+"被封印在戰場，"+name+"無法進場換下他。","戰場封印中");
  else if(S("player").masterFrozen)
    sortie=blocked("掌門被冰凍，全隊無法出擊。","掌門冰凍中");
  else if(S("player").sortieUsed)
    sortie=blocked("本回合已出擊過，全隊每回合只能出擊一次。","本回合已出擊");
  else if(S("player").spirit<cost)
    sortie=blocked("靈火不足，出擊需要 1 靈火。","靈火不足");
  else
    sortie={ok:true,kind:"sortie",label:"出擊",cost:cost,
      dropLabel:"放開・出擊"+(cost===0?"（一閃免費）":" ·1靈火")};
  var plan=hold.ok?hold:(sortie.ok?sortie:
    {ok:false,reason:sortie.reason,short:sortie.short});
  /* 子判定掛在回傳物件上；plan 本身可能是 hold／sortie 之一，
     掛上後 plan.hold／plan.sortie 仍指向正確子判定。 */
  plan.hold=hold; plan.sortie=sortie;
  return plan;
}
/* 戰鬥人物格數值徽章（2026-12-29）：與卡面同一語言——左下
   力量深墨水滴、右下生命緋紅水滴。血量統一只顯示當前值、
   不顯示上限（hpMax 只用來判斷受傷：當前低於上限時數字
   變色提示，見 gameCss .tileHp.hurt），有護甲時冰藍盾徽章
   疊在生命徽章左側；徽章壓格框邊線（位置/尺寸見 gameCss
   末段）。準備區與戰場格、敵我雙方、保鑣格共用；零境
   未登場／重傷不顯示由呼叫端把關。數值已在格子
   aria-label，徽章本身 aria-hidden。 */
function tileStatsBadgesHTML(pow,hpCur,hpMax,armor){
  return '<span class="tileStat tilePow" aria-hidden="true"><span class="numBadge">'
    +numBadgeSVG("sword")+'<b>'+pow+'</b></span></span>'
    +(armor>0
      ?'<span class="tileStat tileArmor" aria-hidden="true"><span class="numBadge shieldBadge">'
        +numBadgeSVG("shield")+'<b>'+armor+'</b></span></span>'
      :"")
    +'<span class="tileStat tileHp'+(hpCur<hpMax?" hurt":"")+'" aria-hidden="true"><span class="numBadge hpBadge">'
    +numBadgeSVG("heart",true)+'<b>'+hpCur+'</b></span></span>';
}
/* 特殊資源徽章（2026-12-29）：天地合一／鼓舞／銀兩原本是底部
   info 列的文字 chip，與右下生命水滴同排互相遮擋；改獨立徽章
   掛弟子格右上角壓邊框（約 1/4 出框，與卡面徽章同一語言），
   與左上境界火苗、上中戰場標籤、左下力量、右下護甲／生命、
   底部名字牌全部錯開。敵我、準備區與戰場格位置一致、文字
   不鏡像。三種資源採統一圖示：同一個淡金小圓、數字置中
   （天地合一層數不顯示上限），圓徑與力量／生命／護甲徽章
   同高、字級共用 --tile-stat-fs（樣式見 gameCss）；
   黑市之主彈射累計是銀兩的附屬值，疊在銀兩徽章下方小一號、
   壓暗不搶眼。
   零境未登場不顯示；登場後即使為 0 也顯示（白琴開場 1 層、
   墨寒鼓舞 0、九娘銀兩 0），重傷調息中保留顯示（資源不消失）。
   鼓舞徽章跟著持有者走、不綁墨寒：踏影轉移給任一隊友，
   持有者鼓舞 >0 就掛鼓舞徽章（青蘿平時沒有特殊資源，
   收到鼓舞才出現，出擊消耗歸零就消失）；接收者本身已有
   特殊資源（白琴層數／九娘銀兩）時上下疊放，本人資源在上、
   鼓舞在下。非墨寒持有者的鼓舞徽章下方加小標籤「鼓舞」
   （與黑市彈射小標籤同一語言），避免與本人資源的淡金
   數字混淆、也標明這顆是轉入的鼓舞；墨寒本人不加標籤。
   交出者與接收者數字隨 render 即時更新。數值變化時徽章
   輕微脈動一次（resPrev 記上次渲染值，開新局 gameSeq
   改變不誤觸），
   增減浮字照舊。樣式見 gameCss 末尾「特殊資源徽章」段。
   對戰懸停人物卡（charPreviewHTML）共用同一套徽章掛右上角
   壓框邊（forCharCard，字級為卡面 --stat-fs 的 0.72 倍、
   圓徑與其他角徽章視覺同大小，見 gameCss 人物卡段）；
   人物卡是資訊卡，
   零境也顯示徽章與目前數量（例如墨寒鼓舞 0），不因零境藏起；
   青蘿本身沒有特殊資源、不掛徽章（被踏影轉入鼓舞時與弟子格
   同規則掛鼓舞徽章＋「鼓舞」小標籤）。組牌池人物被動卡
   沒有對局即時資源，
   不掛徽章、不塞假數字。 */
var resPrev={};
function resBadgeHTML(sk,C,kind,label,val,txt){
  var key=gameSeq+"-"+sk+"-"+C.id+"-"+kind;
  var pulse=(key in resPrev)&&resPrev[key]!==val;
  resPrev[key]=val;
  /* 統一淡金小圓：不掛各自圖示，數字置中；三位數（理論上
     鼓舞／銀兩暴衝）縮字級塞進同一個圓，不撐大徽章。 */
  var small=(kind!=="black"&&txt.length>2)?" resSmallNum":"";
  return '<span class="resBadge res-'+kind+small+(pulse?" resPulse":"")+'" title="'+label+'">'
    +'<b>'+txt+'</b></span>';
}
function resourceBadgesHTML(sk,C,forCharCard){
  /* 弟子格零境不顯示；懸停人物卡是資訊卡，零境也顯示目前數量 */
  if(C.realm<1&&!forCharCard) return "";
  var out=[];
  if(C.id==="baiqin")
    out.push(resBadgeHTML(sk,C,"layers","天地合一",C.layers,String(C.layers)));
  if(C.id==="jiuniang"){
    out.push(resBadgeHTML(sk,C,"silver","銀兩",C.silver,String(C.silver)));
    if(C.form==="black-market")
      out.push(resBadgeHTML(sk,C,"black","黑市彈射累計",S(sk).blackSpentAcc,
        "彈射 "+S(sk).blackSpentAcc));
  }
  if(C.id==="shoujian"){
    var sc=stanceCount(C);
    if(sc>0 || forCharCard)
      out.push(resBadgeHTML(sk,C,"stance","架勢",sc,String(sc)));
  }
  if(C.id==="mohan"||C.drum>0){
    out.push(resBadgeHTML(sk,C,"drum","鼓舞",C.drum,String(C.drum)));
    /* 非墨寒持有者（踏影轉入）：鼓舞圓下方加「鼓舞」小標籤，
       與本人資源數字區分；墨寒本人鼓舞不加。鼓舞歸零時
       徽章與標籤一併消失（上方 drum>0 把關）。 */
    if(C.id!=="mohan")
      out.push(resBadgeHTML(sk,C,"drumLabel","鼓舞",C.drum,"鼓舞"));
  }
  return out.length?'<span class="resBadges'+(forCharCard?" charResBadges":"")
    +'" aria-hidden="true">'+out.join("")+'</span>':"";
}
function resourceAria(sk,C,forCharCard){
  if(C.realm<1&&!forCharCard) return "";
  var parts=[];
  if(C.id==="baiqin") parts.push("天地合一 "+C.layers+" 層");
  if(C.id==="jiuniang"){
    parts.push("銀兩 "+C.silver);
    if(C.form==="black-market")
      parts.push("黑市彈射累計 "+S(sk).blackSpentAcc);
  }
  if(C.id==="shoujian"){
    var names=[];
    if(C.stanceFeng) names.push("破鋒");
    if(C.stanceFa) names.push("破法");
    if(C.stanceZhen) names.push("破陣");
    parts.push("架勢 "+stanceCount(C)+(names.length?"（"+names.join("、")+"）":""));
  }
  if(C.deflect) parts.push("偏斜 "+C.deflect);
  if(C.id==="mohan"||C.drum>0) parts.push("鼓舞 "+C.drum);
  return parts.length?"，"+parts.join("，"):"";
}
function tileHTML(sk,C,isBattle){
  var def=CHAR_BY_ID[C.id];
  var selectable = G.targeting && G.targeting.eligible.some(function(e){return e.sk===sk&&e.id===C.id;});
  var realmPick = sk==="player" && G.turn==="player" && G.phase==="realm" && !G.busy &&
    realmEligible("player").some(function(c){return c.id===C.id;});
  /* 拖移部署（2026-12-29）：出擊／堅守按鈕移除，改按住弟子拖曳放開部署（放我方戰場＝堅守、放敵方戰場＝出擊，見 deployPlan）。行動階段
     我方弟子格掛 deployable／deployBlocked；可部署者格底不再顯示
     拖移提示文字（畫面保持乾淨），不可部署者仍顯示短原因，零境／
     重傷不顯示（整格壓暗／倒數即是狀態），嘗試拖移時跳完整原因。
     指定目標／升境階段不掛，點擊照舊選目標／升境。 */
  var showDeploy=sk==="player"&&G.turn==="player"&&G.phase==="action"
    &&!G.busy&&!G.over&&!G.targeting;
  var plan=showDeploy?deployPlan(C,isBattle):null;
  /* 堅守碧綠流光：與「堅守可用」chip 同一判定（holdReadyFor），
     敵我準備區同步；已在戰場判定為假、不亮。
     可升境弟子（realmPick）改用與一般可打出牌相同的淡金靜光
     （playableGlow 同款 CSS，見 gameCss 流光段）：整圈靜態光環
     ＋呼吸光暈、邊框不流轉，取代舊綠色虛線高亮。兩者同時
     成立時只插一層 .flowFx，由 CSS 讓堅守碧綠流光優先。 */
  var holdReady=holdReadyFor(sk,C);
  var cls="tile"+(def.img?"":" noart")+(isBattle?" battle":"")+(!alive(C)?" down":"")+(C.realm<1?" zeroRealm":"")+
    (C.frozen?" frozen":"")+(C.sealed&&alive(C)?" sealed":"")+(selectable?" selectable":"")+(realmPick?" realmPick":"")+
    (holdReady?" holdReady":"")+
    (showDeploy?(plan.ok?" deployable":" deployBlocked"):"");
  /* 弟子格立繪：有標準立繪（墨寒、青蘿、九娘）用 portraitImg＋tilePos
     臉部裁切；白琴維持 img＋artPos 原圖。準備區與戰場格、
     敵我雙方共用此函式，一併生效。 */
  var tileImg=def.portraitImg||def.img;
  /* 戰場格遠比準備區寬（約 4:1），cover 只露出直式立繪一小條，
     另用 battlePos 把臉拉進格內；準備區用 tilePos 不切頭。 */
  var tilePos=def.portraitImg
    ?(isBattle?(def.battlePos||def.tilePos||def.portraitPos):(def.tilePos||def.portraitPos))
    :def.artPos;
  var art=tileImg?'style="background-image:url('+tileImg+')'+(tilePos?';background-position:'+tilePos:"")+'"':"";
  var deployHint="";
  if(showDeploy&&alive(C)&&C.realm>=1&&!plan.ok){
    deployHint='<div class="deployHint blocked" aria-hidden="true">'
      +plan.short+'</div>';
  }
  /* 不能堅守時拖曳中我方戰場格隱藏，說明也不提我方落點 */
  var deployAria=showDeploy
    ? (plan.ok?"，按住拖曳："
        +(plan.hold.ok?"放到我方戰場放開＝堅守，":"")
        +"放到敵方戰場放開＝出擊"
        +(plan.sortie.ok?"":"（目前不可用："+plan.sortie.short+"）")
        +"，或聚焦後按 Enter "+plan.label
              :"，目前不能部署："+plan.reason)
    : "";
  /* 重傷調息：中央大號倒數（3/2/1，調息完畢待復活顯示「復」）＋下方小字，
     雙方弟子格與戰鬥區共用；倒數隨回合遞減、復活後 alive() 為真自動消失 */
  var downOverlay="";
  if(!alive(C)){
    downOverlay='<div class="downOverlay" aria-hidden="true">'
      +'<div class="downNum'+(C.reviveReady?" ready":(C.down<=1?" soon":""))+'">'
      +(C.reviveReady?"復":C.down)+'</div>'
      +'<div class="downTxt"><span class="dtA">重傷調息</span><span class="dtSep">・</span><span class="dtB">'
      +(C.reviveReady?"即將復活":C.down+" 回合後復活")+'</span></div></div>';
  }
  var downAria=!alive(C)?(C.reviveReady?"，重傷調息，即將復活":"，重傷調息，"+C.down+" 回合後復活")
    :(C.sealed?"，被封印在戰場，無法移出":"");
  /* 未上場（零境）或重傷調息中：暫時不顯示力量／生命數值（攻/血與護甲一併隱藏），
     立繪、名字、境界火苗與重傷倒數保留；升到一境或復活後才顯示。雙方同規則。 */
  var showStats=alive(C) && C.realm>=1;
  var statsHTML=showStats
    ? tileStatsBadgesHTML(effPow(C),Math.max(0,C.hp),maxHp(C),C.armor)
    : "";
  return '<div class="'+cls+'" role="button" tabindex="0" aria-label="'+(sk==="player"?"你的":oppName()+"的")+def.name+" "+REALM_TXT[C.realm]+(showStats?" 攻"+effPow(C)+" 血"+Math.max(0,C.hp)+"/"+maxHp(C)+(C.armor>0?" 護甲"+C.armor:""):(C.realm<1&&alive(C)?"，尚未上場":""))+resourceAria(sk,C)+downAria+(realmPick?"，可升境，點選提升境界":"")+(holdReady?"，堅守可用":"")+(isBattle?"（戰場）":"")+deployAria+'" data-tile="'+sk+"-"+C.id+'" data-act="tileClick" data-arg="'+sk+'" data-arg2="'+C.id+'">'
    +((holdReady||realmPick)?flowFxHTML():"")
    +'<div class="art" '+art+'></div>'
    +downOverlay
    +realmTileBadgeHTML(C.realm)
    +resourceBadgesHTML(sk,C)
    +(isBattle?'<div class="battleTag">'+(sk==="player"?"我方戰場":"敵方戰場")+'</div>':"")
    +'<div class="info"><div class="nm"><span class="name">'+def.name+'</span></div>'
    +(C.form?'<div class="form">形態・'+FORMS[C.form].name+'</div>':"")
    +chipsFor(sk,C)+'</div>'+statsHTML+deployHint+'</div>';
}
function rowHTML(sk){
  var s=S(sk);
  return CHARS.map(function(def){
    if(s.battle===def.id)
      return '<div class="tile empty"><div class="slotlabel" style="font-size:14px">'+def.name+'<br>'
        +(sk==="player"?"在戰場 ↑":"在戰場 ↓")+'</div></div>';
    return tileHTML(sk,ch(sk,def.id),false);
  }).join("");
}
function guardTileHTML(sk){
  /* 保鑣圖塊用無九娘版專屬圖（披甲保鑣獨自持刀捧銀袋）；
     《雇傭兵》卡面保留有九娘的版本，不共用。戰場格橫式，
     垂直 12% 保留保鑣的臉與鎧甲上段。 */
  var g=S(sk).guard, img=(window.__XM_IMGS__||{}).guardMercenary||CARD_ART["mercenary"]||CHAR_BY_ID.jiuniang.img;
  var art=img?'style="background-image:url('+img+');background-position:50% 12%"':"";
  return '<div class="tile battle guard" role="img" aria-label="'+(sk==="player"?"你的":"對方的")
    +'保鑣 攻'+GUARD_POW+" 血"+Math.max(0,g.hp)+"/"+GUARD_HP+'（戰場，衍生物）" data-tile="'+sk+'-guard">'
    +'<div class="art" '+art+'></div>'
    +'<div class="battleTag">'+(sk==="player"?"我方戰場":"敵方戰場")+'</div>'
    +'<div class="info"><div class="nm"><span class="name">保鑣</span></div>'
    +'<div class="chips"><span class="chip gold">衍生物・造成傷害九娘 +2 銀兩</span></div>'
    +'</div>'+tileStatsBadgesHTML(GUARD_POW,Math.max(0,g.hp),GUARD_HP,0)+'</div>';
}
/* 結界物件顯示（2026-12-30 改版，依使用者截圖紅圈）：不再疊在
   戰場格上——我方放左下角掌門面板上方（2026-12-31 掌門移到
   左下角後改錨定面板上緣，見 positionPlayerBarrierDock），
   敵方放敵方掌門面板下方（血條下方空白處，JS 依 #npcMaster
   位置錨定，見 positionNpcBarrierDock）。每個結界一個圓圈：結界卡圖裁圓填滿，中央
   疊大數字代表目前耐久；多個結界各自圓圈並排（多到放不下
   往上／往下換行）。滑鼠懸停（或鍵盤聚焦、觸控點按）圓圈，
   左側顯示該結界完整卡面（與手牌／人物卡同一預覽位，見
   syncCardPreview 的 barrier 分支）。不可被攻擊／指定，所以不掛
   data-act、不是按鈕（role="img"＋aria-label＋tabindex 供
   聚焦看卡面）。data-tile 供 floatText 浮字定位（生成／
   扣耐久／消失）。dock 容器掛 body 固定定位、只建一次，
   render() 只換內容，懸停狀態跨重繪保留不閃爍。
   注意：dock 掛 body、overlay 在遊戲根容器內，兩者不在同一
   stacking context，z-index 大小不保證 overlay 蓋得住 dock
   ——2026-12-31 使用者截圖實證：退出對局回首頁後結界圓圈
   仍浮在雲來客棧畫面上。改走下方覆蓋層生命週期：非對戰
   畫面一律卸載 dock 內容，不靠 z-index 遮擋。 */

/* ================= 對戰覆蓋層生命週期（2026-12-31） =================
   結界徽章、懸停卡面（手牌／結界／弟子）、指定目標弧線、階段
   橫幅、生牌中央展示、浮字、指定目標／換牌提示條、うしお等待
   與對話泡泡、部署提示等固定定位覆蓋層，只在對戰畫面顯示。
   battleScreenVisible 是唯一判定：對局進行中（started 且未
   over）且沒有任何非對戰覆蓋頁開啟（首頁／組牌／弟子介紹／
   標籤說明／規則／結算／選牌彈窗）。各覆蓋層的 render／顯示
   入口都先過這個判定，畫面切換後呼叫 syncBattleOverlays：
   非對戰畫面卸載全部覆蓋層 DOM（不動對局資料——連線對局中途
   回首頁，結界等狀態留在伺服器快照，續局 render 依狀態重繪）；
   回到對戰畫面（關規則／選牌彈窗、續局）依目前對局狀態重繪
   結界、提示條與うしお等待／泡泡。 */
var BATTLE_BLOCKING_OVERLAYS=["startOverlay","deckOverlay","rosterOverlay",
  "tagsOverlay","rulesOverlay","overOverlay","choiceOverlay"];
function battleScreenVisible(){
  if(!G||!G.started||G.over) return false;
  return !BATTLE_BLOCKING_OVERLAYS.some(function(id){
    var el=document.getElementById(id);
    return !!(el&&el.classList.contains("show"));
  });
}
/* 一次性演出殘留（浮字／生牌展示／階段橫幅／部署提示／特效層）：
   離開對戰與結算畫面出現時清掉，不等它們自己逾時消失。 */
function clearBattleTransients(){
  hidePhaseBanner();
  var gen=document.getElementById("genReveal");
  if(gen) gen.remove();
  var mul=document.getElementById("mulliganCenter");
  if(mul) mul.remove();
  document.querySelectorAll("body > .float").forEach(function(el){ el.remove(); });
  var toast=document.getElementById("deployToast");
  if(toast) toast.classList.remove("show");
  if(deployToastTimer){ clearTimeout(deployToastTimer); deployToastTimer=0; }
  var fx=document.getElementById("xmFx");
  if(fx) fx.innerHTML="";
  ["xmHeavenGate","xmHeavenGateQi"].forEach(function(id){
    var el=document.getElementById(id);
    if(el) el.remove();
  });
}
function syncBattleOverlays(){
  if(battleScreenVisible()){
    render(); /* 結界／提示條／換牌條／弧線依目前對局狀態重繪 */
    if(onlineMode&&onlineStatus==="waiting_ushio")
      showUshioWait(G.awaitUshioMulligan?"うしお換牌思考中…":"うしお思考中…");
    if(onlineMode&&onlineLastComment) showUshioBubble(onlineLastComment);
    return;
  }
  ["barrierDockPlayer","barrierDockNpc"].forEach(function(id){
    var el=document.getElementById(id);
    if(el) el.innerHTML="";
  });
  clearCardPreview(); /* 手牌／結界／弟子懸停卡面一併收起 */
  hideAimArc();
  cancelDeployDrag();
  document.querySelectorAll(".deployGhost").forEach(function(el){ el.remove(); });
  hidePhaseBanner();
  var gen=document.getElementById("genReveal");
  if(gen) gen.remove();
  var mul=document.getElementById("mulliganCenter");
  if(mul) mul.remove();
  document.querySelectorAll("body > .float").forEach(function(el){ el.remove(); });
  var toast=document.getElementById("deployToast");
  if(toast) toast.classList.remove("show");
  ["prompt","mulliganBar"].forEach(function(id){
    var el=document.getElementById(id);
    if(el) el.classList.remove("show");
  });
  hideUshioWait(); hideUshioBubble();
}
function barrierDockEl(sk){
  var id=sk==="player"?"barrierDockPlayer":"barrierDockNpc";
  var el=document.getElementById(id);
  if(el) return el;
  el=document.createElement("div");
  el.id=id;
  el.className="barrierDock barrierDock-"+sk;
  el.setAttribute("aria-label",(sk==="player"?"你的":"對方的")+"結界");
  document.body.appendChild(el);
  /* 懸停委派：移到圓圈上顯示卡面，移到圓圈外（dock 空隙或
     離開 dock）收起；render 重建圓圈 DOM 後 previewHover
     保留、syncCardPreview 續顯。觸控點按同樣顯示，點別處
     由 document pointerdown 收起（見下方全域監聽）。 */
  el.addEventListener("pointerover",function(ev){
    var badge=ev.target&&ev.target.closest?ev.target.closest(".barrierBadge"):null;
    if(badge){
      var key="barrier:"+sk+"|"+badge.getAttribute("data-barrier-index");
      if(key!==previewHover){ previewHover=key; syncCardPreview(); }
    }else if(previewHover&&previewHover.indexOf("barrier:"+sk+"|")===0){
      previewHover=null; syncCardPreview();
    }
  });
  el.addEventListener("pointerleave",function(){
    if(previewHover&&previewHover.indexOf("barrier:"+sk+"|")===0){
      previewHover=null; syncCardPreview();
    }
  });
  el.addEventListener("focusin",function(ev){
    var badge=ev.target&&ev.target.closest?ev.target.closest(".barrierBadge"):null;
    if(badge){
      previewHover="barrier:"+sk+"|"+badge.getAttribute("data-barrier-index");
      syncCardPreview();
    }
  });
  el.addEventListener("focusout",function(ev){
    if(!el.contains(ev.relatedTarget)
        &&previewHover&&previewHover.indexOf("barrier:"+sk+"|")===0){
      previewHover=null; syncCardPreview();
    }
  });
  return el;
}
/* 敵方結界 dock 錨定敵方掌門面板正下方置中（使用者截圖紅圈：
   血條下方空白處）；面板位置隨版面／視窗變，render 與 resize
   時重算。面板下方到結束回合圓鈕之間正是空白，圓圈放這裡
   不擋靈火（面板內橫排）與按鈕。 */
function positionNpcBarrierDock(){
  var el=document.getElementById("barrierDockNpc");
  var master=document.getElementById("npcMaster");
  if(!el||!master) return;
  var r=master.getBoundingClientRect();
  el.style.left=r.left+"px";
  el.style.top=(r.bottom+10)+"px";
  el.style.width=r.width+"px";
}
function renderBarrierDock(sk){
  if(!battleScreenVisible()){
    /* 非對戰畫面卸載徽章（對局資料不動，續局／回對戰時重繪） */
    var dock=document.getElementById(sk==="player"?"barrierDockPlayer":"barrierDockNpc");
    if(dock) dock.innerHTML="";
    if(previewHover&&previewHover.indexOf("barrier:"+sk+"|")===0) previewHover=null;
    return;
  }
  var list=barriersOf(sk);
  var img=(window.__XM_IMGS__||{}).cardVerdant||"";
  barrierDockEl(sk).innerHTML=list.map(function(b,i){
    return '<div class="barrierBadge'+(b.durability<=2?" low":"")+'" role="img" tabindex="0"'
      +' data-tile="'+sk+"-"+barrierTileId(sk,b)+'" data-barrier-index="'+i+'"'
      +' aria-label="'+(sk==="player"?"你的":"對方的")+'蒼翠結界'
      +(list.length>1?"（第 "+(i+1)+" 個，共 "+list.length+" 個）":"")
      +'，耐久 '+b.durability+"／"+BARRIER_MAX_DURABILITY
      +'，回合結束戰場弟子回復 2，被動觸發時耐久 -1，掌門受傷同步扣耐久">'
      +(img?'<span class="barrierArt" style="background-image:url('+img+')"></span>':"")
      +'<span class="barrierDurNum" aria-hidden="true">'+b.durability+'</span></div>';
  }).join("");
  if(sk==="npc") positionNpcBarrierDock();
  else positionPlayerBarrierDock();
}
/* 我方結界 dock 錨定左下角掌門面板正上方（2026-12-31 掌門移
   到左下角、靈火橫排在面板右側後，左下角原位讓給掌門）：
   圓圈列與面板左緣對齊、往上長（wrap-reverse），不擋靈火列
   與手牌；render 與 resize 時重算。 */
function positionPlayerBarrierDock(){
  var el=document.getElementById("barrierDockPlayer");
  var master=document.getElementById("playerMaster");
  if(!el||!master) return;
  var r=master.getBoundingClientRect();
  el.style.left=r.left+"px";
  el.style.bottom=(window.innerHeight-r.top+10)+"px";
  el.style.top="auto";
}
function battleHTML(sk){
  var s=S(sk);
  var tile;
  if(s.battle) tile=tileHTML(sk,ch(sk,s.battle),true);
  else if(s.guard) tile=guardTileHTML(sk);
  else tile='<div class="tile empty"><div class="slotlabel">'
    +(sk==="player"?"我方戰場":"敵方戰場")
    +'<br><span style="font-size:12px;letter-spacing:2px">門戶大開</span></div></div>';
  /* 結界不佔戰場位置、也不疊戰場格：圓圈徽章在我方掌門面板
     上方／敵方掌門面板下方（見 renderBarrierDock） */
  return tile;
}
/* 雙方靈火橫排（2026-12-31 使用者依百聞牌截圖定案）：掌門移到
   左下角、靈火在掌門旁橫向一排火焰往右延伸，後續靈火再多也
   不擠壓其他 UI（我方火焰列絕對定位在掌門面板右側、pointer-
   events none，見 gameCss 末段「掌門左下角＋靈火橫排」段；敵方
   掌門維持右上，火焰列在面板下方橫排、靠右對齊，多了往左
   延伸）。結束回合鈕旁不再重複顯示靈火，鈕旁只剩按鈕本身。
   火焰順序左→右：臨時靈火金色（消耗先扣它）、一般靈火（可用
   亮色／已用灰熄，行動方至少顯示 2 團）、瞬發藍色（僅我方
   回合，免費可用亮藍、已用灰熄）。等待方顯示保留靈火：保留
   幾點就亮幾團（含臨時 portion 金色），0 點一團灰熄照樣顯示；
   我方等待時標籤「保留靈火 N」，敵方等待時不寫文字、只留
   火焰＋數字（2026-12-31 使用者定案）；行動方標「靈火 N」。
   回合結束保留、雙方可見、0 顯示的規則不變。 */
function masterSpiritHTML(sk){
  var s=S(sk), isP=sk==="player", temp=tempSpiritOf(s);
  var acting=!!(G&&G.turn===sk);
  var label=acting?"靈火":"保留靈火";
  var src=(window.__XM_IMGS__||{}).flameR1;
  var flameImg=src?'<img src="'+src+'" alt="" draggable="false">':flameSVG();
  var flames="";
  function addFlame(cls){ flames+='<span class="spiritFlame '+cls+'">'+flameImg+'</span>'; }
  var t,i;
  if(acting){
    var baseLit=s.spirit-temp, baseSlots=Math.max(2,s.spirit)-temp;
    for(t=0;t<temp;t++) addFlame("temp lit");
    for(i=0;i<baseSlots;i++) addFlame(i<baseLit?"lit":"off");
    if(isP) addFlame("instant "+(s.instantUsed?"off":"lit"));
  }else if(s.spirit>0){
    for(t=0;t<temp;t++) addFlame("temp lit");
    for(i=0;i<s.spirit-temp;i++) addFlame("lit");
  }else{
    addFlame("off");
  }
  return '<div class="masterSpirit'+(s.spirit>0?"":" off")+'" role="img" aria-label="'
    +(isP?"你的":oppName())+label+' '+s.spirit+' 點'
    +(temp>0?"，含臨時靈火 "+temp+" 點（金色火焰，先消耗、下個我方回合開始消失）":"")
    +(isP&&acting?(s.instantUsed?"，瞬發已用":"，瞬發可用（藍色火焰）"):"")+'"'
    +' title="靈火（金色火焰＝臨時靈火，先消耗、下個我方回合開始消失'
    +(isP?"；藍色火焰＝瞬發免費可用":"")+'）">'
    +'<span class="spirit spiritFlames" aria-hidden="true">'+flames+'</span>'
    /* 敵方等待時不寫「保留靈火」文字，只留火焰＋數字；我方照舊。 */
    +'<span class="spiritLabel">'
    +(!isP&&!acting
      ?'<b>'+s.spirit+'</b>'
      :label+' <b>'+s.spirit+'</b>'+(temp>0?'（臨時 '+temp+'）':""))
    +'</span></div>';
}
function masterHTML(sk){
  var s=S(sk), isP=sk==="player";
  return '<div class="seal">掌</div>'
    +'<div class="masterInfo">'
    +'<div class="who">'+(isP?"你的掌門":oppName()+"掌門")+'</div>'
    +'<div class="masterHpRow"><span class="hpnum'+(s.masterHp<30?" hurt":"")+'">'
    +Math.max(0,s.masterHp)+'</span>'
    +(s.masterShield>0?'<span class="shield">護盾 '+s.masterShield+'</span>':"")
    +(s.masterFrozen?'<span class="masterFrozenTag">冰凍・無法出擊</span>':"")
    +'</div>'
    +'<div class="hpbar"><i style="width:'+Math.max(0,s.masterHp/30*100)+'%"></i></div>'
    +'</div>'
    +masterSpiritHTML(sk);
}
/* ---------- 牌堆立體疊放（2026-12-30，使用者上傳 css.html 範例） ----------
   我方（右下）與敵方（左上）牌庫都套：3D 傾斜 rotateX 42deg／
   rotateZ -14deg、整齊疊放、黑金配色、紙張邊緣厚度層、頂層
   黑金鳳凰卡背圖、落地陰影、hover 頂牌微浮起、當回合方
   呼吸外發光、抽牌頂牌飛出、洗牌抖動。卡面改 5:7 標準牌比例，
   厚度偏移 dx 1.5／dy -1.8／tz 1.1 依牌堆實際寬度等比縮放
   （CSS 變數以 --pile-w 換算，見 gameCss 末段）。厚度層數封頂
   18 層，step 倍率讓總厚度仍與剩餘張數成正比；張數只留徽章、
   棄／手一行小字（見 infoHTML），抽空呈虛線空位。render() 每次重建 DOM，飛出／
   抖動／呼吸光都用時間戳＋負 animation-delay 接續同一條時間軸，
   重繪不重播。牌堆本身不可點（抽牌照舊自動），不改版面點擊範圍。 */
var pileDrawFx={player:[],npc:[]};
var pileShuffleFx={player:0,npc:0};
function pileMarkDraw(sk){
  var now=Date.now();
  pileDrawFx[sk]=pileDrawFx[sk].filter(function(t){ return now-t<560; });
  pileDrawFx[sk].push(now);
  if(pileDrawFx[sk].length>4) pileDrawFx[sk].shift();
}
function pileMarkShuffle(sk){ pileShuffleFx[sk]=Date.now(); }
function deckPileBackHTML(){
  /* 頂層卡背：使用者提供的正確 5:7 黑金鳳凰圖（card-back.webp，
     原圖 1280×1792，金框貼邊、菱形與流蘇完整），直接填滿 5:7
     不延伸不裁切；圖未載入時退回暗金底。 */
  var src=(window.__XM_IMGS__||{}).cardBack;
  return src?'<img class="deckPileBackImg" src="'+src+'" alt="" draggable="false">':"";
}
function deckPileHTML(sk){
  var s=S(sk), count=s.deck.length, now=Date.now();
  var layers=Math.min(count,18);
  var step=layers>1?((count-1)/(layers-1)):1;
  var mid=layers>0?(layers-1)/2:0;
  var glow=!!(G&&G.started&&!G.over&&count>0&&G.turn===sk);
  var shuffling=now-pileShuffleFx[sk]<460;
  var html='<div class="deckPileWrap pile-'+sk+'" role="img" aria-label="'
    +(sk==="player"?"你的牌庫":oppName()+"牌庫")+' '+count+' 張">'
    +'<div class="deckPileScene'+(glow?' glow':'')+(count===0?' empty':'')
    +(shuffling?' is-shuffling':'')+'" style="--pile-step:'+step.toFixed(3)
    +';--pile-mid:'+mid
    +(shuffling?';animation-delay:-'+(now-pileShuffleFx[sk])+'ms':'')+'">'
    +'<div class="deckPileShadow"></div>';
  if(count===0) html+='<div class="deckPileEmpty"></div>';
  for(var i=0;i<layers;i++){
    var top=i===layers-1;
    html+='<div class="deckPileCard '+(top?'is-top':'is-body')+'" style="--i:'+i
      +(top&&glow?';animation-delay:-'+(now%2000)+'ms':'')+'">'
      +(top?deckPileBackHTML():'')+'</div>';
  }
  /* 抽牌飛出：張數已扣，複製一張頂牌在原頂層位置飛出淡出，
     與 fx.draw 飛向手牌的卡同方向（我方往左下、敵方往右下）。 */
  pileDrawFx[sk]=pileDrawFx[sk].filter(function(t){ return now-t<560; });
  pileDrawFx[sk].forEach(function(t){
    html+='<div class="deckPileCard is-top is-drawing" style="--i:'+layers
      +';animation-delay:-'+(now-t)+'ms">'+deckPileBackHTML()+'</div>';
  });
  html+='</div><span class="deckPileCount'+(count===0?' zero':'')+'">'+count+'</span></div>';
  return html;
}
function infoHTML(sk){
  var s=S(sk);
  /* 精簡（2026-12-30）：牌庫張數只留牌堆徽章，不再重複文字；
     棄牌／手牌收成一行小字「棄 0・手 5」，完整說法走 aria-label。
     敵我共用，版面位置不變。 */
  return deckPileHTML(sk)
    +'<span class="meta pileMeta" role="img" aria-label="棄牌 '+s.discard.length
    +' 張，手牌 '+s.hand.length+' 張">棄 <b>'+s.discard.length
    +'</b>・手 <b>'+s.hand.length+'</b></span>';
}
/* ---------- 手牌堆疊＋左側放大預覽（2026-12-29） ----------
   手牌像百聞牌扇形重疊排列（layoutHand 依張數與容器寬算重疊步距，
   10 張也不溢出）；滑鼠懸停／鍵盤聚焦某張時該張上浮抽出，畫面左側
   放大顯示完整卡面（#cardPreview，pointer-events:none 不擋操作），
   移開淡出（0.25s，內容保留到淡完才隱藏）。手機觸控：先點選預覽（pickedUid，該張上浮＋左上放大），
   再點同一張打出、點別處或 Esc 取消；滑鼠維持點一下直接打出。
   不可用牌不掛 disabled（disabled 收不到 hover/click，預覽與原因看不到），
   改 unplayable class（原因寫進 aria-label），cardClick 內照舊擋下。 */
var pickedUid=null;
/* 統一懸停預覽（2026-12-31 使用者定案「兩個本質上是同個東西」）：
   手牌、弟子人物卡（我方／敵方、準備區／戰場，零境與重傷
   調息中亦可）、結界卡共用同一個 #cardPreview 預覽位（左側
   固定位）、同一個顯示／隱藏狀態 previewHover、同一套卡面
   尺寸與淡入淡出，不再有各自定位的第二套預覽。previewHover
   值為 "hand:<uid>"／"char:<所屬方>|<弟子 id>"／
   "barrier:<所屬方>|<第幾個結界>"，永遠只顯示最後懸停的
   那一張，移開即淡出。pickedUid 是觸控點選手牌的預覽來源
   （無懸停時顯示），同走 syncCardPreview。弟子預覽開始拖曳、
   進入指定目標、開啟彈窗或滑鼠離開圖塊即隱藏；桌面滑鼠
   專用，觸控不觸發。 */
var previewHover=null;
function previewHoverIs(kind){
  return !!previewHover&&previewHover.indexOf(kind+":")===0;
}
/* 手牌收緊／展開（2026-12-30，照百聞牌參考）：平時收緊重疊靠右下
   並下沉只露上半（步距約卡寬 40%、--sink 下沉量在 gameCss 末段），
   滑鼠懸停手牌區／鍵盤聚焦／觸控點選預覽／換牌階段才展開成原本
   不重疊的扇形；移開滑鼠（且無聚焦/點選）收回。展開狀態切換時
   加 .handAnimating 讓 margin 與下沉量平滑過渡，render 重建 DOM
   時狀態未變不加，避免每次重繪都滑動。 */
var handHover=false, handFocus=false, handExpandedState=null, handAnimTimer=0;
function handIsExpanded(){
  var handEl=document.getElementById("hand");
  /* 聚焦的牌被 render 移除時 focusout 不一定觸發，順手校正 */
  if(handFocus&&handEl&&!handEl.contains(document.activeElement))
    handFocus=false;
  return handHover||handFocus||pickedUid!=null
    ||!!(G&&G.phase==="mulligan"&&G.started&&!G.over);
}
/* 目前預覽內容的快取鍵：同內容不重寫 innerHTML（render 重跑或淡出中
   重新懸停同一張都不閃爍）；換懸停另一張只換內容、.show 不摘，
   opacity 不下沉，平滑更換。 */
var previewKey=null;
var lastPointerType="", lastPointerAt=0;
function handCardState(inst){
  var s=S("player"), def=CARD_BY_ID[inst.cardId], chk=playableCheck("player",inst);
  var myTurn=G.turn==="player"&&G.phase==="action"&&!G.busy&&!G.over;
  /* 換牌階段：手牌不是打出而是點選標記換掉，不壓暗、不亮瞬發光暈 */
  var mulligan=G.phase==="mulligan"&&G.started&&!G.over;
  var marked=mulligan&&!!(G.mulliganMarked&&G.mulliganMarked[inst.uid]);
  var dis=mulligan?false:(!myTurn||!chk.ok);
  var reason="";
  if(mulligan) reason="";
  else if(G.turn==="player"&&G.phase==="realm") reason="先選擇升境界的角色";
  else if(!chk.ok) reason=chk.reason;
  else if(!myTurn&&!G.over) reason=oppName()+"回合";
  /* 瞬發藍色流光：本回合免費瞬發可用、且這張現在打得出去才亮
     （固定藍色 #4cc9ff，白外框與稀有度內框不變）；
     瞬發已用過（要付 1 靈火）或不可打（境界未到/零境/重傷等）都不亮。
     衍生牌無靈火消耗、不佔瞬發名額，打得出去就常亮。 */
  var instantGlow=!mulligan && !!def.instant && (!!def.free || !s.instantUsed) && !dis;
  /* 一般可打出淡金靜光（2026-12-30）：非瞬發免費狀態、但現在
     打得出去（dis 已含靈火／境界／目標條件，共用 playableCheck
     判定）就亮類似的光，只是邊框不流轉、只呼吸明暗。瞬發已用
     改付靈火時同一般牌亮靜光；不可打出不亮、維持暗淡。
     優先序：instantGlow 藍流光 > playableGlow 淡金靜光 > 不亮。 */
  var playableGlow=!mulligan && !dis && !instantGlow;
  var extra=(inst.shadow?'<span class="shadowTag">影畫 · 回合結束消失</span>':"")
    +(inst.token?'<span class="tokenTag">衍生牌 · 打出 +3 銀兩</span>':"")
    +(dis&&reason?'<span class="reason">'+reason+'</span>':"");
  return {def:def,dis:dis,reason:reason,
    instantGlow:instantGlow,playableGlow:playableGlow,extra:extra,mulligan:mulligan,marked:marked};
}
function handHTML(){
  var s=S("player");
  /* 生牌中央展示中的牌（pendingReveal）先不進手牌顯示、不可點，
     飛入完成解除標記後才出現（見 revealGeneratedCards）。
     換牌階段已選中的牌移到中央展示（renderMulliganCenter），
     手牌區只剩未選的牌，不在兩處重複顯示同一張。 */
  var mulligan=G.phase==="mulligan"&&G.started&&!G.over;
  var visible=s.hand.filter(function(inst){
    return !inst.pendingReveal
      &&!(mulligan&&G.mulliganMarked&&G.mulliganMarked[inst.uid]);
  });
  if(!visible.length)
    return '<div class="meta">'
      +(mulligan&&s.hand.length?"（已全選至中央，點中央牌可取消）":"（沒有手牌）")
      +'</div>';
  return visible.map(function(inst,i){
    var st=handCardState(inst), def=st.def;
    return '<button class="card compactCard realm'+def.realm+rarityClass(def)+(inst.shadow?" shadowCard":"")+(inst.token?" tokenCard":"")+(st.instantGlow?" instantGlow":"")+(st.playableGlow?" playableGlow":"")+(st.dis?" unplayable":"")+(st.marked?" mulliganMarked":"")+(inst.uid===pickedUid?" picked":"")+'"'
      +' style="z-index:'+(i+1)+'"'+(st.mulligan?' aria-pressed="'+(st.marked?"true":"false")+'"':"")
      +' aria-label="'+def.name+"，"+CHAR_BY_ID[def.char].name+"，"+REALM_TXT[def.realm]+def.type+"，"+cardRarity(def)+(st.instantGlow?"，瞬發免費可用":(st.playableGlow?"，現在可打出":""))+"，"+def.desc+(st.mulligan?(st.marked?"。已標記換掉，再點取消標記":"。換牌階段，點選標記換掉"):(st.dis&&st.reason?"。現在不能打出："+st.reason:""))+'" data-act="cardClick" data-arg="'+inst.uid+'">'
      +((st.instantGlow||st.playableGlow)?flowFxHTML():"")
      +handCardFaceHTML(def,inst,st)
      +'</button>';
  }).join("");
}
/* ================= 換牌中央展示（2026-12-31） =================
   開場換牌點選要換掉的牌，該牌從手牌移到畫面中央並排成一列
   （依原手牌順序），完整卡面＋緋紅高亮＋「換掉」標籤；手牌區
   只剩未選的牌（handHTML 過濾已選，不重複顯示）。點中央牌
   取消選取、移回手牌原位。移動走 FLIP：cardClick 換牌分支
   先記錄手牌＋中央每張牌的位置，render 後把每張牌從舊位置
   平滑滑到新位置（被點的那張跨區移動、其餘牌讓位重排也滑）。
   托盤固定中央偏上（top 44%），不遮頂部換牌確認條與階段字；
   容器 pointer-events:none、只有牌本身可點，不擋棋盤操作。
   確認換牌時中央牌一起飛向我方牌庫消失（confirmMulligan），
   補抽照原抽牌演出。只顯示我方已選牌，不洩漏對方手牌；
   非對戰畫面由 syncBattleOverlays／clearBattleTransients 卸載。 */
function renderMulliganCenter(){
  var marked=(G&&G.phase==="mulligan"&&G.started&&!G.over
      &&!G.awaitUshioMulligan&&battleScreenVisible())
    ? S("player").hand.filter(function(h){
        return G.mulliganMarked&&G.mulliganMarked[h.uid]; })
    : [];
  var tray=document.getElementById("mulliganCenter");
  if(!marked.length){
    if(tray) tray.remove();
    return;
  }
  /* 確認飛出演出中不重建托盤，免得飛到一半的牌跳回中央 */
  if(tray&&tray.classList.contains("flying")) return;
  if(!tray){
    tray=document.createElement("div");
    tray.id="mulliganCenter";
    document.body.appendChild(tray);
  }
  tray.style.setProperty("--mul-n",String(marked.length));
  tray.innerHTML='<div class="mulliganCenterRow" role="group" '
    +'aria-label="已選要換掉的牌，點中央的牌可取消選取">'
    +marked.map(function(inst){
      var def=CARD_BY_ID[inst.cardId];
      return '<button class="card mulliganCenterCard realm'+def.realm
        +rarityClass(def)+'" aria-pressed="true" aria-label="'
        +def.name+"，"+CHAR_BY_ID[def.char].name+"，"
        +REALM_TXT[def.realm]+def.type+"，"+cardRarity(def)+"，"+def.desc
        +'。已選換掉，點選取消並移回手牌" data-act="cardClick" data-arg="'
        +inst.uid+'">'
        +cardFaceHTML(def,'<span class="mulliganTag">換掉</span>')
        +'</button>';
    }).join("")
    +'</div><div class="mulliganCenterCaption">已選 '+marked.length
    +' 張換掉 · 點中央牌取消</div>';
}
function captureMulliganRects(){
  var rects={};
  document.querySelectorAll("#hand .card[data-arg],"
      +"#mulliganCenter .card[data-arg]").forEach(function(el){
    var r=el.getBoundingClientRect();
    rects[el.getAttribute("data-arg")]={cx:r.left+r.width/2,
      cy:r.top+r.height/2,w:r.width};
  });
  return rects;
}
function flipMulliganCards(before){
  if(window.matchMedia
      &&window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  document.querySelectorAll("#hand .card[data-arg],"
      +"#mulliganCenter .card[data-arg]").forEach(function(el){
    var old=before[el.getAttribute("data-arg")];
    if(!old) return;
    var r=el.getBoundingClientRect();
    var dx=old.cx-(r.left+r.width/2), dy=old.cy-(r.top+r.height/2);
    var scale=r.width?old.w/r.width:1;
    if(Math.abs(dx)<2&&Math.abs(dy)<2&&Math.abs(scale-1)<0.02) return;
    el.style.transition="none";
    el.style.transformOrigin="50% 50%";
    el.style.transform="translate("+dx+"px,"+dy+"px) scale("
      +scale.toFixed(3)+")";
    el.style.zIndex="65";
    void el.offsetWidth; /* 強制 reflow，下一幀才啟動過渡 */
    requestAnimationFrame(function(){
      el.style.transition="transform .38s cubic-bezier(.2,.9,.25,1)";
      el.style.transform="";
      setTimeout(function(){
        el.style.transition=""; el.style.transformOrigin="";
        el.style.zIndex="";
      },420);
    });
  });
}
/* 扇形排列（2026-12-29 徽章壓邊線）：
   展開時左右下角徽章往外移壓在卡框邊線上、約四分之一出框
   （側邊出框 0.38em，見 gameCss 末段），所以手牌不重疊
   壓住右下徽章：步距＝卡寬＋兩側出框量＋4px 緩衝，相鄰
   兩顆徽章（前張右下、後張左下）不相撞、整顆完整露出，
   兩端出框量與旋轉角落外擴也先預留；容器塞不下時改縮小
   卡寬維持間距，不靠重疊。數字字級隨實際卡寬（卡寬
   12.5%，徽章寬約卡寬 18%，百聞牌比例），縮卡時同步縮小。
   旋轉總張角上限 26 度，兩端下沉成弧。
   收緊時（2026-12-30）靠右下重疊：步距約卡寬 40%（左上直式
   卡名完整露出，張數多到塞不下才再壓窄步距、不縮卡），
   扇角與弧度同步收小，下沉量由 CSS --sink 控制。 */
function layoutHand(){
  var handEl=document.getElementById("hand");
  if(!handEl) return;
  var wrap=document.getElementById("handWrap");
  var expanded=handIsExpanded();
  if(wrap) wrap.classList.toggle("expanded",expanded);
  if(handExpandedState!==null&&expanded!==handExpandedState){
    handEl.classList.add("handAnimating");
    if(handAnimTimer) clearTimeout(handAnimTimer);
    handAnimTimer=setTimeout(function(){
      handAnimTimer=0;
      handEl.classList.remove("handAnimating");
    },360);
  }
  handExpandedState=expanded;
  var cards=handEl.querySelectorAll(":scope > .card");
  var n=cards.length;
  if(!n) return;
  /* 先清掉上一輪縮卡的 inline 尺寸，量回 CSS 原始卡寬
     （resize 變寬時要能長回來） */
  for(var j=0;j<n;j++){ cards[j].style.width=""; cards[j].style.height=""; }
  var baseW=cards[0].offsetWidth;
  var rotStep=n>1?(expanded?Math.min(3.6,26/(n-1))
    :Math.min(1.6,12/(n-1))):0;
  /* 兩端卡旋轉後角落外擴，先預留邊距，不橫向溢出 */
  var rotExt=Math.sin(rotStep*Math.max(0,(n-1)/2)*Math.PI/180)
    *cards[0].offsetHeight*0.62;
  /* #hand 寬度隨內容收縮靠右（gameCss 末段），可用寬度看外層；
     左側 padding 是左下角掌門＋靈火橫排的預留區（2026-12-31），
     手牌展開不進預留區、不被掌門與火焰蓋住 */
  var padL=0;
  if(wrap&&window.getComputedStyle)
    padL=parseFloat(getComputedStyle(wrap).paddingLeft)||0;
  var avail=(wrap?wrap.clientWidth:handEl.clientWidth)-padL-20-rotExt*2;
  function fsFor(w){ return Math.min(22,w*0.125); }
  /* 含兩端徽章出框的總寬：步距保證相鄰徽章不相撞 */
  function totalFor(w){
    var side=0.38*fsFor(w);
    return n>1?w+(n-1)*(w+2*side+4)+2*side:w+2*side;
  }
  var cardW=baseW, step=0;
  if(expanded){
    if(totalFor(cardW)>avail){
      /* 字級隨卡寬縮放，迭代收斂到塞得下的卡寬 */
      for(var it=0;it<24&&totalFor(cardW)>avail;it++)
        cardW*=avail/totalFor(cardW);
      cardW=Math.max(cardW,40);
    }
    step=n>1?cardW+2*0.38*fsFor(cardW)+4:0;
  }else if(n>1){
    step=Math.max(28,Math.min(cardW*0.4,(avail-cardW)/(n-1)));
  }
  if(cardW<baseW-1){
    for(var k=0;k<n;k++){
      cards[k].style.width=cardW.toFixed(1)+"px";
      cards[k].style.height=(cardW*7/5).toFixed(1)+"px";
    }
  }
  handEl.style.setProperty("--hand-stat-fs",
    Math.max(11,fsFor(cardW)).toFixed(1)+"px");
  for(var i=0;i<n;i++){
    var off=i-(n-1)/2;
    cards[i].style.marginLeft=i===0?"0px":(step-cardW).toFixed(1)+"px";
    cards[i].style.setProperty("--rot",(off*rotStep).toFixed(2)+"deg");
    cards[i].style.setProperty("--arc",
      (expanded?Math.min(26,off*off*1.5)
        :Math.min(12,off*off*0.8)).toFixed(1)+"px");
  }
}
function previewEl(){
  var el=document.getElementById("cardPreview");
  if(!el){
    el=document.createElement("div");
    el.id="cardPreview";
    el.setAttribute("aria-hidden","true");
    document.body.appendChild(el);
  }
  return el;
}
function clearCardPreview(){
  previewHover=null; pickedUid=null;
  /* 只摘 .show，內容留著走 CSS 0.25s 淡出（滑鼠移開／手機取消／Esc
     都一樣）；淡出中重新懸停會從當下透明度平滑淡回。 */
  var el=document.getElementById("cardPreview");
  if(el) el.classList.remove("show");
}
/* 弟子懸停預覽的隱藏條件：指定目標中、拖曳部署進行中（已啟動
   或不可部署嘗試中）、任一彈窗開啟（選牌／占卜／規則／組牌／
   首頁／結算等 .overlay.show）時不顯示，且清掉 previewHover——
   結束後滑鼠還停在原圖塊也不自動重現，移開再懸停才再顯示，
   不擋指定目標與拖曳落點判斷（預覽本身 pointer-events:none）。 */
function charPreviewBlocked(){
  if(!G||G.targeting) return true;
  if(typeof deployDrag!=="undefined"&&deployDrag
      &&(deployDrag.active||deployDrag.attempted)) return true;
  if(document.querySelector(".overlay.show")) return true;
  return false;
}
function hideCharPreview(){
  if(previewHoverIs("char")){ previewHover=null; syncCardPreview(); }
}
/* 角色卡面目前狀態列：形態（含形態被動文字）、永久與心理戰
   修正、狀態標籤（覺醒／冰凍／封印／一閃／堅守可用／已出擊／
   重傷倒數／零境未登場）。特殊資源（天地合一層數／鼓舞／銀兩，
   黑市彈射累計小標籤在銀兩徽章下方）改掛卡面右上角徽章
   （resourceBadgesHTML forCharCard），文字區不再重複列數字。
   沒有的項目不列，不佔版面。 */
function charStatusHTML(sk,C){
  var lines=[];
  if(C.form&&FORMS[C.form]){
    var formDef=CARD_BY_ID[C.form];
    lines.push('<span class="charStatusLine"><b>形態・'+FORMS[C.form].name+'</b>'
      +'（'+FORMS[C.form].pow+'/'+FORMS[C.form].hp+'）'
      +(formDef?" "+colorDesc(formDef.desc):"")+'</span>');
  }
  var mods=[];
  if(C.permPow||C.permHp)
    mods.push("永久 "+signedNum(C.permPow)+"/"+signedNum(C.permHp));
  if(C.mindBuff) mods.push("心理戰 +"+(2*C.mindBuff)+"/+"+(2*C.mindBuff));
  if(C.mindDebuff) mods.push("心理戰 -"+(2*C.mindDebuff)+"/-"+(2*C.mindDebuff));
  if(mods.length)
    lines.push('<span class="charStatusLine"><b>修正</b> '+mods.join("・")+'</span>');
  var tags=[];
  if(C.realm<1&&alive(C)) tags.push("零境・尚未登場");
  if(!alive(C))
    tags.push(C.reviveReady?"重傷調息・即將復活":"重傷調息・"+C.down+" 回合後復活");
  if(C.awakened) tags.push("覺醒");
  if(C.frozen) tags.push("冰凍");
  if(C.sealed&&alive(C)) tags.push("封印・無法移出戰場");
  if(C.flash) tags.push("一閃");
  if(holdReadyFor(sk,C)) tags.push("堅守可用");
  if(C.sortied&&G.turn===sk&&alive(C)) tags.push("已出擊");
  if(tags.length)
    lines.push('<span class="charStatusLine charStatusTags">'
      +tags.map(function(t){ return '<span class="chip">'+t+'</span>'; }).join("")
      +'</span>');
  return lines.length
    ? '<span class="charStatus">'+lines.join("")+'</span>' : "";
}
/* 弟子懸停角色卡面：沿用組牌人物被動卡語言（中性雙框、頂部
   標籤、右側弟子名牌、左上直式被動名），立繪用標準立繪
   （白琴原圖）；內容以目前對局狀態為準，四角徽章齊全——
   左上境界菱形、右上特殊資源淡金小圓（與弟子格同一套
   resourceBadgesHTML，只顯示目前數量：白琴天地合一層數、
   墨寒鼓舞、九娘銀兩，黑市彈射累計小標籤在銀兩徽章下方；
   青蘿無特殊資源不掛，收到踏影轉入鼓舞才掛鼓舞徽章＋
   「鼓舞」小標籤；白琴／九娘同時持有轉入鼓舞時本人資源
   在上、鼓舞在下疊放並加標籤區分，提示列亦標明鼓舞數）、
   左下目前力量、右下目前生命（護甲盾徽章有護甲才掛，疊在
   生命徽章左側）；被動全文＋覺醒追加（未覺醒壓暗、已覺醒
   亮起），下方接形態／狀態列（資源數字不再重複列文字行）。
   零境與重傷調息中照常顯示目前數值與資源徽章（圖塊本身
   零境不顯示，資訊卡補上，例如墨寒零境鼓舞 0）。
   資源徽章疊放超過一顆（黑市小標籤／轉入鼓舞）時右側名牌
   依疊放高度下移避開，不被徽章壓住（plateTop 以徽章 em
   換算 --stat-fs 的 0.72 倍，隨卡面尺寸縮放）。 */
function charPreviewHTML(sk,C){
  var def=CHAR_BY_ID[C.id], p=CHAR_PASSIVES[C.id];
  var pimg=def.portraitImg||def.img;
  var art=pimg?'style="background-image:url('+pimg+');background-position:'
    +(def.portraitPos||def.artPos||"50% 15%")+'"':"";
  var hpCur=Math.max(0,C.hp), hpMax=maxHp(C), pow=effPow(C);
  var inBattle=S(sk).battle===C.id;
  var hint=(sk==="player"?"我方":"敵方")+"・"+def.name+" "+REALM_TXT[C.realm]
    +"・"+(inBattle?"戰場":"準備區")
    +"・攻 "+pow+" 血 "+hpCur+"/"+hpMax
    +(C.armor>0?" 護甲 "+C.armor:"")
    +resourceAria(sk,C,true);
  /* 資源徽章疊放高度（徽章自身 em 為單位）：主徽章圓徑 1.75、
     黑市／鼓舞小標籤約 0.95（含間距）、轉入鼓舞第二顆 1.86
     （含間距）。人物卡徽章字級是 --stat-fs 的 0.72 倍
     （2026-12-31 縮回與其他角徽章同比例，見 gameCss 人物
     卡段），換算名牌位置時整體乘 0.72；超過一顆時名牌下移
     到疊放下方（徽章上出框 0.44＋留白 0.32，同乘 0.72），
     單顆時名牌位置照舊（徽章底約 0.94×--stat-fs，名牌在
     其下方）。青蘿收到鼓舞是鼓舞圓＋標籤，同樣下移避開。 */
  var resStackEm=0;
  if(C.id==="baiqin"||C.id==="jiuniang"||C.id==="mohan"||C.drum>0)
    resStackEm+=1.75;
  if(C.id==="jiuniang"&&C.form==="black-market") resStackEm+=0.95;
  if(C.id!=="mohan"&&C.drum>0&&(C.id==="baiqin"||C.id==="jiuniang"))
    resStackEm+=1.86;
  if(C.id!=="mohan"&&C.drum>0) resStackEm+=0.95;
  var plateTop=resStackEm>1.75
    ? ";top:calc(var(--stat-fs)*"
      +((resStackEm-0.44+0.32)*0.72).toFixed(3)+")"
    : "";
  var html='<div class="card previewCard charPreviewCard'
    +(!alive(C)?" charDown":(C.realm<1?" charZero":""))+'">'
    +'<span class="cardArt" '+art+'></span>'
    +'<span class="cardShade"></span>'
    +realmDiamondHTML(C.realm)
    +resourceBadgesHTML(sk,C,true)
    +'<span class="passiveTopTag">'+(sk==="player"?"我方弟子":"敵方弟子")+'</span>'
    +'<span class="ownerPlate" style="border-color:'+def.color+plateTop+'">'+def.name+'</span>'
    +'<span class="cnameVert">'+p.name+'</span>'
    +numPairHTML(pow,hpCur,"heart","力量","生命",
      "目前力量 "+pow+" 生命 "+hpCur+"/"+hpMax
        +(C.armor>0?" 護甲 "+C.armor:""),"charStats")
    +(C.armor>0
      ? '<span class="formStats statArmor" aria-hidden="true">'
        +'<span class="numBadge shieldBadge">'+numBadgeSVG("shield")
        +'<b>'+C.armor+'</b></span></span>'
      : "")
    +'<span class="cardBody">'
    +'<span class="desc">'+colorDesc(p.desc)+'</span>'
    +'<span class="passiveAwake'+(C.awakened?" awakeOn":"")+'">'
    +colorDesc(p.awake)+'</span>'
    +charStatusHTML(sk,C)
    +'</span>'
    +'<span class="typeTag cardTypeTag">人物・被動</span>'
    +'</div>'
    +'<div class="previewHint">'+hint+'</div>';
  /* 快取鍵含全部顯示狀態：懸停期間數值／狀態變化（受傷、疊層、
     冰凍、形態…）render 時即時刷新，同狀態不重寫不閃爍。 */
  var key="char|"+sk+"|"+C.id+"|"+C.realm+"|"+pow+"|"+hpCur+"|"+hpMax
    +"|"+C.armor+"|"+(C.form||"")+"|"+C.layers+"|"+C.drum+"|"+C.silver
    +"|"+S(sk).blackSpentAcc+"|"+C.permPow+"|"+C.permHp
    +"|"+(C.mindBuff||0)+"|"+(C.mindDebuff||0)
    +"|"+(C.awakened?1:0)+(C.frozen?1:0)+(C.sealed?1:0)+(C.flash?1:0)
    +(holdReadyFor(sk,C)?1:0)+(C.sortied?1:0)
    +"|"+C.down+"|"+(C.reviveReady?1:0)+"|"+(inBattle?1:0)
    +"|"+(G.turn===sk?1:0);
  return {html:html,key:key};
}
/* 統一預覽同步：依 previewHover（手牌／弟子人物卡／結界卡，
   最後懸停者）或觸控點選 pickedUid，在同一個左側預覽位顯示
   該張完整卡面，同尺寸、同淡入淡出。牌已離手（打出/棄掉）、
   結界已消失（耐久歸零）自動收起；弟子預覽隱藏條件見
   charPreviewBlocked。 */
function syncCardPreview(){
  if(!battleScreenVisible()){
    previewHover=null; pickedUid=null;
    var pel=document.getElementById("cardPreview");
    if(pel) pel.classList.remove("show");
    return;
  }
  var el=previewEl();
  if(previewHoverIs("char")){
    if(charPreviewBlocked()){
      previewHover=null;
    }else{
      var cParts=previewHover.slice(5).split("|"), cSk=cParts[0], cId=cParts[1];
      var C=CHAR_BY_ID[cId]?ch(cSk,cId):null;
      if(C){
        var cp=charPreviewHTML(cSk,C);
        if(cp.key!==previewKey){
          previewKey=cp.key;
          el.innerHTML=cp.html;
        }
        el.classList.add("show");
        return;
      }
      previewHover=null;
    }
  }
  if(previewHoverIs("barrier")&&G){
    var bParts=previewHover.slice(8).split("|"), bSk=bParts[0], bIdx=parseInt(bParts[1],10);
    var bar=barriersOf(bSk)[bIdx];
    if(bar){
      var bDef=CARD_BY_ID[bar.id]||CARD_BY_ID.verdant;
      var bHint=(bSk==="player"?"你的":"對方的")+bDef.name
        +" · 耐久 "+bar.durability+"／"+BARRIER_MAX_DURABILITY;
      var bKey=previewHover+"|"+bar.durability;
      if(bKey!==previewKey){
        previewKey=bKey;
        el.innerHTML='<div class="card previewCard realm'+bDef.realm+rarityClass(bDef)+'">'
          +cardFaceHTML(bDef,"")+'</div>'
          +'<div class="previewHint">'+bHint+'</div>';
      }
      el.classList.add("show");
      return;
    }
    previewHover=null;
  }
  var uid=previewHoverIs("hand")
    ? parseInt(previewHover.slice(5),10) : pickedUid;
  var inst=uid!=null&&G?S("player").hand.filter(function(h){return h.uid===uid;})[0]:null;
  if(!inst){
    if(previewHoverIs("hand")&&!S("player").hand.some(function(h){return h.uid===uid;})) previewHover=null;
    if(pickedUid!=null&&!S("player").hand.some(function(h){return h.uid===pickedUid;})) pickedUid=null;
    el.classList.remove("show");
    return;
  }
  var st=handCardState(inst), def=st.def;
  var hint=st.mulligan?(st.marked?"已標記換掉 · 再點取消標記":"點選標記換掉 · 也可不換直接確認")
    :st.dis?(st.reason||"現在不能打出")
    :(pickedUid===uid?"再點一次打出 · 點別處取消":"點擊打出");
  var key=uid+"|"+hint+"|"+st.extra+"|"+(st.instantGlow?2:(st.playableGlow?1:0))+(st.dis?1:0);
  if(key!==previewKey){
    previewKey=key;
    el.innerHTML='<div class="card previewCard realm'+def.realm+rarityClass(def)
      +(inst.shadow?" shadowCard":"")+(inst.token?" tokenCard":"")
      +(st.instantGlow?" instantGlow":"")+(st.playableGlow?" playableGlow":"")+(st.dis?" unplayable":"")+'">'
      +((st.instantGlow||st.playableGlow)?flowFxHTML():"")
      +cardFaceHTML(def,st.extra)+'</div>'
      +'<div class="previewHint">'+hint+'</div>';
  }
  el.classList.add("show");
}
function render(){
  if(!G) return;
  document.getElementById("npcMaster").innerHTML=masterHTML("npc");
  document.getElementById("npcRow").innerHTML=rowHTML("npc");
  document.getElementById("npcInfo").innerHTML=infoHTML("npc");
  document.getElementById("npcBattle").innerHTML=battleHTML("npc");
  document.getElementById("playerBattle").innerHTML=battleHTML("player");
  document.getElementById("playerRow").innerHTML=rowHTML("player");
  document.getElementById("playerMaster").innerHTML=masterHTML("player");
  document.getElementById("playerInfo").innerHTML=infoHTML("player");
  /* 結界圓圈：我方掌門面板上方、敵方掌門面板下方（固定定位
     dock，JS 依掌門面板位置錨定；掌門內容先更新再定位） */
  renderBarrierDock("npc");
  renderBarrierDock("player");
  document.getElementById("endTurnBtn").disabled=
    !(G.turn==="player"&&G.phase==="action"&&!G.busy&&!G.over);
  document.getElementById("hand").innerHTML=handHTML();
  layoutHand();
  renderMulliganCenter(); /* 換牌已選牌中央展示（非換牌階段自動卸載） */
  syncCardPreview();
  var banner=document.getElementById("turnBanner");
  if(G.over) banner.textContent="對局結束";
  else if(G.phase==="mulligan"&&G.started)
    banner.textContent=(onlineMode&&G.awaitUshioMulligan)
      ?"換牌階段 · 等うしお換牌":"換牌階段";
  else if(G.turn==="npc") banner.textContent="第 "+G.round+" 回合 · "
    +(onlineMode?"うしお思考中…":"對方行動中…");
  else if(G.phase==="realm") banner.textContent="第 "+G.round+" 回合 · 選擇升境界（點發光弟子）"+
    (G.realmPicksLeft>1?" · 本回合可升兩次":"");
  else banner.textContent="第 "+G.round+" 回合 · 你的行動";
  /* 拍下商品指定目標可點敵掌門：targeting 含 master 時掌門角發光可點 */
  ["player","npc"].forEach(function(k){
    var mel=document.getElementById(k+"Master");
    var canPick=!!(G.targeting && G.targeting.eligible.some(function(e){return e.sk===k&&e.id==="master";}));
    mel.classList.toggle("masterSelectable",canPick);
    mel.classList.toggle("masterFrozen",!!S(k).masterFrozen);
    if(canPick){ mel.setAttribute("data-act","masterClick"); mel.setAttribute("data-arg",k);
      mel.setAttribute("role","button"); mel.setAttribute("tabindex","0");
      mel.setAttribute("aria-label",(k==="player"?"你的":"對方")+"掌門，點選為指定目標"); }
    else { mel.removeAttribute("data-act"); mel.removeAttribute("data-arg");
      mel.removeAttribute("role"); mel.removeAttribute("tabindex"); mel.removeAttribute("aria-label"); }
  });
  /* 換牌確認條：只在換牌階段顯示，按鈕文字帶已標記張數 */
  var mb=document.getElementById("mulliganBar");
  if(mb){
    var inMulligan=G.phase==="mulligan"&&G.started&&!G.over&&!G.awaitUshioMulligan
      &&battleScreenVisible();
    mb.classList.toggle("show",inMulligan);
    if(inMulligan){
      var markedCount=Object.keys(G.mulliganMarked||{}).length;
      /* 短文字：手機一列放得下（任意張／可不換寫在日誌與手牌標籤） */
      document.getElementById("mulliganText").textContent=
        markedCount?("已選 "+markedCount+" 張到中央"):"點選手牌移到中央換掉";
      document.getElementById("mulliganBtn").textContent=
        markedCount?("確認換牌（換 "+markedCount+" 張）"):"確認換牌（不換）";
    }
  }
  /* 「你的手牌」標籤已拿掉（2026-12-30）；換牌階段保留操作提示，
     平時空字串由 CSS :empty 收起，不佔版面。 */
  document.getElementById("handLabel").textContent=
    (G.phase==="mulligan"&&G.started&&!G.awaitUshioMulligan)?"點選手牌移到中央換掉 · 點中央牌取消":"";
  var prompt=document.getElementById("prompt");
  if(G.targeting&&battleScreenVisible()){ prompt.classList.add("show");
    document.getElementById("promptText").textContent=
      G.targeting.prompt+"（點無效區域取消）"; }
  else prompt.classList.remove("show");
  syncAimArc(); /* 指向拋物虛線跟著 targeting 開關（見下方指向弧線段） */
}

/* ================= 指向拋物虛線（2026-12-30） =================
   參考百聞牌指向特效：選擇目標時（打出需指定目標的牌的
   G.targeting，含心理戰／踏影第二段）與拖曳部署（出擊／堅守）
   期間，從來源（手牌／第一段選中的弟子／被拖弟子原位）到
   游標畫一條拋物虛線：SVG 二次貝茲曲線、淡金→紫金漸層、
   虛線往目標流動、底層光暈、末端四芒星箭尖指向目標
   （切線方向）。懸停合法目標時末端吸附目標中心、弧線轉亮
   金、目標加 aimHover 強高亮；懸停非法弟子／掌門（或拖到
   不可用落點區）弧線轉暗紅；其餘位置跟隨游標中性顯示。
   拖曳部署懸停落點區時吸附該戰場格中心，堅守／出擊可用
   轉亮、不可用轉暗紅，兩區外中性跟隨游標（複本照常跟隨）。
   純視覺覆蓋層：pointer-events none，不改目標選擇規則與
   點擊判定；pointermove 只記座標，rAF 節流重繪。取消選擇
   （prompt 取消鈕）、選定目標、放開／取消拖曳即消失
   （render 與拖曳收尾都呼叫 syncAimArc）。鍵盤操作時
   （最後輸入為鍵盤）吸附目前聚焦的合法目標。 */
var aimPointer={x:0,y:0,seen:false};
var aimKeyboard=false, aimRaf=0, aimSvg=null, aimHoverEl=null, aimSourceEl=null;
var aimState="hidden"; /* hidden / neutral / valid / invalid */
/* 弧線掛載點：遊戲根容器內（#app 的父層，與 #prompt 同一
   stacking context），不要掛 document.body——宿主外殼若讓
   .hatch-space-root 建立高 z-index stacking context 且內層
   有不透明底色，掛 body 的弧線會被整層蓋住看不見
   （2026-12-30 Gemini 原始碼分析，PC 實測沒有虛線）。 */
function aimArcHost(){
  var app=document.getElementById("app");
  if(app&&app.parentElement) return app.parentElement;
  return app||document.body;
}
function aimArcEl(){
  var host=aimArcHost();
  if(aimSvg&&aimSvg.parentNode===host) return aimSvg;
  if(aimSvg&&aimSvg.parentNode) aimSvg.parentNode.removeChild(aimSvg);
  var NS="http://www.w3.org/2000/svg";
  function el(tag,attrs){
    var n=document.createElementNS(NS,tag);
    for(var k in attrs) n.setAttribute(k,attrs[k]);
    return n;
  }
  var svg=el("svg",{id:"xmAimArc","aria-hidden":"true",
    /* viewBox 與元素同尺寸＋preserveAspectRatio none：座標 1:1
       對應視窗像素，不因元素尺寸與 viewBox 比例不同被
       letterbox 縮放／平移（座標系不一致是弧線消失的可能因） */
    preserveAspectRatio:"none"});
  /* 子節點逐一 createElementNS 建立，不用 svg.innerHTML
     （部分環境 innerHTML 建 SVG 子節點不可靠，grad 查不到
     會讓 syncAimArc 拋例外、弧線永遠不出現）。ID 加 xm
     命名空間前綴，避免併入主遊戲時全域 ID 衝突。 */
  var defs=el("defs",{});
  var grad=el("linearGradient",{id:"xmAimGrad",gradientUnits:"userSpaceOnUse"});
  grad.appendChild(el("stop",{offset:"0","stop-color":"#e8cd8f"}));
  grad.appendChild(el("stop",{offset:".55","stop-color":"#d9b26a"}));
  grad.appendChild(el("stop",{offset:"1","stop-color":"#b78cff"}));
  defs.appendChild(grad);
  svg.appendChild(defs);
  /* 只畫流動虛線本體＋星尖，不加底層光暈寬帶／實線襯底
     （2026-12-30 使用者實測：不要金色底色） */
  svg.appendChild(el("path",{"class":"aimDots",fill:"none"}));
  svg.appendChild(el("circle",{"class":"aimSrc",r:"6.5"}));
  var tip=el("g",{"class":"aimTip"});
  tip.appendChild(el("path",{"class":"aimStar",
    d:"M26 0 L6.5 4.6 L0 15 L-4.6 4.6 L-15 0 L-4.6 -4.6 L0 -15 L6.5 -4.6 Z"}));
  svg.appendChild(tip);
  host.appendChild(svg);
  aimSvg=svg;
  return svg;
}
function setAimHover(el){
  if(aimHoverEl===el) return;
  if(aimHoverEl&&aimHoverEl.classList) aimHoverEl.classList.remove("aimHover");
  aimHoverEl=el||null;
  if(aimHoverEl&&aimHoverEl.classList) aimHoverEl.classList.add("aimHover");
}
function setAimSource(el){
  if(aimSourceEl===el) return;
  if(aimSourceEl&&aimSourceEl.classList) aimSourceEl.classList.remove("aimSource");
  aimSourceEl=el||null;
  if(aimSourceEl&&aimSourceEl.classList) aimSourceEl.classList.add("aimSource");
}
function hideAimArc(){
  aimState="hidden";
  setAimHover(null); setAimSource(null);
  if(aimSvg) aimSvg.classList.remove("show","aimValid","aimInvalid");
}
function scheduleAimArc(){
  if(aimRaf) return;
  aimRaf=requestAnimationFrame(function(){ aimRaf=0; syncAimArc(); });
}
/* 目前指向情境：回傳 {srcEl, srcTop, end:{x,y}|null, state, hoverEl}
   或 null（不在指向中）。end 為 null 時跟隨游標。 */
function aimContext(){
  if(!battleScreenVisible()) return null; /* 非對戰畫面不畫指向弧線 */
  if(G&&G.targeting){
    var t=G.targeting, srcEl=null, srcTop=false;
    if(t.step===2&&t.targets.t1){
      /* 心理戰／踏影第二段：從第一段選中的弟子指向第二名 */
      var sk1=t.spec==="mindWar"?"npc":"player";
      srcEl=document.querySelector('[data-tile="'+sk1+"-"+t.targets.t1.id+'"]');
    }
    if(!srcEl){
      srcEl=document.querySelector('#hand .card[data-arg="'+t.inst.uid+'"]');
      srcTop=true; /* 手牌來源取卡頂，弧線自卡面射出 */
    }
    if(!srcEl) return null;
    var hoverEl=null, state="neutral", end=null;
    function judge(el){
      if(!el) return null;
      var sk=null,id=null;
      if(el.classList.contains("masterCorner")){
        sk=el.getAttribute("data-master"); id="master";
      }else{
        var dt=el.getAttribute("data-tile")||"";
        var cut=dt.indexOf("-");
        if(cut<0) return null;
        sk=dt.slice(0,cut); id=dt.slice(cut+1);
      }
      if(!sk||!id) return null;
      var ok=t.eligible.some(function(e){ return e.sk===sk&&e.id===id; });
      return {el:el,ok:ok};
    }
    if(aimKeyboard){
      var ae=document.activeElement;
      var jf=ae&&ae.classList&&(ae.classList.contains("tile")
        ||ae.classList.contains("masterCorner"))?judge(ae):null;
      if(jf&&jf.ok){ hoverEl=jf.el; state="valid"; }
    }
    if(!hoverEl&&aimPointer.seen){
      var under=document.elementFromPoint(aimPointer.x,aimPointer.y);
      var cand=under&&under.closest
        ? under.closest('.tile[data-tile],.masterCorner[data-master]') : null;
      var j=judge(cand);
      if(j){ hoverEl=j.el; state=j.ok?"valid":"invalid"; }
    }
    if(hoverEl){
      var hr=hoverEl.getBoundingClientRect();
      end={x:hr.left+hr.width/2,y:hr.top+hr.height/2};
    }
    /* 預設指向：合法目標群的中心（夾回畫面內）。剛進選目標、
       滑鼠未移動（或還壓在來源手牌上）時弧線先射向這裡，
       不等 pointermove 就看得到；手牌在畫面下方（視窗 <1280
       版面捲動）時舊版往上 170px 的示意段整段落在畫面外，
       使用者實測完全看不到虛線（2026-12-30 PC 空間截圖）。 */
    var dEnd=null, dCount=0, dX=0, dY=0;
    t.eligible.forEach(function(e){
      var el=e.id==="master"
        ? document.querySelector('.masterCorner[data-master="'+e.sk+'"]')
        : document.querySelector('[data-tile="'+e.sk+"-"+e.id+'"]');
      if(!el) return;
      var r=el.getBoundingClientRect();
      if(!r.width&&!r.height) return;
      dX+=r.left+r.width/2; dY+=r.top+r.height/2; dCount++;
    });
    if(dCount) dEnd={x:dX/dCount,y:dY/dCount};
    return {srcEl:srcEl,srcTop:srcTop,end:end,defaultEnd:dEnd,state:state,
      hoverEl:state==="valid"?hoverEl:null};
  }
  if(typeof deployDrag!=="undefined"&&deployDrag
      &&(deployDrag.active||deployDrag.attempted)){
    var d=deployDrag;
    if(!d.source||!d.source.getBoundingClientRect) return null;
    /* 不可部署者拖過門檻（attempted、複本未啟動）：也畫暗紅
       弧線跟隨游標，配合抖動＋原因提示，玩家看得到指向回饋，
       不會以為特效沒出現（2026-12-30 實測回報沒有虛線）。 */
    /* 拖曳預設指向戰場中央（游標離來源太近時用） */
    var bz=document.getElementById("battleZone");
    var dEnd2=null;
    if(bz){ var bzr=bz.getBoundingClientRect();
      dEnd2={x:bzr.left+bzr.width/2,y:bzr.top+bzr.height/2}; }
    if(!d.active)
      return {srcEl:d.source,srcTop:false,end:null,defaultEnd:dEnd2,
        state:"invalid",hoverEl:null};
    var kind=aimPointer.seen?dropKindAt(aimPointer.x,aimPointer.y,d.plan):null;
    var state2="neutral", end2=null, hover2=null;
    if(kind){
      var sub=kind==="hold"?d.plan.hold:d.plan.sortie;
      state2=sub.ok?"valid":"invalid";
      hover2=document.getElementById(kind==="hold"?"playerBattle":"npcBattle");
      if(hover2){
        var br=hover2.getBoundingClientRect();
        end2={x:br.left+br.width/2,y:br.top+br.height/2};
      }
    }
    return {srcEl:d.source,srcTop:false,end:end2,defaultEnd:dEnd2,
      state:state2,hoverEl:state2==="valid"?hover2:null};
  }
  return null;
}
function clampAim(v,lo,hi){ return Math.max(lo,Math.min(hi,v)); }
var aimErrLogged=false;
function syncAimArc(){
  try{ syncAimArcInner(); }
  catch(e){ if(!aimErrLogged){ aimErrLogged=true;
    if(window.console&&console.warn) console.warn("xmAimArc:",e); } }
}
function syncAimArcInner(){
  var ctx=aimContext();
  if(!ctx){ hideAimArc(); return; }
  var sr=ctx.srcEl.getBoundingClientRect();
  if(!sr.width&&!sr.height){ hideAimArc(); return; }
  var vw=window.innerWidth, vh=window.innerHeight;
  /* 來源夾回畫面內：手牌／弟子格在畫面外（捲動版面）時，
     弧線自畫面邊緣射出，不整段落在畫面外看不見 */
  var sx=clampAim(sr.left+sr.width/2,24,Math.max(24,vw-24));
  var sy=clampAim(ctx.srcTop?sr.top+8:sr.top+sr.height/2,
    24,Math.max(24,vh-24));
  var ex,ey;
  if(ctx.end){ ex=ctx.end.x; ey=ctx.end.y; }
  else if(aimPointer.seen
      &&Math.hypot(aimPointer.x-sx,aimPointer.y-sy)>=70){
    ex=aimPointer.x; ey=aimPointer.y; /* 滑鼠移動後跟隨游標 */
  }
  else if(ctx.defaultEnd){ ex=ctx.defaultEnd.x; ey=ctx.defaultEnd.y; }
  else { ex=vw/2; ey=vh*0.42; } /* 無合法目標座標時射向畫面中央 */
  /* 終點同樣夾回畫面內；與來源太近時往上拉開一段，
     保證進選目標當下、滑鼠未移動就看得到完整弧線 */
  ex=clampAim(ex,28,Math.max(28,vw-28));
  ey=clampAim(ey,28,Math.max(28,vh-28));
  if(Math.hypot(ex-sx,ey-sy)<90){
    ey=clampAim(sy-220,28,Math.max(28,vh-28));
    if(Math.hypot(ex-sx,ey-sy)<90) ex=clampAim(sx+220,28,Math.max(28,vw-28));
  }
  var dx=ex-sx, dy=ey-sy, dist=Math.hypot(dx,dy)||1;
  /* 拋物控制點：中點沿法線往上抬（法線取朝上的一側），
     抬升量隨距離放大並封頂，短距離也有弧度 */
  var nx=-dy/dist, ny=dx/dist;
  if(ny>0){ nx=-nx; ny=-ny; }
  var lift=Math.max(36,Math.min(210,dist*0.3));
  var cx=(sx+ex)/2+nx*lift, cy=(sy+ey)/2+ny*lift-lift*0.25;
  var dAttr="M"+sx.toFixed(1)+" "+sy.toFixed(1)
    +" Q"+cx.toFixed(1)+" "+cy.toFixed(1)
    +" "+ex.toFixed(1)+" "+ey.toFixed(1);
  /* 末端切線方向（二次貝茲 t=1 的導數方向 = 終點-控制點） */
  var ang=Math.atan2(ey-cy,ex-cx)*180/Math.PI;
  var svg=aimArcEl();
  svg.setAttribute("viewBox","0 0 "+vw+" "+vh);
  svg.style.width=vw+"px"; svg.style.height=vh+"px";
  var grad=svg.querySelector("#xmAimGrad");
  if(grad){ grad.setAttribute("x1",sx); grad.setAttribute("y1",sy);
    grad.setAttribute("x2",ex); grad.setAttribute("y2",ey); }
  var paths=svg.querySelectorAll("path.aimDots");
  for(var i=0;i<paths.length;i++) paths[i].setAttribute("d",dAttr);
  var src=svg.querySelector(".aimSrc");
  if(src){ src.setAttribute("cx",sx); src.setAttribute("cy",sy); }
  var tipEl=svg.querySelector(".aimTip");
  if(tipEl) tipEl.setAttribute("transform",
    "translate("+ex.toFixed(1)+" "+ey.toFixed(1)+") rotate("+ang.toFixed(1)
    +") scale(1.4)");
  aimState=ctx.state;
  svg.classList.add("show");
  svg.classList.toggle("aimValid",ctx.state==="valid");
  svg.classList.toggle("aimInvalid",ctx.state==="invalid");
  setAimHover(ctx.hoverEl);
  setAimSource(ctx.srcEl);
}
window.addEventListener("pointermove",function(ev){
  aimPointer.x=ev.clientX; aimPointer.y=ev.clientY; aimPointer.seen=true;
  aimKeyboard=false;
  if(aimState!=="hidden"||(G&&G.targeting)
      ||(typeof deployDrag!=="undefined"&&deployDrag
        &&(deployDrag.active||deployDrag.attempted))) scheduleAimArc();
},{passive:true});
window.addEventListener("pointerdown",function(ev){
  aimPointer.x=ev.clientX; aimPointer.y=ev.clientY; aimPointer.seen=true;
},{passive:true});
document.addEventListener("keydown",function(){ aimKeyboard=true; },true);
document.addEventListener("focusin",function(){
  if(G&&G.targeting) scheduleAimArc();
});
window.addEventListener("resize",scheduleAimArc);
window.addEventListener("scroll",scheduleAimArc,{passive:true});

/* ================= 玩家操作 ================= */
function eligibleTargets(spec,step,targets){
  var list=[];
  function add(sk,filter){ S(sk).chars.forEach(function(c){ if(filter(c)) list.push({sk:sk,id:c.id}); }); }
  /* 零境＝未登場，不可被指定（targetable）；anyChar（藤縛）敵我
     任一弟子、準備區或戰場皆可（已封印與鎖格排除見 vineBindTargets） */
  if(spec==="enemyChar") add("npc",targetable);
  else if(spec==="anyChar")
    vineBindTargets("player").forEach(function(e){ list.push({sk:e.sk,id:e.c.id}); });
  else if(spec==="allyChar"||spec==="auctionAlly") add("player",targetable);
  else if(spec==="auctionEnemy"){ add("npc",targetable); list.push({sk:"npc",id:"master"}); }
  else if(spec==="frostSecond") /* 追加只能指定敵弟子，不能選掌門 */
    add("npc",function(c){ return targetable(c)&&c.id!==S("npc").battle; });
  else if(spec==="shadowStep"){
    if(step===1) add("player",function(c){ return targetable(c)&&(c.drum>0||c.id==="mohan"); }); /* 墨寒先 +1，0 鼓舞可交出 */
    else add("player",function(c){ return targetable(c)&&c.id!==targets.t1.id; });
  }
  else if(spec==="mindWar"){
    /* 心理戰兩段指定：第一段敵方已登場弟子、第二段我方已登場弟子 */
    if(step===1) add("npc",targetable);
    else add("player",targetable);
  }
  return list;
}
function cardClick(uid){
  var inst=S("player").hand.filter(function(h){return h.uid===uid;})[0];
  if(!inst) return;
  /* 觸控兩段式：第一下點選預覽（左側放大＋上浮），再點同一張才打出；
     不可打的牌第一下也先預覽看原因，第二下取消選取。滑鼠／鍵盤
     維持一下直接打出（懸停已預覽）。 */
  var touchLike=((lastPointerType==="touch"||lastPointerType==="pen")
      &&Date.now()-lastPointerAt<1500)
    ||(!lastPointerType&&window.matchMedia
      &&!window.matchMedia("(hover:hover)").matches);
  /* 換牌階段：點一下切換標記——選中的牌平滑移到中央並排展示
     （手牌區只剩未選），點中央牌取消、平滑移回手牌原位。
     FLIP 先記舊位置、render 後滑到新位置；中央已是完整卡面，
     左側懸停／點選預覽一併收起不重複顯示。 */
  if(G.phase==="mulligan"&&G.started&&!G.busy&&!G.over){
    var beforeRects=captureMulliganRects();
    if(G.mulliganMarked[uid]) delete G.mulliganMarked[uid];
    else G.mulliganMarked[uid]=1;
    if(previewHover==="hand:"+uid) previewHover=null;
    if(pickedUid===uid) pickedUid=null;
    render();
    flipMulliganCards(beforeRects);
    return;
  }
  if(touchLike&&pickedUid!==uid){
    pickedUid=uid; previewHover=null;
    render();
    return;
  }
  if(G.busy||G.over||G.turn!=="player"||G.phase!=="action"){
    if(touchLike){ pickedUid=null; render(); }
    return;
  }
  var def=CARD_BY_ID[inst.cardId];
  if(!playableCheck("player",inst).ok){
    if(touchLike&&pickedUid===uid){ pickedUid=null; render(); }
    return;
  }
  clearCardPreview();
  if(def.target==="downAllyChoice"){
    /* 青囊：指定一名重傷弟子滿血復活。無重傷已由 playableCheck
       擋下，原因在預覽提示；只有一名直接結算，多名跳選擇
       （取消＝不打出此牌）。 */
    var downs=reviveTargets("player");
    if(downs.length===1){ executePlay(inst,{t1:downs[0]},null); return; }
    showChoice("青囊・選擇復活的弟子",downs.map(function(c){
      var dc=CHAR_BY_ID[c.id];
      return {label:"復活"+dc.name+"（滿血 "+maxHp(c)+"）",
        sub:REALM_TXT[c.realm]+" · "+(c.reviveReady?"調息完畢，即將復活"
          :"重傷調息，"+c.down+" 回合後復活"),
        card:{id:"revive-"+c.id, char:c.id, realm:c.realm, type:"復活",
          name:dc.name, plate:"青囊",
          art:dc.portraitImg||dc.img,
          artPos:dc.portraitPos||dc.artPos||"50% 15%",
          stats:{pow:effPow(c), hp:maxHp(c)},
          desc:"立即以滿血（"+maxHp(c)+"）復活至準備區。"+REALM_TXT[c.realm]+"，"
            +(c.reviveReady?"調息完畢，即將復活。":"重傷調息中，"+c.down+" 回合後復活。")},
        fn:function(){ executePlay(inst,{t1:c},null); }};
    }),"點一張弟子卡，指定她以滿血復活至準備區。");
    return;
  }
  if(def.target==="springAllChoice"){
    /* 萬木逢春二擇一：有重傷弟子才跳選擇；無重傷直接結算全體回復，
       不跳無意義選擇。取消＝不打出此牌（瞬發名額不消耗）。 */
    var downChars=S("player").chars.filter(function(c){ return !alive(c); });
    if(!downChars.length){ executePlay(inst,{},"heal"); return; }
    showChoice("萬木逢春・二擇一",[
      {label:"我方全體弟子回復 5 點生命", sub:"重傷弟子不復活，繼續調息",
       card:{id:"spring-all-heal", char:"qingluo", realm:3, type:"二擇一",
         name:"全體回復", ssr:1, instant:1, crop:6,
         desc:"我方全體弟子回復 5 點生命。重傷弟子不復活，繼續調息。"},
       fn:function(){ executePlay(inst,{},"heal"); }},
      {label:"重傷調息中的我方弟子立即以半血復活至準備區",
       sub:downChars.map(function(c){ return CHAR_BY_ID[c.id].name; }).join("、")+" 立即復活",
       card:{id:"spring-all-revive", char:"qingluo", realm:3, type:"二擇一",
         name:"半血復活", ssr:1, instant:1, crop:2,
         desc:downChars.map(function(c){ return CHAR_BY_ID[c.id].name; }).join("、")
           +"立即以半血復活至準備區。"},
       fn:function(){ executePlay(inst,{},"revive"); }}
    ],"《萬木逢春》二擇一，點一張卡結算。");
    return;
  }
  if(def.target==="mindWar"){
    /* 心理戰依序兩段指定：先點敵方弟子、再點我方弟子（tileClick
       第二段），兩段都指定完才結算；取消指定＝不打出、不扣銀。
       銀不足 10 已由 playableCheck 擋下，原因在預覽提示。 */
    beginTargeting(inst,"mindWar",null,
      "心理戰（共 10 銀）：先選擇敵方弟子（花 5 銀，退回其一張手牌專屬牌，成功 -2/-2）");
    return;
  }
  if(def.target==="blackMarketChoice"){
    /* 拍下商品三選一：選完再指定目標（落櫻訣／5 點）或直接結算（全體 2 點）；
       取消選擇＝不打出此牌。花 3 銀在結算時扣（立即 +3 銀先入帳）。 */
    showChoice("黑市之主・拍下商品（花 3 銀兩）",[
      {label:"《落櫻訣》功法：指定我方弟子 +3/+3 獲一閃", sub:"永久強化，下一次出擊免費",
       card:{id:"auction-luoying", char:"jiuniang", realm:3, type:"功法",
         name:"落櫻訣", crop:0, num:[3,3],
         desc:"拍下商品：指定我方弟子永久強化，獲得一閃（下一次出擊免費）。"},
       fn:function(){ beginTargeting(inst,"auctionAlly","auction-buff","落櫻訣：選擇 +3/+3 獲一閃的我方弟子"); }},
      {label:"《誅仙劍》神器：對指定目標造成 5 點法術傷害", sub:"可指定敵方弟子或敵方掌門",
       card:{id:"auction-zhuxian", char:"jiuniang", realm:3, type:"神器",
         name:"誅仙劍", crop:4,
         desc:"拍下商品：對指定目標造成 5 點法術傷害，可指定敵方弟子或敵方掌門。"},
       fn:function(){ beginTargeting(inst,"auctionEnemy","auction-blast","誅仙劍：選擇 5 點法術傷害的目標（敵弟子或敵掌門）"); }},
      {label:"《番天印》神器：對敵方全體弟子造成 2 點法術傷害", sub:"不含保鑣與掌門",
       card:{id:"auction-fantian", char:"jiuniang", realm:3, type:"神器",
         name:"番天印", crop:7,
         desc:"拍下商品：對敵方全體弟子造成 2 點法術傷害，不含保鑣與掌門。"},
       fn:function(){ executePlay(inst,{},"auction-aoe"); }}
    ],"花 3 銀兩拍下一件商品，點卡選擇；落櫻訣／誅仙劍選完再指定目標，番天印直接結算。");
    return;
  }
  if(def.target==="frostSecond"){
    var elig=eligibleTargets("frostSecond",1,{});
    if(elig.length) beginTargeting(inst,"frostSecond",null,"寒霜：選擇追加冰凍的另一名敵方弟子（點發光目標）");
    else executePlay(inst,{t1:null},null);
    return;
  }
  if(def.target) beginTargeting(inst,def.target,null);
  else executePlay(inst,{},null);
}
function beginTargeting(inst,spec,choice,promptOverride){
  var def=CARD_BY_ID[inst.cardId];
  var prompt=promptOverride;
  if(!prompt){
    if(spec==="enemyChar") prompt="「"+def.name+"」：選擇敵方弟子目標";
    else if(spec==="anyChar") prompt="「"+def.name+"」：選擇任一弟子（敵我皆可），拖進所屬方戰場封印，已在戰場則原地封印（零境／重傷不可指定）";
    else if(spec==="allyChar") prompt=(def.id==="verdant"
      ? "「蒼翠結界」：選擇 +2 護甲的我方弟子"
      : "「"+def.name+"」：選擇我方弟子目標");
    else if(spec==="shadowStep") prompt="踏影：墨寒先 +1 鼓舞，再選擇交出全部鼓舞的弟子";
    else prompt="「"+def.name+"」：選擇目標";
  }
  G.targeting={inst:inst,spec:spec,step:1,targets:{},choice:choice,
    eligible:eligibleTargets(spec,1,{}),prompt:prompt};
  /* 進選目標當下先畫預設弧線（射向合法目標群中心），滑鼠
     移動後才跟隨游標；不等 pointermove（2026-12-30 修復）。
     手牌扇形展開動畫期間來源位置會變，稍後再同步一次。 */
  aimPointer.seen=false;
  render();
  scheduleAimArc();
  setTimeout(scheduleAimArc,140);
}
function cancelTargeting(){ G.targeting=null; render(); }
function masterClick(sk){
  if(G.busy||G.over||!G.targeting) return;
  var hit=G.targeting.eligible.some(function(e){return e.sk===sk&&e.id==="master";});
  if(!hit) return;
  var t=G.targeting, inst=t.inst, choice=t.choice;
  G.targeting=null;
  executePlay(inst,{master:true},choice);
}
function toggleLog(){ document.getElementById("logBox").classList.toggle("logToggled"); }
function tileClick(sk,id){
  if(Date.now()<deployClickSuppressUntil) return; /* 拖移部署放開後的 click 不重複觸發 */
  if(G.busy||G.over) return;
  if(G.targeting){
    var hit=G.targeting.eligible.some(function(e){return e.sk===sk&&e.id===id;});
    if(!hit) return;
    var t=G.targeting;
    if((t.spec==="shadowStep"||t.spec==="mindWar")&&t.step===1){
      t.targets.t1=ch(sk,id); t.step=2;
      t.eligible=eligibleTargets(t.spec,2,t.targets);
      t.prompt=t.spec==="mindWar"
        ? "心理戰：再選擇我方弟子（花 5 銀，抽其一張專屬牌，成功 +2/+2）"
        : "踏影：選擇接收 "+(t.targets.t1.drum+(t.targets.t1.id==="mohan"?1:0))+" 鼓舞的弟子";
      aimPointer.seen=false; /* 第二段同樣先畫預設弧線 */
      render(); scheduleAimArc(); return;
    }
    if(t.spec==="anyChar") t.targets.t1={sk:sk,c:ch(sk,id)};
    else t.targets.t1=t.targets.t1||ch(sk,id);
    if(t.spec==="shadowStep"||t.spec==="mindWar") t.targets.t2=ch(sk,id);
    var inst=t.inst, targets=t.targets, choice=t.choice;
    G.targeting=null;
    executePlay(inst,targets,choice);
    return;
  }
  if(sk==="player"&&G.turn==="player"&&G.phase==="realm"){
    var elig=realmEligible("player");
    var C=elig.filter(function(c){return c.id===id;})[0];
    if(C){
      levelUp("player",C);
      G.realmPicksLeft=Math.max(0,(G.realmPicksLeft||1)-1);
      if(G.realmPicksLeft>0 && realmEligible("player").length){
        log("本回合還有一次升境界機會，再選擇一名境界最低的弟子。","sys");
      } else { G.realmPicksLeft=0; G.phase="action";
        showPhaseBanner("行動階段","sub"); }
      render();
      if(onlineMode) saveOnlineSnapshot("waiting_player",null,null);
    }
    return;
  }
  /* 行動階段單擊我方弟子：不直接部署，提示拖移操作或不可部署原因 */
  if(sk==="player"&&G.turn==="player"&&G.phase==="action")
    showDeployHint(id,S("player").battle===id);
}
async function executePlay(inst,targets,choice){
  G.busy=true; render();
  try{ await playCard("player",inst,targets,choice); }
  catch(e){ if(e===ABORT_ERR) return; log("出牌結算異常，已恢復操作。","sys"); }
  G.busy=false; render();
  if(onlineMode&&!G.over) saveOnlineSnapshot("waiting_player",null,null);
}
async function playerSortie(id){
  if(G.busy||G.over||G.turn!=="player"||G.phase!=="action") return;
  var C=ch("player",id);
  if(S("player").masterFrozen) return; /* 掌門被冰凍：全隊無法出擊（弟子卡牌仍可使用） */
  if(S("player").sortieUsed) return; /* 全隊每回合只能出擊一次 */
  if(!alive(C)||C.realm<1||C.frozen) return; /* 零境不能出擊 */
  if(sealedBattleChar("player") && S("player").battle!==id) return; /* 戰場封印，換不下被封印弟子 */
  if(S("player").spirit<(C.flash?0:1)) return;
  G.targeting=null;
  doPlayerSortie(C);
}
async function doPlayerSortie(C){
  G.busy=true; render();
  try{ await sortie("player",C); checkOver(); }
  catch(e){ if(e===ABORT_ERR) return; log("出擊結算異常，已恢復操作。","sys"); }
  G.busy=false; render();
  if(onlineMode&&!G.over) saveOnlineSnapshot("waiting_player",null,null);
}
function playerHold(id){
  if(G.busy||G.over||G.turn!=="player"||G.phase!=="action") return;
  var C=ch("player",id);
  if(!alive(C)||C.realm<1||!C.hold||C.frozen) return; /* 零境／冰凍不能堅守；堅守不消耗出擊次數 */
  if(C.id==="baiqin" && C.layers<6) return; /* 白琴未滿 6 層不能堅守 */
  if(S("player").battle===id) return; /* 已在戰場，堅守部署無意義 */
  if(sealedBattleChar("player")) return; /* 戰場封印，堅守進場換不下被封印弟子 */
  G.targeting=null;
  holdDeploy("player",C);
  if(onlineMode&&!G.over) saveOnlineSnapshot("waiting_player",null,null);
}
/* 拖曳部署入口：落點動作（堅守／出擊）與鍵盤 Enter 共用。
   不可部署時跳提示說明原因，不扣靈火、不佔出擊次數。 */
var deployToastTimer=0;
function showDeployToast(text){
  var el=document.getElementById("deployToast");
  if(!el){
    el=document.createElement("div");
    el.id="deployToast";
    el.setAttribute("role","status");
    el.setAttribute("aria-live","polite");
    document.body.appendChild(el);
  }
  el.textContent=text;
  el.classList.add("show");
  if(deployToastTimer) clearTimeout(deployToastTimer);
  deployToastTimer=setTimeout(function(){ el.classList.remove("show"); },2000);
}
function showDeployHint(id,isBattle){
  var C=ch("player",id), plan=deployPlan(C,isBattle);
  if(plan.ok)
    showDeployToast("按住"+CHAR_BY_ID[id].name+"拖曳：放到我方戰場放開＝堅守"
      +(plan.hold.ok?"（免費，不佔出擊次數）":"（目前不可用："+plan.hold.short+"）")
      +"；放到敵方戰場放開＝出擊"
      +(plan.sortie.ok?(plan.sortie.cost===0?"（一閃免費）":"（耗 1 靈火）")
                      :"（目前不可用："+plan.sortie.short+"）")+"。");
  else showDeployToast(plan.reason);
}
/* kind 指定落點動作（"hold"＝我方戰場、"sortie"＝敵方戰場）；
   未指定（鍵盤 Enter）沿用有堅守先堅守、否則出擊。
   落點動作不可用時跳原因提示，不扣靈火、不佔出擊次數。 */
function deployPlayerDisciple(id,isBattle,kind){
  var C=ch("player",id), plan=deployPlan(C,isBattle);
  var sub=kind==="hold"?plan.hold:(kind==="sortie"?plan.sortie:plan);
  if(!sub.ok){ showDeployToast(sub.reason); return false; }
  sfxClick();
  if(sub.kind==="hold") playerHold(id);
  else playerSortie(id);
  return true;
}

/* ================= 組牌 UI ================= */
/* 人物被動卡（卡池第一張，只能看）：用弟子立繪、與一般卡同尺寸，
   中性雙框＋「人物・被動」標籤與可選卡區分（只有 SSR 卡可金框，
   人物被動卡不是牌、不掛稀有度）；寫基礎身材與被動全文，
   覺醒追加被動小字附上。沒有 data-act／data-arg，點選、右鍵、
   長按都不加減牌，也不計入每人 8 張／共 32 張。 */
function passiveCardHTML(charId){
  var c=CHAR_BY_ID[charId], p=CHAR_PASSIVES[charId];
  var pimg=c.portraitImg||c.img;
  var art=pimg?'style="background-image:url('+pimg+');background-position:'
    +(c.portraitPos||c.artPos||"50% 15%")+'"':"";
  return '<div class="deckCard passiveCard" role="img"'
    +' aria-label="'+c.name+'人物被動卡，只能看，不計入牌組。基礎身材攻 '
    +c.pow+' 血 '+c.hp+'。被動《'+p.name+'》：'+p.desc+p.awake+'"'
    +' title="'+c.name+'・人物被動">'
    +'<span class="cardArt" '+art+'></span>'
    +'<span class="cardShade"></span>'
    +'<span class="passiveTopTag">人物・被動</span>'
    +'<span class="ownerPlate" style="border-color:'+c.color+'">'+c.name+'</span>'
    +'<span class="cnameVert">'+p.name+'</span>'
    +numPairHTML(c.pow,c.hp,"heart","力量","生命",
      "基礎身材 力量 "+c.pow+" 生命 "+c.hp,"passiveStats")
    +'<span class="cardBody">'
    +'<span class="desc">'+colorDesc(p.desc)+'</span>'
    +'<span class="passiveAwake">'+colorDesc(p.awake)+'</span>'
    +'</span></div>';
}
function renderHomeDeckState(){
  var problems=deckProblems(), el=document.getElementById("homeDeckStatus");
  if(problems.length){
    el.className="bad";
    el.textContent="牌組"+(activeDeckIdx+1)+"未完成："+problems.join("、")+"。找店小二調整後再入座。";
  } else {
    el.className="";
    el.textContent="目前使用：牌組"+(activeDeckIdx+1);
  }
}
function renderDeck(){
  /* 左欄牌組切換：牌組1–4 直排，選中高亮，只顯示完成狀態
     （完成 ✓／未完成；總數已選 x/32 只在右下角一處）。 */
  document.getElementById("deckRail").innerHTML=deckSlots.map(function(counts,i){
    var done=countsProblems(counts).length===0;
    return '<button class="railBtn deckSlotBtn'+(i===activeDeckIdx?" active":"")+(done?" ok":" bad")+
      '" data-act="setDeckSlot" data-arg="'+i+'"'+
      (i===activeDeckIdx?' aria-current="true"':"")+
      ' aria-label="切換到牌組'+(i+1)+(done?"，已完成":"，未完成")+'">'+
      '<span class="slotName">牌組'+(i+1)+'</span>'+
      '<span class="railCnt">'+(done?"完成 ✓":"未完成")+'</span></button>';
  }).join("");
  renderDeckChars();
  /* 上方卡牌池共 9 張橫排（可橫向捲動、左右箭頭涵蓋）：第一張是
     當前弟子的人物被動卡（只能看、不計張數、無已選橫幅），後面
     8 種可選卡完整卡面，已選才壓橫幅（已選1張／滿編2張）；
     點可選卡 +1（滿編再點 −1），右鍵／長按 −1。
     捲動位置在重繪後保留（切換弟子另外滑回最前面）。 */
  var list=document.getElementById("deckList");
  var scroll=list.scrollLeft;
  /* 該弟子預組已滿 8/8：未滿編的卡不能再加入（deckFull 壓暗＋
     未選卡掛「已滿8張」橫幅，點選只給提示，見 changeDeckCount）；
     滿編 2 張的卡照舊可點選 −1，移除後即恢復可加入。 */
  var charFull=charDeckTotal(deckTab)>=8;
  var charName=CHAR_BY_ID[deckTab].name;
  list.innerHTML='<div class="deckRow">'+passiveCardHTML(deckTab)
    +CARDS.filter(function(c){return c.char===deckTab;})
    .map(function(def){
      var n=deckCounts[def.id]||0;
      var cannotAdd=charFull&&n<2;
      var banner=n>=2?'<span class="pickBanner full">滿編2張</span>'
        :(n===1?'<span class="pickBanner picked">已選1張</span>'
        :(cannotAdd?'<span class="pickBanner deckFullBanner">已滿8張</span>':""));
      return '<div class="deckCard realm'+def.realm+rarityClass(def)+(n===0?" zero":"")+(def.instant?" instantCard":"")+(cannotAdd?" deckFull":"")+'"'
        +' role="button" tabindex="0" data-act="deckCardTap" data-arg="'+def.id+'"'
        +(cannotAdd?' aria-disabled="true"':"")
        +' aria-label="'+def.name+'，'+cardRarity(def)+'，目前 '+n+' 張，'
        +(cannotAdd?charName+'已滿 8 張，先移除一張再加入，右鍵或長按減一張'
          :"點選加一張，滿編再點減一張，右鍵或長按減一張")+'"'
        +' title="'+(cannotAdd?charName+'已滿 8 張，先移除一張再加入（右鍵／長按 −1 張）'
          :"點選 +1 張（滿編再點 −1），右鍵／長按 −1 張")+'">'
        +(def.instant?flowFxHTML():"")
        +cardFaceHTML(def)
        +banner
        +'</div>';
    }).join("")+'</div>';
  list.scrollLeft=scroll;
  renderDeckStrip();
  /* 總數與驗證提示只在這一處：已選 x/32，未完成列出誰還差/超出。 */
  var problems=deckProblems(), msg=document.getElementById("deckMsg");
  if(problems.length){
    msg.className="bad";
    msg.textContent="已選 "+deckTotal()+"/32 · "+problems.join("、");
  } else {
    msg.className="";
    msg.textContent="已選 32/32 ✓";
  }
  renderHomeDeckState();
}
/* 右下角弟子切換：紅邊菱形頭像 2x2 編排（參考圖2），每位含名字與
   x/8，選中高亮；下方 deckMsg 是總數已選 x/32 的唯一一處。 */
function renderDeckChars(){
  var el=document.getElementById("deckChars");
  if(!el) return;
  el.innerHTML=CHARS.map(function(c){
    var t=charDeckTotal(c.id);
    return '<button class="discBtn'+(deckTab===c.id?" active":"")+(t===8?" ok":" bad")+
      '" data-act="setDeckTab" data-arg="'+c.id+'"'+
      (deckTab===c.id?' aria-current="true"':"")+
      ' aria-label="切換到'+c.name+'，已選 '+t+' / 8 張">'+
      '<span class="discDiamond" style="background:'+c.color+'">'+
      '<span class="discFace"'+((c.avatarImg||c.img)?' style="background-image:url('+(c.avatarImg||c.img)+');background-position:'+(c.avatarPos||c.artPos||"50% 12%")+(c.avatarSize?';background-size:'+c.avatarSize:"")+'"':"")+'></span></span>'+
      '<span class="discMeta"><span class="discName">'+c.name+'</span>'+
      '<span class="discCnt">'+t+'/8'+(t===8?" ✓":"")+'</span></span></button>';
  }).join("");
}
/* 下方已選牌條：只顯示當前弟子（與上方卡池同人），小卡一排斜置
   牌桌感（樣式見 gameCss），不足 8 張補空位框。左鍵／點按小卡
   快切上方卡池到那張卡（平滑滑動＋短暫高亮，不加減牌）；
   桌機右鍵小卡 −1 移除，手機按住小卡往牌條外拖出放開移除
   （監聽見下方已選牌條 IIFE；手機長按不移除）。 */
function renderDeckStrip(){
  var strip=document.getElementById("deckStrip");
  if(!strip) return;
  var c=CHAR_BY_ID[deckTab], t=charDeckTotal(c.id), minis="";
  CARDS.filter(function(d){return d.char===c.id;}).forEach(function(def){
    var n=deckCounts[def.id]||0;
    for(var i=0;i<n;i++)
      minis+='<button class="stripCard realm'+def.realm+rarityClass(def)+'"'
        +' data-act="stripCardTap" data-arg="'+def.id+'"'
        +' aria-label="快切到上方'+def.name+'（'+c.name+'，'+cardRarity(def)+'，目前 '+n+' 張）；右鍵移除一張，手機按住往外拖移除"'
        +' title="'+def.name+'（'+REALM_TXT[def.realm]+'・'+def.type+'）左鍵快切上方卡牌，右鍵移除一張（手機點按快切、按住往外拖移除）">'
        +'<span class="cardArt" '+cardArtStyle(def)+'></span>'
        +realmDiamondHTML(def.realm)
        +'<span class="stripName">'+def.name+'</span>'
        +'</button>';
  });
  for(var j=t;j<8;j++)
    minis+='<span class="stripSlot" aria-hidden="true"></span>';
  strip.innerHTML='<div class="stripCards">'+minis+'</div>';
}
/* 點大卡 +1（上限 2），滿編 2 張時再點 −1（2→1）；長按／右鍵 −1
   由下方監聽處理，長按觸發後抑制隨後的 click，避免 −1 後又 +1。 */
var deckLongPressFired=false, deckPoolSuppressClickUntil=0;
function deckCardTap(cardId){
  if(deckLongPressFired){ deckLongPressFired=false; return; }
  if(Date.now()<deckPoolSuppressClickUntil) return; /* 拖移放開的 click 不加牌 */
  changeDeckCount(cardId,(deckCounts[cardId]||0)>=2?-1:1);
}
/* 按住拖移的慣性收尾（卡池與已選牌條共用）：放開後依速度續滑、
   指數衰減，撞到頭尾即停；減少動態偏好時不慣性。holder 存 rAF id，
   新拖移／箭頭／滾輪／快切前先 stop，避免兩股捲動打架。 */
var deckPoolInertia={raf:0}, deckStripInertia={raf:0};
function stopScrollInertia(holder){
  if(holder.raf){ cancelAnimationFrame(holder.raf); holder.raf=0; return true; }
  return false;
}
function startScrollInertia(el,vel,holder){
  stopScrollInertia(holder);
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  vel=Math.max(-3,Math.min(3,vel)); /* px/ms，捲動方向 */
  if(Math.abs(vel)<0.08) return;
  var last=performance.now();
  function step(now){
    var dt=Math.min(50,now-last); last=now;
    var max=Math.max(0,el.scrollWidth-el.clientWidth);
    var next=el.scrollLeft+vel*dt;
    if(next<=0||next>=max){ el.scrollLeft=Math.max(0,Math.min(max,next)); holder.raf=0; return; }
    el.scrollLeft=next;
    vel*=Math.exp(-dt/325);
    if(Math.abs(vel)<0.02){ holder.raf=0; return; }
    holder.raf=requestAnimationFrame(step);
  }
  holder.raf=requestAnimationFrame(step);
}
/* 下方已選小卡：左鍵／點按快切上方卡池——平滑滑動讓該卡置中並
   短暫金框高亮（poolFocus，樣式見 gameCss），不加減牌、不重繪，
   牌組張數與保存完全不動。桌機右鍵移除、手機拖出移除走下方
   監聽；拖移／拖出放開後抑制隨後的 click，避免又快切一次。 */
var deckStripLongPressAt=0, deckStripSuppressClickUntil=0, deckPoolFocusTimer=0;
function focusDeckPoolCard(cardId){
  var list=document.getElementById("deckList");
  var card=list?list.querySelector('.deckCard[data-arg="'+cardId+'"]'):null;
  if(!list||!card) return;
  stopScrollInertia(deckPoolInertia);
  var lr=list.getBoundingClientRect(), cr=card.getBoundingClientRect();
  var max=Math.max(0,list.scrollWidth-list.clientWidth);
  var target=list.scrollLeft+(cr.left+cr.width/2)-(lr.left+lr.width/2);
  target=Math.max(0,Math.min(max,target));
  var smooth=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  list.scrollTo({left:target,behavior:smooth?"smooth":"auto"});
  list.querySelectorAll(".deckCard.poolFocus").forEach(function(el){
    el.classList.remove("poolFocus");
  });
  void card.offsetWidth; /* 重啟高亮動畫，連點同一張也看得到 */
  card.classList.add("poolFocus");
  if(deckPoolFocusTimer) clearTimeout(deckPoolFocusTimer);
  deckPoolFocusTimer=setTimeout(function(){
    card.classList.remove("poolFocus");
  },1500);
}
function stripCardTap(cardId){
  if(Date.now()<deckStripSuppressClickUntil) return;
  focusDeckPoolCard(cardId);
}
/* 切換弟子：人物被動卡跟著換，卡池滑回最前面先露出人物卡
   （9 張的滑動範圍不變，之後照常左右滑看 8 種可選卡）。 */
function setDeckTab(charId){
  deckTab=charId;
  renderDeck();
  var list=document.getElementById("deckList");
  if(list){
    var smooth=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({left:0,behavior:smooth?"smooth":"auto"});
  }
}
/* 切換牌組：載入該套編輯（deckCounts 改指向該套），當前牌組存後端，
   首頁開戰即用這套；編輯只存回當前牌組，不影響其他套。 */
function setDeckSlot(idx){
  idx=parseInt(idx,10);
  if(!(idx>=0&&idx<DECK_SLOT_COUNT)||idx===activeDeckIdx) return;
  activeDeckIdx=idx;
  deckCounts=deckSlots[activeDeckIdx];
  if(window.__XM_SET_ACTIVE_DECK__) window.__XM_SET_ACTIVE_DECK__(activeDeckIdx+1);
  renderDeck();
}
/* 預組已滿提示：借 deckMsg 顯示約 2 秒再重繪恢復總數訊息。 */
var deckFullHintTimer=0;
function flashDeckFullHint(charId){
  var msg=document.getElementById("deckMsg");
  if(!msg) return;
  msg.className="bad";
  msg.textContent=CHAR_BY_ID[charId].name+"已滿 8 張，先移除一張再加入";
  if(deckFullHintTimer) clearTimeout(deckFullHintTimer);
  deckFullHintTimer=setTimeout(function(){
    deckFullHintTimer=0;
    renderDeck();
  },2000);
}
function changeDeckCount(cardId,delta){
  var def=CARD_BY_ID[cardId];
  if(!def) return; /* 人物被動卡等非可選卡永不計張數 */
  /* 該弟子預組已滿 8 張就不能再加入（每種上限 2 張照舊）；
     移除（delta<0）不受影響，移除一張後即可再加入。 */
  if(delta>0&&charDeckTotal(def.char)>=8){
    flashDeckFullHint(def.char);
    return;
  }
  var n=(deckCounts[cardId]||0)+delta;
  deckCounts[cardId]=Math.max(0,Math.min(2,n));
  saveDeckCounts();
  renderDeck();
}
function openDeck(){
  setOnlineHomeIntent(true); /* 進組牌：本頁留在首頁，不自動拉回對戰 */
  document.getElementById("startOverlay").classList.remove("show");
  document.getElementById("overOverlay").classList.remove("show");
  renderDeck();
  document.getElementById("deckOverlay").classList.add("show");
  clearBattleTransients();
  syncBattleOverlays(); /* 組牌畫面不留結界等對戰覆蓋層 */
}
function closeDeck(){
  document.getElementById("deckOverlay").classList.remove("show");
  renderHomeDeckState();
  document.getElementById("startOverlay").classList.add("show");
  syncBattleOverlays();
}

/* ================= 彈窗 / 啟動 ================= */
var choiceFns=[];
/* 選牌彈窗一律卡牌介面（2026-12-29）：選項帶 card（真卡 def 或
   擬卡：拍賣商品／二擇一／復活弟子）就橫排完整卡面點選——卡圖、
   直式書法卡名、左上菱形境界徽章、弟子名牌、下方效果文字，hover／
   聚焦放大預覽（樣式見 gameCss「選牌彈窗卡面」段）；標題與說明
   （note）保留在上方。沒帶 card 的純確認窗（重開／回首頁）維持
   文字按鈕。 */
function choiceRowClass(n){ return n<=2?"n2":(n===3?"n3":"nMany"); }
function choiceCardBtnHTML(def,act,arg,aria,extraHTML){
  return '<button class="card choiceCard realm'+def.realm+rarityClass(def)
    +(def.token?" tokenCard":"")+'" data-act="'+act+'" data-arg="'+arg+'"'
    +' aria-label="'+aria+'">'
    +cardFaceHTML(def,extraHTML||"")
    +'</button>';
}
function showChoice(title,options,note){
  hideCharPreview(); /* 開啟彈窗收起弟子懸停預覽 */
  document.getElementById("choiceTitle").textContent=title;
  choiceFns=options.map(function(o){return o.fn;});
  var sheet=document.querySelector("#choiceOverlay .sheet");
  var cardMode=options.some(function(o){ return !!o.card; });
  if(sheet){
    sheet.classList.toggle("wideSheet",cardMode);
    sheet.classList.toggle("cardSheet",cardMode);
  }
  if(cardMode){
    document.getElementById("choiceBody").innerHTML=
      (note?'<div class="choiceNote">'+note+'</div>':"")
      +'<div class="choiceCardRow '+choiceRowClass(options.length)+'">'
      +options.map(function(o,i){
        return choiceCardBtnHTML(o.card,"pickChoice",i,
          o.label+(o.sub?"。"+o.sub:"")+"。點選這張卡");
      }).join("")+'</div>'
      +'<button class="choiceBtn choiceCancel" data-act="hideChoice">取消</button>';
  } else {
    document.getElementById("choiceBody").innerHTML=options.map(function(o,i){
      return '<button class="choiceBtn" data-act="pickChoice" data-arg="'+i+'">'+o.label+
        (o.sub?'<br><small>'+o.sub+'</small>':"")+'</button>';
    }).join("")+'<button class="choiceBtn" data-act="hideChoice">取消</button>';
  }
  document.getElementById("choiceOverlay").classList.add("show");
  syncBattleOverlays(); /* 彈窗開啟期間卸載結界／預覽／弧線等 */
}
function pickChoice(i){ hideChoice(); if(choiceFns[i]) choiceFns[i](); }
function hideChoice(){
  document.getElementById("choiceOverlay").classList.remove("show");
  var sheet=document.querySelector("#choiceOverlay .sheet");
  if(sheet) sheet.classList.remove("wideSheet","cardSheet");
  syncBattleOverlays(); /* 回對戰畫面依對局狀態重繪結界等 */
}
/* 占卜彈窗：顯示牌庫頂牌面（天機鏡／金算盤占卜 2 張），點選要洗回牌庫的
   （0~全部皆可，下放金框），未下放的留在牌庫頂並可左右拖曳調整先後
   （最左邊是牌庫頂＝下一張抽到，往右依序往下；拖曳時其他未下放的牌
   即時讓位預覽落點，被標記洗回的牌下放、不參與排序）。拖曳與點選以
   移動距離區分：按下拖動超過門檻算拖曳、不觸發下放切換，原地點擊
   才是下放／取消。確認後才結算（selected＋order 一併回傳）。
   回首頁／開新局時 cancelPendingChoice 以 null 中止等待中的結算。 */
var scryState=null, shuffleState=null, scryDrag=null, scrySuppressClick=false;
function scryKeptOrder(){
  return scryState.order.filter(function(i){ return !scryState.selected[i]; });
}
function scryPosLabel(i){
  if(scryState.selected[i]) return "洗回";
  var rank=scryKeptOrder().indexOf(i);
  return rank===0?"牌庫頂":"第 "+(rank+1)+" 張";
}
function scryCardHTML(i){
  var def=CARD_BY_ID[scryState.peek[i].cardId];
  var picked=!!scryState.selected[i];
  return '<button class="card scryCard realm'+def.realm+rarityClass(def)
    +(picked?" scryPicked":"")+'" '
    +'aria-pressed="'+picked+'" aria-label="'+scryPosLabel(i)+"，"+def.name+"，"
    +CHAR_BY_ID[def.char].name+"，"+REALM_TXT[def.realm]+def.type+"，"
    +cardRarity(def)+"，"+def.desc
    +(picked?'。點選取消洗回"':'。點選洗回牌庫，左右拖曳調整順序"')
    +' data-act="toggleScry" data-arg="'+i+'">'
    +'<span class="scryPos">'+scryPosLabel(i)+'</span>'
    +cardFaceHTML(def,'<span class="scryBadge">洗回牌庫</span>')
    +'</button>';
}
function renderScryGrid(){
  var grid=document.getElementById("scryGrid");
  if(grid) grid.innerHTML=scryState.order.map(scryCardHTML).join("");
  var n=Object.keys(scryState.selected).length;
  var kept=scryKeptOrder();
  var orig=scryState.peek.map(function(inst,i){ return i; })
    .filter(function(i){ return !scryState.selected[i]; });
  var reordered=kept.some(function(v,i){ return v!==orig[i]; });
  var confirm=document.getElementById("scryConfirmBtn");
  if(confirm) confirm.textContent=n
    ? ("確認（洗回 "+n+" 張"+(reordered&&kept.length>1?"・其餘依新順序":"")+"）")
    : (reordered?"確認（依新順序留在牌庫頂）":"確認（全留在牌庫頂）");
}
function showScryChoice(label,targetSk,peek){
  hideCharPreview();
  return new Promise(function(resolve){
    scryState={peek:peek,selected:{},resolve:resolve,
      order:peek.map(function(inst,i){ return i; })};
    document.getElementById("choiceTitle").textContent=
      label+"（"+peek.length+"）・"+(targetSk==="player"?"自己":"敵方")+"牌庫頂";
    document.getElementById("choiceBody").innerHTML=
      '<div class="scryNote">從牌庫抽出最上面 '+peek.length+' 張。'
      +'<b>點一張牌將它下放＝洗回牌庫</b>，再點一次取消下放；'
      +'<b>未下放的牌可左右拖曳調整先後</b>，確認後依新順序留在牌庫頂。</div>'
      +(peek.length>1
        ? '<div class="scryDir" aria-hidden="true">'
          +'<span class="scryDirTop">牌庫頂（下一張抽到）</span>'
          +'<span class="scryDirArrow"></span><span>往下</span></div>'
        : "")
      +'<div class="scryGrid" id="scryGrid"></div>'
      +'<button class="bigbtn" id="scryConfirmBtn" data-act="confirmScry">確認（全留在牌庫頂）</button>';
    renderScryGrid();
    var sheet=document.querySelector("#choiceOverlay .sheet");
    if(sheet){ sheet.classList.add("wideSheet"); sheet.classList.remove("cardSheet"); }
    document.getElementById("choiceOverlay").classList.add("show");
    syncBattleOverlays();
  });
}
function toggleScry(i){
  if(!scryState) return;
  if(scryState.selected[i]) delete scryState.selected[i];
  else scryState.selected[i]=true;
  var hadFocus=document.activeElement
    && document.activeElement.classList
    && document.activeElement.classList.contains("scryCard");
  renderScryGrid();
  if(hadFocus){
    var btn=document.querySelector('#scryGrid .scryCard[data-arg="'+i+'"]');
    if(btn) btn.focus();
  }
}
function confirmScry(){
  if(!scryState) return;
  var result={
    selected:Object.keys(scryState.selected)
      .map(function(k){ return parseInt(k,10); }),
    order:scryKeptOrder()
  };
  var resolve=scryState.resolve;
  scryState=null;
  hideChoice();
  resolve(result);
}
/* 占卜拖曳排序：只拖未下放的牌；被標記洗回的牌留在原位下放、
   不參與排序，未下放的牌在彼此的格位間換位。按下先記候選，
   移動超過 8px 才啟動拖曳（原地點擊仍走 toggleScry 下放切換）；
   拖曳中被拖的牌跟隨指標、其他未下放的牌以 transform 即時讓位
   預覽落點，放開才把新順序寫回 scryState.order 並重繪，
   隨後那次 click 以 scrySuppressClick 吞掉、不誤觸下放。 */
function scryCardEl(i){
  return document.querySelector('#scryGrid .scryCard[data-arg="'+i+'"]');
}
function endScryDrag(commit){
  if(!scryDrag) return;
  var d=scryDrag; scryDrag=null;
  var grid=document.getElementById("scryGrid");
  if(grid) grid.classList.remove("scryDragActive");
  if(d.active&&scryState){
    if(commit&&d.targetPos!==d.ownPos){
      var kept=scryKeptOrder();
      kept.splice(d.ownPos,1);
      kept.splice(d.targetPos,0,d.idx);
      var k=0;
      scryState.order=scryState.order.map(function(i){
        return scryState.selected[i] ? i : kept[k++];
      });
    }
    scrySuppressClick=true;
    renderScryGrid();
  }
}
document.addEventListener("pointerdown",function(ev){
  scrySuppressClick=false;
  if(!scryState||scryDrag) return;
  if(ev.pointerType==="mouse"&&ev.button!==0) return;
  var el=ev.target&&ev.target.closest?ev.target.closest("#scryGrid .scryCard"):null;
  if(!el) return;
  var idx=parseInt(el.getAttribute("data-arg"),10);
  if(scryState.selected[idx]||scryKeptOrder().length<2) return;
  scryDrag={pointerId:ev.pointerId,idx:idx,el:el,
    startX:ev.clientX,startY:ev.clientY,active:false};
});
document.addEventListener("pointermove",function(ev){
  var d=scryDrag;
  if(!d||ev.pointerId!==d.pointerId||!scryState) return;
  var dx=ev.clientX-d.startX, dy=ev.clientY-d.startY;
  if(!d.active){
    if(Math.hypot(dx,dy)<8) return;
    d.active=true;
    var kept=scryKeptOrder();
    d.ownPos=kept.indexOf(d.idx); d.targetPos=d.ownPos;
    d.keptEls=kept.map(scryCardEl);
    d.slotLefts=d.keptEls.map(function(e){ return e?e.offsetLeft:0; });
    d.width=d.el.offsetWidth;
    try{ d.el.setPointerCapture(ev.pointerId); }catch(e){}
    var grid=document.getElementById("scryGrid");
    if(grid) grid.classList.add("scryDragActive");
    d.el.classList.add("scryDragging");
    sfxCardSelect();
  }
  ev.preventDefault();
  var minDx=d.slotLefts[0]-d.slotLefts[d.ownPos];
  var maxDx=d.slotLefts[d.slotLefts.length-1]-d.slotLefts[d.ownPos];
  var clamped=Math.max(minDx,Math.min(maxDx,dx));
  d.el.style.transform="translateX("+clamped+"px) translateY(-8px) scale(1.04)";
  var center=d.slotLefts[d.ownPos]+d.width/2+clamped;
  /* 落點以格位中心的中線判定：被拖牌中心跨過相鄰格位中線就
     預覽換位（往左右對稱；拖到底中心與目標格中心重合也算到達） */
  var target=0;
  for(var p=0;p<d.slotLefts.length-1;p++){
    var boundary=(d.slotLefts[p]+d.slotLefts[p+1])/2+d.width/2;
    if(center>boundary) target=p+1;
  }
  d.targetPos=target;
  d.keptEls.forEach(function(e,p){
    if(!e||p===d.ownPos) return;
    var np=p-(p>d.ownPos?1:0);
    if(np>=target) np++;
    var shift=d.slotLefts[np]-d.slotLefts[p];
    e.style.transform=shift?("translateX("+shift+"px)"):"";
  });
});
document.addEventListener("pointerup",function(ev){
  if(scryDrag&&ev.pointerId===scryDrag.pointerId) endScryDrag(true);
});
document.addEventListener("pointercancel",function(ev){
  if(scryDrag&&ev.pointerId===scryDrag.pointerId) endScryDrag(false);
});
/* 鍵盤排序：聚焦未下放的牌按 ←／→ 與相鄰未下放的牌換位 */
document.addEventListener("keydown",function(ev){
  if(!scryState||(ev.key!=="ArrowLeft"&&ev.key!=="ArrowRight")) return;
  var el=ev.target&&ev.target.closest?ev.target.closest("#scryGrid .scryCard"):null;
  if(!el) return;
  var idx=parseInt(el.getAttribute("data-arg"),10);
  if(scryState.selected[idx]) return;
  var kept=scryKeptOrder(), pos=kept.indexOf(idx);
  var np=pos+(ev.key==="ArrowLeft"?-1:1);
  if(np<0||np>=kept.length) return;
  ev.preventDefault();
  kept.splice(pos,1); kept.splice(np,0,idx);
  var k=0;
  scryState.order=scryState.order.map(function(i){
    return scryState.selected[i] ? i : kept[k++];
  });
  renderScryGrid();
  var btn=scryCardEl(idx);
  if(btn) btn.focus();
});
/* 乾坤袋彈窗：抽 1 張後從手牌選 1 張洗回自己牌庫（必選一張）。
   手牌以完整卡面橫排呈現點選，不再用文字列表（2026-12-29）。 */
function showShuffleBackChoice(){
  hideCharPreview();
  return new Promise(function(resolve){
    shuffleState={resolve:resolve};
    document.getElementById("choiceTitle").textContent="乾坤袋・選 1 張手牌洗回牌庫";
    var hand=S("player").hand;
    document.getElementById("choiceBody").innerHTML=
      '<div class="choiceNote">已抽 1 張。再從手牌<b>點一張卡</b>洗回自己牌庫。</div>'
      +'<div class="choiceCardRow '+choiceRowClass(hand.length)+'">'
      +hand.map(function(inst){
        var def=CARD_BY_ID[inst.cardId];
        return choiceCardBtnHTML(def,"pickShuffleBack",inst.uid,
          def.name+"，"+CHAR_BY_ID[def.char].name+"，"+REALM_TXT[def.realm]+def.type
          +(inst.token?"，衍生牌":"")+"，"+def.desc+"。點選洗回牌庫");
      }).join("")+'</div>';
    var sheet=document.querySelector("#choiceOverlay .sheet");
    if(sheet){ sheet.classList.add("wideSheet","cardSheet"); }
    document.getElementById("choiceOverlay").classList.add("show");
    syncBattleOverlays();
  });
}
function pickShuffleBack(uid){
  if(!shuffleState) return;
  var resolve=shuffleState.resolve;
  shuffleState=null;
  hideChoice();
  resolve(uid);
}
function cancelPendingChoice(){
  scryDrag=null; scrySuppressClick=false;
  if(scryState){ var r1=scryState.resolve; scryState=null; r1(null); }
  if(shuffleState){ var r2=shuffleState.resolve; shuffleState=null; r2(null); }
}
function showRules(){
  document.getElementById("rulesOverlay").classList.add("show");
  syncBattleOverlays();
}
function hideRules(){
  document.getElementById("rulesOverlay").classList.remove("show");
  syncBattleOverlays(); /* 從對戰開規則、關閉後結界等依狀態重繪 */
}
/* 弟子介紹專頁（2026-12-29）：首頁入口開啟，四位弟子頁籤切換，
   全幅滿版——左大立繪佔高、右介紹面板拉寬拉高（名字／基礎身材／
   被動固定，介紹文字區內捲動），右上 X 回首頁（首頁 overlay 不關，
   專頁疊在其上）。 */
var rosterTab="baiqin";
function renderRoster(){
  document.getElementById("rosterTabs").innerHTML=CHARS.map(function(c){
    return '<button class="rosterTab'+(c.id===rosterTab?" active":"")+'" data-act="setRosterTab" data-arg="'+c.id
      +'" aria-pressed="'+(c.id===rosterTab)+'">'+c.name+'</button>';
  }).join("");
  var c=CHAR_BY_ID[rosterTab], p=CHAR_PASSIVES[rosterTab];
  document.getElementById("rosterBody").innerHTML=
    '<div class="rosterLayout" style="--char:'+c.color+'">'
    +'<figure class="rosterArtWrap">'
    +((c.portraitImg||c.img)?'<img class="rosterArt" src="'+(c.portraitImg||c.img)+'" alt="'+c.name+'立繪" style="object-position:'+(c.portraitPos||c.artPos||"50% 15%")+'">':"")
    +'</figure>'
    +'<div class="rosterRight" data-name="'+c.name+'">'
    +'<div class="rosterMeta"><div class="rosterNameRow"><div class="rosterName">'+c.name+'</div>'
    +'<div class="rosterStats"><span class="rosterStatsLabel">基礎身材</span>'
    +'<span class="rosterStat"><small>力量</small><b>'+c.pow+'</b></span>'
    +'<span class="rosterStat"><small>生命</small><b>'+c.hp+'</b></span></div></div>'
    +'<div class="rosterPassive"><span class="rosterHead">被動《'+p.name+'》</span><br>'+p.desc
    +'<br><small>'+p.awake+'</small></div></div>'
    +'<div class="rosterIntro">'+CHAR_INTROS[rosterTab]+'</div></div></div>';
}
function openRoster(){
  renderRoster();
  document.getElementById("rosterOverlay").classList.add("show");
  syncBattleOverlays();
}
function closeRoster(){
  document.getElementById("rosterOverlay").classList.remove("show");
  syncBattleOverlays();
}
/* 標籤說明專頁（2026-12-29）：全部關鍵字標籤統整一頁，分四組列
   現行結算定義（以 doAttack／sortie／playableCheck／endTurnEffects
   等實際結算為準）＋代表卡例。破甲／眩暈／不屈／帷幕只有設計稿
   定義、遊戲尚未實裝，標 reserved 虛線呈現，不冒充現行規則。
   規則頁只留摘要＋入口，長文只在此一份。 */
var TAG_GROUPS = [
  {id:"act", title:"動作", note:"進出戰場與攻擊節奏", items:[
    {n:"出擊", d:"耗 1 靈火（一閃時免費），弟子移入戰場攻擊：先打敵方戰場弟子（保鑣在場則擋下），門戶大開時打掌門。全隊每回合只能出擊一次，免費出擊也算這一次；攻擊後受目標反擊（遠程、先攻斬殺除外）。戰鬥牌進場攻擊不算出擊、不佔次數。零境、被冰凍弟子不能出擊；掌門被冰凍時全隊不能出擊。操作：按住弟子拖到敵方戰場（目標戰場）放開即出擊，準備區與已在戰場皆可；拖到我方戰場放開則是堅守。"},
    {n:"堅守", d:"免費移入戰場防守、不攻擊，不耗靈火也不佔出擊次數；可換下原戰場友軍（退回準備區，保鑣則消失）。被冰凍時不能堅守。操作：按住弟子拖到我方戰場放開即堅守（需有堅守可用，不扣靈火；堅守可用時準備區弟子格亮碧綠流光邊框＋呼吸光暈，與「堅守可用」標籤同一判定）；拖到敵方戰場放開則是出擊。已在戰場的弟子拖回我方戰場不重複觸發堅守。", ex:"目前來源：白琴天地合一累積 6 層獲得堅守，未滿 6 層不能堅守。堅守全手動：升至 6 層當下、回合開始與重傷復活都不會自動進場，要自己拖到我方戰場放開才堅守部署（不耗靈火、不算出擊）；每回合可用一次、回合開始刷新，復活後仍保有資格。《十二樓五城》打出進場是堅守式進場，不算堅守標籤。"},
    {n:"追擊", d:"戰鬥牌效果——移入戰場後攻擊指定的一名敵方弟子（準備區也打得到），不能指定掌門、保鑣與零境弟子。照常受反擊；不算出擊、不佔出擊次數，鼓舞不消耗。", ex:"《玉京劍勢》+3/+0，擊敗對方弟子 +1 層天地合一；《藤鞭》+0/+3（護甲先加上，能擋本次反擊）。"},
    {n:"召喚", d:"召喚物會把戰場的弟子擠回準備區；如果已有召喚物則會取代。被封印的弟子可以被召喚擠回準備區。", ex:"目前來源：九娘《雇傭兵》召喚 2/2 保鑣進戰場。"},
    {n:"一閃", d:"下一次出擊免費，仍佔全隊該回合的出擊次數。保留到用掉為止，重傷時消失。", ex:"《笑面書生》使用時獲得；黑市商品《落櫻訣》也給一閃。"},
    {n:"先攻", d:"攻擊傷害先結算；若擊敗目標，不受反擊，未擊敗照常反擊。", ex:"白琴天地合一 13 層，移入戰場攻擊帶先攻。"},
    {n:"響應", d:"只在敵方回合自動發動，不詢問是否發動，會跳窗演示。響應不能再引發響應。被動響應不耗靈火；對應斬牌無瞬發時耗 1 點保留靈火，本身帶瞬發則 0 火也可打出。", ex:"守劍人破鋒、破法、破陣。"},
    {n:"破鋒", d:"守劍人在戰場，且攻擊者結算時在戰場：本次響應免疫物理傷害並反擊，其後可打出斬地。準備區遠程不觸發。"},
    {n:"破法", d:"守劍人在戰場時，敵方打出法術牌（含覺醒、衍生法術）先追擊施術者。施術者倒下則該法術打出但失效。其後可打出斬天。"},
    {n:"破陣", d:"對方回合結束時，若守劍人持有破陣且對方戰場無弟子或保鑣，對對方掌門爆擊出擊，其後可打出斬人。"}
  ]},
  {id:"dmg", title:"傷害", note:"攻擊如何結算、溢出與逐點命中", items:[
    {n:"貫穿", d:"攻擊戰場弟子或保鑣時，超過目標「生命＋護甲」的溢出傷害打向掌門。", ex:"《一劍開天門》天地合一 3 層起。"},
    {n:"爆擊", d:"本次戰鬥力量 ×2（力量加成與鼓舞先計入，再乘 2）。", ex:"《一劍開天門》9 層起，同時帶貫穿與遠程。"},
    {n:"遠程", d:"不移入戰場就發起攻擊，照常打戰場弟子／保鑣／掌門，且不受反擊；不取代自家戰場弟子或保鑣。", ex:"《一劍開天門》6 層起。"},
    {n:"投射", d:"傷害逐點結算，每點先打敵方戰場弟子，擊敗後打保鑣，門戶大開後打掌門。", ex:"《落雪十三劍》擲骰（3）逐劍投射 1 點物理傷害、共擲 13 次；《萬緒歸一》是隨機投射全場（含自己人與雙方掌門，墨寒本人除外）。"},
    {n:"彈射", d:"隨機對一名敵方弟子或敵方掌門造成法術傷害，不打保鑣。", ex:"《黑市之主》形態在場時，每累計花 3 銀兩彈射 3 點。"},
    {n:"必殺", d:"只對弟子與召喚物有效。必須造成傷害才觸發；傷害被護甲擋掉、沒造成傷害時不觸發。對掌門不觸發。卡面若特別寫「攻擊時必殺」，依本標籤說明。", ex:"《斬地》。"},
    {n:"破甲", reserved:1, d:"設計稿定義：受到的傷害額外 +破甲值，於己方下個回合開始時清除。目前遊戲尚未實裝，沒有卡牌帶破甲。"}
  ]},
  {id:"state", title:"狀態", note:"弟子與掌門身上的持續效果", items:[
    {n:"零境（未登場）", d:"零境代表角色尚未登場：不顯示力量／生命數值、不能被指定為目標（《藤縛》也不能指定零境）、不能使用自己的卡牌、不能出擊也不能堅守、被動不觸發。升至一境才算正式登場，數值與一切功能隨之開啟。", ex:"開局全員零境，只有白琴自動一境登場；其餘弟子靠每回合升境陸續登場。"},
    {n:"冰凍", d:"弟子被冰凍：到其下個回合結束為止，無法出擊、無法堅守、無法使用自己的卡牌，被動照常；重傷時解除。掌門被冰凍：該方一回合全隊無法出擊，但弟子卡牌與堅守仍可使用。", ex:"《寒霜》墨寒先獲得 2 點護甲（反擊先扣護甲）再攻擊：打中弟子凍弟子，第一下打中掌門才凍掌門，追加 2 點傷害只能指定另一名弟子（零境不可被指定）。"},
    {n:"封印", d:"被拖進戰場且無法移出：回合開始不回準備區，也不能被出擊／堅守／戰鬥牌進場換下，戰場格被鎖；本人仍可出擊、用牌與反擊。持續到被封印方下個回合結束（到期人留在戰場），重傷時解除。唯一提前解套：召喚物進戰場把他擠回準備區。", ex:"青蘿《藤縛》指定敵我任一弟子（零境／重傷不可指定）：準備區拖入所屬方戰場封印、已在戰場原地封印，打出後抽 1 張牌。"},
    {n:"護甲", d:"暫時值，先於生命抵擋傷害，可疊加；撐過敵方回合，於己方下個回合開始時消散，不常駐累積。掌門的護盾不同：不消散，抵擋完為止（後手開局 +5）。", ex:"《回春訣》擲骰成功 +2、《藤鞭》+3、《蒼翠結界》生成時 +2；青蘿覺醒後溢出治療轉護甲。"},
    {n:"天地合一", d:"白琴的層數，共 13 層：每提升一境 +1 層（含開局自動一境，開局即 1 層）。3 層 +1/+1；6 層再 +1/+1 且獲得堅守（手動拖曳進場，不自動；未滿 6 層不能堅守）；9 層 +2/+2；13 層 +3/+3 且入場先攻。里程碑累計，滿層 +7/+7。", ex:"覺醒後打掌門 +1 層（每回合一次）。"},
    {n:"眩暈", reserved:1, d:"設計稿定義：無法出擊、無法使用該角色的牌（掌門眩暈則全員無法出擊）。目前尚未實裝，同類控制由冰凍承擔。"},
    {n:"不屈", reserved:1, d:"設計稿定義：生命高於 1 時，致命傷害只降至 1，觸發後移除。目前尚未實裝。"},
    {n:"偏斜", d:"受到的所有傷害 −1，可堆疊。持續到該弟子重傷，重傷後消散。", ex:"《護劍陣》入場賦予我方弟子。"},
    {n:"帷幕", reserved:1, d:"設計稿定義：無法被敵方卡牌指定為目標。目前尚未實裝。"}
  ]},
  {id:"card", title:"牌與資源", note:"費用、牌的種類與九娘的銀兩", items:[
    {n:"卡面數字", d:"卡面數字分置兩角，數字壓在圖樣襯底上：左下角深墨水滴＝力量；右下角冰藍盾＝護甲，緋紅水滴＝生命；底部中央只留類型標籤（法術／戰鬥／形態／結界）。戰鬥牌寫 +力量/+護甲（本次戰鬥加成；護甲是暫時值，於己方下個回合開始時消散）；形態牌與人物被動卡寫 x/x 身材（力量/生命）；覺醒牌寫 +x/+x 永久力量/生命。法術牌不顯示數字，只留類型標籤，效果看文字。戰鬥畫面弟子格同一套徽章：左下力量、右下生命（只顯示當前值，不顯示上限；受傷時數字變色），有護甲時冰藍盾徽章疊在生命旁；零境未登場與重傷調息中不顯示。特殊資源另掛右上角獨立徽章壓邊框，與力量／生命／護甲／境界火苗錯開：天地合一層數、鼓舞、銀兩三種資源採統一圖示——同一個淡金小圓、數字置中，大小與力量／生命／護甲徽章一樣（只顯示目前數量、不顯示上限，與血量同規格；黑市彈射累計小標籤疊在銀兩徽章下方）；弟子格零境不顯示、登場後為 0 也顯示。懸停弟子的人物卡四角齊全：左上境界菱形、右上同一顆特殊資源徽章、左下力量、右下生命／護甲；人物卡是資訊卡，零境也顯示資源徽章與目前數量（例如鼓舞 0），青蘿沒有特殊資源就不掛。鼓舞徽章跟著持有者走：青蘿收到《踏影》轉移的鼓舞也會顯示，出擊消耗歸零就消失；接收者本身已有特殊資源（白琴層數、九娘銀兩）時兩個徽章右上角上下疊放，本人資源在上、鼓舞在下，鼓舞徽章加小標籤「鼓舞」區分。掌門血量同樣只顯示當前值，受傷時數字變色。", ex:"《踏雪無痕》+2/+0、《玉京劍勢》+3/+0、《藤鞭》+0/+3；《寒霜》+0/+2、《一劍開天門》+0/+0，靠冰凍與天地合一層數關鍵字；《落雪劍意》1/7、《黑市之主》5/7；覺醒多為 +1/+1，墨寒《殘墨萬緒抄》+0/+2。"},
    {n:"靈火", d:"出牌與出擊的費用：全部卡牌與出擊各耗 1 靈火。每回合 2 點（先手第一回合 1 點），回合結束時未用的靈火保留至下個己方回合開始，不累積（回合開始照常回復 2 點），雙方可見——對方回合時你左下角掌門旁會顯示保留的靈火。額外獲得的靈火是臨時靈火（金色火焰），見「臨時靈火」。掌門旁橫排的火焰：臨時靈火金色（最左）、一般靈火亮色、已用灰色、瞬發免費可用藍色（最右，僅我方回合）。", ex:"瞬發與一閃可省下靈火。"},
    {n:"臨時靈火", d:"額外獲得的靈火，消耗時先扣臨時靈火。維持到下個我方回合開始時消失，未用完不保留；基礎靈火照常回復 2 點。掌門旁靈火列最左以金色火焰顯示（藍色瞬發火維持最右），靈火數字後會標示含臨時幾點。", ex:"《鑑寶》擲出 6 獲得 +1 臨時靈火。"},
    {n:"瞬發", d:"每回合打出的第一張瞬發牌不耗靈火（靈火為 0 也能打），第二張起照常耗 1；左下角掌門旁靈火列最右的藍色火焰亮起表示本回合免費瞬發可用（已用則灰色熄滅），手牌藍色流光邊框＋呼吸光暈同樣表示可用（組牌頁瞬發牌同款藍色流光標示）；一般牌現在可打出時亮淡金靜光邊框（不流轉，只呼吸明暗），不可打出不發光；升境階段可升境的弟子同樣亮淡金靜光，點選提升境界。衍生牌不佔瞬發名額。", ex:"《太白出鞘》《踏影》《萬木逢春》《坐地起價》。"},
    {n:"影畫", d:"複製牌直接進手牌，回合結束消失；打出後不進棄牌堆。手牌已滿（10 張）時無法獲得。", ex:"《踏影》打出後再獲得一張影畫《踏影》到手牌。"},
    {n:"鼓舞", d:"出擊時消耗該弟子全部鼓舞，每點本次力量 +1；戰鬥牌攻擊不消耗。", ex:"墨寒每次攻擊後 +1 鼓舞；《掠鋒》按我方鼓舞總值打人且不消耗，《踏影》墨寒先 +1 鼓舞再整包轉移，《萬緒歸一》出擊改逐點隨機投射。"},
    {n:"占卜（N）", d:"查看指定牌庫最上面 N 張，點選任意張洗回牌庫（隨機位置），未選的留在牌庫頂，並可左右拖曳調整先後順序：最左邊是牌庫頂（下一張抽到），往右依序往下，拖曳時其他牌即時讓位預覽落點，確認後依新順序留在牌庫頂。被標記洗回的牌下放、不參與排序；原地點擊是下放／取消下放，按下拖動超過一小段距離才算拖曳排序、不會誤觸下放。", ex:"衍生牌《天機鏡》（看敵方牌庫）與《金算盤》（看自己牌庫）皆為占卜（2），兩邊的牌庫頂順序都能這樣調整。"},
    {n:"擲骰", d:"擲一顆六面骰（1–6）；寫「擲骰（X）」時擲出 1～X 才命中／成功（百聞牌定義，如擲骰（3）＝擲出 1–3）；寫「擲骰 ≥X」時點數達門檻才成功，寫分檔時依點數結算。", ex:"《落雪十三劍》擲骰（3）、擲出 1–3 命中、共擲 13 次；《回春訣》≥3 再 +2 護甲；《鑑寶》《壓價》依 1／2–5／6 分檔。"},
    {n:"形態", d:"覆蓋弟子的基礎身材（攻／血）並回復至形態生命上限；覺醒等永久強化疊加其上。打出新形態取代舊形態；重傷時失去形態，層數／鼓舞／銀兩保留。形態被動只在形態期間生效。", ex:"《落雪劍意》1/7、《萬物生輝》3/8、《黑市之主》5/7。"},
    {n:"結界", d:"結界卡打出後在場上生成獨立物件，不是形態（不改變弟子身材、不佔形態槽）、不是召喚物（不佔戰場位置、不擠出弟子），不可被攻擊、不可被指定為目標。結界有耐久度：除非卡面特別註明何時扣耐久，否則耐久固定在被動效果觸發時 -1，即使戰場沒有目標，被動也會在觸發時點觸發、耐久照樣 -1；所屬方掌門實際受傷（穿透護盾的傷害）時依序扣結界耐久——先扣最新生成的那個，扣完歸零消失後溢出再扣次新的，依序往舊扣，總點數與實際受傷相同；掌門傷害照常承受、不減免，護盾抵擋的部分不扣耐久。耐久歸零結界消失。除非卡面效果帶「唯一」標籤，否則結界不覆蓋——同名結界也可多個並存，各自耐久、各自觸發被動，掌門受傷時依序扣耐久（最新先扣、溢出往舊）。弟子重傷不影響已生成的結界。", ex:"青蘿二境《蒼翠結界》：耐久 6，生成時指定一位我方弟子 +2 護甲；在場期間我方回合結束戰場我方弟子回復 2 點，回復觸發時耐久 -1，戰場無我方弟子時沒有回復對象，但被動照常觸發、耐久照樣 -1。無唯一標籤，再打一張新增第二個，兩個各回復 2、各扣 1 耐久。"},
    {n:"唯一", d:"標有「唯一」的結界同方同時只能存在一個：再打一張不新增，改為刷新既有結界的耐久並再次結算生成效果。沒有「唯一」標籤的結界不覆蓋——同名結界也可多個並存，各自耐久、各自觸發被動。", ex:"《蒼翠結界》沒有唯一標籤，再打一張是新增第二個結界，不是刷新。"},
    {n:"入場", d:"形態、召喚物或結界進場當下立即結算的效果。", ex:"《蒼翠結界》生成時指定弟子 +2 護甲、《萬物生輝》入場全員回 3、《十二樓五城》打出立即移入戰場。"},
    {n:"覺醒", d:"二境牌：永久 +/+、追加或強化被動，並結算立即效果。可以帶 2 張，第二張只結算 +/+ 與立即效果，被動不重複追加。重傷不失去覺醒與永久強化。", ex:"白琴《天上白玉京》、墨寒《殘墨萬緒抄》、青蘿《山色入懷》、九娘《萬寶閣主》。"},
    {n:"衍生牌", d:"對局中生成的牌，不進牌組、不能組牌；打出或被棄掉後消失，不進棄牌堆。", ex:"《坐地起價》花銀買入商品衍生牌《天機鏡》《金算盤》《乾坤袋》：無靈火消耗、不佔瞬發名額，每張打出 +3 銀兩。"},
    {n:"召喚物", d:"召喚進戰場的衍生物，佔據戰鬥區擋攻擊並反擊；被擊敗直接消失、不進重傷調息，回合開始不自動回準備區，被我方弟子進場取代時消失。指定弟子的法術與追擊不能指定召喚物，全場與投射會命中。進場擠出規則見「召喚」標籤。", ex:"九娘《雇傭兵》召喚 2/2 保鑣，造成傷害時九娘 +2 銀兩。"},
    {n:"銀兩", d:"九娘的資源：議價每回合開始 +1 銀兩。花銀兩另計累計——覺醒後每花 2 銀兩抽 1 張，《黑市之主》形態在場時每累計花 3 銀兩彈射 3 點。", ex:"《心理戰》三境依序花 5＋5 銀（共 10 銀，銀不足 10 不可打出）；《壓價》花 2 銀兩；《坐地起價》每次花 1 銀兩買 1 張衍生牌，打出 +3 銀兩。"},
    {n:"稀有度", d:"所有牌的外框統一白色；內框與境界菱形邊框表示稀有度：R 藍、SR 紫、SSR 金，只有 SSR 是金色。手牌、組牌、已選托盤與選牌彈窗同一套；瞬發免費可用時改藍色流光邊框＋呼吸光暈（固定藍色，不跟隨稀有度色）。人物被動卡不是牌，用白色外框加中性內框。", ex:"SR：白琴《落雪十三劍》《天上白玉京》《十二樓五城》、墨寒《殘墨萬緒抄》《掠鋒》、青蘿《山色入懷》《蒼翠結界》、九娘《萬寶閣主》《坐地起價》；其餘未列名者皆 R（含衍生牌）。"},
    {n:"SSR", d:"三境 SSR 牌，每位弟子一張；內框與境界菱形邊框為金色，外框白色。", ex:"白琴《一劍開天門》、墨寒《殘墨盡染》、青蘿《萬木逢春》、九娘《黑市之主》。"}
  ]}
];
function renderTags(){
  document.getElementById("tagsNav").innerHTML=TAG_GROUPS.map(function(g){
    return '<button class="tagsNavBtn" data-act="scrollTagsGroup" data-arg="'+g.id+'">'+g.title+'</button>';
  }).join("");
  document.getElementById("tagsBody").innerHTML=TAG_GROUPS.map(function(g){
    return '<section class="tagsGroup" id="tagsGroup-'+g.id+'">'
      +'<div class="tagsGroupHead"><h3>'+g.title+'</h3><span>'+g.note+'</span></div>'
      +'<div class="tagsGrid">'+g.items.map(function(t){
        return '<article class="tagItem'+(t.reserved?" reserved":"")+'">'
          +'<div class="tagNameRow"><span class="tagName">'+t.n+'</span>'
          +(t.reserved?'<span class="tagReserved">預留・尚未實裝</span>':"")
          +'</div><p class="tagDef">'+t.d+'</p>'
          +(t.ex?'<p class="tagEx">'+t.ex+'</p>':"")
          +'</article>';
      }).join("")+'</div></section>';
  }).join("");
}
function openTags(){
  renderTags();
  document.getElementById("tagsOverlay").classList.add("show");
  document.getElementById("tagsBody").scrollTop=0;
  syncBattleOverlays();
}
function closeTags(){
  document.getElementById("tagsOverlay").classList.remove("show");
  syncBattleOverlays();
}
function scrollTagsGroup(id){
  var el=document.getElementById("tagsGroup-"+id);
  if(el) el.scrollIntoView({behavior:"smooth",block:"start"});
}
function setRosterTab(id){
  if(!CHAR_BY_ID[id]) return;
  rosterTab=id; renderRoster();
  var intro=document.querySelector("#rosterOverlay .rosterIntro");
  if(intro) intro.scrollTop=0;
}
function confirmRestart(){
  if(onlineMode){
    showChoice("うしお連線對戰",[
      {label:"放棄本局，重新開始",sub:"目前對局作廢，開一局新的連線對戰",
       fn:function(){ abandonOnlineMatch().then(function(){ startOnlineGame(); }); }},
      {label:"放棄本局，回首頁",sub:"清除伺服器上的對局",
       fn:function(){ abandonOnlineMatch().then(goHome); }}
    ],"對局保存在伺服器，關閉再打開也能續打；放棄才會清除。");
    return;
  }
  showChoice("重新開始？",[{label:"重開一局（目前對局作廢）",fn:function(){ startGame(); }}]);
}
function confirmGoHome(){
  if(onlineMode){
    showChoice("離開連線對戰回首頁？",[
      {label:"回首頁（保留對局）",sub:"對局存在伺服器，之後從首頁續打同一局",fn:goHome},
      {label:"放棄本局，回首頁",sub:"清除伺服器上的對局",
       fn:function(){ abandonOnlineMatch().then(goHome); }}
    ]);
    return;
  }
  showChoice("離開本局回首頁？本局進度不會保留",
    [{label:"回首頁",sub:"可調整卡組再開新局",fn:goHome}]);
}
function goHome(){
  stopUltimateVoice();
  stopVoice();
  stopOnlinePolling();
  onlineMode=false;
  setOnlineHomeIntent(true); /* 主動回首頁：本頁留在首頁，不自動拉回對戰 */
  hideUshioWait(); hideUshioBubble();
  clearCardPreview();
  hidePhaseBanner();
  gameSeq++; /* 中止進行中的 NPC 行動與結算計時，背景不再繼續跑 */
  cancelPendingChoice(); /* 占卜／乾坤袋彈窗等待中的結算一併中止 */
  if(G){ G.over=true; G.busy=false; G.phase="over"; G.targeting=null; }
  hideChoice(); hideRules(); closeRoster(); closeTags();
  document.getElementById("overOverlay").classList.remove("show");
  document.getElementById("deckOverlay").classList.remove("show");
  renderHomeDeckState();
  document.getElementById("startOverlay").classList.add("show");
  render();
  /* 首頁不留任何對戰覆蓋層（結界徽章／懸停卡面／弧線／橫幅／
     生牌展示／浮字／特效）；只卸載 DOM，連線對局資料保留在
     伺服器，續局時依狀態重繪 */
  clearBattleTransients();
  syncBattleOverlays();
  refreshOnlineEntry();
}
function startGame(){
  stopVoice();
  /* 結算畫面「再來一局」：連線模式開新連線局，NPC 模式照舊 */
  if(onlineMode&&G&&G.over){ startOnlineGame(); return; }
  onlineMode=false;
  setOnlineHomeIntent(true); /* 改打 NPC：本頁不要被拉回連線對局 */
  npcDeckCountsOverride=null;
  stopOnlinePolling();
  hideUshioWait(); hideUshioBubble();
  if(!deckValid()){ openDeck(); return; }
  clearCardPreview();
  gameSeq++; /* 舊局殘留的非同步流程一律中止 */
  cancelPendingChoice();
  document.getElementById("startOverlay").classList.remove("show");
  document.getElementById("overOverlay").classList.remove("show");
  document.getElementById("deckOverlay").classList.remove("show");
  hideChoice(); hideRules(); closeRoster(); closeTags();
  document.getElementById("log").innerHTML="";
  resetGame();
  G.started=true;
  pileMarkShuffle("player"); pileMarkShuffle("npc"); /* 開局洗牌抖動 */
  sfxDrawOpening(); /* 開局發牌聲（適量三聲） */
  /* 白琴開局自動一境（不經 levelUp）：入場語音在對局開始播一條，
     雙方同時登場、同一條不重複播兩次。 */
  playVoice("baiqin","entry");
  log("對局開始：你先手，對方掌門 +5 護盾。雙方同陣容、32 張卡（你使用牌組"+(activeDeckIdx+1)+"，NPC 每位角色 8 種各 1）。","big");
  log("開局全員零境，只有最左側的白琴自動一境，天地合一 +1 層（每提升一境 +1 層，雙方白琴開局皆 1 層）。換牌完成後選 1 名零境弟子升一境，成為兩位一境；你第一回合只有 1 點靈火。零境代表角色未登場：不顯示數值、不能用牌、被動不觸發、不能出擊或堅守，也不能被指定為目標（藤縛也不能指定零境），升一境才算登場。","sys");
  log("白琴疊天地合一、墨寒疊鼓舞、青蘿保續航、九娘攢銀兩——門戶大開會被打穿掌門，記得站場。行動時按住弟子拖曳：放到我方戰場放開＝堅守（需有堅守可用），放到敵方戰場放開＝出擊；準備區與已在戰場的弟子同一套。","sys");
  npcMulligan();
  log("換牌階段：點選手牌，選中的牌會移到中央（任意張，也可不換，點中央牌取消），按「確認換牌」後中央的牌洗回牌庫並抽同張數補回，只能換一次，換完才進入第一回合。","sys");
  clearBattleTransients(); /* 開新局清掉上一局結界等覆蓋層殘留（render 依新局重繪） */
  render();
  showPhaseBanner("換牌階段","main");
}
/* 所有點擊走單一委派：不依賴 inline handler 與全域函式查找，
   發佈包裝或 CSP 擋掉 inline 事件時按鈕照樣有反應。
   closest 取最內層 data-act。出擊／堅守已改拖移部署，不走 click。 */
var ACTIONS = {
  toggleSound:toggleSound, toggleFullscreen:toggleFullscreen,
  showRules:showRules, confirmRestart:confirmRestart, confirmGoHome:confirmGoHome,
  cancelTargeting:cancelTargeting, toggleLog:toggleLog,
  openDeck:openDeck, closeDeck:closeDeck, startGame:startGame,
  startOnlineGame:function(){ startOnlineGame(); },
  hideRules:hideRules, hideChoice:hideChoice,
  openRoster:openRoster, closeRoster:closeRoster, setRosterTab:setRosterTab,
  openTags:openTags, closeTags:closeTags, scrollTagsGroup:scrollTagsGroup,
  pickChoice:function(a){ pickChoice(parseInt(a,10)); },
  toggleScry:function(a){ toggleScry(parseInt(a,10)); },
  confirmScry:confirmScry,
  pickShuffleBack:function(a){ pickShuffleBack(parseInt(a,10)); },
  setDeckTab:setDeckTab,
  setDeckSlot:setDeckSlot,
  deckCardTap:deckCardTap,
  stripCardTap:stripCardTap,
  changeDeckCount:function(a,b){ changeDeckCount(a,parseInt(b,10)); },
  tileClick:tileClick, masterClick:masterClick,
  playerEndTurn:playerEndTurn, confirmMulligan:confirmMulligan,
  cardClick:function(a){ cardClick(parseInt(a,10)); }
};
/* 首次互動才建立／恢復 AudioContext（自動播放政策）；
   同時記錄指標類型，手牌點擊據此分滑鼠直接打出／觸控先預覽。 */
document.addEventListener("pointerdown",function(ev){
  lastPointerType=ev.pointerType||"";
  lastPointerAt=Date.now();
  if(soundOn){ ensureAudio(); startBgm(); }
}, true);
document.addEventListener("keydown",function(ev){
  if(soundOn) startBgm(); /* 鍵盤手勢也解鎖 BGM */
  if(ev.key==="Escape"&&cancelDeployDrag()) return;
  if(ev.key==="Escape"&&document.getElementById("tagsOverlay").classList.contains("show")){
    closeTags(); return;
  }
  if(ev.key==="Escape"&&(pickedUid!=null||previewHover!=null)){
    clearCardPreview(); render(); return;
  }
  if(ev.key!=="Enter"&&ev.key!==" ") return;
  var t=ev.target;
  if(!t||!t.classList||!(t.classList.contains("tile")||t.classList.contains("masterSelectable"))) return;
  ev.preventDefault();
  if(ev.repeat) return;
  /* 鍵盤部署：行動階段聚焦我方弟子按 Enter／空白，同拖移規則
     （有堅守先堅守，否則出擊；不可部署跳原因）。指定目標／
     升境階段維持原本 click 選目標／升境。 */
  if(t.classList.contains("tile")&&t.getAttribute("data-arg")==="player"
      &&G&&G.turn==="player"&&G.phase==="action"&&!G.busy&&!G.over&&!G.targeting){
    var kid=t.getAttribute("data-arg2");
    if(kid){ cancelDeployDrag(); deployPlayerDisciple(kid,S("player").battle===kid); return; }
  }
  t.click();
});
document.addEventListener("click",function(ev){
  if(soundOn) startBgm(); /* pointerdown 被自動播放政策擋下時 click 補啟動 */
  /* 點手牌以外的地方：取消觸控點選預覽（該點擊本身照常執行） */
  if(pickedUid!=null&&!(ev.target&&ev.target.closest
      &&ev.target.closest("#hand .card"))){
    pickedUid=null; syncCardPreview();
    var pickedEl=document.querySelector("#hand .card.picked");
    if(pickedEl) pickedEl.classList.remove("picked");
    layoutHand(); /* 點選取消後手牌收緊回右下 */
  }
  var el = ev.target && ev.target.closest ? ev.target.closest("[data-act]") : null;
  /* 選目標中點到無效區域（非合法目標，含空白、其他按鈕、手牌）：
     自動取消選目標——虛線消失、牌不打出、不扣靈火（結算本就
     只在選定目標後發生）——且吞掉這次點擊，不誤觸結束回合等。
     合法目標與取消鈕照常放行（2026-12-30 使用者定版）。 */
  if(G&&G.targeting&&!G.busy&&!G.over){
    var act0=el?el.getAttribute("data-act"):null;
    var validTarget=act0==="cancelTargeting"
      ||(act0==="tileClick"&&G.targeting.eligible.some(function(e){
          return e.sk===el.getAttribute("data-arg")
            &&e.id===el.getAttribute("data-arg2"); }))
      ||(act0==="masterClick"&&G.targeting.eligible.some(function(e){
          return e.sk===el.getAttribute("data-arg")&&e.id==="master"; }));
    if(!validTarget){ cancelTargeting(); return; }
  }
  if(!el || el.disabled) return;
  var act = el.getAttribute("data-act");
  var fn = ACTIONS[act];
  if(!fn) return;
  /* 占卜拖曳放開後緊跟的那次 click 吞掉，不誤觸下放切換 */
  if(act==="toggleScry"&&scrySuppressClick){ scrySuppressClick=false; return; }
  /* 選牌情境播放大版選牌聲（sfxCardSelect，約 2 倍增益）：
     手牌點選／換牌標記、組牌選牌、選牌彈窗卡面點選、占卜
     點選、乾坤袋選牌；純文字確認窗（pickChoice 非卡面）與
     其他 UI 維持通用 click 原音量。 */
  if(act==="cardClick"||act==="deckCardTap"||act==="stripCardTap"
      ||act==="changeDeckCount"||act==="toggleScry"
      ||act==="pickShuffleBack"
      ||(act==="pickChoice"&&el.classList.contains("choiceCard")))
    sfxCardSelect();
  else if(act!=="toggleSound") sfxClick();
  fn(el.getAttribute("data-arg"), el.getAttribute("data-arg2"));
});
/* ---------- 統一拖曳部署（2026-12-29 使用者定版） ----------
   行動階段按住我方弟子拖曳，放開位置決定動作，準備區與
   已在戰場同一套：「拖到戰場 → 堅守；拖到目標戰場 → 出擊」
   ・放到我方戰場放開＝堅守（需有堅守可用，見 deployPlan
     的 hold 子判定；已在戰場拖回我方＝堅守不重複觸發）。
   ・放到敵方戰場（目標戰場）放開＝出擊（sortie 子判定；
     放開區含敵方戰場＋敵方準備區／掌門＋戰場中線敵方側，
     不必精準壓進敵方格，避免拖曳卡住）。
   拖曳中高亮並標示將觸發的動作：敵方戰場緋紅
   「放開・出擊」；我方戰場只在該弟子能堅守時才顯示
   （玉綠「放開・堅守」），不能堅守（平常角色無堅守、
   白琴未滿 6 層／本回合已用、已在戰場等）直接整格隱藏、
   只留敵方出擊格，我方區放開視同區外取消、不跳原因。
   出擊不可用時敵方區改灰色標示短原因，放開跳完整原因
   提示、複本滑回原位，不誤觸。兩區之外放開＝取消、回原位。
   弟子複本跟隨指標、原位留影，複本邊框色隨目前落點切換。
   兩種動作皆不可用者拖不動：移動超過門檻即抖動並跳原因
   （零境／重傷／冰凍／已出擊且無堅守／靈火不足且無堅守／
   戰場封印／掌門冰凍且無堅守）。指定目標與升境階段不啟動
   拖移，點擊照舊；NPC 與連線模式玩家端同一套，連線出擊／
   堅守走既有同步流程。 */
var deployDrag=null, deployClickSuppressUntil=0;
function pointInRectPad(x,y,el,pad){
  if(!el) return false;
  var r=el.getBoundingClientRect();
  return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
}
/* 出擊放開區（敵方那邊）：敵方戰場格為主，敵方準備區與
   掌門角也算，另含戰場區內中線敵方側一帶。戰場版面有直欄
   （敵上我下）與橫向手機左右對峙（敵左我右）兩種，依兩格
   中心相對位置判斷中線方向；邊界退到我方戰場格外 10px，
   與堅守區的 10px 容許邊不重疊（dropKindAt 先判堅守區）。 */
function pointInEnemyDrop(x,y){
  if(pointInRectPad(x,y,document.getElementById("npcBattle"),18)) return true;
  if(pointInRectPad(x,y,document.getElementById("npcRow"),14)) return true;
  if(pointInRectPad(x,y,document.getElementById("npcMaster"),14)) return true;
  var zone=document.getElementById("battleZone");
  var own=document.getElementById("playerBattle");
  var foe=document.getElementById("npcBattle");
  if(zone&&own&&foe){
    var zr=zone.getBoundingClientRect(), orr=own.getBoundingClientRect(),
        fr=foe.getBoundingClientRect();
    var dx=(fr.left+fr.right)-(orr.left+orr.right);
    var dy=(fr.top+fr.bottom)-(orr.top+orr.bottom);
    if(Math.abs(dx)>Math.abs(dy)){
      /* 左右對峙：敵方在左，戰場區內我方格左界以外算敵方側 */
      if(y>=zr.top-14&&y<=zr.bottom+14&&x<orr.left-10&&x>=zr.left-18) return true;
    } else {
      /* 上下對峙：敵方在上，戰場區內我方格上界以外算敵方側 */
      if(x>=zr.left-14&&x<=zr.right+14&&y<orr.top-10&&y>=zr.top-18) return true;
    }
  }
  return false;
}
/* 落點判定：我方戰場（10px 容許邊）＝"hold"，敵方區＝
   "sortie"，我方戰場外圈容許邊（18px、且非敵方區）仍算
   堅守，兩區之外＝null（取消）。該弟子不能堅守時我方
   戰場格整格隱藏（見 updateDeployDrop 的 dropHidden），
   落點判定同步不把我方區算堅守——在隱藏區放開＝取消，
   不跳「無堅守」原因。plan 由呼叫端傳入（finishDeployDrag
   已先清 deployDrag，不能靠全域讀）。 */
function dropKindAt(x,y,plan){
  var canHold=!plan||!plan.hold||plan.hold.ok;
  var own=document.getElementById("playerBattle");
  if(canHold&&pointInRectPad(x,y,own,10)) return "hold";
  if(pointInEnemyDrop(x,y)) return "sortie";
  if(canHold&&pointInRectPad(x,y,own,18)) return "hold";
  return null;
}
function clearDeployDrop(){
  ["playerBattle","npcBattle"].forEach(function(cid){
    var el=document.getElementById(cid);
    if(el){ el.classList.remove("dropReady","dropHover","dropHold",
        "dropEnemy","dropBlockedZone","dropHidden");
      el.removeAttribute("data-drop-label"); }
  });
  document.body.classList.remove("deployDragging");
}
function updateDeployDrop(x,y){
  var d=deployDrag;
  if(!d||!d.active) return;
  var kind=dropKindAt(x,y,d.plan);
  var ownEl=document.getElementById("playerBattle");
  var foeEl=document.getElementById("npcBattle");
  if(ownEl){
    if(d.plan.hold.ok){
      ownEl.classList.remove("dropHidden");
      ownEl.classList.add("dropReady","dropHold");
      ownEl.classList.remove("dropBlockedZone");
      ownEl.setAttribute("data-drop-label",d.plan.hold.dropLabel);
      ownEl.classList.toggle("dropHover",kind==="hold");
    } else {
      /* 不能堅守：我方戰場格直接隱藏，只顯示敵方出擊格 */
      ownEl.classList.remove("dropReady","dropHold","dropHover",
        "dropBlockedZone");
      ownEl.classList.add("dropHidden");
      ownEl.removeAttribute("data-drop-label");
    }
  }
  if(foeEl){
    foeEl.classList.add("dropReady","dropEnemy");
    foeEl.classList.toggle("dropBlockedZone",!d.plan.sortie.ok);
    foeEl.setAttribute("data-drop-label",d.plan.sortie.ok
      ? d.plan.sortie.dropLabel : "出擊・"+d.plan.sortie.short);
    foeEl.classList.toggle("dropHover",kind==="sortie");
  }
  if(d.ghost&&kind){
    d.ghost.classList.toggle("hold",kind==="hold");
    d.ghost.classList.toggle("sortie",kind==="sortie");
  }
}
function removeDeployGhost(d){
  if(d.ghost&&d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
  d.ghost=null;
  if(d.source&&d.source.classList) d.source.classList.remove("dragSource");
}
function cleanupDeployDrag(d){ clearDeployDrop(); removeDeployGhost(d); hideAimArc(); }
function returnDeployGhost(d){
  hideAimArc(); /* 放開／取消拖曳，指向虛線消失（複本照常滑回） */
  clearDeployDrop();
  if(!d.ghost){ removeDeployGhost(d); return; }
  d.ghost.classList.add("returning");
  d.ghost.style.transform="translate(0px,0px) scale(1) rotate(0deg)";
  setTimeout(function(){ removeDeployGhost(d); },240);
}
function finishDeployDrag(ev,cancelled){
  var d=deployDrag; if(!d) return;
  deployDrag=null;
  if(d.active||d.attempted) deployClickSuppressUntil=Date.now()+500;
  if(!d.active){ hideAimArc(); return; }
  var kind=(!cancelled&&ev)?dropKindAt(ev.clientX,ev.clientY,d.plan):null;
  if(kind){
    var sub=kind==="hold"?d.plan.hold:d.plan.sortie;
    if(sub.ok){
      cleanupDeployDrag(d);
      deployPlayerDisciple(d.id,d.isBattle,kind);
    } else {
      /* 落在不可用區：提示原因、複本滑回原位，不誤觸 */
      returnDeployGhost(d);
      showDeployToast(sub.reason);
    }
  } else returnDeployGhost(d);
}
function cancelDeployDrag(){
  if(!deployDrag) return false;
  var d=deployDrag; deployDrag=null;
  if(!d.active){ hideAimArc(); return false; }
  deployClickSuppressUntil=Date.now()+500;
  returnDeployGhost(d);
  return true;
}
function onDeployPointerDown(ev){
  if(deployDrag) return;
  if(ev.pointerType==="mouse"&&ev.button!==0) return;
  if(!G||G.over||G.turn!=="player"||G.phase!=="action"||G.busy||G.targeting) return;
  var tile=ev.target&&ev.target.closest
    ? ev.target.closest('.tile[data-tile^="player-"]') : null;
  if(!tile||tile.classList.contains("empty")) return;
  var id=tile.getAttribute("data-arg2");
  if(!id||!ch("player",id)) return;
  var isBattle=S("player").battle===id;
  deployDrag={pointerId:ev.pointerId,id:id,isBattle:isBattle,
    plan:deployPlan(ch("player",id),isBattle),source:tile,
    startX:ev.clientX,startY:ev.clientY,active:false,attempted:false,ghost:null};
  try{ tile.setPointerCapture(ev.pointerId); }catch(e){}
}
["playerRow","playerBattle"].forEach(function(cid){
  var el=document.getElementById(cid);
  if(el) el.addEventListener("pointerdown",onDeployPointerDown);
});
window.addEventListener("pointermove",function(ev){
  var d=deployDrag;
  if(!d||ev.pointerId!==d.pointerId) return;
  var dx=ev.clientX-d.startX, dy=ev.clientY-d.startY;
  if(!d.active){
    if(Math.hypot(dx,dy)<8) return;
    if(!d.plan.ok){
      if(!d.attempted){
        d.attempted=true;
        hideCharPreview(); /* 開始拖曳（不可部署嘗試）收起預覽 */
        deployClickSuppressUntil=Date.now()+500;
        d.source.classList.remove("shake"); void d.source.offsetWidth;
        d.source.classList.add("shake");
        showDeployToast(d.plan.reason);
      }
      syncAimArc(); /* 不可部署也畫暗紅弧線跟隨游標（見 aimContext） */
      return;
    }
    d.active=true;
    hideCharPreview(); /* 開始拖曳出擊／堅守收起預覽 */
    var r=d.source.getBoundingClientRect();
    var ghost=d.source.cloneNode(true);
    ghost.removeAttribute("data-act"); ghost.removeAttribute("data-tile");
    ghost.removeAttribute("data-arg"); ghost.removeAttribute("data-arg2");
    ghost.removeAttribute("tabindex"); ghost.removeAttribute("role");
    ghost.removeAttribute("aria-label");
    ghost.classList.remove("deployable","deployBlocked","selectable","realmPick");
    ghost.classList.add("deployGhost",d.plan.kind==="hold"?"hold":"sortie");
    ghost.setAttribute("aria-hidden","true");
    var floats=ghost.querySelectorAll(".float");
    for(var i=0;i<floats.length;i++) floats[i].parentNode.removeChild(floats[i]);
    ghost.style.left=r.left+"px"; ghost.style.top=r.top+"px";
    ghost.style.width=r.width+"px"; ghost.style.height=r.height+"px";
    aimArcHost().appendChild(ghost); /* 同弧線：掛遊戲根容器，避免宿主 stacking context 蓋住 */
    d.ghost=ghost;
    d.source.classList.add("dragSource");
    document.body.classList.add("deployDragging");
  }
  ev.preventDefault();
  var rot=Math.max(-5,Math.min(5,dx*0.02));
  d.ghost.style.transform="translate("+dx+"px,"+dy+"px) scale(1.03) rotate("+rot+"deg)";
  updateDeployDrop(ev.clientX,ev.clientY);
  syncAimArc(); /* 指向拋物虛線：原位→游標／落點格（同步重繪，
     不只靠 rAF，拖曳當下每一格移動都看得到） */
},{passive:false});
window.addEventListener("pointerup",function(ev){
  if(deployDrag&&ev.pointerId===deployDrag.pointerId) finishDeployDrag(ev,false);
});
window.addEventListener("pointercancel",function(ev){
  if(deployDrag&&ev.pointerId===deployDrag.pointerId) finishDeployDrag(ev,true);
});
window.addEventListener("blur",function(){ cancelDeployDrag(); });
document.addEventListener("contextmenu",function(ev){
  if(ev.target&&ev.target.closest
      &&ev.target.closest(".tile.deployable,.tile.deployBlocked"))
    ev.preventDefault();
});
/* 手牌懸停／聚焦預覽：滑鼠停留或鍵盤 Tab 到某張，左側放大顯示；
   移開該張（移到手牌空隙或離開手牌區）淡出收起，換懸停另一張
   平滑換內容（觸控點選 pickedUid 不受影響，取消時同樣淡出）。
   render 重建手牌 DOM 後 previewHover 保留、syncCardPreview 續顯，不閃爍。 */
(function(){
  var handEl=document.getElementById("hand");
  if(!handEl) return;
  function uidOf(ev){
    var card=ev.target&&ev.target.closest?ev.target.closest("#hand .card"):null;
    return card?parseInt(card.getAttribute("data-arg"),10):null;
  }
  handEl.addEventListener("pointerover",function(ev){
    if(ev.pointerType&&ev.pointerType!=="mouse") return;
    var uid=uidOf(ev);
    if(uid!=null&&previewHover!=="hand:"+uid){
      previewHover="hand:"+uid; syncCardPreview();
    }
    /* 移到手牌空隙（不在任何一張上）：預覽淡出，不等離開整個手牌區 */
    else if(uid==null&&previewHoverIs("hand")){
      previewHover=null; syncCardPreview();
    }
  });
  /* 滑鼠進入手牌區展開、離開收緊（觸控不走 hover，靠點選
     pickedUid 展開）；#hand 寬度隨內容靠右，展開往左長、
     收緊往右縮，指標進出判定不會在邊界抖動。 */
  handEl.addEventListener("pointerenter",function(ev){
    if(ev.pointerType&&ev.pointerType!=="mouse") return;
    if(!handHover){ handHover=true; layoutHand(); }
  });
  handEl.addEventListener("pointerleave",function(){
    if(previewHoverIs("hand")){ previewHover=null; syncCardPreview(); }
    if(handHover){ handHover=false; layoutHand(); }
  });
  handEl.addEventListener("focusin",function(ev){
    var uid=uidOf(ev);
    if(uid!=null){ previewHover="hand:"+uid; syncCardPreview(); }
    /* 只有鍵盤聚焦（focus-visible）才撐開手牌，滑鼠點選的
       聚焦不算，免得滑鼠移開後手牌還展開著不收 */
    var card=ev.target&&ev.target.closest?ev.target.closest("#hand .card"):null;
    if(card&&card.matches&&card.matches(":focus-visible")&&!handFocus){
      handFocus=true; layoutHand();
    }
  });
  handEl.addEventListener("focusout",function(ev){
    if(!handEl.contains(ev.relatedTarget)){
      if(previewHoverIs("hand")){ previewHover=null; syncCardPreview(); }
      if(handFocus){ handFocus=false; layoutHand(); }
    }
  });
  var resizeRaf=0;
  window.addEventListener("resize",function(){
    if(resizeRaf) return;
    resizeRaf=requestAnimationFrame(function(){
      resizeRaf=0; layoutHand(); positionNpcBarrierDock(); positionPlayerBarrierDock();
    });
  });
})();
/* 結界卡面預覽的觸控收起：點按圓圈顯示後，點別處收起（滑鼠
   懸停時游標在圓圈上、點不到別處，不受影響）。 */
document.addEventListener("pointerdown",function(ev){
  if(!previewHoverIs("barrier")) return;
  var onBadge=ev.target&&ev.target.closest?ev.target.closest(".barrierBadge"):null;
  if(!onBadge){ previewHover=null; syncCardPreview(); }
});
/* 弟子圖塊懸停角色卡面（2026-12-31）：滑鼠移到任一弟子圖塊
   （#board 內的 .tile[data-arg2]，我方／敵方、準備區／戰場，
   零境與重傷調息中亦可；空戰場格與保鑣格無 data-arg2 不觸發）
   在與手牌預覽同一左側預覽位放大顯示角色卡面，移到圖塊外
   （棋盤空隙、掌門、日誌、
   靈火區）或離開棋盤即淡出。觸控不走 hover（點按照舊部署／
   指定目標，不跳預覽擋操作）；鍵盤聚焦圖塊同樣顯示、移出
   棋盤收起。指定目標／拖曳／彈窗期間由 charPreviewBlocked
   擋下並清除。render 重建圖塊 DOM 後 previewHover 保留、
   syncCardPreview 續顯，不閃爍。 */
(function(){
  var boardEl=document.getElementById("board");
  if(!boardEl) return;
  function tileOf(ev){
    return ev.target&&ev.target.closest
      ? ev.target.closest("#board .tile[data-arg2]") : null;
  }
  boardEl.addEventListener("pointerover",function(ev){
    if(ev.pointerType&&ev.pointerType!=="mouse") return;
    var tile=tileOf(ev);
    if(tile){
      var key="char:"+tile.getAttribute("data-arg")+"|"+tile.getAttribute("data-arg2");
      if(key!==previewHover){
        previewHover=key;
        syncCardPreview();
      }
    }else if(previewHoverIs("char")){
      previewHover=null; syncCardPreview();
    }
  });
  boardEl.addEventListener("pointerleave",function(ev){
    if(ev.pointerType&&ev.pointerType!=="mouse") return;
    hideCharPreview();
  });
  boardEl.addEventListener("focusin",function(ev){
    var tile=tileOf(ev);
    if(tile&&tile.matches&&tile.matches(":focus-visible")){
      var key="char:"+tile.getAttribute("data-arg")+"|"+tile.getAttribute("data-arg2");
      if(key!==previewHover){
        previewHover=key;
        syncCardPreview();
      }
    }
  });
  boardEl.addEventListener("focusout",function(ev){
    if(!boardEl.contains(ev.relatedTarget)) hideCharPreview();
  });
  window.addEventListener("blur",hideCharPreview);
})();
/* 組牌大卡：右鍵／長按 −1 張（點選 +1 走委派 click 的 deckCardTap）。
   長按 480ms 觸發並抑制隨後 click；按住拖移（滑鼠／觸控）左右滑動
   卡池、放開慣性收尾，拖移超過門檻取消長按且不觸發點選加牌；
   右鍵按住拖移超過門檻放開不減牌（單純右鍵照常 −1）。 */
(function(){
  var listEl=document.getElementById("deckList");
  if(!listEl) return;
  function cardIdOf(ev){
    var card=ev.target&&ev.target.closest?ev.target.closest(".deckCard"):null;
    return card?card.getAttribute("data-arg"):null;
  }
  var poolRightDown=null;
  listEl.addEventListener("pointerdown",function(ev){
    if(ev.pointerType==="mouse"&&ev.button===2)
      poolRightDown={x:ev.clientX,y:ev.clientY,moved:false};
  });
  listEl.addEventListener("pointermove",function(ev){
    if(poolRightDown&&(Math.abs(ev.clientX-poolRightDown.x)>8
        ||Math.abs(ev.clientY-poolRightDown.y)>8))
      poolRightDown.moved=true;
  });
  listEl.addEventListener("contextmenu",function(ev){
    /* 人物被動卡只能看：右鍵不減牌，也不跳系統選單 */
    if(ev.target&&ev.target.closest&&ev.target.closest(".passiveCard")){
      ev.preventDefault();
      poolRightDown=null;
      return;
    }
    var id=cardIdOf(ev);
    if(!id) return;
    ev.preventDefault();
    if(poolRightDown&&poolRightDown.moved){ poolRightDown=null; return; }
    poolRightDown=null;
    if((deckCounts[id]||0)>0){ sfxCardSelect(); changeDeckCount(id,-1); }
  });
  var pressTimer=0, pressId=null, pressX=0, pressY=0;
  function cancelPress(){
    if(pressTimer){ clearTimeout(pressTimer); pressTimer=0; }
    pressId=null;
  }
  listEl.addEventListener("pointerdown",function(ev){
    if(ev.pointerType==="mouse"&&ev.button!==0) return;
    var id=cardIdOf(ev);
    if(!id) return;
    pressId=id; pressX=ev.clientX; pressY=ev.clientY;
    pressTimer=setTimeout(function(){
      pressTimer=0;
      if(pressId&&(deckCounts[pressId]||0)>0){
        deckLongPressFired=true;
        sfxCardSelect();
        changeDeckCount(pressId,-1);
        /* click 若沒來（觸控長按被系統攔截）也要清旗標，避免吃掉下一次點選 */
        setTimeout(function(){ deckLongPressFired=false; },600);
      }
      pressId=null;
    },480);
  });
  listEl.addEventListener("pointermove",function(ev){
    if(pressId&&(Math.abs(ev.clientX-pressX)>10||Math.abs(ev.clientY-pressY)>10))
      cancelPress();
  });
  listEl.addEventListener("pointerup",cancelPress);
  listEl.addEventListener("pointercancel",cancelPress);
  listEl.addEventListener("pointerleave",cancelPress);
  /* 鍵盤：大卡聚焦時 Enter／空白 +1（與點選一致） */
  listEl.addEventListener("keydown",function(ev){
    if(ev.key!=="Enter"&&ev.key!==" ") return;
    var card=ev.target&&ev.target.closest?ev.target.closest(".deckCard"):null;
    if(!card||ev.target!==card) return;
    ev.preventDefault();
    deckCardTap(card.getAttribute("data-arg"));
  });
  /* 卡池左右箭頭＋滑動：點按平滑滑動約一頁（可視寬 80%），滑到頭
     該側箭頭變淡停用、該側漸層提示消失；原生捲軸條已隱藏（CSS），
     按住拖移（滑鼠／觸控，慣性收尾）與滾輪橫捲保留。 */
  var wrapEl=listEl.parentElement;
  var prevBtn=document.getElementById("deckPoolPrev");
  var nextBtn=document.getElementById("deckPoolNext");
  function updateDeckPoolArrows(){
    if(!wrapEl||!prevBtn||!nextBtn) return;
    var max=listEl.scrollWidth-listEl.clientWidth;
    var canLeft=listEl.scrollLeft>2;
    var canRight=listEl.scrollLeft<max-2;
    prevBtn.disabled=!canLeft;
    nextBtn.disabled=!canRight;
    wrapEl.classList.toggle("canLeft",canLeft);
    wrapEl.classList.toggle("canRight",canRight);
  }
  function slideDeckPool(dir){
    stopScrollInertia(deckPoolInertia);
    var page=Math.max(160,Math.round(listEl.clientWidth*0.8));
    var smooth=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listEl.scrollBy({left:dir*page,behavior:smooth?"smooth":"auto"});
  }
  if(prevBtn) prevBtn.addEventListener("click",function(){ slideDeckPool(-1); });
  if(nextBtn) nextBtn.addEventListener("click",function(){ slideDeckPool(1); });
  listEl.addEventListener("scroll",updateDeckPoolArrows,{passive:true});
  window.addEventListener("resize",updateDeckPoolArrows);
  /* 重繪卡池（切弟子／加減牌）後依新內容寬度更新箭頭狀態 */
  new MutationObserver(updateDeckPoolArrows)
    .observe(listEl,{childList:true});
  updateDeckPoolArrows();
  /* 滾輪橫捲：垂直滾輪在卡池上轉成左右滑動 */
  listEl.addEventListener("wheel",function(ev){
    if(Math.abs(ev.deltaY)<=Math.abs(ev.deltaX)) return;
    if(listEl.scrollWidth<=listEl.clientWidth) return;
    ev.preventDefault();
    stopScrollInertia(deckPoolInertia);
    listEl.scrollLeft+=ev.deltaY;
  },{passive:false});
  /* 按住拖移橫捲：滑鼠左鍵與觸控／筆皆可，移動超過 8px 才算拖移
     （取消長按、放開抑制 click 不加牌），放開依速度慣性收尾；
     單純點按不動，照常走 click 加牌。慣性滑動中點按先停住、
     該次點按不加牌。游標 grab／grabbing 見 gameCss。 */
  var poolDrag=null;
  listEl.addEventListener("pointerdown",function(ev){
    if(poolDrag) return;
    if(ev.pointerType==="mouse"&&ev.button!==0) return;
    var stopped=stopScrollInertia(deckPoolInertia);
    poolDrag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,
      scroll:listEl.scrollLeft,moved:false,stoppedInertia:stopped,
      lastX:ev.clientX,lastT:performance.now(),vel:0};
    var cap=ev.target&&ev.target.closest?ev.target.closest(".deckCard"):null;
    try{ (cap||listEl).setPointerCapture(ev.pointerId); }catch(e){}
  });
  listEl.addEventListener("pointermove",function(ev){
    if(!poolDrag||ev.pointerId!==poolDrag.id) return;
    var dx=ev.clientX-poolDrag.x, dy=ev.clientY-poolDrag.y;
    if(!poolDrag.moved){
      if(Math.abs(dx)<=8&&Math.abs(dy)<=8) return;
      poolDrag.moved=true;
      cancelPress(); /* 拖移不觸發長按減牌 */
      listEl.classList.add("dragging");
    }
    var now=performance.now(), dt=now-poolDrag.lastT;
    if(dt>0){
      var v=(ev.clientX-poolDrag.lastX)/dt; /* 手指速度 px/ms */
      poolDrag.vel=poolDrag.vel*0.7+v*0.3;
      poolDrag.lastX=ev.clientX; poolDrag.lastT=now;
    }
    listEl.scrollLeft=poolDrag.scroll-dx;
  });
  function endPoolDrag(ev,cancelled){
    if(!poolDrag||ev.pointerId!==poolDrag.id) return;
    var d=poolDrag; poolDrag=null;
    listEl.classList.remove("dragging");
    if(d.moved){
      deckPoolSuppressClickUntil=Date.now()+300;
      if(!cancelled&&performance.now()-d.lastT<80)
        startScrollInertia(listEl,-d.vel,deckPoolInertia);
    } else if(d.stoppedInertia){
      deckPoolSuppressClickUntil=Date.now()+300;
    }
  }
  listEl.addEventListener("pointerup",function(ev){ endPoolDrag(ev,false); });
  listEl.addEventListener("pointercancel",function(ev){ endPoolDrag(ev,true); });
  /* 長按減牌重繪會換掉被捕捉的卡，放開事件可能不經過卡池，window 兜底 */
  window.addEventListener("pointerup",function(ev){ endPoolDrag(ev,false); });
  window.addEventListener("pointercancel",function(ev){ endPoolDrag(ev,true); });
})();
/* 下方已選牌條操作：
   - 左鍵／點按小卡：快切上方卡池（委派 click 的 stripCardTap）。
   - 桌機右鍵小卡：移除一張，不跳系統選單；右鍵按住拖移超過
     門檻放開不移除。
   - 手機按住小卡往牌條外（上／下）拖：卡跟著手指（fixed 浮層，
     不被牌條裁切），拖出門檻（|dy|≥64，紅框提示）放開移除一張
     並飛散消失；拖一半放開彈回原位。手機長按不移除、也不跳選單。
   - 橫向按住拖移：牌條可橫捲時左右滑動（滑鼠／觸控，慣性收尾），
     拖移超過門檻不觸發快切；方向以先超過門檻的主軸鎖定，
     橫拖捲動與縱拖移除不打架。 */
(function(){
  var stripEl=document.getElementById("deckStrip");
  if(!stripEl) return;
  var OUT_THRESHOLD=64;
  function stripCardOf(ev){
    return ev.target&&ev.target.closest?ev.target.closest(".stripCard"):null;
  }
  var stripRightDown=null, lastStripPointerType="", lastStripPointerAt=0;
  stripEl.addEventListener("contextmenu",function(ev){
    var card=stripCardOf(ev);
    if(!card) return;
    ev.preventDefault(); /* 一律不跳瀏覽器右鍵／長按選單 */
    /* 手機長按的 contextmenu：不移除（改拖出移除） */
    if(ev.pointerType==="touch"
        ||(lastStripPointerType==="touch"&&Date.now()-lastStripPointerAt<1200))
      return;
    if(stripRightDown&&stripRightDown.moved){ stripRightDown=null; return; }
    stripRightDown=null;
    var id=card.getAttribute("data-arg");
    if(id&&(deckCounts[id]||0)>0){ sfxCardSelect(); changeDeckCount(id,-1); }
  });
  /* 鍵盤：小卡聚焦時 Delete／Backspace 移除一張（Enter 仍是快切） */
  stripEl.addEventListener("keydown",function(ev){
    if(ev.key!=="Delete"&&ev.key!=="Backspace") return;
    var card=stripCardOf(ev);
    if(!card||ev.target!==card) return;
    ev.preventDefault();
    var id=card.getAttribute("data-arg");
    if(id&&(deckCounts[id]||0)>0){ sfxCardSelect(); changeDeckCount(id,-1); }
  });
  var stripDrag=null;
  function makeGhost(cardEl){
    var r=cardEl.getBoundingClientRect();
    var ghost=cardEl.cloneNode(true);
    ghost.removeAttribute("data-act");
    ghost.removeAttribute("data-arg");
    ghost.classList.add("stripDragGhost");
    ghost.style.left=r.left+"px";
    ghost.style.top=r.top+"px";
    ghost.style.width=r.width+"px";
    ghost.style.height=r.height+"px";
    document.body.appendChild(ghost);
    cardEl.style.opacity="0.3";
    return ghost;
  }
  function settleGhost(d,dx,dy,remove){
    var ghost=d.ghost, cardEl=d.cardEl;
    if(!ghost){ if(cardEl) cardEl.style.opacity=""; return; }
    ghost.classList.remove("ready");
    if(remove){
      ghost.style.transition="transform .22s ease-in,opacity .22s ease-in";
      ghost.style.transform="translate("+(dx*1.3)+"px,"
        +(dy+(dy>=0?90:-90))+"px) scale(.72)";
      ghost.style.opacity="0";
      setTimeout(function(){
        ghost.remove();
        if((deckCounts[d.cardId]||0)>0){ sfxCardSelect(); changeDeckCount(d.cardId,-1); }
        else if(cardEl) cardEl.style.opacity="";
      },230);
    } else {
      ghost.style.transition="transform .28s cubic-bezier(.2,1.35,.4,1)";
      ghost.style.transform="translate(0px,0px) scale(1)";
      setTimeout(function(){
        ghost.remove();
        if(cardEl) cardEl.style.opacity="";
      },300);
    }
  }
  stripEl.addEventListener("pointerdown",function(ev){
    lastStripPointerType=ev.pointerType||"";
    lastStripPointerAt=Date.now();
    if(ev.pointerType==="mouse"&&ev.button===2){
      stripRightDown={x:ev.clientX,y:ev.clientY,moved:false};
      return;
    }
    if(stripDrag) return;
    if(ev.pointerType==="mouse"&&ev.button!==0) return;
    var card=stripCardOf(ev);
    var stopped=stopScrollInertia(deckStripInertia);
    stripDrag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,
      scroll:stripEl.scrollLeft,mode:null,moved:false,
      stoppedInertia:stopped,cardEl:card,
      cardId:card?card.getAttribute("data-arg"):null,
      pointerType:ev.pointerType,ghost:null,
      lastX:ev.clientX,lastT:performance.now(),vel:0};
    try{ (card||stripEl).setPointerCapture(ev.pointerId); }catch(e){}
  });
  stripEl.addEventListener("pointermove",function(ev){
    if(stripRightDown&&(Math.abs(ev.clientX-stripRightDown.x)>8
        ||Math.abs(ev.clientY-stripRightDown.y)>8))
      stripRightDown.moved=true;
    if(!stripDrag||ev.pointerId!==stripDrag.id) return;
    var d=stripDrag;
    var dx=ev.clientX-d.x, dy=ev.clientY-d.y;
    if(!d.mode){
      if(Math.abs(dx)<=8&&Math.abs(dy)<=8) return;
      d.moved=true;
      if(d.pointerType==="touch"&&d.cardId&&Math.abs(dy)>Math.abs(dx)){
        d.mode="out";
        d.ghost=makeGhost(d.cardEl);
      } else if(Math.abs(dx)>=Math.abs(dy)){
        d.mode="scroll";
        stripEl.classList.add("dragging");
      } else {
        d.mode="dead"; /* 桌機縱拖／空位縱拖：不動作，只抑制 click */
      }
    }
    if(d.mode==="scroll"){
      var now=performance.now(), dt=now-d.lastT;
      if(dt>0){
        var v=(ev.clientX-d.lastX)/dt;
        d.vel=d.vel*0.7+v*0.3;
        d.lastX=ev.clientX; d.lastT=now;
      }
      stripEl.scrollLeft=d.scroll-dx;
    } else if(d.mode==="out"&&d.ghost){
      var rot=Math.max(-8,Math.min(8,dx*0.04));
      d.ghost.style.transform="translate("+dx+"px,"+dy+"px) scale(1.06) rotate("+rot+"deg)";
      d.ghost.classList.toggle("ready",Math.abs(dy)>=OUT_THRESHOLD);
    }
  });
  function endStripDrag(ev,cancelled){
    if(!stripDrag||ev.pointerId!==stripDrag.id) return;
    var d=stripDrag; stripDrag=null;
    stripEl.classList.remove("dragging");
    var dx=ev.clientX-d.x, dy=ev.clientY-d.y;
    if(d.mode==="out"){
      deckStripSuppressClickUntil=Date.now()+400;
      settleGhost(d,dx,dy,!cancelled&&Math.abs(dy)>=OUT_THRESHOLD);
    } else if(d.moved){
      deckStripSuppressClickUntil=Date.now()+300;
      if(d.mode==="scroll"&&!cancelled&&performance.now()-d.lastT<80)
        startScrollInertia(stripEl,-d.vel,deckStripInertia);
    } else if(d.stoppedInertia){
      deckStripSuppressClickUntil=Date.now()+300;
    }
  }
  stripEl.addEventListener("pointerup",function(ev){ endStripDrag(ev,false); });
  stripEl.addEventListener("pointercancel",function(ev){ endStripDrag(ev,true); });
  window.addEventListener("pointerup",function(ev){ endStripDrag(ev,false); });
  window.addEventListener("pointercancel",function(ev){ endStripDrag(ev,true); });
})();
resetGame();
render();
renderHomeDeckState();
refreshOnlineEntry();
autoResumeOnlineOnBoot();
updateSoundButtons();
updateFullscreenButtons();
document.addEventListener("fullscreenchange", updateFullscreenButtons);
document.addEventListener("webkitfullscreenchange", updateFullscreenButtons);
window.__game={get G(){return G;}, startGame:startGame, goHome:goHome,
  battleScreenVisible:battleScreenVisible, syncBattleOverlays:syncBattleOverlays,
  openRoster:openRoster, closeRoster:closeRoster, openTags:openTags, closeTags:closeTags,
  showRules:showRules, hideRules:hideRules,
  layoutHand:layoutHand, clearCardPreview:clearCardPreview, render:render,
  get pickedUid(){return pickedUid;},
  get previewHover(){return previewHover;},
  get hoverUid(){return previewHoverIs("hand")
    ?parseInt(previewHover.slice(5),10):null;},
  get barrierHover(){return previewHoverIs("barrier")
    ?previewHover.slice(8):null;},
  get charHover(){return previewHoverIs("char")
    ?previewHover.slice(5):null;},
  get aimArcState(){return aimState;},
  confirmGoHome:confirmGoHome, playCard:playCard,
  sortie:sortie, ch:ch, S:S, drawCard:drawCard, checkOver:checkOver,
  deployPlan:deployPlan, deployPlayerDisciple:deployPlayerDisciple,
  summonGuard:summonGuard, damageGuard:damageGuard, holdDeploy:holdDeploy, spendSilver:spendSilver,
  barrierOf:barrierOf, barriersOf:barriersOf, damageMaster:damageMaster, damageChar:damageChar,
  playableCheck:playableCheck, aiChooseAction:aiChooseAction, effectiveCost:effectiveCost, realmEligible:realmEligible, startTurn:startTurn, endTurnEffects:endTurnEffects,
  confirmMulligan:confirmMulligan, npcMulligan:npcMulligan,
  startOnlineGame:startOnlineGame, abandonOnlineMatch:abandonOnlineMatch,
  get onlineMode(){return onlineMode;}, get onlineRevision(){return onlineRevision;},
  get onlineStatus(){return onlineStatus;}, mulliganSwap:mulliganSwap, showPhaseBanner:showPhaseBanner,
  cards:CARDS, tokenCards:TOKEN_CARDS, cardById:CARD_BY_ID, aiScrySelect:aiScrySelect,
  resolveScry:resolveScry, toggleScry:toggleScry, confirmScry:confirmScry, pickShuffleBack:pickShuffleBack,
  get deckCounts(){return deckCounts;}, charDeckTotal:charDeckTotal, deckTotal:deckTotal,
  get deckSlots(){return deckSlots;}, get activeDeckIdx(){return activeDeckIdx;},
  deckValid:deckValid, deckProblems:deckProblems, openDeck:openDeck, closeDeck:closeDeck,
  changeDeckCount:changeDeckCount, setDeckTab:setDeckTab, setDeckSlot:setDeckSlot,
  deckCardTap:deckCardTap, stripCardTap:stripCardTap,
  focusDeckPoolCard:focusDeckPoolCard, renderDeck:renderDeck,
  toggleSound:toggleSound, toggleFullscreen:toggleFullscreen,
  fullscreenSupported:fullscreenSupported,
  get isFullscreen(){return !!fullscreenEl();},
  get soundOn(){return soundOn;},
  soundState:function(){ return {on:soundOn, ctx:audioCtx?audioCtx.state:null}; },
  baiqinVoiceState:baiqinVoiceState,
  qingluoVoiceState:qingluoVoiceState, jiuniangVoiceState:jiuniangVoiceState,
  mohanVoiceState:mohanVoiceState,
  voiceState:function(){ return voiceState(null); },
  playVoice:playVoice, stopVoice:stopVoice,
  bgmState:bgmState, startBgm:startBgm, stopBgm:stopBgm,
  drawSfxState:function(){ return {decoded:!!drawSfxBuffer,
    pending:drawSfxPending.length, burst:drawSfxBurst}; },
  coinSfxState:function(){ return {decoded:!!coinSfxBuffer,
    pending:coinSfxPending.length, burst:coinSfxBurst, plays:coinSfxPlays}; },
  swordSfxState:function(){ return {
    decoded:swordSfxBuffers.map(function(b){ return !!b; }),
    pending:swordSfxPending.length, plays:swordSfxPlays,
    lastIdx:swordSfxLastIdx, nextIdx:swordSfxNextIdx}; },
  sfx:{attack:sfxAttack, physical:sfxPhysicalHit, draw:sfxDraw, master:sfxMasterDamage, play:sfxPlayCard,
    heal:sfxHeal, freeze:sfxFreeze, dice:sfxDice, down:sfxDown, end:sfxEnd, click:sfxClick,
    cardSelect:sfxCardSelect, coin:sfxCoinSpend}};
}
