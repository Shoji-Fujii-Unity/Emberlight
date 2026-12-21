/* ============================================================
   Emberlight — data.js
   World maps (7 regions), NPCs, Treasure Chests, 19 Enemies/Bosses,
   Equipment tiers, Items, 6 Spells, Dual Shops, and JA/EN/ZH I18N.
   ============================================================ */
"use strict";

/* ---------------- Constants & Helpers ---------------- */
const VW = 1280, VH = 720, TILE = 40;
const SAVE_KEY = "emberlight.save.v1";
const SET_KEY = "emberlight.settings.v1";
const TWO_PI = Math.PI * 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (n) => Math.floor(Math.random() * n);
const chance = (p) => Math.random() < p;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ---------------- I18N (JA / EN / ZH) ---------------- */
const I18N = {
  ja: {
    langName: "日本語",
    pageTitle: "エンバーライト — はじまりの炎の伝説",
    title: "エンバーライト",
    subtitle: "はじまりの炎の伝説",
    newGame: "ニューゲーム",
    continueGame: "つづきから",
    language: "ことば",
    sound: "サウンド",
    soundOn: "オン",
    soundOff: "オフ",
    controls: "移動: 矢印 / WASD   決定・話す: Enter / Space   キャンセル: Esc   メニュー: M",
    back: "もどる",
    menu: "メニュー",
    status: "ステータス",
    items: "どうぐ",
    magicMenu: "呪文",
    questMenu: "ぼうけんの記録",
    use: "つかう",
    cast: "となえる",
    toTitle: "タイトルにもどる",
    rotateTitle: "画面を横向きにしてください",
    rotateBody: "このゲームは横長画面で遊べるように設計されています。端末を横向きに回転してください。",
    rotateDismiss: "そのまま遊ぶ",

    // 7 Regions
    town: "ともしびの村",
    field: "みどりの草原",
    forest: "妖精の森",
    port: "潮風の港町",
    cave: "炎の洞窟",
    ruins: "古代の炎神殿",
    sanctum: "灼熱の玉座",

    // Stats & UI
    heroName: "勇者",
    lv: "Lv", hp: "HP", mp: "MP", gold: "G", goldLabel: "ゴールド",
    atk: "こうげき", def: "ぼうぎょ", exp: "経験値", nextLv: "次のLvまで",
    equip: "そうび", weaponSlot: "武器", armorSlot: "防具", accSlot: "装飾",
    none: "なし", spells: "おぼえた呪文", poisoned: "どく",
    attack: "攻撃", magic: "呪文", item: "どうぐ", defend: "防御", run: "にげる",
    target: "対象をえらぶ",
    allEnemies: "敵全体",
    noMp: "MPが足りない！",
    noItems: "使えるどうぐがない！",
    cantRun: "強敵からは逃げられない！",
    fled: "うまく逃げきれた！",
    runFail: "しかし回り込まれてしまった！",
    defendMsg: "勇者は身をまもっている！",
    levelUp: "レベルが %d に上がった！",
    levelUpStat: "最大HP+%d  最大MP+%d  こうげき+%d  ぼうぎょ+%d",
    learnedSpell: "新しい呪文「%s」をおぼえた！",
    gotExp: "経験値 %d を手に入れた！",
    gotGold: "%d ゴールドを手に入れた！",
    gotItem: "%s を手に入れた！",
    youDie: "勇者は力尽きた…",
    victoryWin: "勝利！",
    battleWin: "魔物たちを打ち倒した！",
    pressA: "A / クリックでつづける",
    gameOver: "ゲームオーバー",

    // Battle narration
    bossIntro: "%s が轟音とともに立ちはだかった！",
    appeared: "%s があらわれた！",
    appearedGroup: "%s の群れがあらわれた！",
    appearedMulti: "魔物の群れがあらわれた！",
    crit: "会心の一撃！",
    castSpell: "勇者は「%s」をとなえた！",
    healAmt: "HPが %d 回復した！",
    fullHealAmt: "HPと状態異常が完全に回復した！",
    healMsg: "%s でHPが %d 回復した！",
    mpMsg: "%s でMPが %d 回復した！",
    curePoisonMsg: "体の毒がきれいに消えた！",
    barrierMsg: "光の障壁が勇者を包んだ！（3ターン防御上昇）",
    fullHp: "HPはすでに満タンだ！",
    fullMp: "MPはすでに満タンだ！",
    usedItem: "%s を使った！",
    bombMsg: "%s が爆発し、敵全体にダメージ！",
    enemyDown: "%s をやっつけた！",
    hitMsg: "%s に %d のダメージ！",
    weakHitMsg: "弱点にヒット！ %s に %d の大ダメージ！",
    enemyHit: "%s の攻撃！ 勇者に %d のダメージ！",
    enemyPoison: "%s の毒攻撃！ 勇者は毒におかされた！",
    poisonTick: "毒のダメージ！ 勇者のHPが %d 減った！",
    enemyHeal: "%s は不思議な光でHPを %d 回復した！",
    enemyDrain: "%s は魔力を吸い取った！ MPが %d 減った！",
    enemySkill: "%s の「%s」！ 勇者に %d のダメージ！",
    bossCharge: "炎竜王は深く息を吸い込み、灼熱の炎をためている！",
    bossNova: "炎竜王の「メガフレア」が炸裂！ 勇者に %d のダメージ！",

    // Enemy Skill Names
    skillBreath: "灼熱の炎",
    skillVine: "茨のムチ",
    skillTide: "大渦の奔流",
    skillQuake: "溶岩の鉄槌",
    skillDark: "黒曜の断罪",
    skillFlame: "ファイアボルト",

    // Spells
    heal: "いやす", fire: "フレイム", ice: "ブリザード",
    barrier: "プロテクト", thunder: "サンダー", megaheal: "ベホマ",
    descHeal: "HPを回復（移動中も可）",
    descFire: "炎で敵1体にダメージ",
    descIce: "吹雪で敵全体にダメージ",
    descBarrier: "3ターン被ダメ軽減＋毒解除",
    descThunder: "雷撃で敵1体に大ダメージ",
    descMegaheal: "HP全回復＋毒解除（移動中も可）",

    // Items
    herb: "やくそう", potion: "ポーション", elixir: "エリクサー",
    magicdrop: "まほうのしずく", antidote: "どくけしそう",
    firebomb: "かえん玉", thunderstone: "雷鳴の石",
    descHerb: "HPを30回復",
    descPotion: "HPを80回復",
    descElixir: "HP・MP全回復＋毒解除",
    descMagicdrop: "MPを20回復",
    descAntidote: "毒を治療しHPを15回復",
    descFirebomb: "戦闘用：敵全体に炎ダメージ",
    descThunderstone: "戦闘用：敵全体に雷大ダメージ",

    // Equipment
    emberblade: "エンバーブレード", flamesword: "フレイムソード", sunblade: "太陽の聖剣",
    steelarmor: "スチールアーマー", knightarmor: "ナイトアーマー", dragonmail: "竜鱗の鎧",
    vitalcharm: "いのちの護符", sagering: "賢者の指輪", flamecrest: "はじまりの腕輪",
    descEmberblade: "武器：こうげき +4",
    descFlamesword: "武器：こうげき +9",
    descSunblade: "伝説武器：こうげき +15",
    descSteelarmor: "防具：ぼうぎょ +4",
    descKnightarmor: "防具：ぼうぎょ +8",
    descDragonmail: "伝説防具：ぼうぎょ +14",
    descVitalcharm: "装飾：最大HP+25・ぼうぎょ+2",
    descSagering: "装飾：最大MP+15・呪文強化",
    descFlamecrest: "装飾：最大HP+15・最大MP+5・攻撃+4・防御+4・毒無効",

    // Key Items & Chests
    crestForest: "森の紋章",
    crestSea: "海の紋章",
    chestOpen: "宝箱を開けた！ %s を手に入れた！",
    chestGold: "宝箱を開けた！ %d ゴールドを手に入れた！",
    chestEquip: "宝箱を開けた！ %s を手に入れ装備した！",
    chestEmpty: "宝箱は空っぽだ。",
    sealLocked: "古代の扉は二つの紋章で封印されている…（必要：%s）",
    sealBreak: "『森の紋章』と『海の紋章』がまばゆく共鳴した！ 古代神殿の封印が解かれた！",
    crestGot: "大事なアイテム「%s」を手に入れた！",
    questReward: "報酬として「%s」を手に入れた！",
    springHealed: "妖精の泉で癒された！ HP・MPと状態異常が回復し記録された！",
    saveError: "回復しましたが、保存できませんでした。ブラウザのストレージ設定を確認してください。",

    // Quest Log
    questMainTitle: "メインクエスト",
    questSideTitle: "サブイベント・収集",
    objMeetElder: "ともしびの村の長老に話を聞こう。",
    objCrests: "北の『妖精の森』と南の『潮風の港町』で2つの紋章を集めよう。",
    objCaveRuins: "東の『炎の洞窟』を抜け、『古代の炎神殿』の封印を解こう。",
    objDragon: "『灼熱の玉座』の奥で眠る炎竜王を打ち倒そう！",
    objPeace: "炎竜王を撃破！ 平和を取り戻した各地の人々と話してみよう。",
    sideSmith: "鍛冶屋の依頼（魔物5体討伐）",
    sideFairy: "妖精の森の浄化（古樹の守護者）",
    sidePort: "港町の海蛇退治（大渦の海蛇）",
    sideVault: "古代神殿の宝物庫（黒曜の騎士）",
    chestsFound: "開けた宝箱: %d / %d",
    monstersSlain: "魔物討伐数: %d",
    doneTag: "達成",
    todoTag: "進行中",

    // 19 Enemies
    enemy: {
      slime: "スライム", wolf: "ウルフ", goblin: "ゴブリン", hornet: "キラービー",
      dryad: "アルラウネ", shadowcat: "シャドウキャット", skeleton: "スケルトン",
      imp: "インプ", ghost: "ゴースト", magmaslime: "マグマスライム",
      golem: "ゴーレム", wraith: "レイス", firewyvern: "ファイアワイバーン",
      demonknight: "魔界の騎士", treant: "古樹の守護者", seaserpent: "大渦の海蛇",
      magmagolem: "溶岩の巨像", darkknight: "黒曜の騎士", dragonking: "炎竜王"
    },

    // Shops
    townShopName: "ともしび道具屋",
    portShopName: "潮風の武具・道具屋",
    buy: "かう", leave: "でる", price: "%d G",
    ownedCount: "所持: %d", soldOut: "装備中", ownedTag: "所持済",
    notEnough: "ゴールドが足りない！", bought: "%s を買った！", owned: "すでに持っている！",
    upgraded: "%s を装備した！",
    saved: "冒険を記録した！", healed: "HP・MPと状態が全回復した！",
    cannotUse: "今は使えない！",
    gameoverMsg: "旅はここで終わってしまった… タイトル画面からやり直せる。",
    victoryMsg: "炎竜王を打ち破り、世界に『はじまりの炎』の平和が戻った！",
    statsSummary: "最終レベル: Lv.%d    討伐数: %d    宝箱: %d/%d    所持金: %d G",

    // Context hints
    hintAltar: "A: 祭壇でセーブ＆全回復",
    hintSpring: "A: 妖精の泉で回復＆セーブ",
    hintShop: "A: ショップをみる",
    hintTalk: "A: はなす",
    hintRead: "A: よむ",
    hintChest: "A: 宝箱を開ける",
    hintGate: "A: 封印の扉を調べる",
    hintBoss: "A: 強敵に挑む",

    // NPCs & Events
    npc: {
      elder: {
        name: "村の長老",
        lines: [
          "ようこそ、若き旅人よ。世界は今、古の厄災『炎竜王』の復活に怯えている。",
          "東の『炎の洞窟』のさらに奥、『古代の炎神殿』に竜王の玉座がある。",
          "だが神殿の門は閉ざされている。北の『妖精の森』と南の『潮風の港町』で、2つの紋章を手に入れるのだ。",
          "草原の十字路から各地へ向かえる。傷ついたら村の中央にある『はじまりの祭壇』で休むとよい。"
        ],
        afterLines: [
          "おお、炎竜王を打ち倒したのだな！",
          "世界に再びあたたかなともしびが戻った。まことにありがとう、勇者よ！"
        ]
      },
      shopkeeper: { name: "道具屋の主人", lines: ["いらっしゃい！ 旅の支度はここでどうぞ。"] },
      portshop: { name: "港の武具店主", lines: ["潮風の港町へようこそ！ 上等な武具と秘薬をそろえてるぜ！"] },
      child: {
        name: "村の少年",
        lines: ["村の北の木かげに宝箱がかくされてるんだって！ さがしてみた？"],
        afterLines: ["すごい！ 本当に炎竜王をやっつけたんだね！ ぼくも勇者みたいになりたいな！"]
      },
      smith: {
        name: "老鍛冶師ガルド",
        lines: [
          "わしはかつて炎の武具を打っていた鍛冶師じゃ。",
          "草原や森の魔物を5体以上倒して腕前を見せてくれ。とっておきの『はじまりの腕輪』を授けよう！"
        ],
        readyLines: [
          "おお、見事な戦いぶりじゃな！ すでに5体以上の魔物を退治したか！",
          "約束どおり『はじまりの腕輪』を授けよう。毒を防ぎ、攻防を高めてくれる秘宝じゃ！"
        ],
        doneLines: [
          "その『はじまりの腕輪』が、きっと炎竜王との戦いで役に立つはずじゃ！"
        ]
      },
      sign: {
        name: "十字路の立て札",
        lines: ["← 西：ともしびの村 ／ ↑ 北：妖精の森 ／ ↓ 南：潮風の港町 ／ → 東：炎の洞窟"]
      },
      bard: {
        name: "旅の吟遊詩人",
        lines: [
          "やあ旅人！ 雷鳴の呪文『サンダー』は海の魔物や炎竜王にもよく効くらしいぞ。",
          "もし毒を受けたら『どくけしそう』か、祭壇・泉で休むのを忘れずにな！"
        ]
      },
      fairy: {
        name: "森の精霊リリア",
        lines: [
          "たすけて、旅人さん！ 森の奥の『古樹の守護者』が炎の瘴気にあてられて暴れているの…！",
          "守護者を鎮めて『森の紋章』を取り戻してくれたら、森の秘宝をあなたに託すわ。"
        ],
        afterLines: [
          "ありがとう、勇者さん！ 森に清らかな風が戻ったわ！",
          "お礼に『賢者の指輪』と『エリクサー』を贈るわね。どうか世界を救って！"
        ],
        doneLines: [
          "妖精の森はいつでもあなたの味方よ。泉でゆっくり休んでいってね。"
        ]
      },
      captain: {
        name: "船長バルナバ",
        lines: [
          "まいったぜ…東の桟橋の先に『大渦の海蛇』が居座って、船が出せねえんだ！",
          "あんた腕に覚えがあるなら、桟橋の奥の海蛇を退治してくれ！ 『海の紋章』も奴が飲み込んでるらしい！"
        ],
        afterLines: [
          "やったな兄ちゃん！ 大渦の海蛇を見事に仕留めたか！",
          "こいつは礼の200ゴールドとエリクサーだ！ 港の店で装備を整えていくといいぜ！"
        ],
        doneLines: [
          "おかげで海が穏やかになったぜ！ 炎竜王のことも頼んだぞ、勇者！"
        ]
      },
      scholar: {
        name: "古代学者エレナ",
        lines: [
          "古文書によれば、『炎の洞窟』の最奥は『古代の炎神殿』へつながっているわ。",
          "神殿の奥には伝説の武具が眠る宝物庫もあるけれど、強力な『黒曜の騎士』が守っているそうよ。"
        ],
        afterLines: [
          "伝説が現実になったのね…！ あなたの物語を後世まで書き記しておくわ！"
        ]
      },
      explorer: {
        name: "負傷した探検家",
        lines: [
          "うう…この洞窟の東に巨大な『溶岩の巨像』が立ちはだかっている。",
          "奥の『古代の炎神殿』へ行くなら、北の妖精の森や南の港町で鍛えてから挑むのがいいぞ！"
        ]
      },
      tablet1: {
        name: "古代の石碑・東",
        lines: ["『炎竜王は息を吸い込みし次なる刹那、すべてを焼くメガフレアを放つ。身を固めて耐えよ。』"]
      },
      tablet2: {
        name: "古代の石碑・北",
        lines: ["『北の宝物庫に太陽の聖剣を封ず。挑む者は黒曜の騎士を超えよ。』"]
      },
      dragonTalk: {
        name: "炎竜王",
        lines: [
          "ククク…二つの紋章を携え、よくぞ我が玉座まで辿り着いたな、小さき勇者よ。",
          "はじまりの炎はもはや我がもの！ 貴様の希望ごと灰燼に帰してくれるわ！",
          "来るがいい！ 炎竜王の真の怒りをその身に刻め！！"
        ]
      }
    }
  },

  en: {
    langName: "English",
    pageTitle: "Emberlight — Legend of the First Flame",
    title: "Emberlight",
    subtitle: "Legend of the First Flame",
    newGame: "New Game",
    continueGame: "Continue",
    language: "Language",
    sound: "Sound",
    soundOn: "On",
    soundOff: "Off",
    controls: "Move: Arrows / WASD   Confirm/Talk: Enter / Space   Cancel: Esc   Menu: M",
    back: "Back",
    menu: "Menu",
    status: "Status",
    items: "Items",
    magicMenu: "Magic",
    questMenu: "Quest Log",
    use: "Use",
    cast: "Cast",
    toTitle: "Return to Title",
    rotateTitle: "Please rotate to landscape",
    rotateBody: "This game is designed for a landscape screen. Rotate your device sideways.",
    rotateDismiss: "Play anyway",

    town: "Village of Ember",
    field: "Green Meadow",
    forest: "Whispering Woods",
    port: "Port Solis",
    cave: "Ember Cave",
    ruins: "Ancient Flame Ruins",
    sanctum: "Volcanic Sanctum",

    heroName: "Hero",
    lv: "Lv", hp: "HP", mp: "MP", gold: "G", goldLabel: "Gold",
    atk: "Attack", def: "Defense", exp: "EXP", nextLv: "Next Lv",
    equip: "Equipment", weaponSlot: "Weapon", armorSlot: "Armor", accSlot: "Charm",
    none: "None", spells: "Spells", poisoned: "PSN",
    attack: "Attack", magic: "Magic", item: "Items", defend: "Defend", run: "Run",
    target: "Choose Target",
    allEnemies: "All Enemies",
    noMp: "Not enough MP!",
    noItems: "No items left!",
    cantRun: "You can't escape from this mighty foe!",
    fled: "Got away safely!",
    runFail: "Couldn't escape!",
    defendMsg: "Hero braces for incoming attacks!",
    levelUp: "Reached Level %d!",
    levelUpStat: "Max HP+%d  Max MP+%d  ATK+%d  DEF+%d",
    learnedSpell: "Learned a new spell: %s!",
    gotExp: "Gained %d EXP!",
    gotGold: "Found %d Gold!",
    gotItem: "Found a %s!",
    youDie: "The Hero has fallen…",
    victoryWin: "Victory!",
    battleWin: "Victory! Monsters defeated!",
    pressA: "Press A / Click to continue",
    gameOver: "Game Over",

    bossIntro: "%s blocks your path with a thunderous roar!",
    appeared: "%s appeared!",
    appearedGroup: "A group of %s appeared!",
    appearedMulti: "A pack of monsters appeared!",
    crit: "Critical hit!",
    castSpell: "Hero casts %s!",
    healAmt: "Restored %d HP!",
    fullHealAmt: "HP and status completely restored!",
    healMsg: "%s restored %d HP!",
    mpMsg: "%s restored %d MP!",
    curePoisonMsg: "The poison has been cured!",
    barrierMsg: "A radiant barrier surrounds Hero! (DEF up 3 turns)",
    fullHp: "HP is already full!",
    fullMp: "MP is already full!",
    usedItem: "Used %s!",
    bombMsg: "%s explodes across all enemies!",
    enemyDown: "%s is defeated!",
    hitMsg: "%s takes %d damage!",
    weakHitMsg: "Weakness struck! %s takes %d massive damage!",
    enemyHit: "%s attacks! Hero takes %d damage!",
    enemyPoison: "%s strikes with venom! Hero is poisoned!",
    poisonTick: "Poison hurts Hero for %d damage!",
    enemyHeal: "%s recovers %d HP with strange light!",
    enemyDrain: "%s drains %d MP from Hero!",
    enemySkill: "%s uses %s! Hero takes %d damage!",
    bossCharge: "Flame Dragon King inhales deeply, gathering scorching fire!",
    bossNova: "Flame Dragon King unleashes MEGA FLARE! %d damage!",

    skillBreath: "Scorching Breath",
    skillVine: "Thorn Lash",
    skillTide: "Tidal Surge",
    skillQuake: "Magma Hammer",
    skillDark: "Obsidian Cleave",
    skillFlame: "Firebolt",

    heal: "Heal", fire: "Flame", ice: "Blizzard",
    barrier: "Barrier", thunder: "Thunder", megaheal: "Full Heal",
    descHeal: "Restores HP (field & battle)",
    descFire: "Scorches one foe",
    descIce: "Blasts all foes with frost",
    descBarrier: "Reduces dmg 3 turns + cures poison",
    descThunder: "Heavy lightning to one foe",
    descMegaheal: "Full HP + cure poison (field & battle)",

    herb: "Herb", potion: "Potion", elixir: "Elixir",
    magicdrop: "Magic Drop", antidote: "Antidote",
    firebomb: "Flame Bomb", thunderstone: "Thunder Stone",
    descHerb: "Restores 30 HP",
    descPotion: "Restores 80 HP",
    descElixir: "Full HP/MP + cures poison",
    descMagicdrop: "Restores 20 MP",
    descAntidote: "Cures poison & +15 HP",
    descFirebomb: "Battle: Fire damage to all foes",
    descThunderstone: "Battle: Heavy lightning to all foes",

    emberblade: "Ember Blade", flamesword: "Flame Sword", sunblade: "Sunfire Blade",
    steelarmor: "Steel Armor", knightarmor: "Knight Armor", dragonmail: "Dragon Mail",
    vitalcharm: "Vitality Charm", sagering: "Sage's Ring", flamecrest: "First Flame Band",
    descEmberblade: "Weapon: ATK +4",
    descFlamesword: "Weapon: ATK +9",
    descSunblade: "Legendary Weapon: ATK +15",
    descSteelarmor: "Armor: DEF +4",
    descKnightarmor: "Armor: DEF +8",
    descDragonmail: "Legendary Armor: DEF +14",
    descVitalcharm: "Charm: Max HP +25, DEF +2",
    descSagering: "Charm: Max MP +15, Magic Boost",
    descFlamecrest: "Charm: Max HP +15, Max MP +5, ATK/DEF +4, Poison Immune",

    crestForest: "Forest Crest",
    crestSea: "Tide Crest",
    chestOpen: "Opened chest! Found %s!",
    chestGold: "Opened chest! Found %d Gold!",
    chestEquip: "Opened chest! Equipped %s!",
    chestEmpty: "The chest is empty.",
    sealLocked: "The ancient gate is sealed by two crests… (Need: %s)",
    sealBreak: "The Forest Crest and Tide Crest shine together! The Ancient Seal shatters!",
    crestGot: "Obtained key item: %s!",
    questReward: "Received reward: %s!",
    springHealed: "Refreshed by the Fairy Spring! HP, MP & status restored and saved!",
    saveError: "Restored, but could not save. Check your browser's storage settings.",

    questMainTitle: "Main Quest",
    questSideTitle: "Side Quests & Collection",
    objMeetElder: "Speak with the Village Elder in Village of Ember.",
    objCrests: "Gather the Forest Crest (North) and Tide Crest (South).",
    objCaveRuins: "Cross Ember Cave to the east and unseal the Ancient Flame Ruins.",
    objDragon: "Defeat the Flame Dragon King in the Volcanic Sanctum!",
    objPeace: "Dragon King defeated! Visit the townsfolk to celebrate peace.",
    sideSmith: "Blacksmith's Trial (Slay 5 monsters)",
    sideFairy: "Purify Whispering Woods (Ancient Treant)",
    sidePort: "Harbor Menace (Sea Serpent)",
    sideVault: "Ruins Treasure Vault (Obsidian Knight)",
    chestsFound: "Chests Opened: %d / %d",
    monstersSlain: "Monsters Slain: %d",
    doneTag: "DONE",
    todoTag: "ACTIVE",

    enemy: {
      slime: "Slime", wolf: "Wolf", goblin: "Goblin", hornet: "Killer Bee",
      dryad: "Dryad", shadowcat: "Shadow Cat", skeleton: "Skeleton",
      imp: "Imp", ghost: "Ghost", magmaslime: "Magma Slime",
      golem: "Golem", wraith: "Wraith", firewyvern: "Fire Wyvern",
      demonknight: "Demon Knight", treant: "Ancient Treant", seaserpent: "Sea Serpent",
      magmagolem: "Magma Colossus", darkknight: "Obsidian Knight", dragonking: "Flame Dragon King"
    },

    townShopName: "Ember Village Shop",
    portShopName: "Port Solis Armory & Goods",
    buy: "Buy", leave: "Leave", price: "%d G",
    ownedCount: "Owned: %d", soldOut: "EQUIPPED", ownedTag: "OWNED",
    notEnough: "Not enough gold!", bought: "Bought %s!", owned: "Already owned!",
    upgraded: "Equipped %s!",
    saved: "Progress saved!", healed: "HP, MP & status restored!",
    cannotUse: "Can't use that now!",
    gameoverMsg: "Your journey ends here… Return to the title screen to try again.",
    victoryMsg: "You defeated the Flame Dragon King! Peace returns to the realm!",
    statsSummary: "Final Lv: %d    Slain: %d    Chests: %d/%d    Gold: %d G",

    hintAltar: "A: Save & Full Heal",
    hintSpring: "A: Fairy Spring (Heal & Save)",
    hintShop: "A: Browse Shop",
    hintTalk: "A: Talk",
    hintRead: "A: Read",
    hintChest: "A: Open Chest",
    hintGate: "A: Inspect Sealed Gate",
    hintBoss: "A: Challenge Guardian",

    npc: {
      elder: {
        name: "Village Elder",
        lines: [
          "Welcome, young traveler. The world trembles at the return of the Flame Dragon King.",
          "His throne lies beyond Ember Cave to the east, inside the Ancient Flame Ruins.",
          "To break the ruins' seal, retrieve two crests: from Whispering Woods to the north and Port Solis to the south.",
          "Follow the meadow crossroads, and rest at our Sacred Altar whenever you need healing."
        ],
        afterLines: [
          "You truly vanquished the Flame Dragon King!",
          "Warmth and peace have returned to our land. Thank you, Hero!"
        ]
      },
      shopkeeper: { name: "Village Shopkeeper", lines: ["Welcome! Stock up for your adventure!"] },
      portshop: { name: "Port Outfitter", lines: ["Welcome to Port Solis! Finest steel and potions on the coast!"] },
      child: {
        name: "Village Boy",
        lines: ["Psst! I heard there's a treasure chest hidden behind the northern trees!"],
        afterLines: ["Whoa! You really beat the Flame Dragon King! I wanna be a hero too!"]
      },
      smith: {
        name: "Blacksmith Gald",
        lines: [
          "I once forged blades tempered in the First Flame.",
          "Slay at least 5 monsters out in the wilds and prove your mettle—I'll reward you with my First Flame Band!"
        ],
        readyLines: [
          "Fine work! Five monsters slain already!",
          "Take this First Flame Band—it boosts attack and defense and wards off all poison!"
        ],
        doneLines: ["May that First Flame Band guard you well against the Dragon King!"]
      },
      sign: {
        name: "Crossroads Sign",
        lines: ["W: Village of Ember | N: Whispering Woods | S: Port Solis | E: Ember Cave"]
      },
      bard: {
        name: "Wandering Bard",
        lines: [
          "Hail, traveler! Lightning magic hits sea beasts and dragons especially hard!",
          "Keep Antidotes handy for poisonous foes, or rest at shrines and springs."
        ]
      },
      fairy: {
        name: "Fairy Lilia",
        lines: [
          "Please help us, traveler! Dark embers corrupted the Ancient Treant deep in these woods!",
          "Calm the Treant and reclaim the Forest Crest, and I will gift you a sacred forest relic."
        ],
        afterLines: [
          "Thank you, Hero! The clean breeze has returned to Whispering Woods!",
          "Please accept this Sage's Ring and Elixir for the battles ahead!"
        ],
        doneLines: ["Whispering Woods is always a safe haven for you. Rest by our spring anytime."]
      },
      captain: {
        name: "Captain Barnaby",
        lines: [
          "Blasted beast! A giant Sea Serpent took over the eastern pier, trapping all our ships!",
          "If you've got nerve, drive it off! Folk say it swallowed the ancient Tide Crest!"
        ],
        afterLines: [
          "By the stars, you actually beat the Sea Serpent!",
          "Here's 200 Gold and an Elixir for your trouble! Gear up at our port shop before heading east!"
        ],
        doneLines: ["The harbor's clear thanks to you! Show that Dragon King what for!"]
      },
      scholar: {
        name: "Scholar Elena",
        lines: [
          "Ancient texts say Ember Cave leads into the sunken Ancient Flame Ruins.",
          "A legendary weapon sleeps in the northern vault, guarded by the fearsome Obsidian Knight."
        ],
        afterLines: ["You turned legend into history! I will chronicle your deeds for ages to come!"]
      },
      explorer: {
        name: "Wounded Explorer",
        lines: [
          "Ugh… a massive Magma Colossus blocks the eastern passage to the Ancient Ruins.",
          "Train in the northern woods and southern port town before taking it on!"
        ]
      },
      tablet1: {
        name: "Ancient Tablet (East)",
        lines: ["'When the Dragon King inhales deeply, Mega Flare follows. Defend to survive the blaze.'"]
      },
      tablet2: {
        name: "Ancient Tablet (North)",
        lines: ["'The Sunfire Blade rests in the northern vault. Only one who bests the Obsidian Knight may claim it.'"]
      },
      dragonTalk: {
        name: "Flame Dragon King",
        lines: [
          "Heh… bearing both crests, you actually reached my throne, little hero.",
          "The First Flame belongs to me now! I shall turn your hope into ash!",
          "Come forth! Witness the true wrath of the Flame Dragon King!"
        ]
      }
    }
  },

  zh: {
    langName: "中文",
    pageTitle: "火焰之光 — 初始之火的传说",
    title: "火焰之光",
    subtitle: "初始之火的传说",
    newGame: "新游戏",
    continueGame: "继续冒险",
    language: "语言",
    sound: "声音",
    soundOn: "开",
    soundOff: "关",
    controls: "移动: 方向键 / WASD   确定・对话: Enter / Space   取消: Esc   菜单: M",
    back: "返回",
    menu: "菜单",
    status: "状态",
    items: "道具",
    magicMenu: "咒文",
    questMenu: "冒险日志",
    use: "使用",
    cast: "咏唱",
    toTitle: "返回标题",
    rotateTitle: "请将画面转为横向",
    rotateBody: "本游戏专为横屏画面设计，请将设备旋转至横屏模式。",
    rotateDismiss: "仍要游玩",

    town: "余烬村",
    field: "绿色草原",
    forest: "妖精森林",
    port: "潮风港镇",
    cave: "火焰洞穴",
    ruins: "古代炎神殿",
    sanctum: "灼热王座",

    heroName: "勇者",
    lv: "Lv", hp: "HP", mp: "MP", gold: "G", goldLabel: "金币",
    atk: "攻击", def: "防御", exp: "经验值", nextLv: "距下一级",
    equip: "装备", weaponSlot: "武器", armorSlot: "防具", accSlot: "饰品",
    none: "无",     spells: "已学咒文", poisoned: "中毒",
    attack: "攻击", magic: "咒文", item: "道具", defend: "防御", run: "逃跑",
    target: "选择目标",
    allEnemies: "全体敌人",
    noMp: "MP不足！",
    noItems: "没有可用的道具！",
    cantRun: "无法从强敌面前逃跑！",
    fled: "成功逃脱了！",
    runFail: "逃跑失败了！",
    defendMsg: "勇者摆出了防御姿态！",
    levelUp: "等级提升至 Lv.%d！",
    levelUpStat: "最大HP+%d  最大MP+%d  攻击+%d  防御+%d",
    learnedSpell: "学会了新咒文「%s」！",
    gotExp: "获得了 %d 点经验值！",
    gotGold: "获得了 %d 金币！",
    gotItem: "获得了%s！",
    youDie: "勇者倒下了……",
    victoryWin: "胜利！",
    battleWin: "胜利！打倒了魔物！",
    pressA: "按 A / 点击继续",
    gameOver: "游戏结束",

    bossIntro: "%s 伴随着轰鸣挡住了去路！",
    appeared: "%s 出现了！",
    appearedGroup: "一群 %s 出现了！",
    appearedMulti: "魔物群出现了！",
    crit: "会心一击！",
    castSpell: "勇者咏唱了「%s」！",
    healAmt: "恢复了 %d 点HP！",
    fullHealAmt: "HP与异常状态已完全恢复！",
    healMsg: "使用%s恢复了 %d 点HP！",
    mpMsg: "使用%s恢复了 %d 点MP！",
    curePoisonMsg: "体内的毒素完全清除了！",
    barrierMsg: "光之屏障包裹了勇者！（3回合防御提升）",
    fullHp: "HP已经是满的！",
    fullMp: "MP已经是满的！",
    usedItem: "使用了%s！",
    bombMsg: "%s 爆炸了，对全体敌人造成伤害！",
    enemyDown: "打倒了 %s！",
    hitMsg: "对 %s 造成了 %d 点伤害！",
    weakHitMsg: "命中弱点！对 %s 造成了 %d 点巨额伤害！",
    enemyHit: "%s 发动攻击！勇者受到 %d 点伤害！",
    enemyPoison: "%s 发动毒攻！勇者中毒了！",
    poisonTick: "毒素发作！勇者受到 %d 点伤害！",
    enemyHeal: "%s 沐浴奇异之光恢复了 %d 点HP！",
    enemyDrain: "%s 吸取了 %d 点MP！",
    enemySkill: "%s 施展「%s」！勇者受到 %d 点伤害！",
    bossCharge: "火焰龙王深深吸气，正在积蓄灼热烈焰！",
    bossNova: "火焰龙王释放了「百万烈焰」！勇者受到 %d 点伤害！",

    skillBreath: "灼热吐息",
    skillVine: "荆棘之鞭",
    skillTide: "漩涡巨浪",
    skillQuake: "熔岩重锤",
    skillDark: "黑曜断罪",
    skillFlame: "火球术",

    heal: "治疗", fire: "火焰", ice: "暴风雪",
    barrier: "守护屏障", thunder: "雷电", megaheal: "圣愈术",
    descHeal: "恢复HP（战斗与地图均可用）",
    descFire: "用火焰灼烧单体敌人",
    descIce: "用暴风雪攻击全体敌人",
    descBarrier: "3回合减伤并解除中毒",
    descThunder: "用雷电重创单体敌人",
    descMegaheal: "HP全恢复并解毒（地图可用）",

    herb: "药草", potion: "治疗药水", elixir: "圣灵药",
    magicdrop: "魔法水滴", antidote: "解毒草",
    firebomb: "火焰弹", thunderstone: "雷鸣石",
    descHerb: "恢复 30 点HP",
    descPotion: "恢复 80 点HP",
    descElixir: "HP/MP全恢复并解除中毒",
    descMagicdrop: "恢复 20 点MP",
    descAntidote: "解除中毒并恢复 15 点HP",
    descFirebomb: "战斗用：对全体敌人造成火焰伤害",
    descThunderstone: "战斗用：对全体敌人造成雷电重伤",

    emberblade: "火焰之刃", flamesword: "烈焰长剑", sunblade: "太阳圣剑",
    steelarmor: "钢铁铠甲", knightarmor: "骑士铠甲", dragonmail: "龙鳞宝甲",
    vitalcharm: "生命护符", sagering: "贤者之戒", flamecrest: "初始火之腕轮",
    descEmberblade: "武器：攻击 +4",
    descFlamesword: "武器：攻击 +9",
    descSunblade: "传说武器：攻击 +15",
    descSteelarmor: "防具：防御 +4",
    descKnightarmor: "防具：防御 +8",
    descDragonmail: "传说防具：防御 +14",
    descVitalcharm: "饰品：最大HP+25，防御+2",
    descSagering: "饰品：最大MP+15，咒文强化",
    descFlamecrest: "饰品：最大HP+15、最大MP+5、攻击+4、防御+4、免疫中毒",

    crestForest: "森林纹章",
    crestSea: "潮汐纹章",
    chestOpen: "打开了宝箱！获得了 %s！",
    chestGold: "打开了宝箱！获得了 %d 金币！",
    chestEquip: "打开了宝箱！获得了并装备了 %s！",
    chestEmpty: "宝箱里已经空了。",
    sealLocked: "古代之门被两枚纹章封印着……（需要：%s）",
    sealBreak: "「森林纹章」与「潮汐纹章」共鸣闪耀！古代神殿的封印解开了！",
    crestGot: "获得了重要物品「%s」！",
    questReward: "获得了报酬「%s」！",
    springHealed: "妖精之泉治愈了你！HP、MP与状态已恢复并保存！",
    saveError: "已恢复状态，但无法保存。请检查浏览器的存储设置。",

    questMainTitle: "主线任务",
    questSideTitle: "支线事件与收集",
    objMeetElder: "先去和余烬村的长者交谈吧。",
    objCrests: "前往北方的「妖精森林」与南方的「潮风港镇」收集两枚纹章。",
    objCaveRuins: "穿过东方的「火焰洞穴」，解开「古代炎神殿」的封印。",
    objDragon: "前往「灼热王座」深处击败火焰龙王！",
    objPeace: "成功击败火焰龙王！去各地看看恢复和平的人们吧。",
    sideSmith: "铁匠的试炼（讨伐5只魔物）",
    sideFairy: "净化妖精森林（古树守护者）",
    sidePort: "港镇海蛇讨伐（漩涡海蛇）",
    sideVault: "神殿宝库挑战（黑曜骑士）",
    chestsFound: "已开启宝箱: %d / %d",
    monstersSlain: "讨伐魔物数: %d",
    doneTag: "已完成",
    todoTag: "进行中",

    enemy: {
      slime: "史莱姆", wolf: "草原狼", goblin: "哥布林", hornet: "毒蜂",
      dryad: "树妖", shadowcat: "暗影豹", skeleton: "骷髅兵",
      imp: "小恶魔", ghost: "幽灵", magmaslime: "熔岩史莱姆",
      golem: "石魔像", wraith: "怨灵", firewyvern: "火焰飞龙",
      demonknight: "魔界骑士", treant: "古树守护者", seaserpent: "漩涡海蛇",
      magmagolem: "熔岩巨像", darkknight: "黑曜骑士", dragonking: "火焰龙王"
    },

    townShopName: "余烬道具店",
    portShopName: "潮风港武具与道具店",
    buy: "购买", leave: "离开", price: "%d G",
    ownedCount: "持有: %d", soldOut: "已装备", ownedTag: "已拥有",
    notEnough: "金币不足！", bought: "购买了%s！", owned: "已经拥有了！",
    upgraded: "装备了%s！",
    saved: "已保存进度！", healed: "HP、MP与状态已完全恢复！",
    cannotUse: "现在无法使用！",
    gameoverMsg: "旅程到此为止……可返回标题画面重新出发。",
    victoryMsg: "你击败了火焰龙王，初始之火的和平重归大地！",
    statsSummary: "最终等级: Lv.%d    讨伐: %d    宝箱: %d/%d    金币: %d G",

    hintAltar: "A: 圣火祭坛 保存并全恢复",
    hintSpring: "A: 妖精之泉 恢复并保存",
    hintShop: "A: 进入商店",
    hintTalk: "A: 对话",
    hintRead: "A: 阅读",
    hintChest: "A: 打开宝箱",
    hintGate: "A: 调查封印之门",
    hintBoss: "A: 挑战强敌",

    npc: {
      elder: {
        name: "村中长者",
        lines: [
          "欢迎你，年轻的旅人。大地正因古老灾厄「火焰龙王」的苏醒而颤抖。",
          "龙王的王座位于村东「火焰洞穴」深处的「古代炎神殿」之内。",
          "但神殿之门被封印着，你必须先去北方的「妖精森林」与南方的「潮风港镇」找回两枚纹章。",
          "从草原十字路口可通往各地。若受了伤，随时可以在村中央的圣火祭坛恢复。"
        ],
        afterLines: [
          "哦，你真的击败了火焰龙王！",
          "温暖的火光重新回到了大地。万分感谢你，勇者！"
        ]
      },
      shopkeeper: { name: "余烬店主", lines: ["欢迎光临！在这里准备好旅途所需吧！"] },
      portshop: { name: "港镇武具店主", lines: ["欢迎来到潮风港镇！这里有全海岸最精良的装备与秘药！"] },
      child: {
        name: "村里的男孩",
        lines: ["听说村子北边的树林后面藏着一个宝箱哦！你找到了吗？"],
        afterLines: ["好厉害！你真的打倒了火焰龙王！我以后也要成为勇者！"]
      },
      smith: {
        name: "老铁匠加尔德",
        lines: [
          "老夫昔日曾以初始之火锻造神兵。",
          "去野外讨伐至少5只魔物证明你的实力吧，老夫就把珍藏的「初始火之腕轮」赠予你！"
        ],
        readyLines: [
          "好样的！已经讨伐了5只以上的魔物！",
          "收下这枚「初始火之腕轮」吧，它能提升攻防并免疫一切毒素！"
        ],
        doneLines: ["愿这枚「初始火之腕轮」助你战胜火焰龙王！"]
      },
      sign: {
        name: "十字路口路牌",
        lines: ["← 西：余烬村 ／ ↑ 北：妖精森林 ／ ↓ 南：潮风港镇 ／ → 东：火焰洞穴"]
      },
      bard: {
        name: "流浪诗人",
        lines: [
          "你好，旅人！听说雷电咒文「雷电」对海怪和火焰龙王效果拔群哦！",
          "若不小心中毒，记得使用「解毒草」或在祭坛、泉水边休息。"
        ]
      },
      fairy: {
        name: "森林精灵莉莉娅",
        lines: [
          "救救我们，旅人！森林深处的「古树守护者」被邪火瘴气侵蚀而失控了……！",
          "只要平息守护者并夺回「森林纹章」，我就把森林的秘宝托付给你。"
        ],
        afterLines: [
          "谢谢你，勇者！清新的微风重新回到了妖精森林！",
          "这枚「贤者之戒」和「圣灵药」作为谢礼送给你，请拯救这个世界吧！"
        ],
        doneLines: ["妖精森林永远欢迎你，随时可以在精灵之泉休息。"]
      },
      captain: {
        name: "船长巴纳比",
        lines: [
          "真倒霉……东边栈桥尽头盘踞着一条「漩涡海蛇」，船全都出不了港！",
          "你若身手不凡，就帮我赶走它吧！听说古老的「潮汐纹章」也被它吞进了肚子里！"
        ],
        afterLines: [
          "干得漂亮！你竟然真的打倒了漩涡海蛇！",
          "这200金币和圣灵药是谢礼！东行前别忘了在港镇商店换上好装备！"
        ],
        doneLines: ["多亏了你，港口恢复了平静！火焰龙王就交给你了，勇者！"]
      },
      scholar: {
        name: "古代学者艾琳娜",
        lines: [
          "古籍记载，穿过火焰洞穴就能抵达沉睡的「古代炎神殿」。",
          "神殿北侧的宝库藏着传说武器，但由强大的「黑曜骑士」守卫着。"
        ],
        afterLines: ["你把传说变成了现实！我会将你的英勇事迹载入史册！"]
      },
      explorer: {
        name: "受伤的探险家",
        lines: [
          "唔……洞穴东边挡着一尊巨大的「熔岩巨像」。",
          "想去更深处的「古代炎神殿」，最好先去北方森林和南方港镇历练一番！"
        ]
      },
      tablet1: {
        name: "古代石碑・东",
        lines: ["「当火焰龙王深深吸气之际，必将降下焚尽万物的百万烈焰。唯防御可渡此劫。」"]
      },
      tablet2: {
        name: "古代石碑・北",
        lines: ["「太阳圣剑封于北方宝库。唯有胜过黑曜骑士者方可得之。」"]
      },
      dragonTalk: {
        name: "火焰龙王",
        lines: [
          "哼哼……集齐两枚纹章来到吾之王座，倒也算有几分胆识，渺小的勇者。",
          "初始之火已归吾所有！就让你的希望化作灰烬吧！",
          "放马过来！亲身领教火焰龙王真正的怒火吧！！"
        ]
      }
    }
  }
};

let lang = "ja";
const cur = () => I18N[lang] || I18N.en;
function t(key) {
  const d = cur();
  if (d[key] !== undefined) return d[key];
  if (key.includes(".")) {
    const [a, b] = key.split(".");
    if (d[a] && d[a][b] !== undefined) return d[a][b];
    if (I18N.en[a] && I18N.en[a][b] !== undefined) return I18N.en[a][b];
  }
  if (I18N.en[key] !== undefined) return I18N.en[key];
  return key;
}
function fmt(str, ...args) {
  return String(str).replace(/%[sd]/g, () => (args.length ? args.shift() : ""));
}

/* ---------------- 7 Interconnected Maps ---------------- */
function grid(w, h, fill) { const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill(fill)); return g; }
function border(g, ch) {
  const h = g.length, w = g[0].length;
  for (let x = 0; x < w; x++) { g[0][x] = ch; g[h - 1][x] = ch; }
  for (let y = 0; y < h; y++) { g[y][0] = ch; g[y][w - 1] = ch; }
}
function rect(g, x, y, w, h, ch) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy] && g[yy][xx] !== undefined) g[yy][xx] = ch;
}

// 1. Village of Ember (24x16)
function buildTown() {
  const g = grid(24, 16, ".");
  border(g, "#");
  rect(g, 3, 2, 3, 2, "H"); rect(g, 8, 2, 3, 2, "H"); rect(g, 15, 2, 3, 2, "H");
  rect(g, 3, 9, 3, 2, "H"); rect(g, 17, 7, 3, 2, "H");
  rect(g, 18, 12, 4, 3, "~");
  for (let x = 3; x <= 22; x++) g[6][x] = "=";
  for (let y = 4; y <= 6; y++) g[y][5] = "=";
  for (let y = 7; y <= 10; y++) g[y][7] = "=";
  g[6][11] = "A"; g[10][7] = "S";
  [[2,5],[2,12],[6,13],[12,13],[20,4],[21,10],[13,4]].forEach(([x,y]) => { g[y][x] = "#"; });
  g[6][23] = "E";
  return g;
}

// 2. Green Meadow Crossroads (32x20)
function buildField() {
  const g = grid(32, 20, ".");
  border(g, "#");
  rect(g, 5, 3, 4, 3, "~");
  rect(g, 22, 13, 4, 3, "~");
  [[3,15],[4,16],[9,17],[12,3],[20,15],[26,7],[28,14],[10,12],[24,17],[21,9],[13,13]].forEach(([x,y]) => { g[y][x] = "#"; });
  // West <-> Center <-> East
  for (let x = 0; x <= 16; x++) g[9][x] = "=";
  for (let y = 0; y <= 19; y++) g[y][16] = "=";
  for (let x = 16; x <= 30; x++) g[4][x] = "=";
  g[9][0] = "W";
  g[0][16] = "N";
  g[19][16] = "V";
  g[4][30] = "C";
  return g;
}

// 3. Whispering Woods (28x20)
function buildForest() {
  const g = grid(28, 20, "f");
  border(g, "T");
  // Winding mystical woodland clearing & glades
  rect(g, 2, 7, 5, 4, "~");
  rect(g, 20, 12, 4, 3, "~");
  [[6,3],[7,4],[8,14],[9,15],[18,4],[19,5],[20,6],[17,15],[18,16],[4,13],[5,14],[11,8],[16,8],[22,8],[23,9],[7,10],[19,9],[11,2],[12,2],[14,2],[15,2],[11,3],[12,3],[14,3],[15,3],[12,4],[14,4]].forEach(([x,y]) => { g[y][x] = "T"; });
  // Mossy path south entrance -> center spring -> north boss glade
  for (let y = 4; y <= 19; y++) g[y][13] = "=";
  for (let x = 8; x <= 22; x++) g[11][x] = "=";
  g[11][13] = "Q"; // Fairy Healing Spring!
  g[19][13] = "V"; // Exit South -> Meadow
  return g;
}

// 4. Port Solis (26x18)
function buildPort() {
  const g = grid(26, 18, ".");
  border(g, "#");
  // Sandy southern coastline & sparkling eastern/southern ocean
  rect(g, 1, 11, 24, 3, "d");
  rect(g, 1, 13, 24, 4, "~");
  rect(g, 19, 5, 6, 9, "~");
  // Coastal blue-roofed cottages
  rect(g, 3, 3, 3, 2, "P"); rect(g, 8, 3, 3, 2, "P"); rect(g, 15, 3, 3, 2, "P");
  // Stone streets & wooden piers stretching out over the ocean!
  for (let y = 0; y <= 10; y++) g[y][13] = "=";
  for (let x = 3; x <= 18; x++) g[7][x] = "=";
  for (let x = 18; x <= 23; x++) g[7][x] = "B"; // Eastern Wooden Pier (leads to Sea Serpent!)
  for (let y = 11; y <= 15; y++) g[y][8] = "B";  // Southern Wooden Pier
  g[7][11] = "A"; // Harbor Shrine Altar
  g[7][6] = "S";  // Port Armory & Goods Shop
  g[0][13] = "N"; // Exit North -> Meadow
  return g;
}

// 5. Ember Cave (28x18)
function buildCave() {
  const g = grid(28, 18, ".");
  border(g, "#");
  [[5,5],[9,12],[14,4],[18,13],[22,6],[12,9],[8,7],[16,7],[20,11],[11,14],[15,11],[6,13],[23,8],[24,8],[25,8],[26,8],[23,10],[24,10],[25,10],[26,10]].forEach(([x,y]) => { g[y][x] = "#"; });
  g[9][1] = "X";  // Daylight stairs -> Meadow
  g[9][26] = "R"; // Deep passage -> Ancient Ruins
  return g;
}

// 6. Ancient Flame Ruins (28x18)
function buildRuins() {
  const g = grid(28, 18, "r");
  border(g, "O");
  // Grand colonnade pillars & northern treasure vault chamber
  [[6,5],[10,5],[14,5],[18,5],[22,5],[6,13],[10,13],[14,13],[18,13],[22,13]].forEach(([x,y]) => { g[y][x] = "O"; });
  // Vault dividing walls with central opening at x=14
  for (let x = 8; x <= 20; x++) if (x !== 14) g[4][x] = "O";
  for (let y = 1; y <= 3; y++) { g[y][8] = "O"; g[y][20] = "O"; }
  for (let x = 2; x <= 25; x++) g[9][x] = "u"; // Glowing golden rune corridor
  for (let y = 2; y <= 9; y++) g[y][14] = "u";
  // Sanctum gate pillars
  g[8][25] = "O"; g[8][26] = "O"; g[10][25] = "O"; g[10][26] = "O";
  g[9][1] = "X";  // Back to Ember Cave
  g[12][23] = "A"; // Sanctuary Altar before final boss!
  g[9][26] = "D"; // Sealed Ancient Dragon Gate -> Volcanic Sanctum!
  return g;
}

// 7. Volcanic Sanctum (20x14)
function buildSanctum() {
  const g = grid(20, 14, "L"); // Molten lava sea
  border(g, "O");
  // Obsidian bridge & grand throne platform
  rect(g, 1, 6, 10, 3, "r");
  rect(g, 10, 4, 8, 7, "r");
  for (let x = 2; x <= 14; x++) g[7][x] = "u";
  // Blazing braziers lining the throne
  g[5][11] = "F"; g[9][11] = "F"; g[5][16] = "F"; g[9][16] = "F";
  g[7][1] = "X"; // Return to Ancient Ruins
  return g;
}

const MAPS = {
  town: buildTown(),
  field: buildField(),
  forest: buildForest(),
  port: buildPort(),
  cave: buildCave(),
  ruins: buildRuins(),
  sanctum: buildSanctum()
};

const TRANSITIONS = [
  { m:"town",    x:23, y:6,  to:"field",   tx:1,  ty:9,  facing:"right" },
  { m:"field",   x:0,  y:9,  to:"town",    tx:22, ty:6,  facing:"left"  },
  { m:"field",   x:16, y:0,  to:"forest",  tx:13, ty:18, facing:"up"    },
  { m:"forest",  x:13, y:19, to:"field",   tx:16, ty:1,  facing:"down"  },
  { m:"field",   x:16, y:19, to:"port",    tx:13, ty:1,  facing:"down"  },
  { m:"port",    x:13, y:0,  to:"field",   tx:16, ty:18, facing:"up"    },
  { m:"field",   x:30, y:4,  to:"cave",    tx:2,  ty:9,  facing:"right" },
  { m:"cave",    x:1,  y:9,  to:"field",   tx:29, ty:4,  facing:"left"  },
  { m:"cave",    x:26, y:9,  to:"ruins",   tx:2,  ty:9,  facing:"right" },
  { m:"ruins",   x:1,  y:9,  to:"cave",    tx:25, ty:9,  facing:"left"  },
  { m:"ruins",   x:26, y:9,  to:"sanctum", tx:2,  ty:7,  facing:"right", reqFlag:"ruinsUnsealed" },
  { m:"sanctum", x:1,  y:7,  to:"ruins",   tx:25, ty:9,  facing:"left"  }
];

const NPCS = {
  town: [
    { id:"elder", x:11, y:5 },
    { id:"shopkeeper", x:7, y:9, shop:"town" },
    { id:"child", x:16, y:8 },
    { id:"smith", x:15, y:5 }
  ],
  field: [
    { id:"sign", x:15, y:8 },
    { id:"bard", x:18, y:5 }
  ],
  forest: [
    { id:"fairy", x:11, y:10 },
    { id:"treant", x:13, y:4, bossId:"treant" }
  ],
  port: [
    { id:"portshop", x:6, y:6, shop:"port" },
    { id:"captain", x:17, y:6 },
    { id:"scholar", x:10, y:5 },
    { id:"seaserpent", x:23, y:7, bossId:"seaserpent" }
  ],
  cave: [
    { id:"explorer", x:5, y:9 },
    { id:"magmagolem", x:24, y:9, bossId:"magmagolem" }
  ],
  ruins: [
    { id:"tablet1", x:22, y:8 },
    { id:"tablet2", x:12, y:6 },
    { id:"darkknight", x:14, y:3, bossId:"darkknight" }
  ],
  sanctum: [
    { id:"boss", x:15, y:7, bossId:"dragonking" }
  ]
};

/* ---------------- 14 Discoverable Treasure Chests ---------------- */
const CHESTS = [
  // Town
  { id:"c_town1",   map:"town",   x:2,  y:2,  kind:"gold",  amount:50 },
  // Meadow
  { id:"c_field1",  map:"field",  x:3,  y:2,  kind:"item",  itemId:"herb", count:2 },
  { id:"c_field2",  map:"field",  x:28, y:17, kind:"item",  itemId:"antidote", count:2 },
  // Whispering Woods
  { id:"c_forest1", map:"forest", x:3,  y:3,  kind:"item",  itemId:"potion", count:1 },
  { id:"c_forest2", map:"forest", x:24, y:4,  kind:"item",  itemId:"firebomb", count:1 },
  { id:"c_forest3", map:"forest", x:13, y:2,  kind:"gold",  amount:140 },
  // Port Solis
  { id:"c_port1",   map:"port",   x:2,  y:11, kind:"item",  itemId:"magicdrop", count:2 },
  { id:"c_port2",   map:"port",   x:8,  y:15, kind:"gold",  amount:120 },
  // Ember Cave
  { id:"c_cave1",   map:"cave",   x:4,  y:15, kind:"item",  itemId:"potion", count:2 },
  { id:"c_cave2",   map:"cave",   x:19, y:3,  kind:"item",  itemId:"thunderstone", count:1 },
  { id:"c_cave3",   map:"cave",   x:25, y:15, kind:"gold",  amount:180 },
  // Ancient Flame Ruins
  { id:"c_ruins1",  map:"ruins",  x:3,  y:3,  kind:"item",  itemId:"elixir", count:1 },
  { id:"c_ruins2",  map:"ruins",  x:14, y:1,  kind:"equip", slot:"weapon", equipId:"sunblade" },
  { id:"c_ruins3",  map:"ruins",  x:24, y:15, kind:"equip", slot:"armor",  equipId:"dragonmail" }
];

/* ---------------- 19 Enemies & Bosses ---------------- */
const ENEMIES = {
  // Meadow
  slime:       { hp:14,  atk:5,  def:2,  exp:7,   gold:6,   drop:"herb" },
  wolf:        { hp:20,  atk:8,  def:3,  exp:10,  gold:8,   crit:0.15 },
  goblin:      { hp:24,  atk:8,  def:4,  exp:12,  gold:11,  drop:"herb" },
  hornet:      { hp:18,  atk:9,  def:3,  exp:11,  gold:9,   poison:0.35, drop:"antidote" },
  // Whispering Woods
  dryad:       { hp:34,  atk:11, def:5,  exp:18,  gold:15,  poison:0.30, heal:0.25, weak:"fire", drop:"antidote" },
  shadowcat:   { hp:32,  atk:14, def:5,  exp:21,  gold:18,  crit:0.22 },
  // Ember Cave
  skeleton:    { hp:30,  atk:12, def:6,  exp:18,  gold:15 },
  imp:         { hp:28,  atk:13, def:5,  exp:19,  gold:16,  skill:"skillFlame", skillRate:0.30, skillMult:1.25, drop:"magicdrop" },
  ghost:       { hp:32,  atk:13, def:6,  exp:20,  gold:17,  drain:0.28, weak:"fire", drop:"magicdrop" },
  magmaslime:  { hp:42,  atk:14, def:10, exp:25,  gold:22,  weak:"ice", drop:"firebomb" },
  golem:       { hp:52,  atk:16, def:11, exp:30,  gold:26,  weak:"thunder" },
  // Ancient Flame Ruins
  wraith:      { hp:56,  atk:19, def:9,  exp:38,  gold:32,  poison:0.35, drain:0.25, weak:"fire", drop:"magicdrop" },
  firewyvern:  { hp:74,  atk:22, def:11, exp:48,  gold:42,  skill:"skillBreath", skillRate:0.35, skillMult:1.30, weak:"ice", drop:"firebomb" },
  demonknight: { hp:82,  atk:24, def:14, exp:56,  gold:50,  skill:"skillDark", skillRate:0.30, skillMult:1.25, weak:"thunder", drop:"potion" },
  // 4 Mid-Bosses + Final Boss
  treant:      { hp:115, atk:16, def:7,  exp:85,  gold:110, boss:true, skill:"skillVine", skillRate:0.35, skillMult:1.25, heal:0.20, weak:"fire" },
  seaserpent:  { hp:145, atk:19, def:8,  exp:110, gold:140, boss:true, skill:"skillTide", skillRate:0.38, skillMult:1.28, poison:0.25, weak:"thunder" },
  magmagolem:  { hp:185, atk:22, def:12, exp:145, gold:180, boss:true, skill:"skillQuake", skillRate:0.35, skillMult:1.30, weak:"ice" },
  darkknight:  { hp:230, atk:26, def:14, exp:200, gold:260, boss:true, skill:"skillDark", skillRate:0.40, skillMult:1.32, weak:"thunder" },
  dragonking:  { hp:320, atk:29, def:15, exp:400, gold:500, boss:true, finalBoss:true, skill:"skillBreath", skillRate:0.35, skillMult:1.28, weak:"thunder" }
};

/* ---------------- 6 Spells ---------------- */
const MAGIC = {
  heal:     { cost: 4,  type:"heal",    minLv:1, descKey:"descHeal",     field:true  },
  fire:     { cost: 6,  type:"damage",  power:22, elem:"fire",    minLv:2, descKey:"descFire" },
  ice:      { cost: 8,  type:"aoe",     power:20, elem:"ice",     minLv:4, descKey:"descIce" },
  barrier:  { cost: 7,  type:"buff",    minLv:5, descKey:"descBarrier" },
  thunder:  { cost: 12, type:"damage",  power:42, elem:"thunder", minLv:6, descKey:"descThunder" },
  megaheal: { cost: 10, type:"megaheal",minLv:8, descKey:"descMegaheal", field:true  }
};

/* ---------------- 7 Consumable Items ---------------- */
const ITEMS = {
  herb:         { heal:30,  descKey:"descHerb",         field:true  },
  potion:       { heal:80,  descKey:"descPotion",       field:true  },
  elixir:       { full:true,descKey:"descElixir",       field:true  },
  magicdrop:    { mp:20,    descKey:"descMagicdrop",    field:true  },
  antidote:     { heal:15,  curePoison:true, descKey:"descAntidote", field:true },
  firebomb:     { aoe:38,   elem:"fire",    descKey:"descFirebomb",     battleOnly:true },
  thunderstone: { aoe:68,   elem:"thunder", descKey:"descThunderstone", battleOnly:true }
};

/* ---------------- Tiered Equipment ---------------- */
const EQUIP = {
  weapon: {
    none:       { atk:0,  tier:0 },
    emberblade: { atk:4,  tier:1, descKey:"descEmberblade" },
    flamesword: { atk:9,  tier:2, descKey:"descFlamesword" },
    sunblade:   { atk:15, tier:3, descKey:"descSunblade"   }
  },
  armor: {
    none:        { def:0,  tier:0 },
    steelarmor:  { def:4,  tier:1, descKey:"descSteelarmor"  },
    knightarmor: { def:8,  tier:2, descKey:"descKnightarmor" },
    dragonmail:  { def:14, tier:3, descKey:"descDragonmail"  }
  },
  acc: {
    none:       { hp:0,  mp:0,  atk:0, def:0, mag:0, immunePoison:false, tier:0 },
    vitalcharm: { hp:25, mp:0,  atk:0, def:2, mag:0, immunePoison:false, tier:1, descKey:"descVitalcharm" },
    sagering:   { hp:0,  mp:15, atk:0, def:1, mag:6, immunePoison:false, tier:2, descKey:"descSagering"   },
    flamecrest: { hp:15, mp:5,  atk:4, def:4, mag:3, immunePoison:true,  tier:3, descKey:"descFlamecrest" }
  }
};

/* ---------------- Dual Shops (Town + Port Solis) ---------------- */
const SHOPS = {
  town: {
    titleKey: "townShopName",
    items: [
      { kind:"item",  id:"herb",       price:15  },
      { kind:"item",  id:"antidote",   price:20  },
      { kind:"item",  id:"magicdrop",  price:30  },
      { kind:"item",  id:"potion",     price:45  },
      { kind:"equip", slot:"weapon", id:"emberblade", price:100 },
      { kind:"equip", slot:"armor",  id:"steelarmor", price:100 }
    ]
  },
  port: {
    titleKey: "portShopName",
    items: [
      { kind:"item",  id:"potion",       price:45  },
      { kind:"item",  id:"elixir",       price:140 },
      { kind:"item",  id:"firebomb",     price:65  },
      { kind:"item",  id:"thunderstone", price:110 },
      { kind:"equip", slot:"weapon", id:"flamesword",  price:260 },
      { kind:"equip", slot:"armor",  id:"knightarmor", price:240 },
      { kind:"equip", slot:"acc",    id:"vitalcharm",  price:200 }
    ]
  }
};

function availableMagic() { return Object.keys(MAGIC).filter(k => hero.lv >= MAGIC[k].minLv); }
function needExp(lv) { return Math.floor(lv * lv * 10 + lv * 5); }
