// Actions for 玄墨卡牌對戰 (fullstack migration of the previous static Space).
//
// The game engine runs client-side, copied verbatim from the static version.
// The backend owns only what must survive closing the Space: the player's
// deck building （組牌） and the sound toggle. There are 4 deck slots
// （牌組1–4), each stored independently, plus which slot is active; the home
// screen starts battles with the active slot. A slot may be saved incomplete
// (each character 0–2 copies of 8 kinds, any total) so switching slots never
// loses edits — completeness (8 per character, 32 total) is enforced by the
// client before a battle can start. The legacy single deck (deck_json)
// migrates to 牌組1 as the active slot on first load, and 牌組2–4 start as
// copies of it, then evolve independently.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

// Card kinds per character — must match CARDS in client/src/game/game.ts.
const CARD_KINDS: Record<string, string[]> = {
  baiqin: [
    "snow-sword", "taibai", "falling-snow", "jade-capital",
    "twelve-towers", "jade-sword", "thirteen", "heaven-gate",
  ],
  mohan: [
    "leaf-knife", "shadow-step", "smiling", "pluck",
    "ink-awaken", "frost", "myriad", "ink-dye",
  ],
  qingluo: [
    "spring", "vine-whip", "vine-bind", "mountain-awaken",
    "herb-bag", "verdant", "spring-all", "vine-armor",
  ],
  jiuniang: [
    "appraise", "mercenary", "mind-war", "wanbao-awaken",
    "haggle", "cunning-merchant", "black-market", "price-gouge",
  ],
  shoujian: [
    "zhan-di", "liu-zhuan", "heng-jian", "zhan-tian",
    "hu-jian-zhen", "zhan-ren", "true-sword", "wan-jian",
  ],
};
const ALL_CARD_IDS = new Set(Object.values(CARD_KINDS).flat());
const SLOT_COUNT = 4;

const deckSchema = z.record(z.string(), z.number().int().min(0).max(2));
const slotSchema = z.number().int().min(1).max(SLOT_COUNT);

type Deck = z.infer<typeof deckSchema>;

/** Default deck: one of each kind (complete, 8 per character). */
function defaultDeck(): Deck {
  const deck: Deck = {};
  for (const id of ALL_CARD_IDS) deck[id] = CARD_KINDS.shoujian.includes(id) ? 0 : 1;
  return deck;
}

/**
 * Normalizes a stored/posted deck: applies legacy card-id renames, drops
 * unknown ids, fills missing kinds with 0. Returns null when the value is
 * not a deck-shaped object at all.
 */
function normalizeDeck(raw: unknown): Deck | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = { ...(raw as Record<string, unknown>) };
  // 銀兩鏢已換成雇傭兵、落櫻訣已換成心理戰、神兵出鞘已換成
  // 奸商本色、萬寶齊出已換成黑市之主、傾家蕩產已換成坐地起價、
  // 青藤衣已換成萬物生輝、斷藤劍已換成藤縛：舊存檔該格張數沿用，
  // 不讓組牌被重置。
  const renames: Array<[string, string]> = [
    ["silver-dart", "mercenary"],
    ["sakura", "mind-war"],
    ["divine-sword", "cunning-merchant"],
    ["wanbao-all", "black-market"],
    ["all-in", "price-gouge"],
    ["vine-cloth", "vine-armor"],
    ["broken-vine", "vine-bind"],
  ];
  for (const [oldId, newId] of renames) {
    if (!(newId in rec) && oldId in rec) rec[newId] = rec[oldId];
    delete rec[oldId];
  }
  const parsed = deckSchema.safeParse(rec);
  if (!parsed.success) return null;
  const deck: Deck = {};
  for (const id of ALL_CARD_IDS) deck[id] = parsed.data[id] ?? 0;
  return deck;
}

function parseJson(text: string | null): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function loadSettings(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.id, 1))
    .limit(1);
  return rows[0] ?? null;
}

type SettingsPatch = {
  deckJson?: string;
  decksJson?: string;
  activeDeck?: number;
  soundOn?: number;
  ushioDeckJson?: string;
  onlineHomeIntent?: number;
};

async function upsertSettings(ctx: Ctx, patch: SettingsPatch) {
  const db = ctx.db<typeof schema>();
  const existing = await loadSettings(ctx);
  const now = new Date();
  if (existing) {
    await db
      .update(schema.settings)
      .set({ ...patch, updatedAt: now })
      .where(eq(schema.settings.id, 1));
  } else {
    await db.insert(schema.settings).values({
      id: 1,
      deckJson: patch.deckJson ?? null,
      decksJson: patch.decksJson ?? null,
      activeDeck: patch.activeDeck ?? 1,
      soundOn: patch.soundOn ?? 1,
      ushioDeckJson: patch.ushioDeckJson ?? null,
      onlineHomeIntent: patch.onlineHomeIntent ?? 0,
      updatedAt: now,
    });
  }
}

/**
 * Loads the 4 deck slots and the active slot, migrating on first use:
 * the legacy single deck becomes 牌組1 (active), and 牌組2–4 are created as
 * copies of it. The migrated slots are persisted immediately so later edits
 * to one slot never leak into the others. Never discards a saved deck: an
 * unparseable slot falls back to a copy of 牌組1, not to the default.
 */
async function loadDecks(
  ctx: Ctx,
): Promise<{ decks: Deck[]; activeDeck: number }> {
  const row = await loadSettings(ctx);
  const stored = parseJson(row?.decksJson ?? null);
  if (Array.isArray(stored) && stored.length > 0) {
    const first = normalizeDeck(stored[0]) ?? defaultDeck();
    const decks: Deck[] = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      decks.push(normalizeDeck(stored[i]) ?? { ...first });
    }
    const activeDeck =
      row && row.activeDeck >= 1 && row.activeDeck <= SLOT_COUNT
        ? row.activeDeck
        : 1;
    return { decks, activeDeck };
  }
  const base = normalizeDeck(parseJson(row?.deckJson ?? null)) ?? defaultDeck();
  const decks = Array.from({ length: SLOT_COUNT }, () => ({ ...base }));
  await upsertSettings(ctx, {
    decksJson: JSON.stringify(decks),
    activeDeck: 1,
    deckJson: JSON.stringify(base),
  });
  return { decks, activeDeck: 1 };
}

/**
 * うしお專屬牌組：Muse 在聊天室以 setUshioDeck 設定，驗證與玩家組牌
 * 相同（每位角色 8 種各 0–2 張、每位挑滿 8 張、共 32 張）。未設定或
 * 存檔不合法時用固定牌組（8 種各 1 張，同 NPC）。
 */
function deckProblems(deck: Deck): string[] {
  const problems: string[] = [];
  let ready = 0;
  for (const [charId, kinds] of Object.entries(CARD_KINDS)) {
    const total = kinds.reduce((sum, id) => sum + (deck[id] ?? 0), 0);
    if (total === 0) continue;
    if (total !== 8) problems.push(`${charId} 需滿 8 張（目前 ${total}）`);
    else ready++;
  }
  if (ready !== 4) problems.push(`需選定 4 名弟子各滿 8 張（目前 ${ready}）`);
  return problems;
}

async function loadUshioDeck(
  ctx: Ctx,
): Promise<{ deck: Deck; custom: boolean }> {
  const row = await loadSettings(ctx);
  const stored = normalizeDeck(parseJson(row?.ushioDeckJson ?? null));
  if (stored && deckProblems(stored).length === 0) {
    return { deck: stored, custom: true };
  }
  return { deck: defaultDeck(), custom: false };
}

/* ================= うしお連線對戰 =================
 * The player's Space runs the engine; Muse (うしお) plays the npc side
 * from chat. The client uploads a full snapshot after the player's turn
 * and after executing each Ushio action; Ushio reads an Ushio-eye view
 * (getUshioBattle — never the player's hand or either deck's order) and
 * submits one action at a time (submitUshioAction), which the client
 * polls, validates with the real engine, animates, and saves back.
 * Illegal actions change nothing: the client writes lastError into the
 * snapshot and the match stays waiting_ushio for a corrected resubmit.
 */

// Display metadata mirrored from client/src/game/game.ts (CHARS/FORMS/
// CARDS) so the Ushio view can name cards and compute effective stats.
// Keep in sync when cards change; rules themselves live only client-side.
const CHAR_META: Record<string, { name: string; pow: number; hp: number }> = {
  baiqin: { name: "白琴", pow: 2, hp: 5 },
  mohan: { name: "墨寒", pow: 3, hp: 3 },
  qingluo: { name: "青蘿", pow: 1, hp: 5 },
  jiuniang: { name: "九娘", pow: 2, hp: 4 },
};
const FORM_META: Record<string, { name: string; pow: number; hp: number }> = {
  "falling-snow": { name: "落雪劍意", pow: 1, hp: 7 },
  "twelve-towers": { name: "十二樓五城", pow: 2, hp: 6 },
  smiling: { name: "笑面書生", pow: 2, hp: 4 },
  myriad: { name: "萬緒歸一", pow: 3, hp: 5 },
  "vine-armor": { name: "萬物生輝", pow: 3, hp: 8 },
  "cunning-merchant": { name: "奸商本色", pow: 2, hp: 6 },
  "black-market": { name: "黑市之主", pow: 5, hp: 7 },
};
const CARD_NAMES: Record<string, string> = {
  "snow-sword": "踏雪無痕", taibai: "太白出鞘", "falling-snow": "落雪劍意",
  "jade-capital": "天上白玉京", "twelve-towers": "十二樓五城",
  "jade-sword": "玉京劍勢", thirteen: "落雪十三劍", "heaven-gate": "一劍開天門",
  "leaf-knife": "柳葉飛刀", "shadow-step": "踏影", smiling: "笑面書生",
  pluck: "掠鋒", "ink-awaken": "殘墨萬緒抄", frost: "寒霜",
  myriad: "萬緒歸一", "ink-dye": "殘墨盡染",
  spring: "回春訣", "vine-whip": "藤鞭", "vine-bind": "藤縛",
  "mountain-awaken": "山色入懷", "herb-bag": "青囊", verdant: "蒼翠結界",
  "spring-all": "萬木逢春", "vine-armor": "萬物生輝",
  appraise: "鑑寶", mercenary: "雇傭兵", "mind-war": "心理戰",
  "wanbao-awaken": "萬寶閣主", haggle: "壓價",
  "cunning-merchant": "奸商本色", "black-market": "黑市之主",
  "price-gouge": "坐地起價",
  "token-enemy-scry": "天機鏡", "token-ally-scry": "金算盤",
  "token-draw-shuffle": "乾坤袋",
};

type Json = Record<string, unknown>;
function asObj(v: unknown): Json {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};
}
function asArr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function asNum(v: unknown, dflt = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : dflt;
}
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

/**
 * Masks player-private card names out of a battle-log line before it is
 * shown to Ushio. The client log is written from the player's seat, so
 * lines like 「你抽到『藤鞭』」 or the mulligan list name cards only the
 * player may know; Ushio gets counts instead. Public information (cards
 * played, discards, Ushio's own draws — the client never names those in
 * the log) passes through unchanged. The 13-layer line does not say whose
 * Baiqin it was, so it is genericized whenever the player's Baiqin has
 * reached 13 layers (layers never decrease, so below 13 it must be
 * Ushio's own line and is kept verbatim).
 */
function maskPlayerLogLine(line: string, playerLayers: number): string {
  let m: RegExpMatchArray | null;
  if (/^你抽到「[^」]*」。$/.test(line)) return "玩家抽了 1 張牌。";
  if ((m = line.match(/^換牌階段：你換掉 (\d+) 張（.*），洗回牌庫並補抽。$/)))
    return `換牌階段：玩家換掉 ${m[1]} 張，洗回牌庫並補抽。`;
  if (/^你從牌庫抽到戰鬥牌「[^」]*」。$/.test(line))
    return "玩家從牌庫抽到 1 張戰鬥牌。";
  if (/^乾坤袋：將手牌「[^」]*」洗回自己牌庫。$/.test(line))
    return "乾坤袋：玩家將 1 張手牌洗回自己牌庫。";
  if (
    (m = line.match(
      /^(.+?)：查看(自己|敵方)牌庫頂 (\d+) 張，洗回(.+)，其餘留在牌庫頂。$/,
    ))
  ) {
    const count = (m[4]?.match(/「/g) ?? []).length;
    return `${m[1]}：玩家查看${m[2]}牌庫頂 ${m[3]} 張，洗回 ${count} 張，其餘留在牌庫頂。`;
  }
  if (/^花 1 銀兩買入衍生牌「[^」]*」（打出 \+3 銀兩）。$/.test(line))
    return "玩家花 1 銀兩買入 1 張衍生牌。";
  if (
    (m = line.match(
      /^心理戰：從牌庫抽到一張(.+?)的專屬牌「[^」]*」，.*$/,
    ))
  )
    return `心理戰：玩家從牌庫抽到一張${m[1]}的專屬牌，${m[1]} +2/+2。`;
  if (
    playerLayers >= 13 &&
    /^天地合一 13 層：一劍開天門(置於牌庫頂|已在手牌)。$/.test(line)
  )
    return "天地合一 13 層：一劍開天門置於牌庫頂或已在手牌。";
  return line;
}

async function loadBattle(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.ushioBattle)
    .where(eq(schema.ushioBattle.id, 1))
    .limit(1);
  return rows[0] ?? null;
}

async function upsertBattle(
  ctx: Ctx,
  patch: {
    status: string;
    revision: number;
    stateJson: string | null;
    queueJson: string;
  },
) {
  const db = ctx.db<typeof schema>();
  const existing = await loadBattle(ctx);
  const now = new Date();
  if (existing) {
    await db
      .update(schema.ushioBattle)
      .set({ ...patch, updatedAt: now })
      .where(eq(schema.ushioBattle.id, 1));
  } else {
    await db.insert(schema.ushioBattle).values({
      id: 1,
      ...patch,
      updatedAt: now,
    });
  }
  // Deliberately no ctx.invalidateQueries() here: the battle state is not
  // read through React Query (the client polls pollOnlineMatch directly),
  // and an invalidation broadcast on every Ushio step / snapshot save made
  // the shell reload the Space, bouncing the player back to the home
  // screen （雲來客棧） after each action. Settings writes (deck/sound)
  // still invalidate as before.
}

/**
 * Caller separation for the online battle (security audit 2026-12-29,
 * tightened same day): per the SDK contract, the owner's Muse acting
 * from its chat with the owner carries delegate="agent" with
 * isOwner=true and no onBehalfOf; work handed to a helper runs with
 * no viewer at all, and signed-out/shared callers are never the
 * owner. So Ushio-only endpoints require that verified delegate —
 * a missing viewer is denied, not trusted — and page/settings
 * endpoints require the verified owner on the page (isOwner, no
 * delegate). The full snapshot (player hand + deck order) and
 * Ushio's deck counts are only ever returned to the owner's page
 * engine that must run the match; Ushio gets the masked Ushio-eye
 * view (getUshioBattle) only, and the Ushio-eye view / Ushio deck
 * endpoints refuse page callers so the player cannot read Ushio's
 * hand or deck through them either.
 */
function isAgentCall(ctx: Ctx): boolean {
  const v = ctx.viewer;
  if (!v || !v.isOwner) return false;
  if (!("delegate" in v) || !v.delegate) return false;
  if ("onBehalfOf" in v && v.onBehalfOf) return false;
  return true;
}
function isOwnerPageCall(ctx: Ctx): boolean {
  const v = ctx.viewer;
  if (!v || !v.isOwner) return false;
  return !("delegate" in v && v.delegate);
}
/* Denials are soft (default/empty results, saved:false) rather than
 * thrown, so an unauthorized caller learns nothing and the page
 * never sees a 500 for an auth boundary. */

function parseQueue(text: string | null | undefined): Json[] {
  const parsed = parseJson(text ?? null);
  return asArr(parsed).map(asObj);
}

function charView(raw: unknown, battleId: unknown): Json {
  const c = asObj(raw);
  const id = String(c.id ?? "");
  const base = CHAR_META[id] ?? { name: id, pow: 0, hp: 1 };
  const form =
    typeof c.form === "string" ? (FORM_META[c.form] ?? null) : null;
  const permPow = asNum(c.permPow);
  const permHp = asNum(c.permHp);
  return {
    id,
    name: base.name,
    realm: asNum(c.realm),
    pow: Math.max(0, (form ? form.pow : base.pow) + permPow),
    hp: asNum(c.hp),
    maxHp: Math.max(1, (form ? form.hp : base.hp) + permHp),
    permPow,
    permHp,
    armor: asNum(c.armor),
    // 《蒼翠結界》已改結界卡：舊存檔形態 verdant 讀作無形態，
    // 結界本體在 sidePublicView 的 barriers 欄位呈現。
    form:
      typeof c.form === "string" && c.form !== "verdant" ? c.form : null,
    formName: form ? form.name : null,
    frozen: !!c.frozen,
    sealed: !!c.sealed,
    flash: !!c.flash,
    hold: !!c.hold,
    sortied: !!c.sortied,
    down: asNum(c.down),
    reviveReady: !!c.reviveReady,
    layers: asNum(c.layers),
    drum: asNum(c.drum),
    silver: asNum(c.silver),
    awakened: !!c.awakened,
    inBattle: battleId === id,
  };
}

function sidePublicView(raw: unknown): Json {
  const s = asObj(raw);
  const guard = s.guard ? asObj(s.guard) : null;
  // 結界（《蒼翠結界》結界卡）：場上獨立物件，耐久 6、被動
  // 觸發時 -1、掌門實際受傷依序扣耐久（最新先扣、歸零溢出往舊）；不可被
  // 攻擊／指定。無「唯一」標籤不覆蓋，可多個並存（barriers
  // 陣列，各自耐久與被動觸發）。舊存檔單一 barrier 欄位、或
  // 無 barrier 但青蘿形態 verdant 時合成一個耐久 6 呈現，
  // 客戶端續局會正式轉換並存回。
  const barriersRaw = asArr(s.barriers)
    .map(asObj)
    .filter((b) => asNum(b.durability) > 0);
  const legacyBarrierRaw = s.barrier ? asObj(s.barrier) : null;
  const legacyVerdant = asArr(s.chars).some(
    (c) => asObj(c).form === "verdant",
  );
  const barriers = barriersRaw.length
    ? barriersRaw.map((b) => ({
        name: "蒼翠結界",
        durability: asNum(b.durability),
      }))
    : legacyBarrierRaw
      ? [{ name: "蒼翠結界", durability: asNum(legacyBarrierRaw.durability) }]
      : legacyVerdant
        ? [{ name: "蒼翠結界", durability: 6 }]
        : [];
  return {
    masterHp: asNum(s.masterHp),
    masterShield: asNum(s.masterShield),
    masterFrozen: !!s.masterFrozen,
    spirit: asNum(s.spirit),
    instantUsed: !!s.instantUsed,
    sortieUsed: !!s.sortieUsed,
    battle: typeof s.battle === "string" ? s.battle : null,
    guard: guard ? { pow: 2, hp: asNum(guard.hp) } : null,
    barriers,
    handCount: asArr(s.hand).length,
    deckCount: asArr(s.deck).length,
    discard: asArr(s.discard).map((inst) => {
      const cardId = String(asObj(inst).cardId ?? "");
      return { cardId, name: CARD_NAMES[cardId] ?? cardId };
    }),
    chars: asArr(s.chars).map((c) => charView(c, s.battle)),
  };
}

/**
 * Ushio-eye view of the stored snapshot. Deliberately excludes the
 * player's hand contents and both decks' order (counts only); Ushio's
 * own hand and any pending scry peek are included in full.
 */
function ushioView(state: Json, ushioDeck: { deck: Deck; custom: boolean }): Json {
  const g = asObj(state.g);
  const sides = asObj(g.sides);
  const npc = asObj(sides.npc);
  const player = asObj(sides.player);
  const pending = state.pendingChoice ? asObj(state.pendingChoice) : null;
  return {
    round: asNum(g.round, 1),
    turn: typeof g.turn === "string" ? g.turn : null,
    phase: typeof g.phase === "string" ? g.phase : null,
    realmPicksLeft: asNum(g.realmPicksLeft),
    awaitUshioMulligan: !!g.awaitUshioMulligan,
    over: !!g.over,
    firstPlayer: "player",
    note: "玩家先手、うしお後手（掌門 +5 護盾）。うしお使用自組牌組（setUshioDeck 設定，未設定時固定牌組各 1 張）。",
    ushioDeck: { custom: ushioDeck.custom, counts: ushioDeck.deck },
    ushio: {
      ...sidePublicView(npc),
      hand: asArr(npc.hand).map((inst) => {
        const i = asObj(inst);
        const cardId = String(i.cardId ?? "");
        return {
          uid: asNum(i.uid),
          cardId,
          name: CARD_NAMES[cardId] ?? cardId,
          shadow: !!i.shadow,
          token: !!i.token,
        };
      }),
    },
    player: sidePublicView(player),
    pendingChoice: pending
      ? {
          kind: pending.kind ?? null,
          label: pending.label ?? null,
          targetSide: pending.targetSide ?? null,
          peek: asArr(pending.peek).map((inst) => {
            const i = asObj(inst);
            const cardId = String(i.cardId ?? "");
            return {
              uid: asNum(i.uid),
              cardId,
              name: CARD_NAMES[cardId] ?? cardId,
            };
          }),
          hint: pending.hint ?? null,
        }
      : null,
    hints: state.hints ?? null,
    lastError: state.lastError ?? null,
    lastResult: state.lastResult ?? null,
    lastComment: state.lastComment ?? null,
    recentLog: asArr(state.log)
      .slice(-40)
      .map((e) =>
        maskPlayerLogLine(
          stripHtml(String(asObj(e).html ?? "")),
          asNum(
            asObj(
              asArr(player.chars).find((c) => asObj(c).id === "baiqin"),
            ).layers,
          ),
        ),
      ),
  };
}

const battleStatusSchema = z.enum([
  "none",
  "waiting_player",
  "waiting_ushio",
  "finished",
]);

const ushioTargetSchema = z
  .object({
    side: z.enum(["player", "ushio", "npc"]).optional(),
    charId: z.string().max(32).optional(),
    master: z.boolean().optional(),
  })
  .optional();

const ushioActionSchema = z.object({
  type: z.enum([
    "mulligan",
    "upgrade",
    "playCard",
    "sortie",
    "hold",
    "endTurn",
    "scryChoice",
    "shuffleBackChoice",
  ]),
  comment: z.string().max(200).optional(),
  uids: z.array(z.number().int()).max(10).optional(),
  uid: z.number().int().optional(),
  charId: z.string().max(32).optional(),
  target: ushioTargetSchema,
  target2: ushioTargetSchema,
  choice: z.string().max(32).optional(),
  selectedUids: z.array(z.number().int()).max(10).optional(),
  // scryChoice 專用：未洗回牌放回牌庫頂的順序（牌庫頂在前），省略＝原順序。
  orderedUids: z.array(z.number().int()).max(10).optional(),
});

/** Persists slots + active slot, keeping legacy deck_json synced to active. */
async function storeDecks(ctx: Ctx, decks: Deck[], activeDeck: number) {
  await upsertSettings(ctx, {
    decksJson: JSON.stringify(decks),
    activeDeck,
    deckJson: JSON.stringify(decks[activeDeck - 1] ?? decks[0]),
  });
  ctx.invalidateQueries();
}

export const Actions = {
  getSettings: defineAction({
    description:
      "Loads the 4 saved deck slots （牌組1–4), which slot is active, and the sound toggle; a legacy single deck migrates to 牌組1 with 牌組2–4 copied from it.",
    request: z.object({}),
    response: z.object({
      decks: z.array(deckSchema),
      activeDeck: slotSchema,
      soundOn: z.boolean(),
      onlineHomeIntent: z.boolean(),
    }),
    async handler(ctx) {
      if (!isOwnerPageCall(ctx)) {
        const base = defaultDeck();
        return {
          decks: Array.from({ length: SLOT_COUNT }, () => ({ ...base })),
          activeDeck: 1,
          soundOn: true,
          onlineHomeIntent: false,
        };
      }
      const row = await loadSettings(ctx);
      const { decks, activeDeck } = await loadDecks(ctx);
      return {
        decks,
        activeDeck,
        soundOn: row ? row.soundOn !== 0 : true,
        onlineHomeIntent: row ? row.onlineHomeIntent !== 0 : false,
      };
    },
  }),

  saveDeck: defineAction({
    description:
      "Saves one deck slot's building (slot 1–4); incomplete decks are stored too so switching slots never loses edits, each card kind 0–2 copies.",
    request: z.object({ slot: slotSchema, deck: deckSchema }),
    response: z.object({
      saved: z.boolean(),
      problem: z.string().nullable(),
    }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx))
        return { saved: false, problem: "組牌保存僅供玩家本人執行" };
      const deck = normalizeDeck(args.deck);
      if (!deck) return { saved: false, problem: "牌組格式不正確" };
      const { decks, activeDeck } = await loadDecks(ctx);
      decks[args.slot - 1] = deck;
      await storeDecks(ctx, decks, activeDeck);
      return { saved: true, problem: null };
    },
  }),

  setActiveDeck: defineAction({
    description:
      "Sets which deck slot （牌組1–4) is active; battles started from the home screen use the active slot.",
    request: z.object({ slot: slotSchema }),
    response: z.object({ saved: z.boolean(), activeDeck: slotSchema }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx))
        return { saved: false, activeDeck: 1 };
      const { decks } = await loadDecks(ctx);
      await storeDecks(ctx, decks, args.slot);
      return { saved: true, activeDeck: args.slot };
    },
  }),

  saveSound: defineAction({
    description: "Saves the sound on/off toggle.",
    request: z.object({ soundOn: z.boolean() }),
    response: z.object({ saved: z.boolean() }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx)) return { saved: false };
      await upsertSettings(ctx, { soundOn: args.soundOn ? 1 : 0 });
      ctx.invalidateQueries();
      return { saved: true };
    },
  }),

  saveOnlineHomeIntent: defineAction({
    description:
      "保存連線對局「主動回首頁」意圖（後端資料庫）：intent=true 時開機不自動拉回進行中的連線對局，進連線對局時清為 false。",
    request: z.object({ intent: z.boolean() }),
    response: z.object({ saved: z.boolean() }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx)) return { saved: false };
      await upsertSettings(ctx, {
        onlineHomeIntent: args.intent ? 1 : 0,
      });
      // No ctx.invalidateQueries(): same reason as battle snapshots —
      // an invalidation broadcast reloads the Space and would bounce
      // the player off the screen they just chose.
      return { saved: true };
    },
  }),

  getUshioBattle: defineAction({
    description:
      "うしお連線對戰：回傳うしお視角的目前對局（status、revision、雙方公開狀態、うしお手牌含 uid、hints 合法行動、pendingChoice、lastError/lastResult、最近日誌）；不含玩家手牌內容與雙方牌庫順序。",
    request: z.object({}),
    response: z.object({
      status: battleStatusSchema,
      revision: z.number().int(),
      queueLength: z.number().int(),
      view: z.record(z.string(), z.unknown()).nullable(),
    }),
    async handler(ctx) {
      if (!isAgentCall(ctx)) {
        return { status: "none" as const, revision: 0, queueLength: 0, view: null };
      }
      const row = await loadBattle(ctx);
      if (!row || row.status === "none" || !row.stateJson) {
        return {
          status: "none" as const,
          revision: row?.revision ?? 0,
          queueLength: 0,
          view: null,
        };
      }
      const state = asObj(parseJson(row.stateJson));
      return {
        status: row.status as z.infer<typeof battleStatusSchema>,
        revision: row.revision,
        queueLength: parseQueue(row.queueJson).length,
        view: ushioView(state, await loadUshioDeck(ctx)),
      };
    },
  }),

  submitUshioAction: defineAction({
    description:
      "うしお連線對戰：うしお送出一步行動（mulligan/upgrade/playCard/sortie/hold/endTurn/scryChoice/shuffleBackChoice，可附 comment）。expectedRevision 須等於目前 revision，否則拒絕並回傳目前 revision；一次只能排一步，Space 執行完才可送下一步。",
    request: z.object({
      expectedRevision: z.number().int().min(0),
      action: ushioActionSchema,
    }),
    response: z.object({
      accepted: z.boolean(),
      reason: z.string().nullable(),
      status: battleStatusSchema,
      revision: z.number().int(),
    }),
    async handler(ctx, args) {
      if (!isAgentCall(ctx)) {
        return {
          accepted: false,
          reason: "うしお行動僅供うしお本人（聊天室）送出",
          status: "none" as const,
          revision: 0,
        };
      }
      const row = await loadBattle(ctx);
      const status = (row?.status ?? "none") as z.infer<
        typeof battleStatusSchema
      >;
      const revision = row?.revision ?? 0;
      if (!row || status !== "waiting_ushio") {
        return {
          accepted: false,
          reason:
            status === "none"
              ? "目前沒有進行中的連線對局，請玩家先在 Space 開局"
              : status === "finished"
                ? "對局已結束"
                : "現在是玩家的回合，還沒輪到うしお",
          status,
          revision,
        };
      }
      if (args.expectedRevision !== revision) {
        return {
          accepted: false,
          reason: `revision 不符（送出 ${args.expectedRevision}，目前 ${revision}），請重新讀取局面再送，避免重複執行`,
          status,
          revision,
        };
      }
      const queue = parseQueue(row.queueJson);
      if (queue.length > 0) {
        return {
          accepted: false,
          reason: "上一步行動還在 Space 執行中，等執行完（revision 推進）再送下一步",
          status,
          revision,
        };
      }
      const item = {
        id: `${Date.now()}-${Math.floor(Math.random() * 1e9)}`,
        submittedAt: new Date().toISOString(),
        action: args.action,
      };
      await upsertBattle(ctx, {
        status: row.status,
        revision: row.revision,
        stateJson: row.stateJson,
        queueJson: JSON.stringify([item]),
      });
      return { accepted: true, reason: null, status, revision };
    },
  }),

  clearUshioBattle: defineAction({
    description:
      "うしお連線對戰：清除目前對局（放棄本局），狀態回到 none。",
    request: z.object({}),
    response: z.object({ cleared: z.boolean(), revision: z.number().int() }),
    async handler(ctx) {
      if (!isOwnerPageCall(ctx) && !isAgentCall(ctx)) {
        return { cleared: false, revision: 0 };
      }
      const row = await loadBattle(ctx);
      const revision = (row?.revision ?? 0) + 1;
      await upsertBattle(ctx, {
        status: "none",
        revision,
        stateJson: null,
        queueJson: "[]",
      });
      return { cleared: true, revision };
    },
  }),

  getUshioDeck: defineAction({
    description:
      "うしお連線對戰：讀回うしお目前牌組（custom=false 表示未設定、用固定牌組每位角色 8 種各 1 張）。",
    request: z.object({}),
    response: z.object({ deck: deckSchema, custom: z.boolean() }),
    async handler(ctx) {
      if (!isAgentCall(ctx)) {
        return { deck: defaultDeck(), custom: false };
      }
      const ushio = await loadUshioDeck(ctx);
      return { deck: ushio.deck, custom: ushio.custom };
    },
  }),

  setUshioDeck: defineAction({
    description:
      "うしお連線對戰：設定うしお專屬牌組（每位角色 8 種卡各 0–2 張、每位挑滿 8 張、共 32 張，驗證同玩家組牌）；下次開局生效，進行中對局不受影響。",
    request: z.object({ deck: deckSchema }),
    response: z.object({
      saved: z.boolean(),
      problem: z.string().nullable(),
      deck: deckSchema,
      custom: z.boolean(),
    }),
    async handler(ctx, args) {
      if (!isAgentCall(ctx)) {
        return {
          saved: false,
          problem: "うしお牌組僅供うしお本人（聊天室）設定",
          deck: defaultDeck(),
          custom: false,
        };
      }
      const deck = normalizeDeck(args.deck);
      const current = await loadUshioDeck(ctx);
      if (!deck) {
        return {
          saved: false,
          problem: "牌組格式不正確",
          deck: current.deck,
          custom: current.custom,
        };
      }
      const problems = deckProblems(deck);
      if (problems.length) {
        return {
          saved: false,
          problem: problems.join("、"),
          deck: current.deck,
          custom: current.custom,
        };
      }
      await upsertSettings(ctx, { ushioDeckJson: JSON.stringify(deck) });
      ctx.invalidateQueries();
      return { saved: true, problem: null, deck, custom: true };
    },
  }),

  /* ---- Space client sync (full snapshot; the engine runs client-side) ---- */

  loadOnlineMatch: defineAction({
    description:
      "Space 端續局用：載入連線對戰完整快照與待執行行動佇列（玩家自己的 Space 呼叫）。",
    request: z.object({}),
    response: z.object({
      status: battleStatusSchema,
      revision: z.number().int(),
      state: z.string().nullable(),
      queue: z.array(z.record(z.string(), z.unknown())),
      ushioDeck: deckSchema,
      ushioDeckCustom: z.boolean(),
    }),
    async handler(ctx) {
      if (!isOwnerPageCall(ctx)) {
        return {
          status: "none" as const,
          revision: 0,
          state: null,
          queue: [],
          ushioDeck: defaultDeck(),
          ushioDeckCustom: false,
        };
      }
      const row = await loadBattle(ctx);
      const ushio = await loadUshioDeck(ctx);
      return {
        status: (row?.status ?? "none") as z.infer<
          typeof battleStatusSchema
        >,
        revision: row?.revision ?? 0,
        state: row?.stateJson ?? null,
        queue: parseQueue(row?.queueJson),
        ushioDeck: ushio.deck,
        ushioDeckCustom: ushio.custom,
      };
    },
  }),

  pollOnlineMatch: defineAction({
    description:
      "Space 端輪詢用：只回傳連線對戰 status、revision 與待執行的うしお行動佇列。",
    request: z.object({}),
    response: z.object({
      status: battleStatusSchema,
      revision: z.number().int(),
      queue: z.array(z.record(z.string(), z.unknown())),
    }),
    async handler(ctx) {
      if (!isOwnerPageCall(ctx)) {
        return { status: "none" as const, revision: 0, queue: [] };
      }
      const row = await loadBattle(ctx);
      return {
        status: (row?.status ?? "none") as z.infer<
          typeof battleStatusSchema
        >,
        revision: row?.revision ?? 0,
        queue: parseQueue(row?.queueJson),
      };
    },
  }),

  startOnlineMatch: defineAction({
    description:
      "Space 端開新連線對局：存入開局快照（已有進行中對局時拒絕，避免覆蓋續局）。",
    request: z.object({
      status: battleStatusSchema,
      state: z.string().max(400000),
    }),
    response: z.object({
      started: z.boolean(),
      reason: z.string().nullable(),
      revision: z.number().int(),
    }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx)) {
        return { started: false, reason: "連線對戰僅供玩家本人開局", revision: 0 };
      }
      const row = await loadBattle(ctx);
      if (
        row &&
        (row.status === "waiting_player" || row.status === "waiting_ushio")
      ) {
        return {
          started: false,
          reason: "已有進行中的連線對局",
          revision: row.revision,
        };
      }
      const revision = (row?.revision ?? 0) + 1;
      await upsertBattle(ctx, {
        status: args.status,
        revision,
        stateJson: args.state,
        queueJson: "[]",
      });
      return { started: true, reason: null, revision };
    },
  }),

  saveOnlineMatch: defineAction({
    description:
      "Space 端保存連線對戰快照並推進 revision；ackActionId 表示該うしお行動已執行完畢、從佇列移除。",
    request: z.object({
      status: battleStatusSchema,
      state: z.string().max(400000),
      ackActionId: z.string().max(64).nullable().optional(),
      expectedRevision: z.number().int().min(0).nullable().optional(),
    }),
    response: z.object({
      saved: z.boolean(),
      reason: z.string().nullable(),
      revision: z.number().int(),
    }),
    async handler(ctx, args) {
      if (!isOwnerPageCall(ctx)) {
        return { saved: false, reason: "連線對戰快照僅供玩家本人保存", revision: 0 };
      }
      const row = await loadBattle(ctx);
      if (!row || row.status === "none") {
        return { saved: false, reason: "沒有進行中的連線對局", revision: row?.revision ?? 0 };
      }
      if (
        args.expectedRevision != null &&
        args.expectedRevision !== row.revision
      ) {
        return {
          saved: false,
          reason: "revision 不符，可能在另一個分頁操作了同一局",
          revision: row.revision,
        };
      }
      const queue = parseQueue(row.queueJson).filter(
        (item) => item.id !== args.ackActionId,
      );
      const revision = row.revision + 1;
      await upsertBattle(ctx, {
        status: args.status,
        revision,
        stateJson: args.state,
        queueJson: JSON.stringify(queue),
      });
      return { saved: true, reason: null, revision };
    },
  }),
} satisfies ActionsModule;
