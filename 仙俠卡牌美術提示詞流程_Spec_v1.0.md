# 仙俠卡牌美術提示詞流程 Spec

- 版本：v1.0
- 日期：2026-12-30
- 適用工具：Higgsfield（由使用者操作生成）
- 適用產出：仙俠題材遊戲角色卡、法術卡、形態卡與召喚物卡的插圖
- 標準工作方式：一次處理一張卡；使用者確認後再進入下一張

---

## 1. 目的與核心原則

建立一套可重複使用的卡牌插圖提示詞工作流程，讓不同角色、不同境界與不同卡牌效果的美術，仍然維持同一款遊戲的視覺一致性。

核心原則：

1. **角色一致性優先**：角色參考圖負責鎖定外觀；每張卡只改變姿勢、表情、場景、道具與特效，不擅自重新設計角色。
2. **遊戲卡面優先**：構圖必須先考慮實際卡面比例、裁切安全區與下方文案覆蓋區，而不是只追求單張插畫完整度。
3. **一張卡只突出一個視覺事件**：把卡牌效果轉譯成容易一眼讀懂的畫面，不要把整段機制逐字塞進圖像。
4. **系列風格一致、卡牌內容有別**：所有卡牌共用色調、材質與光影語言；再依卡牌效果改變場景、動作、道具與能量表現。
5. **提示詞交付後由使用者在 Higgsfield 生成**：除非 Higgsfield 帳號已連接且當前工作階段確實提供可用的生成操作，否則不得宣稱已直接替使用者生成。

## 2. 輸入資料規格

每個角色系列開始前，盡可能取得以下資料：

| 輸入 | 用途 | 必要性 |
|---|---|---|
| 角色三視圖／角色設定圖 | 鎖定臉、髮型、髮色、服裝、飾品與輪廓 | 必要 |
| Higgsfield 角色參考別名 | 在提示詞中指定角色參考，例如 `@char_v1` | 若使用平台角色引用功能則必要 |
| 實際遊戲卡面截圖 | 確認卡面比例、框體、插圖與文案區關係 | 強烈建議 |
| 卡牌名稱、境界、類型、稀有度 | 決定畫面情緒與視覺層級 | 必要 |
| 卡牌效果 | 將機制轉譯成畫面事件 | 必要 |
| 系列風格參考圖 | 鎖定整套卡牌的筆觸、色調與光影 | 強烈建議 |

### 2.1 角色引用規則

若使用者在 Higgsfield 中設定角色別名，例如 `@char_v1`，提示詞開頭必須直接引用：

```text
@char_v1

Use @char_v1 as the strict character identity
and visual design reference.

Preserve the exact facial features, face shape,
hairstyle, hair color, clothing design,
accessories and overall character identity.

The reference is a character turnaround sheet.
Use it only as a character design reference.
Do not reproduce the turnaround sheet layout,
multiple views or reference sheet presentation.
Do not redesign or replace the character's outfit.
```

規則：

- `@char_v1` 是角色外觀參考，不是構圖或姿勢參考。
- 不得生成三視圖、角色設定表、角色多視角拼圖。
- 不得擅自改變臉型、五官、髮型、髮色、服裝剪裁、配色及標誌性配件。
- 新動作必須符合角色原有服裝結構與身體比例。
- 若不同角色使用不同別名，依使用者提供的實際別名替換，不自行創造別名。

## 3. 卡面比例與裁切標準

### 3.1 標準比例

- 遊戲實際卡面：**5:7 直式**。
- Higgsfield 生圖比例：**3:4 直式**。
- 後製：由 3:4 居中裁切至 5:7。

3:4 裁切成 5:7 時，總共約裁掉原圖寬度的 4.76%，即左右各約 2.38%。因此只要主體不要貼近邊緣，通常不需要重新構圖。

### 3.2 構圖安全區

提示詞固定加入：

```text
Vertical 3:4 portrait composition, specifically designed
for center cropping into a narrower 5:7 collectible card format.

Keep the character's face, hands, weapons and all important
visual elements within the central safe area.
Avoid placing important details near the left and right edges.
```

實務要求：

- 臉部、手部、武器、法器、關鍵道具不可貼近左右邊界。
- 重要角色與道具應落在畫面中央約 90% 寬度範圍內，保留額外裁切餘裕。
- 避免讓頭頂、武器尖端或法器邊緣剛好貼齊畫面。
- 若卡牌主題需要多名角色，需先確認裁切後每名角色仍可辨識。

### 3.3 下方文案預留區

預設在畫面下方預留約 15–20% 的低細節暗部：

```text
The lower 15-20% gradually transitions into dark,
low-detail shadow areas for card description overlay.
```

要求：

- 不要在下方預留區放置臉部、手勢、武器關鍵部位或重要道具。
- 以自然陰影、衣袍暗部、煙霧或環境暗部過渡，不要生成一條突兀的純黑色橫帶。
- 若實際遊戲卡面文案區位置或高度不同，優先依最新卡面截圖調整，不盲目沿用 15–20%。

## 4. 系列統一美術方向

### 4.1 基礎畫風

推薦固定使用：

- Premium semi-realistic anime RPG character artwork
- Chinese xianxia fantasy collectible card illustration
- High-detail painterly rendering
- Cinematic dramatic lighting
- Refined facial rendering and detailed material textures
- Elegant oriental fantasy atmosphere

避免只寫泛用的 `anime style`，以免產生過度平面化、普通動畫截圖或廉價手遊素材的效果。

### 4.2 色彩系統

| 色彩 | 定位 | 使用原則 |
|---|---|---|
| 黑、炭灰、墨灰 | 系列基底 | 背景、陰影、服裝暗部與整體氛圍 |
| 赤紅 | 角色識別與危險／法術點綴 | 靈火、詛咒、攻擊能量、重要視覺節點；避免滿版紅色 |
| 古金 | 財富、法器、靈力與高階感 | 錢幣、珍寶、符紋、法器高光；避免整張泛黃 |
| 銀白 | 冷光、金屬與靈氣 | 刀劍、月光、銀兩、能量輪廓，依主題少量使用 |

固定總體描述：

```text
Predominantly monochromatic grayscale and ink-wash tones,
restrained crimson accents, subtle antique gold highlights,
deep charcoal shadows and cinematic dramatic lighting.
```

原則：黑白灰是底色；赤紅與古金是識別性點綴。不同卡牌可以調整兩種點綴色的比重，但不應破壞整套系列的統一感。

### 4.3 光影與材質

- 使用電影感明暗對比，讓角色臉部與主要道具清楚可讀。
- 服裝保留布料層次、刺繡、金屬飾件與材質差異。
- 特效應有方向與作用對象，不要只堆滿粒子、光圈與發光線條。
- 背景需交代場景，但細節密度不得高於角色主體。
- 避免過度暖黃、過度飽和、全畫面霓虹發光或廉價塑膠質感。

## 5. 稀有度與境界的視覺層級

稀有度不是單純增加特效數量，而是提升構圖、敘事規模與角色氣場。

| 等級 | 視覺定位 | 建議表現 |
|---|---|---|
| R | 清楚、直接、聚焦 | 一個主要動作或效果；場景簡潔；特效節制 |
| SR | 更鮮明的角色特色與象徵物 | 更完整的場景敘事、道具組合、能量層次 |
| SSR | 角色地位與世界觀規模升級 | 更有氣勢的構圖、環境規模、標誌性法器；仍維持同一色彩系統 |

境界成長可透過以下方式表現：

- 一境：角色正在運用某種能力，偏向具體行為與直觀效果。
- 二境：角色已掌握能力或形成穩定流派，畫面更成熟、更從容。
- 三境：角色能改變戰局或支配場域，場景規模、氣勢與象徵性提升。

不得只因卡牌是 SSR 就任意更換角色服裝或設計；除非使用者另有角色進階造型設定。

## 6. 每張卡牌的視覺轉譯流程

每次處理一張卡牌時，依序完成：

### Step 1：讀取卡牌資料

確認：

- 卡牌名稱
- 境界
- 類型（法術、瞬發、形態、召喚等）
- 稀有度
- 效果與觸發條件
- 有無需要出現的角色、物件、法器或特定目標

### Step 2：提煉一個視覺核心

把複雜機制濃縮成一句可視覺化的核心，例如：

- 鑑寶：九娘正在辨識珍寶內部的靈性。
- 雇傭兵：受僱修士站在九娘前方護衛。
- 坐地起價：九娘提出交易，數件商品等待被挑選。
- 壓價：九娘以冷靜談判迫使對手讓步。
- 奸商本色：戰場雙方交手，九娘從兩邊的行動中獲利。
- 黑市之主：九娘掌控地下拍賣場與稀世珍寶。
- 心理戰：九娘操控敵我雙方，一方失勢、一方獲得助力。

### Step 3：安排畫面層級

每張卡至少明確指定：

1. **主體**：誰是第一視覺焦點？
2. **動作**：主體正在做什麼？
3. **表情**：角色此刻的情緒與心理狀態？
4. **象徵道具**：哪個道具能讓玩家理解卡牌效果？
5. **效果呈現**：能量、光效或物件如何作用？
6. **環境**：什麼場景能補足敘事？
7. **卡面可讀性**：裁切後主體與道具是否仍清楚？

### Step 4：刪除過多資訊

- 一張卡只保留一個主要視覺事件。
- 若卡牌效果包含多個步驟，優先呈現最有辨識度的一步；其餘以少量象徵物補充。
- 避免把所有數值、觸發條件、卡牌效果都轉成畫面元素。
- 次要人物只在理解效果時才出現，且不可搶走主角焦點。
- 不生成可讀文字、卡牌名稱、數字或遊戲 UI。

### Step 5：輸出 Higgsfield 提示詞

提示詞應包含角色引用、角色一致性、主題、動作、道具、場景、風格、構圖、安全區與排除項目。

### Step 6：使用者生成與檢視

使用者將提示詞貼入 Higgsfield，確認生成結果。若使用者提供結果圖，下一輪優先針對具體問題修正，例如角色偏離、手部錯誤、道具不清楚、構圖偏移、光效過多或底部不夠暗。

### Step 7：一次一張

預設一次只交付一張卡的構思與提示詞。使用者說「下一張」時，才進入卡牌清單中的下一張；除非使用者要求，不一次把整套卡牌提示詞全部輸出。

## 7. Higgsfield 提示詞標準模板

以下為每張卡牌可複製後填寫的模板。保留必要共用規格，再替換方括號中的內容。

```text
@char_v1

Use @char_v1 as the strict character identity
and visual design reference.

Preserve the exact facial features, face shape,
hairstyle, hair color, clothing design,
accessories and overall character identity.

The reference is a character turnaround sheet.
Use it only as a character design reference.
Do not reproduce the turnaround sheet layout,
multiple views or reference sheet presentation.
Do not redesign or replace the character's outfit.

Vertical 3:4 portrait composition.
Premium Chinese xianxia fantasy collectible card illustration,
semi-realistic anime RPG character artwork.

[CHARACTER NAME] — [CARD NAME].

[用一至兩段描述卡牌核心情境、角色姿勢、表情與主要動作。]

[描述一至三個最重要的象徵道具，以及卡牌效果如何視覺化。]

[描述必要的場景與次要人物；控制背景細節，不搶主體。]

VISUAL STYLE:
Predominantly monochromatic grayscale and ink-wash tones.
Restrained crimson accents.
Subtle antique gold highlights.
Deep charcoal shadows and cinematic dramatic lighting.
Premium semi-realistic anime fantasy RPG artwork.
Intricate material textures, refined facial rendering
and painterly details.

COMPOSITION:
[指定半身／全身／三分之二身、視角與主體位置。]
The main character is the unmistakable focal point.
Keep the face, hands, weapons and important props clearly visible.

The lower 15-20% gradually transitions into dark,
low-detail shadow areas for card description overlay.

Vertical 3:4 composition, specifically designed for
center cropping into a narrower 5:7 collectible card format.
Keep the face, hands and all important visual elements
within the central safe area.
Avoid placing important details near the left and right edges.

No text, no typography, no card frame,
no UI, no watermark, no modern objects.
```

備註：若卡牌不是角色卡或不需要出現該角色，需移除角色引用段落並改用對應的物件／場景參考；不得為了套模板而硬塞角色。

## 8. 每次回覆的交付格式

使用者要求下一張卡時，回覆依下列順序：

1. **卡牌名稱與標籤**：境界、卡牌類型、稀有度、3:4 生圖 → 5:7 裁切。
2. **畫面構想**：一段簡短敘述，說明這張圖要呈現什麼。
3. **Higgsfield 提示詞**：完整英文提示詞，方便直接複製。
4. **視覺重點**：簡短指出最重要的角色表情、道具或效果，避免畫面跑偏。
5. **下一張名稱**：只提示清單中的下一張，不先輸出下一張完整內容。

不要每次重新長篇解釋整套畫風規則；共通規格已包含在提示詞中。若使用者回報結果問題，優先修正該張提示詞，不要無故重寫整套規格。

## 9. 品質檢查清單

生成前檢查：

- [ ] 是否使用正確角色別名（例如 `@char_v1`）？
- [ ] 是否明確要求參考圖只作角色設定，不複製三視圖版面？
- [ ] 是否保留原角色臉、髮、服裝與飾品？
- [ ] 是否只有一個主要視覺事件？
- [ ] 是否有能讓玩家理解卡牌效果的關鍵道具／動作？
- [ ] 是否與系列黑白灰、赤紅、古金風格一致？
- [ ] 是否避免背景、次要角色與特效搶戲？
- [ ] 是否採用 3:4 直式構圖？
- [ ] 是否考慮 5:7 居中裁切安全區？
- [ ] 下方是否保留適合實際 UI 的文案覆蓋區？
- [ ] 是否排除文字、卡框、UI、水印與現代物件？

生成後檢查：

- [ ] 以 5:7 裁切後，角色臉部、手部、武器與關鍵道具是否完整？
- [ ] 小尺寸卡面下，主要動作是否仍一眼可辨？
- [ ] 是否有手部、臉部、肢體或道具結構錯誤？
- [ ] 是否出現不該有的文字、符號、卡框或 UI？
- [ ] 底部文案區是否足夠乾淨？
- [ ] 與同系列其他卡面並排時，色調與精緻度是否一致？

## 10. 九娘系列：已完成卡牌索引

九娘的角色定位：以銀兩為核心資源，透過鑑寶、交易、議價、購買與操控對局，將經濟優勢轉化為戰場優勢。整套卡牌以「精明商人 → 萬寶閣掌權者 → 黑市統治者」作為成長敘事。

| 順序 | 境界 | 卡牌 | 類型／稀有度 | 視覺核心 |
|---:|---|---|---|---|
| 01 | 一境 | 鑑寶 | 法術／R | 九娘鑑定靈玉珍寶，辨識其內在靈性 |
| 02 | 一境 | 雇傭兵 | 法術／R | 受僱修士持刀護衛九娘，呈現可靠打手形象 |
| 03 | 一境 | 坐地起價 | 法術・瞬發／SR | 九娘操弄算盤、提出交易，數件衍生商品等待挑選 |
| 04 | 二境 | 萬寶閣主 | 法術・覺醒／SR | 九娘坐鎮萬寶閣，周圍懸浮財寶與金色算盤 |
| 05 | 二境 | 壓價 | 法術／R | 九娘冷靜談判，對手讓步、卷符被抽離 |
| 06 | 二境 | 奸商本色 | 形態／R | 敵我雙方交手，雙方行動都化為九娘的收益 |
| 07 | 三境 | 黑市之主 | 形態／SSR | 九娘統御地下拍賣場，三件稀世珍寶環繞 |
| 08 | 三境 | 心理戰 | 法術／R | 九娘操控敵我兩方，一方失勢、一方獲得強化 |

### 10.1 九娘系列已知標誌物

- 算盤：交易、計算、掌控收益。
- 銀兩／古錢：主要經濟資源。
- 古銅鏡：占卜與洞察。
- 乾坤袋：收納、交換與資源調度。
- 靈玉、古卷、珍寶：鑑定、收購與拍賣。
- 赤紅靈火：系列魔法視覺點綴。
- 古金色光效：財富、交易收益與高階法器。

### 10.2 九娘系列已知角色基礎

- 起始被動設定：回合開始獲得 1 銀兩（依使用者提供的角色資料）。
- 視覺敘事不應把九娘畫成單純貪財或滑稽商販；核心是聰明、精明、從容、有談判能力，並逐步成為能掌控修仙界交易秩序的人物。

## 11. 後續擴充規則

未來新增其他角色時，沿用本 Spec 的比例、提示詞結構與品質檢查，但需重新建立該角色專屬的：

- 角色參考別名與外觀鎖定段落。
- 主色與點綴色（不必每個角色都使用九娘的赤紅／古金配置）。
- 角色標誌物與視覺母題。
- 稀有度／境界成長的視覺層級。
- 具體卡牌清單與視覺核心。

每個新角色的系列風格應獨立定義，不可直接把九娘的算盤、銀兩、黑市或珍寶元素套用到其他角色。

---

## 12. 一句話工作約定

**使用者提供角色參考與卡牌資料；助手每次只挑一張卡，先提煉視覺核心，再輸出含角色引用、統一畫風、3:4 安全構圖與 5:7 裁切要求的 Higgsfield 英文提示詞；使用者生成後可回傳結果微調，確認後再進下一張。**
