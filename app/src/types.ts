export type Role = 'member' | 'servant' | 'score' | 'admin' | 'super'
export type SessionType = 'vespers' | 'meeting' | 'liturgy' | 'event'
export type BookingStatus =
  | 'pending_payment' | 'partially_paid' | 'confirmed' | 'waitlisted'
  | 'cancelled' | 'refunded' | 'attended' | 'no_show'
export type EventType = 'trip' | 'summer' | 'conference' | 'season'
export type Priority = 'first' | 'attendance' | 'balance'
export type Period = '1m' | '3m' | '6m' | 'custom'
export type ActivityKey =
  | 'vespers' | 'meeting' | 'meeting_late' | 'liturgy' | 'bible' | 'special'
  | 'initiative' | 'encourage' | 'monthly' | 'retreat' | 'conference'
  | 'competition' | 'streak4' | 'streak8' | 'streak12' | 'live_comp'

export interface ClassRoom { /** 0.15 */ features?: FeatureMap; stage?: string; year?: string; place?: string; meeting?: string; status?: 'active' | 'suspended'; id: string; name: string; short: string; gender: 'm' | 'f'; active?: boolean; image?: string; familyId: string; archived?: boolean; grade?: number
  /** optional أمين الفصل (a servant assigned to this class) */ adminId?: string
  /** family-level unit used when the family works without classes (members belong directly to the family) */ implicit?: boolean }
/** image reference: 'media:<id>' = uploaded (kept locally), 'gen:<kind>:<seed>' = generated illustration, undefined = fallback */
export type ImgRef = string | undefined
/** Church → Family/Service (one entity, called «خدمة» in the UI) → Classes */
/* ---------- 0.15 Super Admin & organization management ---------- */
export type FeatureKey = 'attendance' | 'qr' | 'followup' | 'visits' | 'events' | 'tokens' | 'wallet' | 'daily' | 'live' | 'teams' | 'bank' | 'practice' | 'plans' | 'notifications' | 'invites' | 'reports' | 'importExport'
export type FeatureMap = Partial<Record<FeatureKey, boolean>>
export interface Church { id: string; name: string; place: string; logo?: ImgRef; cover?: ImgRef; addr?: Address; gov?: string; area?: string; loc?: Loc; phone?: string; email?: string; status: 'active' | 'suspended' | 'archived'; features?: FeatureMap; createdAt: string; by: string }
export interface WizardDraft { step: number; structure: 'families' | 'direct'; admin?: { mode: 'existing' | 'new'; staffId?: string; name?: string; phone?: string; username?: string }; families: { key: string; name: string; adminId?: string; newAdmin?: { name: string; phone?: string; username: string } }[]; classes: { key: string; name: string; familyKey?: string; stage?: string; gender: 'm' | 'f'; adminId?: string; newAdmin?: { name: string; phone?: string; username: string } }[]; servants: { staffId?: string; newServant?: { name: string; phone?: string; username: string }; classKey: string }[]; features: FeatureMap; savedAt: string }
export interface Service { id: string; churchId: string; name: string; logo?: ImgRef; cover?: ImgRef; desc?: string; adminIds: string[]; deputyId?: string; structure: 'families' | 'direct'; meetings?: string; status: 'draft' | 'active' | 'suspended' | 'archived'; features?: FeatureMap; draft?: WizardDraft; createdAt: string; by: string }
export interface Org {
  church: { name: string; place: string; logo?: ImgRef; cover?: ImgRef; /** §90 church location (fictional coordinates in the prototype) */ loc?: Loc }
  families: Family[]
}
/** الأسرة / الخدمة — one organizational entity between the church and its classes */
export interface Family { /** 0.15 service this family belongs to */ serviceId?: string; /** 0.15 hidden family of a service that works without families */ implicitSvc?: boolean; /** 0.15 feature overrides */ features?: FeatureMap; id: string; name: string; logo?: ImgRef; cover?: ImgRef; adminIds: string[]; archived?: boolean; overrides?: FamilyOverrides; structure?: Partial<FamilyStructure>; coordinatorId?: string; /** §90 family meeting location */ loc?: Loc }
/** per-family administrative structure (A: classes + class admins, B: classes only, C: no classes, D: + servants coordinator) */
export interface FamilyStructure {
  useClasses: boolean; classAdmins: boolean; coordinator: boolean; multiAssign: boolean
  regApproval: 'approval' | 'direct'
  attCorrection: 'direct' | 'class_admin' | 'family_admin'; attOwnOnly: boolean; attWindowHours: number; attAfterClose: 'family_admin' | 'same'
  responsible: { regBackup?: string; attendanceReview?: string; followups?: string; bookings?: string; competitions?: string }
}
export interface FamilyOverrides { meetingCutoff?: string; followServantWeeks?: number; followAdminWeeks?: number; defaultMinPct?: number; defaultPayDays?: number; reminderDays?: number }
export interface Assignment { id: string; classId: string; kind: 'primary' | 'additional' | 'temporary'; from: string; to?: string }
export interface OrgEvent {
  id: string; personId: string; personKind: 'member' | 'staff'
  kind: 'create' | 'transfer' | 'assign' | 'temporary' | 'end' | 'promotion' | 'admin' | 'archive' | 'restore' | 'graduate'
  fromClass?: string; toClass?: string; fromFamily?: string; toFamily?: string
  effective: string; reason: string; by: string; at: string; status: 'done' | 'scheduled'
  payload?: { assignmentKind?: Assignment['kind']; to?: string; replaceCollectors?: Record<string, string>; shareFollowups?: boolean; mode?: 'move' | 'add' }
}
export interface SoundPrefs { enabled: boolean; notification: boolean; scanner: boolean; success: boolean; alerts: boolean; volume: number; vibrate: boolean; /** 0.16 TOKEN Live sounds: own switch and own volume */ live?: boolean; liveVolume?: number }
export interface ContentItem { id: string; kind: 'reading' | 'competition' | 'announcement'; title: string; body: string; ref?: string; date?: string; image?: ImgRef; active: boolean; at: string; by: string }

export interface Member {
  /** service year end: account, tokens and history are kept (proposal awaiting PO review) */
  graduated?: string
  id: string; name: string; gender: 'm' | 'f'; classId: string; hue: number
  /** attendance bitmask per week (v=1, m=2, l=4); index 0 = oldest, last = current week */
  weeks: number[]
  bibleWeek: number
  photo?: ImgRef; photoConsent?: boolean; shareFollowups?: boolean
  /** §97 (0.14): guardian/member consent to receive WhatsApp invitations (fictional in the prototype) */ waConsent?: boolean
  /** §89 address of a servant/staff member is on Staff.addr */
  deletionRequested?: boolean
  username: string; password: string; mustChange: boolean; active: boolean
  suspended?: boolean; lastLoginAt?: string
  guardianPhone?: string; createdAt?: string; phone?: string; guardianName?: string; address?: string
  /** structured address (fictional data only in the prototype); the legacy free-text `address` is kept as written */ addr?: Address
  /** code from the existing church database (data migration) */ legacyCode?: string
}

export interface Staff { /** 0.15 church of the account (General Admin scope, isolation) */ churchId?: string; email?: string; /** 0.15 responsibility dates (start / optional end) */ since?: string; until?: string; /** 0.15 temporary sensitive-data access granted to a Super Admin by another Super Admin */ sensitive?: { until: string; reason: string; by: string; at: string }; id: string; name: string; role: Exclude<Role, 'member'>; /** §89 (0.14) servant's own structured address */ addr?: Address; /** extra responsibilities granted by an admin, e.g. competitions */ resp?: Resp[]; /** individual permission overrides */ overrides?: PermOverride[]; roleAssignments?: RoleAssignment[]; suspended?: boolean; lastLoginAt?: string; /** active class context (servants) */ classId?: string; assignments?: Assignment[]; hue: number; photo?: ImgRef; /** General Service Admin (church-wide); other admins are Family Admins */ general?: boolean; familyId?: string; username: string; password: string; mustChange: boolean; active: boolean; phone?: string; /** explicit authorization to approve money (servants only; admins always can) */ finance?: boolean }
export interface Collector { primary: string; backup: string }
export type TemplateKey = 'invite' | 'bookingPending' | 'bookingApproved' | 'bookingRejected' | 'paymentVerified' | 'paymentRejected' | 'reminder' | 'expired'
export interface ClassRoomExt { active?: boolean }

export interface Session {
  id: string; type: SessionType; classId: string; title: string
  /** sessions created together for several classes share a group */ groupId?: string; ruleId?: string; opensAt?: string; closesAt?: string
  date: string; start: string; end: string; status: 'open' | 'scheduled' | 'closed'; createdBy: string
}

export interface Attendance {
  id: string; sessionId: string; memberId: string; at: string; by: string
  manual?: boolean; reason?: string; tokens: number; offline?: boolean
  /** the exact earn transaction created for this attendance */ txId?: string; bonusTxIds?: string[]
  status?: 'cancelled'; corrections?: { at: string; by: string; type: CorrType; reason: string; old?: string; new?: string; via?: string }[]
}
export type CorrType = 'cancel' | 'time' | 'activity' | 'wrong'
export interface AttCorrection {
  id: string; attendanceId: string; memberId: string; sessionId: string; type: CorrType; newTime?: string; newSessionId?: string
  reason: string; by: string; at: string; status: 'pending' | 'applied' | 'rejected'; decidedBy?: string; decidedAt?: string; note?: string
}
export interface Reconcile { id: string; memberId: string; attendanceId?: string; txId?: string; amount: number; applied: number; status: 'open' | 'resolved'; why: string; at: string; by: string; resolution?: string; settleRequest?: { by: string; at: string; note: string }; resolvedBy?: string; resolvedAt?: string }
export interface RegRequest {
  id: string; familyId: string; status: 'draft' | 'pending' | 'correction' | 'approved' | 'rejected' | 'activated'
  data: { name: string; gender: 'm' | 'f'; classId: string; phone?: string; guardianPhone?: string; guardianName?: string; address?: string; username?: string; photo?: string; photoConsent?: boolean }
  by: string; at: string; history: { at: string; by: string; what: string; note?: string }[]; memberId?: string; creds?: { username: string; password: string }
}
export interface CustomResp { id: string; label: string; perms: string[]; active: boolean }

export interface Tx {
  id: string; memberId: string; at: string; item: ActivityKey | 'opening' | 'booking' | 'refund' | 'withdraw_hold' | 'withdraw_release' | 'reversal' | 'bible_q' | 'booking_hold' | 'booking_release' | 'daily_comp' | 'live_comp' | 'bible_plan'
  label?: string; amount: number; source: string; by: string
  kind: 'earn' | 'spend' | 'hold' | 'release' | 'reversal' | 'refund' | 'opening'
  ref?: string; reversedBy?: string; note?: string
  /** reward rule and version used to compute this transaction */ ruleId?: string; ruleVersion?: number
}

export interface Withdrawal {
  id: string; memberId: string; amount: number; at: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'; holdTx: string
  decidedBy?: string; decidedAt?: string; reason?: string
}

export interface RefundStep { daysBefore: number; refundPct: number }

export interface EventItem {
  id: string; type: EventType; title: string; desc: string; place: string; /** §90 venue / trip destination */ loc?: Loc
  date: string; endDate?: string; price: number; capacity: number; deadline: string; opensAt?: string
  minPct: number; refund: RefundStep[]; payDays: number; priority: Priority
  cond: { on: boolean; pct: number; period: Period; customWeeks: number; criteria: { vespers: boolean; meeting: boolean; liturgy: boolean }; exceptions: { memberId: string; reason: string }[] }
  quota: { on: boolean; seats: Record<string, number> }
  status: 'open' | 'draft' | 'soon' | 'closed'
  attendTokens: number
  cover?: ImgRef; gallery?: string[]
  /** undefined = church-wide; otherwise belongs to one family */
  familyId?: string
  /** per class: assigned collector and authorized backup; nobody authorized → Service Admin */
  collectors: Record<string, Collector>
  needsApproval: boolean
  methods: { cash: boolean; instapay: boolean }
}

export interface Payment {
  id: string; amount: number; method: 'cash' | 'instapay'; ref?: string; shot?: string
  at: string; by: string; status: 'submitted' | 'verified' | 'rejected'; decidedBy?: string; decidedAt?: string; reason?: string
}

export interface Booking {
  id: string; eventId: string; memberId: string; at: string
  tokens: number; cashDue: number; cashPaid: number
  status: BookingStatus; deadline?: string; waitTokens?: number
  history: { at: string; status: BookingStatus; note: string }[]
  refundTokens?: number; refundCash?: number
  approval: 'pending' | 'approved' | 'rejected'; approvedBy?: string; planMethod?: 'cash' | 'instapay'
  payments: Payment[]; reminded?: boolean; bookedBy?: string; holdTokens?: number
  /** eligibility decision snapshot taken when the booking was made */
  decision?: BookingDecision
  /** set when a policy change needs an authorized review of this pending booking */
  flag?: string
}

export interface FollowUp { id: string; memberId: string; at: string; by: string; note: string; channel: 'call' | 'visit' | 'message' | 'church'; classId?: string
  /** earlier wording kept when the note is corrected (§227) */ edits?: { at: string; by: string; note: string; why: string }[]
  /** pastoral review by the class admin / family admin / follow-up responsible */ review?: { by: string; at: string; outcome: 'ok' | 'visit' | 'escalate'; note: string } }

export interface Notice {
  id: string; to: string; at: string; title: string; body: string
  kind: 'token' | 'event' | 'withdraw' | 'streak' | 'follow' | 'budget' | 'system' | 'booking'
  read?: boolean; route?: string; image?: ImgRef; /** de-duplication tag for generated reminders */ ref?: string
}

export interface AuditEntry { id: string; at: string; by: string; action: string; detail: string; flag?: boolean; /** 0.15 structured audit */ entity?: string; before?: string; after?: string; reason?: string; scope?: string }

export interface Award { id: string; at: string; by: string; memberId: string; activity: ActivityKey; amount: number; txId: string }

export interface Config {
  famComp?: Record<string, Partial<FamComp>>
  customRoles?: CustomRole[]
  /** approved Bible text sources for complete-the-verse questions (§208) — the demo ships only a placeholder */ bibleSources?: BibleSource[]
  security?: { activationHours: number; resetMinutes: number; revokeSessionsOnReset: boolean; maxResetPerHour: number; backupAdminId?: string; emergencyDrill?: string }
  inviteTemplates?: { id: string; label: string; text: string }[]
  /** §100 settings centre (0.14) */ ops?: Partial<import('./engine/opsset').OpsSettings>
  customResp?: CustomResp[]
  exc?: Partial<ExcConfig>
  comp?: Partial<CompConfig>
  values: Record<ActivityKey, number>
  bibleWeeklyCap: number
  annualCap: number
  monthlyExtraCap: number
  initiativePerMonth: number
  encouragePerMonth: number
  retreatPerQuarter: number
  meetingCutoff: string
  withdrawMin: number
  withdrawPerQuarter: number
  cashoutPaused: boolean
  defaultMinPct: number
  budget: { expected: number; ceiling: number; warn1: number; warn2: number }
  followServantWeeks: number
  followAdminWeeks: number
  qrSeconds: number
  manualFlagThreshold: number
  instapayHandle: string
  instapayName: string
  instapayPhone: string
  appUrl: string
  weekRequired: number
  streakWeeks: { streak4: number; streak8: number; streak12: number }
  serviceYearMonth: number
  reminderDays: number
  payMethods: { cash: boolean; instapay: boolean }
  booking: { defaultPayDays: number; defaultNeedsApproval: boolean; autoCancelExpired: boolean; defaultRefund: RefundStep[] }
  defaultCollectors: Record<string, Collector>
  templates: Record<TemplateKey, string>
  features: { bible: boolean; withdraw: boolean; badges: boolean }
  soundDefaults: SoundPrefs
  privacy: { memberSelfPhoto: boolean; servantMemberPhoto: boolean; guardianConsent: boolean }
}

export interface Prefs { theme: 'light' | 'dark' | 'system'; notify: Record<string, boolean>; onboarded: boolean; loggedIn: boolean; /** simulated 'in the middle of something' (payment, attendance, unsaved form) used by the update flow */ busy?: string; /** permissions centre view (§225); both modes edit the same overrides */ permMode?: 'simple' | 'advanced'; /** D60: remembered per user */ permModes?: Record<string, 'simple' | 'advanced'> }

export interface State {
  version: number
  now: string
  classes: ClassRoom[]
  members: Member[]
  staff: Staff[]
  sessions: Session[]
  attendance: Attendance[]
  ledger: Tx[]
  withdrawals: Withdrawal[]
  events: EventItem[]
  bookings: Booking[]
  followups: FollowUp[]
  notices: Notice[]
  audit: AuditEntry[]
  /** demo responses in the Product Owner decision centre (§218) — never a final sign-off */
  /** private Smart Practice history (§237): never rewarded, never ranked; visible to the member and, as a summary, to their class staff */
  practice?: PracticeEntry[]
  /** §91 (0.14) */ visits?: VisitPlan[]
  /** 0.15 */ churches?: Church[]; services?: Service[]
  /** D64 (0.14.1) WhatsApp consent events, append-only */ consents?: import('./engine/consent').ConsentEvent[]
  poDecisions?: Record<string, { choice: 'approve' | 'reject' | 'modify'; note: string; by: string; at: string }[]>
  awards: Award[]
  /** offline scans: pending → synced; transient failures stay for retry; suspicious items wait for manual review (never auto-accepted) */
  /** device outbox (offline-first simulation): every operation recorded without network, kept until the server confirms it.
   *  kind 'scan' (default, QR), 'manual' (manual attendance with note), 'withdraw' (cash request — never executed offline) */
  offlineQueue: { id: string; sessionId: string; code: string; at: string; savedAt?: string; status?: 'pending' | 'failed' | 'review'; reason?: string; tries?: number; memberId?: string; kind?: 'scan' | 'manual' | 'withdraw'; note?: string; amount?: number; by?: string; deviceId?: string; opId?: string }[]
  /** 0.16.1 offline-first simulation: simulated device of this browser tab, last confirmed sync, results kept for the Sync Center */
  deviceId?: string; lastSyncAt?: string; syncedOps?: string[]
  syncResults?: { opId: string; kind: string; status: 'synced' | 'duplicate' | 'rejected'; reason?: string; at: string; memberId?: string; deviceId?: string; by?: string }[]
  online: boolean
  config: Config
  prefs: Prefs
  role: Role
  userId: string
  bibleAnswered: string[]
  perms: Record<Role, string[]>
  org: Org
  content: ContentItem[]
  orgHistory: OrgEvent[]
  soundPrefs: Record<string, SoundPrefs>
  questions: Question[]
  tokenRules: TokenRule[]
  live: LiveComp[]; liveJoins: LiveJoin[]; liveAnswers: LiveAnswer[]
  plans: ReadingPlan[]; planProgress: PlanProgress[]
  /** one-time data migrations already applied (so removed permissions are not re-added) */ migrations?: string[]
  invites: Invite[]; recoveries: RecoveryRequest[]; inbox: InboxMsg[]; deletions: DeletionRequest[]; imports: ImportRun[]; devices: Device[]; notifPrefs: Record<string, NotifPrefs>; releases: Release[]; client: ClientState
  regRequests: RegRequest[]
  corrections: AttCorrection[]
  reconciles: Reconcile[]
  exceptions: MemberException[]
  excReasons: ExcReason[]
  competitions: Competition[]
  attempts: Attempt[]
  /** simulated clock offset for testing schedules (minutes) */
  clockOffsetMin?: number
  pendingCreds?: { name: string; username: string; password: string; phone?: string } | null
}

/* ===== daily competitions ===== */
export type Resp = 'competitions' | 'comp_publish' | 'exceptions' | (string & Record<never, never>)
export interface QOption { id: string; text: string }
export interface BibleSource { id: string; name: string; approved: boolean; note?: string; /** §256: usage rights confirmed by the church */ rights?: boolean }
export interface Question {
  id: string; text: string; type: 'single' | 'multi' | 'tf' | 'order' | 'match' | 'short' | 'poll' | 'verse' | 'audio'; options: QOption[]; correct: string[]; score: number
  /** match: right-hand items and the model pairs (left option id → right id) */ matches?: QOption[]; pairs?: Record<string, string>
  /** short / verse: accepted answers (compared after Arabic normalization) */ accepted?: string[]
  /** complete-the-verse: approved source + reference + prompt with ___ ; reviewedBy is the human review */ verse?: { sourceId: string; book: string; chapter: number; verse: string; prompt: string; reviewedBy?: string }
  /** audio (simulation in the artifact): label and duration only, no file */ audio?: { label: string; seconds: number }
  /** earlier versions (kept on edit); `snap` is the full earlier question (0.13) so it can be compared and restored */ history?: { version: number; at: string; by?: string; text: string; type: string; reason?: string; snap?: Omit<Question, 'history'> }[]
  /** an image or other media described by label only — no file infrastructure in the prototype */ media?: { kind: 'image'; label: string; simulated: true }
  explanation?: string; ref?: string; image?: ImgRef; version: number; category?: string; book?: string; chapter?: string
  bank?: boolean; archived?: boolean; by?: string; at?: string
  /** drafted by the simulated smart builder — must be reviewed by a person before use */ aiDraft?: boolean; tags?: string[]; difficulty?: 1 | 2 | 3
}
export interface Competition {
  id: string; title: string; desc?: string; cover?: ImgRef; subject?: string; book?: string; chapter?: string
  familyIds?: string[]; classIds?: string[]
  questions: Question[]; date: string; open: string; close: string; attempts: number
  status: 'draft' | 'review' | 'scheduled' | 'cancelled' | 'archived'; resultsPublished?: boolean
  owner: string; by: string; at: string; version: number; log: { at: string; by: string; what: string }[]
}
export interface Attempt {
  id: string; compId: string; memberId: string; answers: Record<string, string[]>; order: string[]
  startedAt: string; savedAt?: string; submittedAt?: string; auto?: boolean
  score?: number; max?: number; pct?: number; correct?: number; reward?: number; rewardNote?: string; txId?: string; gradedVersion?: number
}
export interface CompConfig {
  enabled: boolean; open: string; close: string; days: number[]; tz: string
  questions: number; attempts: number; resume: boolean; navigate: boolean; change: boolean; shuffleQ: boolean; shuffleOpts: boolean
  passPct: number; multiScoring: 'all' | 'partial'; rounding: 'floor' | 'round'
  rewardMode: 'proportional' | 'fixed' | 'completion'; maxReward: number; fixedReward: number; completionReward: number; minPctForReward: number
  dailyCap: number; weeklyCap: number; monthlyCap: number
  showScore: 'immediate' | 'after_close'; reveal: 'after_close' | 'published' | 'never'; explanations: boolean; perQuestion: boolean
  reminderMin: number; approval: boolean; autoSubmit: boolean
}

/* ===== member-level exceptions (استثناءات المخدوم) ===== */
export interface MemberException {
  id: string; memberId: string; version: number
  attendance: boolean; tokens: boolean; fullCash: boolean
  reasonId: string; note?: string
  duration: 'manual' | 'year' | 'range' | 'event'; from: string; to?: string; eventId?: string
  status: 'pending' | 'active' | 'revoked' | 'rejected'
  by: string; at: string; updatedBy: string; updatedAt: string; approvedBy?: string
  revokedBy?: string; revokedAt?: string; expiredLogged?: boolean; reminded?: boolean
  history: { at: string; by: string; what: string; old?: string; new?: string }[]
}
export interface ExcReason { id: string; label: string; sensitive: boolean; active: boolean }
export interface ExcConfig {
  enabled: boolean; allowAttendance: boolean; allowTokens: boolean; allowFullCash: boolean
  defaultDuration: MemberException['duration']; requireReason: boolean; requireApproval: boolean
  servantRequests: boolean; bulk: boolean; eventSpecific: boolean; reminderDays: number; voluntaryTokens: boolean
  familyApproval: Record<string, boolean>
}
export interface BookingDecision {
  exceptionId?: string; exceptionVersion?: number; eventException?: boolean
  attendanceExempt: boolean; tokenExempt: boolean; eventMin: number; effectiveMin: number; at: string
}

/* ===== individual permissions ===== */
export interface PermOverride { perm: string; mode: 'allow' | 'deny'; until?: string; familyId?: string; classId?: string; by: string; at: string; reason: string }
/** a custom role granted to a staff account, optionally limited to a family or class and an end date */
export interface RoleAssignment { roleId: string; familyId?: string; classId?: string; until?: string; by: string; at: string }
export interface CustomRole { id: string; label: string; desc?: string; perms: string[]; base?: Role; active: boolean; by: string; at: string; version: number; history: { at: string; by: string; what: string }[] }
/* ===== versioned token rules ===== */
export interface TokenRule {
  id: string; key: ActivityKey; name: string; families: string[]; classes: string[]; amount: number
  method: 'fixed' | 'time'; conditions?: string; from: string; to?: string
  limits: { day?: number; week?: number; month?: number; quarter?: number; year?: number }
  /** amount caps (tokens per period) — separate from frequency limits */ maxAmount?: { week?: number; month?: number; year?: number }
  /** explicitly disabled earning activity: no reward and no fallback to an older/church rule */ disabled?: boolean
  approval: boolean; version: number; status: 'active' | 'inactive' | 'draft'; /** previous version record (closed the day before this one starts) */ prev?: string
  history: { at: string; by: string; what: string; version: number; amount: number }[]
}

/* ===== TOKEN Live ===== */
export type LiveStatus = 'draft' | 'review' | 'approved' | 'scheduled' | 'waiting' | 'countdown' | 'live' | 'paused' | 'grading' | 'finished' | 'published' | 'cancelled' | 'archived'
export interface LiveRun { scoring?: ScoringMode; teams?: { id: string; name: string; memberIds: string[]; color?: string }[]; t0: number; pausedMs: number; pausedAt?: number; skips: Record<number, { e: number; reason: string; by: string }>; next: Record<number, number>; sims: number; endedAt?: number }
export interface LiveResult { memberId: string; name: string; sim: boolean; winner?: boolean; correct: number; answered: number; totalMs: number; points: number; rank: number; reward: number }
export interface LiveComp {
  id: string; title: string; desc?: string; familyIds: string[]; classIds: string[]
  startAt: string; waitMin: number; lateJoin: boolean
  questions: Question[]; timeSec: number; perQ?: Record<string, number>; revealSec: number; transitionSec: number; countdownSec: number
  mode: 'auto' | 'host'; reward: { first: number; second: number; third: number; participation: number }; celebrate: boolean
  status: LiveStatus; owner: string; by: string; at: string; version: number; log: { at: string; by: string; what: string }[]
  run?: LiveRun; results?: LiveResult[]; rewardTx?: Record<string, string>; publishedAt?: string; invalid?: string[]
  /** 0.16 competition room: 6-digit code (unique among active rooms), lock, capacity, who participants see, removed participants */
  room?: LiveRoom; cover?: ImgRef; sound?: boolean
  /** 0.16.1 how the devices talk: online (internet), lan (a local network/router in the church, no internet), offline (individual, preloaded on each phone — no live sync between phones) */
  runMode?: 'online' | 'lan' | 'offline'
  /** TOKEN Teams: assignment editable before start, frozen into run.teams at start */ teams?: { id: string; name: string; memberIds: string[]; color?: string }[]; teamTx?: Record<string, string>; /** proposed default false: absent assigned members are not rewarded */ teamRewardAbsent?: boolean
  /** result privacy (§213): winners are announced only after «إعلان الفايزين», and only the names of winners who agreed */ winnersPublic?: boolean; winnerConsent?: Record<string, boolean>
  /** scoring mode chosen before start and frozen into run.scoring when the competition starts */ scoring?: ScoringMode
}
export type ScoringMode = 'accuracy_speed' | 'accuracy' | 'points'
export interface LiveRoom { code: string; locked?: boolean; capacity?: number; showNames?: 'first' | 'count'; kicked?: { memberId: string; reason: string; by: string; at: string }[] }
export interface LiveJoin { compId: string; memberId: string; at: number; sim?: boolean; name?: string; /** 0.16 */ ready?: boolean; offline?: boolean }
export interface LiveAnswer { compId: string; memberId: string; idx: number; choice: string[]; ms: number; at: number }
export interface FamComp { daily: boolean; dailyOpen?: string; dailyClose?: string; live: boolean; liveTime: number; liveReward: number; liveParticipation: number; celebrate: boolean; sims: boolean }

/* ===== Bible reading plans ===== */
export interface PlanItem { id: string; date: string; ref: string; note?: string; question?: { text: string; options: { id: string; text: string }[]; correct: string[]; explanation?: string } }
export interface ReadingPlan {
  id: string; title: string; desc?: string; period: 'daily' | 'weekly' | 'monthly'; familyIds: string[]; classIds: string[]
  from: string; to: string; items: PlanItem[]; reminders: { on: boolean; time: string }; reward: boolean
  status: 'draft' | 'active' | 'archived'; by: string; at: string; log: { at: string; by: string; what: string }[]
}
export interface PracticeEntry { id: string; memberId: string; qid: string; at: string; session: string; topic: string; correct: boolean }
export interface PlanProgress { planId: string; itemId: string; memberId: string; at: string; answer?: string[]; correct?: boolean; txId?: string; tokens: number }

/* ===== structured addresses ===== */
/** a saved location for an organisational entity (church, family meeting place, event venue / trip destination) */
export interface Loc { label: string; line?: string; lat?: number; lng?: number; placeId?: string; mapsLink?: string; source?: 'search' | 'pin' | 'current' | 'link' | 'manual'; updatedBy?: string; updatedAt?: string }
/** §91 pastoral visit: planned by an authorized servant; the outcome is recorded by a person — no tracking */
export interface VisitPlan { id: string; memberId: string; by: string; at: string; date: string; purpose: string; status: 'scheduled' | 'done' | 'cancelled'; outcome?: string; nextFollowUp?: string; doneAt?: string; cancelWhy?: string }
export interface Address {
  /** §89 (0.14) */ country?: string; postal?: string
  governorate: string; city: string; district: string; street: string; building?: string; floor?: string; apartment?: string; landmark?: string; notes?: string
  lat?: number; lng?: number; placeId?: string; mapsLink?: string; source?: 'search' | 'pin' | 'current' | 'link' | 'manual'; updatedBy?: string; updatedAt?: string
}

/* ===== accounts, invitations, data migration ===== */
export interface Invite { id: string; /** account id (member or staff) */ memberId: string; /** activation = first password, reset = password recovery */ purpose?: 'activation' | 'reset'; token: string; createdAt: string; expiresAt: string; usedAt?: string; status: 'created' | 'sent' | 'failed' | 'activated' | 'expired' | 'revoked'; attempts: number; lastError?: string; by: string; template?: string; /** §96 (0.14) */ recipient?: 'member' | 'guardian' | 'staff'; lastSentAt?: string }
export interface ImportRun { id: string; at: string; by: string; source: string; total: number; created: number; updated: number; skipped: number; errors: { row: number; name: string; msg: string }[]; failedRows: Record<string, string>[] }
/* ===== notifications & devices ===== */
export type NotifCat = 'tokens' | 'bookings' | 'payments' | 'competitions' | 'live' | 'plans' | 'followups' | 'approvals' | 'system' | 'updates'
export interface Device { id: string; userId: string; name: string; platform: 'android' | 'ios' | 'web'; permission: 'default' | 'granted' | 'denied'; registeredAt: string; lastSeen: string; current?: boolean; loggedOut?: boolean }
export interface NotifPrefs { cats: Partial<Record<NotifCat, boolean>>; sound: boolean; preview: 'full' | 'hidden' }
/* ===== app updates (Shorebird-style patches + store releases) ===== */
export interface Release { id: string; version: string; kind: 'patch' | 'store' | 'config'; notes: string; mandatory: boolean; minVersion?: string; platform?: 'android' | 'ios' | 'both'; build?: number; env?: 'staging' | 'production'; urgency?: 'security' | 'feature' | 'ui'; status: 'draft' | 'rolling' | 'released' | 'rolled_back'; rollout: number; at: string; by: string }
export interface ClientState { version: string; patch: number; update: { state: 'idle' | 'checking' | 'none' | 'available' | 'downloading' | 'ready' | 'failed' | 'store_required' | 'deferred' | 'offline'; progress: number; releaseId?: string; error?: string; deferredWhy?: string; urgent?: boolean; skipped?: string; /** §87 (0.14) «update completed» notice after a restart */ completed?: string } }

/* ===== account recovery ===== */
export interface RecoveryRequest { id: string; accountId: string; by: string; at: string; note: string; status: 'requested' | 'issued' | 'rejected'; decidedBy?: string; decidedAt?: string; inviteId?: string }
/** simulated messages delivered to an account's verified contact (stands in for WhatsApp/SMS; never a real message) */
export interface InboxMsg { id: string; to: string; at: string; channel: 'whatsapp' | 'sms'; text: string; link?: string; purpose: 'activation' | 'reset' | 'notice' }
/** account closure / personal data deletion review (no automatic forfeiture of tokens) */
export interface DeletionRequest { id: string; memberId: string; by: string; at: string; reason: string; status: 'requested' | 'approved' | 'rejected' | 'settling' | 'closed'; reviewer?: string; /** D58: access closed while financial obligations stay open; final closure (anonymization) only after settlement */ accessClosedAt?: string; decidedBy?: string; decidedAt?: string; note?: string; settlement?: 'retain' | 'keep_balance' | 'refund_cash' | 'pending_owner'; settlementNote?: string; snapshot?: { available: number; reserved: number; pendingWithdrawals: number; openBookings: number; reconcileOpen?: number; cashDue?: number } }
