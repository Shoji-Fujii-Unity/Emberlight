# Emberlight — Legend of the First Flame / エンバーライト / 火焰之光

A Dragon Quest–style turn-based RPG that runs in any modern browser.
It is designed for a **landscape (横長) screen** and works on both **PC and smartphone**.

---

## 日本語

**タイトル:** エンバーライト 〜はじまりの炎の伝説〜

**対応言語:** 日本語・英語・中国語
ゲームの言語はタイトル画面またはメニューの「ことば」項目で切り替えられます。初回起動時はブラウザの言語設定（`navigator.language`）に基づいて自動で日本語・英語・中国語のいずれかが選ばれます。設定はローカルに保存されます。

**世界とストーリー（全 7 マップ）:**
- **ともしびの村**（始まりの村・長老・老鍛冶師の討伐依頼・道具屋・はじまりの祭壇）
- **みどりの草原**（東西南北へ広がる十字路・旅の吟遊詩人）
- **妖精の森**（北の秘境・森の精霊リリア・癒しの泉・中ボス「古樹の守護者」→『森の紋章』）
- **潮風の港町**（南の港町・武具道具屋・船長バルナバ・古代学者エレナ・中ボス「大渦の海蛇」→『海の紋章』）
- **炎の洞窟**（東の火山洞窟・探検家・中ボス「溶岩の巨像」）
- **古代の炎神殿**（2つの紋章で封印を解く神殿・石碑・宝物庫の守護者「黒曜の騎士」・伝説武具）
- **灼熱の玉座**（溶岩に囲まれた最終決戦の場・ラスボス「炎竜王」）

**主な要素:**
- **19 種の敵＆ボス:** 地域ごとの魔物、属性弱点、毒攻撃・MP 吸収・回復・炎竜王の「メガフレア」溜め行動など多彩な戦術。
- **6 種の呪文:** いやす / フレイム / ブリザード（全体）/ プロテクト（防御バフ＋毒解除）/ サンダー / ベホマ（HP 全回復＋毒解除）。
- **7 種のアイテム＆3 部位の段階装備:** やくそう・ポーション・エリクサー・まほうのしずく・どくけしそう・かえん玉・雷鳴の石、および武器・防具・装飾品（各 3 段階・見た目も変化）。
- **14 個の宝箱・サブイベント・ぼうけんの記録:** 各地に隠された宝箱、鍛冶屋・妖精・船長・宝物庫のイベントをメニューの「ぼうけんの記録」で確認可能。

**操作:**
- **キーボード:** 矢印キー / WASD で移動、`Enter` / `Space` / `Z` = A（決定・話す・宝箱）、`Esc` / `Backspace` / `X` = B（キャンセル）、`M` = メニュー。
- **マウス:** タイトル画面・メニュー・ショップ・バトルコマンドはクリック操作にも対応。
- **ゲームパッド:** 十字キー / 左スティックで移動、A(0) = 決定、B(1) = キャンセル、Start(9) / X(2) = メニュー。
- **スマートフォン:** 画面左下に仮想十字キー、右下に A / B / MENU ボタン（タッチ対応端末で表示）。

ステータス表示は、プレイヤーに重なりそうなとき画面上部の中央へ移動します。

**サウンド:** 全 **9 曲の 8 小節 BGM**（タイトル / 村 / 草原 / 妖精の森 / 港町 / 洞窟 / 古代神殿 / 通常バトル / ボス戦）と **26 種の効果音**をすべて実行時に合成。Howler.js（CDN）または WebAudio フォールバックで動作します。

**セーブデータ:** `localStorage`（キー `emberlight.save.v1`）にローカル保存されます。

**実行方法:** `index.html` をブラウザで開くか、フォルダを HTTP サーバーで配信して遊んでください（例: `python -m http.server`）。

---

## English

**Title:** Emberlight — Legend of the First Flame

**Supported languages:** Japanese / English / Chinese (中文).
Switch language from the title screen or pause menu's "Language" entry. On first launch the language is auto-detected from the browser setting (`navigator.language`); the choice is stored locally.

**World & Story (7 Interconnected Maps):**
- **Village of Ember:** Starting village with the Elder, Blacksmith Gald's trial quest, Village Shop, and Sacred Altar.
- **Green Meadow:** Central 4-way crossroads leading north, south, east, and west.
- **Whispering Woods (North):** Mystical forest with Fairy Lilia, Fairy Healing Spring, and Mid-Boss **Ancient Treant** guarding the **Forest Crest**.
- **Port Solis (South):** Coastal harbor town with an Armory & Goods Shop, Scholar Elena, Captain Barnaby, and Mid-Boss **Sea Serpent** guarding the **Tide Crest**.
- **Ember Cave (East):** Volcanic cavern guarded by Mid-Boss **Magma Colossus**.
- **Ancient Flame Ruins:** Sealed temple unlocked with both crests, featuring ancient lore tablets, the **Obsidian Knight** vault guardian, and legendary gear (**Sunfire Blade** & **Dragon Mail**).
- **Volcanic Sanctum:** Molten lava throne room where the **Flame Dragon King** awaits!

**Key Features:**
- **19 Enemies & Bosses:** Regional monsters, elemental weaknesses, poison, MP drain, enemy healing, and Dragon King's telegraphed **Mega Flare** charge!
- **6 Spells:** Heal, Flame, Blizzard (AoE), Barrier (3-turn DEF buff + cure poison), Thunder, and Full Heal.
- **7 Consumables & Tiered Equipment:** Herb, Potion, Elixir, Magic Drop, Antidote, Flame Bomb (AoE), Thunder Stone (AoE), plus 3 tiers each of Weapons, Armors, and Accessories.
- **14 Treasure Chests, Side Quests & Quest Log:** Track main objectives, crests, side quests, and chests opened from the Pause Menu's Quest Log.

**Controls:**
- **Keyboard:** Arrows / WASD to move, `Enter` / `Space` / `Z` = A (confirm / talk / chest), `Esc` / `Backspace` / `X` = B (cancel), `M` = menu.
- **Mouse / Touch / Gamepad:** Click to operate the UI; the virtual pad and Gamepad API are also supported.

The status display moves to the top center when it would otherwise cover the player.

**Sound:** **9 original 8-bar BGM tracks** (Title, Village, Meadow, Woods, Port, Cave, Ruins, Battle, Boss) and **26 synthesized SFX** via **Howler.js** (CDN) with automatic WebAudio fallback.

**Save data:** Stored locally in `localStorage` (key `emberlight.save.v1`).

**Run:** Open `index.html` in a browser, or serve the folder over HTTP (e.g. `python -m http.server`).

---

## 中文

**标题:** 火焰之光 — 初始之火的传说 (Emberlight)

**支持语言:** 日语 / 英语 / 中文。
在标题画面或菜单中选择「语言」即可切换。首次启动会根据浏览器语言（`navigator.language`）自动选择日/英/中，选择会保存在本地。

**世界与剧情（共 7 张互联地图）:**
- **余烬村:** 初始村庄、长者主线委托、老铁匠试炼、道具店、圣火祭坛。
- **绿色草原:** 连通四方的十字路口与流浪诗人。
- **妖精森林（北）:** 森林精灵莉莉娅、妖精之泉、中级首领「古树守护者」→ 森林纹章。
- **潮风港镇（南）:** 高级武具与道具店、古代学者、船长支线、中级首领「漩涡海蛇」→ 潮汐纹章。
- **火焰洞穴（东）:** 探险家与中级首领「熔岩巨像」。
- **古代炎神殿:** 需集齐两枚纹章解封的远古神殿、石碑、宝库守护者「黑曜骑士」与传说装备（太阳圣剑 / 龙鳞宝甲）。
- **灼热王座:** 熔岩环绕的最终决战之地——最终首领「火焰龙王」。

**主要内容:**
- **19 种魔物与首领:** 具备属性弱点、中毒、吸蓝、自愈以及火焰龙王蓄力「百万烈焰」等丰富机制。
- **6 种咒文:** 治疗 / 火焰 / 暴风雪（全体）/ 守护屏障 / 雷电 / 圣愈术。
- **7 种道具与 3 部位进阶装备:** 药草、治疗药水、圣灵药、魔法水滴、解毒草、火焰弹、雷鸣石，以及武器・防具・饰品各 3 阶装备。
- **14 个隐藏宝箱、支线任务与冒险日志:** 可在菜单的「冒险日志」中随时查看主线进度、纹章、支线状态与宝箱收集数。

当状态显示可能遮挡玩家时，它会移到画面顶部中央。

**声音:** 共 **9 首原创 8 小节背景音乐**（标题 / 村庄 / 草原 / 森林 / 港镇 / 洞穴 / 神殿 / 普通战斗 / 首领战）与 **26 种音效**均为运行时合成，支持 Howler.js（CDN）与 WebAudio 自动回退。

**运行:** 直接用浏览器打开 `index.html`，或通过 HTTP 服务器托管该文件夹（例如 `python -m http.server`）。

---

## Folder structure

```
Emberlight/
  index.html   — page, canvas, touch controls, rotate hint
  data.js      — 7 maps, NPCs, 14 chests, 19 enemies, items, gear, spells, i18n
  audio.js     — procedural synth, 9 BGM tracks, 26 SFX, Howler + WebAudio engine
  art.js       — 7 biome tilesets, particles, battle VFX, NPCs, 19 enemy illustrations
  game.js      — core engine, input, quests, save/load, battle & UI renderer
  README.md    — this file
  ANSWER.md    — summary of the deliverable
```
