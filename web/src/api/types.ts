// Field-for-field copies of TEAM_PLAN.md section 4. Every string here is untrusted and is
// only ever rendered as a text node (see components/PlainText.tsx).

export type PageKey = "chat" | "inbox" | "limits" | "earnings" | "briefing" | "compliance" | "security";

export interface Me {
  username: string;
  name: string;
  role: "client" | "adviser" | "partner" | "analyst" | "cio" | "compliance" | string;
  language: string;
  pages: string[];
}

export interface Source {
  kind: "equibles" | "pack";
  label: string;
  date: string;
}

export interface ChatReply {
  reply: string;
  sources: Source[];
  blocked: boolean;
  handed_off: boolean;
  message_id: string;
}

export interface ChatMessage {
  id: string;
  from: "client" | "bot" | "adviser";
  text: string;
  at: string;
  sources: Source[];
  /** Bot messages the server passed to the adviser (survives a refresh). */
  handed_off?: boolean;
}

export type Topic =
  | "portfolio_down"
  | "withdrawal"
  | "leaving"
  | "fees"
  | "documents"
  | "holdings"
  | "meeting"
  | "other";

export type Urgency = "critical" | "high" | "normal";

export interface InboxItem {
  id: string;
  client_id: string;
  client_name: string;
  adviser: string;
  channel: "whatsapp" | "email" | "voicemail" | "chat";
  language: string;
  received_at: string;
  text: string;
  topic: Topic;
  urgency: Urgency;
  reasons: string[];
  draft: string;
  /** "template" = standard draft; anything else = AI draft. */
  draft_source?: string;
  sources: Source[];
  status: string;
}

export interface InboxStats {
  open: number;
  before_median_reply_hours: number | null;
  after_median_reply_minutes: number | null;
  leaving_clients?: number;
  leaving_clients_value_eur?: number;
}

export interface InboxResponse {
  items: InboxItem[];
  stats: InboxStats;
}

export interface ApproveResponse {
  ok: boolean;
  sent_at: string;
}

export interface LimitRule {
  rule: string;
  limit_pct: number;
  actual_pct: number;
  ok: boolean;
  calculation: string;
  sell_to_comply_eur: number;
}

export interface Position {
  equibles_id: string;
  name: string;
  weight_pct: number;
  price_eur: number;
  source: Source;
}

export interface FundLimit {
  fund: string;
  name: string;
  price_date: string;
  market_value_eur: number;
  pack_value_eur: number;
  difference_pct: number;
  rules: LimitRule[];
  positions: Position[];
  /** Holdings with no Equibles price: they use the 30 November pack price instead. */
  missing_prices: Array<MissingPrice | string>;
  /** The same fields at 30 November prices (Tejo's file). */
  pack?: { price_date: string; market_value_eur: number; rules: LimitRule[] };
}

export interface MissingPrice {
  equibles_id: string;
  name: string;
  reason: string;
  used_instead: string;
}

export interface FundLimits {
  funds: FundLimit[];
  notes?: string[];
}

export interface EarningsNumber {
  label: string;
  value: string;
  source: Source;
}

export interface EarningsNoteDraft {
  id: string;
  equibles_id: string;
  company: string;
  period: string;
  status: "draft" | "approved";
  what_changed: string[];
  thesis: string;
  numbers: EarningsNumber[];
  sources: Source[];
  /** Warnings, e.g. numbers older than the call. */
  notices?: string[];
  approved_text?: string;
}

export interface EarningsNoteUnavailable {
  status: "unavailable";
  reason: string;
}

export type EarningsNote = EarningsNoteDraft | EarningsNoteUnavailable;

export interface BriefingLine {
  text: string;
  sources: Source[];
}

export interface BriefingSection {
  title: string;
  lines: BriefingLine[];
}

export interface Briefing {
  generated_at: string;
  sections: BriefingSection[];
}

export interface Transcript {
  text: string;
  language: string;
}
