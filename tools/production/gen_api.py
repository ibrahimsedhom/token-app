"""Generates docs/production/API_CONTRACTS.yaml (OpenAPI 3.1) from api_ops.py + schema.py."""
import os, sys, re, yaml
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
from api_ops import OPS
from schema import T
from gen_db import parse
OUT = os.path.join(here, '..', '..', 'docs', 'production', 'API_CONTRACTS.yaml')
tables = {t['name']: t for t in T}
HIDE = {'password_hash','refresh_hash','token_hash','secret_enc','answer_key_enc','hash','prev_hash','signature','public_key','payload_hash','push_token_enc','variables_enc','church_id','row_version','created_by'}
SERVER = {'id','created_at','updated_at','status','church_id','created_by','row_version'}
def jtype(p):
    t = p['typ']
    if t == 'uuid': return {'type':'string','format':'uuid'}
    if t in ('int','smallint','bigint'): return {'type':'integer'}
    if t.startswith('numeric'): return {'type':'string','pattern':r'^\d+(\.\d{1,2})?$','description':'decimal as string'}
    if t == 'boolean': return {'type':'boolean'}
    if t == 'date': return {'type':'string','format':'date'}
    if t == 'timestamptz': return {'type':'string','format':'date-time'}
    if t == 'jsonb': return {'type':'object','additionalProperties':True}
    if t.endswith('[]'): return {'type':'array','items':{'type':'string'}}
    if t.startswith('char('): n=re.search(r'\d+',t).group(); return {'type':'string','pattern':f'^\\d{{{n}}}$'}
    return {'type':'string'}
def from_table(tn, mode='read'):
    props, req = {}, []
    for c in tables[tn]['cols']:
        p = parse(c)
        if p['name'] in HIDE: continue
        name = re.sub(r'_enc$', '', p['name'])
        if mode != 'read' and p['name'] in SERVER: continue
        s = jtype(p) if not p['name'].endswith('_enc') or p['typ'] != 'bytea' else {'type':'string','description':'decrypted only for callers with the field permission'}
        if p['ck']:
            m = re.search(r"in \((.*)\)", p['ck'])
            if m: s['enum'] = [x.strip().strip("'") for x in m.group(1).split(',')]
        if p['desc'] and 'description' not in s: s['description'] = p['desc'][:200]
        camel = re.sub(r'_(\w)', lambda m: m.group(1).upper(), name)
        props[camel] = s
        if p['nn'] and mode == 'input' and p['name'] not in SERVER and not p['df']: req.append(camel)
        if mode == 'read' and p['nn']: req.append(camel)
    out = {'type':'object','properties':props}
    if req: out['required'] = req
    if mode == 'patch': out['minProperties'] = 1
    return out
ENT = dict(Church='churches', Service='services', Family='families', ClassRoom='classes', Location='locations', Member='members', Staff='staff', Address='addresses',
  Registration='registration_requests', MemberException='member_exceptions', Device='devices', Invite='invites', RecoveryRequest='recovery_requests', AccountClosure='account_closures',
  Role='custom_roles', PermissionOverride='permission_overrides', RoleAssignment='role_assignments', AttendanceSession='attendance_sessions', AttendanceCorrection='attendance_corrections',
  TokenRule='token_rules', LedgerEntry='ledger_entries', Withdrawal='withdrawals', Reconciliation='reconciliation_items', Budget='budgets', Event='events', Booking='bookings', Payment='payments',
  Followup='followups', Visit='pastoral_visits', ReadingPlan='reading_plans', ReadingProgress='reading_progress', ContentItem='content_items', Question='questions', Competition='competitions',
  Attempt='attempts', LiveCompetition='live_competitions', LiveRoom='live_rooms', ConsentEvent='consent_events', Template='message_templates', FileObject='files', ImportRun='import_runs',
  ExportJob='export_jobs', Release='app_releases', FeatureFlag='feature_flags', Setting='settings', AuditEntry='audit_log', Notification='notifications', NotificationPrefs='notification_prefs',
  PrivilegedAccess='privileged_access_grants', SyncConflict='sync_conflicts', OfflineReview='offline_review_items', OrgHistory='org_history', AbsenceAlert='absence_alerts',
  Assignment='staff_assignments', MfaFactor='mfa_factors', Outbound='outbound_messages', Practice='practice_entries', Attendance='attendance')
S = {}
for n, tn in ENT.items():
    S[n] = from_table(tn, 'read')
    S[n+'Input'] = from_table(tn, 'input')
    S[n+'Patch'] = from_table(tn, 'patch')
S['TokenRule']['properties']['versions'] = {'type':'array','items':from_table('token_rule_versions','read')}
S['TokenRuleVersionInput'] = from_table('token_rule_versions','input')
S['Question']['properties']['versions'] = {'type':'array','items':from_table('question_versions','read'),'description':'answerKey is returned only to comp.manage after review; never to participants'}
S['Event']['properties']['refundSteps'] = {'type':'array','items':from_table('event_refund_steps','read')}
S['Booking']['properties']['history'] = {'type':'array','items':from_table('booking_history','read')}
S['Followup']['properties']['edits'] = {'type':'array','items':from_table('followup_edits','read')}
S['Account'] = {'type':'object','required':['userId','username','status'],'properties':{'userId':{'type':'string','format':'uuid'},'username':{'type':'string'},'kind':{'type':'string','enum':['member','staff','super']},'status':{'type':'string','enum':['pending','active','suspended','closing','closed']},'lastLoginAt':{'type':'string','format':'date-time'},'mfaEnrolled':{'type':'boolean'},'personName':{'type':'string'},'scope':{'type':'string'}},'description':'Never contains a password, hash or reset link.'}
S['Problem'] = {'type':'object','description':'RFC 9457 problem details. Arabic message in `detail`, machine code in `code`.','required':['type','title','status','code'],
  'properties':{'type':{'type':'string','format':'uri'},'title':{'type':'string'},'status':{'type':'integer'},'detail':{'type':'string'},'instance':{'type':'string'},'code':{'type':'string','examples':['permission_denied','scope_denied','validation_failed','duplicate_operation','version_conflict','offline_expired','tenant_mismatch','rate_limited','obligations_open','cap_exceeded']},
  'errors':{'type':'array','items':{'type':'object','properties':{'field':{'type':'string'},'code':{'type':'string'},'message':{'type':'string'}}}},'traceId':{'type':'string'}}}
uuid = {'type':'string','format':'uuid'}
def obj(props, req=(), desc=None):
    o = {'type':'object','properties':props}
    if req: o['required'] = list(req)
    if desc: o['description'] = desc
    return o
S.update({
 'Reason': obj({'reason':{'type':'string','minLength':3,'maxLength':500}}, ['reason']),
 'Decision': obj({'outcome':{'type':'string','enum':['approve','reject','correction']},'reason':{'type':'string','maxLength':500}}, ['outcome']),
 'IdList': obj({'ids':{'type':'array','items':uuid,'maxItems':500}}, ['ids']),
 'LoginRequest': obj({'username':{'type':'string','minLength':3,'maxLength':32},'password':{'type':'string','format':'password','writeOnly':True},'deviceId':uuid}, ['username','password']),
 'LoginResult': obj({'mfaRequired':{'type':'boolean'},'mfaChallengeId':{'type':'string'},'tokens':{'$ref':'#/components/schemas/TokenPair'},'mustChangePassword':{'type':'boolean'}}, ['mfaRequired']),
 'TokenPair': obj({'accessToken':{'type':'string','description':'JWT, 10 min, audience token-api'},'refreshToken':{'type':'string','description':'opaque, rotated on every use, stored in Keychain/Keystore'},'expiresIn':{'type':'integer'},'offlineUntil':{'type':'string','format':'date-time','description':'offline session expiry (D78)'}}, ['accessToken','refreshToken','expiresIn']),
 'MfaVerify': obj({'mfaChallengeId':{'type':'string'},'code':{'type':'string','pattern':r'^\d{6}$'},'webauthn':{'type':'object'}}, ['mfaChallengeId']),
 'MfaEnroll': obj({'kind':{'type':'string','enum':['totp','webauthn']},'label':{'type':'string'}}, ['kind']),
 'MfaFactorList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/MfaFactor'}}}),
 'RefreshRequest': obj({'refreshToken':{'type':'string'},'deviceId':uuid}, ['refreshToken','deviceId']),
 'ActivateRequest': obj({'token':{'type':'string'},'newPassword':{'type':'string','format':'password','writeOnly':True,'minLength':10}}, ['token','newPassword']),
 'ForgotRequest': obj({'username':{'type':'string'}}, ['username']),
 'ResetRequest': obj({'token':{'type':'string'},'newPassword':{'type':'string','format':'password','writeOnly':True,'minLength':10}}, ['token','newPassword']),
 'ChangePassword': obj({'currentPassword':{'type':'string','format':'password','writeOnly':True},'newPassword':{'type':'string','format':'password','writeOnly':True,'minLength':10}}, ['currentPassword','newPassword']),
 'Me': obj({'userId':uuid,'username':{'type':'string'},'kind':{'type':'string'},'memberships':{'type':'array','items':obj({'churchId':uuid,'churchName':{'type':'string'},'role':{'type':'string'},'personId':uuid,'scopes':{'type':'array','items':{'type':'string'}}})},'permMode':{'type':'string','enum':['simple','advanced']}}, ['userId','username','memberships']),
 'PermissionSnapshot': obj({'version':{'type':'integer'},'issuedAt':{'type':'string','format':'date-time'},'expiresAt':{'type':'string','format':'date-time'},'permissions':{'type':'array','items':obj({'code':{'type':'string'},'scopeType':{'type':'string'},'scopeId':uuid,'until':{'type':'string','format':'date-time'}})},'signature':{'type':'string','description':'Ed25519 over the canonical JSON; verified on device'}}, ['version','permissions','signature','expiresAt']),
 'DeviceRegister': obj({'platform':{'type':'string','enum':['android','ios']},'model':{'type':'string'},'appVersion':{'type':'string'},'publicKey':{'type':'string','contentEncoding':'base64'},'attestation':{'type':'string','description':'Play Integrity / App Attest token (optional in Phase 1)'}}, ['platform','appVersion','publicKey']),
 'DeviceList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/Device'}}}),
 'PushToken': obj({'token':{'type':'string'},'provider':{'type':'string','enum':['fcm','apns']}}, ['token','provider']),
 'Operation': obj({'opId':uuid,'kind':{'type':'string','enum':['attendance.record','followup.create','visit.create','visit.update','award.create','withdrawal.request','payment.cash','reading.progress','attempt.submit','practice.answers','registration.create']},
   'createdAt':{'type':'string','format':'date-time','description':'device clock'},'monotonicMs':{'type':'integer','description':'elapsed since boot, to detect clock tampering'},'userId':uuid,'deviceId':uuid,'permissionSnapshotVersion':{'type':'integer'},'baseVersion':{'type':'integer'},'payload':{'type':'object'},'signature':{'type':'string','description':'Ed25519(device key) over canonical(opId, kind, userId, deviceId, createdAt, payloadHash)'}},
   ['opId','kind','createdAt','userId','deviceId','payload','signature']),
 'SyncPushRequest': obj({'operations':{'type':'array','maxItems':200,'items':{'$ref':'#/components/schemas/Operation'}}}, ['operations']),
 'SyncPushResult': obj({'results':{'type':'array','items':obj({'opId':uuid,'result':{'type':'string','enum':['applied','duplicate','rejected','conflict','retry']},'code':{'type':'string'},'detail':{'type':'string'},'entityId':uuid,'serverVersion':{'type':'integer'}},['opId','result'])},'permissionSnapshotVersion':{'type':'integer'},'checkpoint':{'type':'integer'}}, ['results']),
 'SyncPullResult': obj({'changes':{'type':'array','items':obj({'seq':{'type':'integer'},'entity':{'type':'string'},'id':uuid,'op':{'type':'string','enum':['upsert','delete']},'data':{'type':'object'}})},'nextCursor':{'type':'string'},'hasMore':{'type':'boolean'},'resetRequired':{'type':'boolean','description':'scope changed or checkpoint too old → full re-download of scope'}}, ['changes','hasMore']),
 'SyncStatus': obj({'lastPushAt':{'type':'string','format':'date-time'},'lastPullAt':{'type':'string','format':'date-time'},'rejected':{'type':'integer'},'openConflicts':{'type':'integer'},'offlineUntil':{'type':'string','format':'date-time'},'restricted':{'type':'boolean','description':'true after 7 days without sync (D78)'}}),
 'ConflictResolution': obj({'resolution':{'type':'string','enum':['keep_server','apply_client','merge']},'note':{'type':'string'}}, ['resolution']),
 'AttendanceInput': obj({'sessionId':uuid,'memberId':uuid,'method':{'type':'string','enum':['qr','manual']},'qrPayload':{'type':'string'},'reason':{'type':'string','description':'required for manual'},'recordedAt':{'type':'string','format':'date-time'},'opId':uuid}, ['sessionId','memberId','method','recordedAt']),
 'AttendanceResult': obj({'attendance':{'$ref':'#/components/schemas/Attendance'},'outcome':{'type':'string','enum':['recorded','already_recorded','review_required','rejected']},'reward':{'$ref':'#/components/schemas/LedgerEntry'}}, ['outcome']),
 'Wallet': obj({'memberId':uuid,'earned':{'type':'integer'},'spent':{'type':'integer'},'reserved':{'type':'integer'},'available':{'type':'integer','minimum':0},'yearEarned':{'type':'integer'},'annualCap':{'type':'integer','examples':[4000]},'withdrawableThisQuarter':{'type':'boolean'},'asOf':{'type':'string','format':'date-time'}}, ['memberId','earned','spent','reserved','available','asOf']),
 'QrPayload': obj({'payload':{'type':'string','description':'base64url(memberId, keyVersion, window, HMAC) — rotates every 30 s; verifiable offline with the class key set'},'validUntil':{'type':'string','format':'date-time'}}, ['payload','validUntil']),
 'KeySet': obj({'keys':{'type':'array','items':obj({'kid':{'type':'string'},'alg':{'type':'string'},'key':{'type':'string'},'validFrom':{'type':'string','format':'date-time'},'validTo':{'type':'string','format':'date-time'}})}}),
 'WithdrawalInput': obj({'memberId':uuid,'amount':{'type':'integer','minimum':1000},'opId':uuid}, ['memberId','amount']),
 'AwardInput': obj({'memberId':uuid,'activityKey':{'type':'string'},'note':{'type':'string'},'occurredAt':{'type':'string','format':'date-time'}}, ['memberId','activityKey']),
 'ReconcileInput': obj({'action':{'type':'string','enum':['resolve','waive']},'note':{'type':'string'}}, ['action','note']),
 'BookingInput': obj({'memberId':uuid,'tokens':{'type':'integer','minimum':0},'method':{'type':'string','enum':['cash','instapay']}}, ['memberId','tokens']),
 'PaymentInput': obj({'amountEgp':{'type':'string'},'method':{'type':'string','enum':['cash','instapay']},'reference':{'type':'string'},'evidenceFileId':uuid,'opId':uuid}, ['amountEgp','method']),
 'CollectorList': obj({'items':{'type':'array','items':obj({'classId':uuid,'primaryStaffId':uuid,'backupStaffId':uuid},['classId','primaryStaffId'])}}),
 'CorrectionInput': obj({'type':{'type':'string','enum':['cancel','time','activity','wrong']},'newTime':{'type':'string','format':'date-time'},'newSessionId':uuid,'reason':{'type':'string'}}, ['type','reason']),
 'TransferInput': obj({'personType':{'type':'string','enum':['member','staff']},'personId':uuid,'toClassId':uuid,'toFamilyId':uuid,'effectiveDate':{'type':'string','format':'date'},'reason':{'type':'string'}}, ['personType','personId','effectiveDate','reason']),
 'PromotionInput': obj({'familyId':uuid,'mode':{'type':'string','enum':['preview','apply']},'mapping':{'type':'array','items':obj({'fromClassId':uuid,'toClassId':uuid,'graduate':{'type':'boolean'}})}}, ['familyId','mode']),
 'PromotionResult': obj({'moved':{'type':'integer'},'graduated':{'type':'integer'},'warnings':{'type':'array','items':{'type':'string'}}}),
 'ServiceWizardInput': obj({'service':{'$ref':'#/components/schemas/ServiceInput'},'families':{'type':'array','items':{'$ref':'#/components/schemas/FamilyInput'}},'classes':{'type':'array','items':{'$ref':'#/components/schemas/ClassRoomInput'}},'adminStaffIds':{'type':'array','items':uuid}}, ['service']),
 'FamilyStructure': obj({'useClasses':{'type':'boolean'},'classAdmins':{'type':'boolean'},'coordinator':{'type':'boolean'},'multiAssign':{'type':'boolean'},'regApproval':{'type':'boolean'},'attCorrection':{'type':'string'},'attWindowHours':{'type':'integer'}}),
 'AssignmentInput': from_table('staff_assignments','input'),
 'RegistrationInput': obj({'familyId':uuid,'data':{'type':'object'}}, ['familyId','data']),
 'ExceptionInput': from_table('member_exceptions','input'),
 'ReasonList': obj({'items':{'type':'array','items':from_table('exception_reasons','read')}}),
 'InviteInput': obj({'purpose':{'type':'string','enum':['activation','reset']},'recipient':{'type':'string','enum':['member','guardian','staff']},'channel':{'type':'string','enum':['whatsapp','copy_link']},'templateId':uuid}, ['purpose','recipient','channel']),
 'BulkInviteInput': obj({'userIds':{'type':'array','items':uuid,'maxItems':500},'channel':{'type':'string','enum':['whatsapp','copy_link']},'templateId':uuid}, ['userIds','channel']),
 'BulkInviteResult': obj({'queued':{'type':'integer'},'skipped':{'type':'array','items':obj({'userId':uuid,'reason':{'type':'string','enum':['no_consent','suspended','already_active','no_phone']}})}}),
 'RecoveryInput': obj({'accountUserId':uuid,'note':{'type':'string'}}, ['accountUserId','note']),
 'ClosureDecision': obj({'outcome':{'type':'string','enum':['approve','reject']},'settlement':{'type':'string','enum':['retain','keep_balance','refund_cash','pending_owner']},'note':{'type':'string'}}, ['outcome','note']),
 'PermissionList': obj({'items':{'type':'array','items':from_table('permissions','read')}}),
 'RoleList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/Role'}}}),
 'RoleInput': obj({'label':{'type':'string'},'kind':{'type':'string','enum':['role','responsibility']},'description':{'type':'string'},'permissions':{'type':'array','items':{'type':'string'}}}, ['label','kind','permissions']),
 'RolePatch': obj({'label':{'type':'string'},'description':{'type':'string'},'permissions':{'type':'array','items':{'type':'string'}},'active':{'type':'boolean'}}),
 'EffectivePermissions': obj({'userId':uuid,'items':{'type':'array','items':obj({'code':{'type':'string'},'granted':{'type':'boolean'},'source':{'type':'string','enum':['role','custom_role','responsibility','allow','deny','locked','protected']},'scope':{'type':'string'},'until':{'type':'string','format':'date-time'}})}}),
 'OverrideInput': obj({'permission':{'type':'string'},'mode':{'type':'string','enum':['allow','deny']},'scopeType':{'type':'string'},'scopeId':uuid,'until':{'type':'string','format':'date-time'},'reason':{'type':'string'}}, ['permission','mode','reason']),
 'RoleAssignmentInput': obj({'customRoleId':uuid,'scopeType':{'type':'string'},'scopeId':uuid,'until':{'type':'string','format':'date-time'}}, ['customRoleId']),
 'PersonOption': obj({'id':uuid,'name':{'type':'string'},'className':{'type':'string'},'photoUrl':{'type':'string'},'status':{'type':'string'}}, ['id','name']),
 'MemberProfile': obj({'member':{'$ref':'#/components/schemas/Member'},'wallet':{'$ref':'#/components/schemas/Wallet'},'attendanceRate':{'type':'number'},'recentAttendance':{'type':'array','items':{'$ref':'#/components/schemas/Attendance'}},'followups':{'type':'array','items':{'$ref':'#/components/schemas/Followup'}},'hiddenFields':{'type':'array','items':{'type':'string'},'description':'fields withheld for lack of permission'}}),
 'OrgTree': obj({'church':{'$ref':'#/components/schemas/Church'},'services':{'type':'array','items':obj({'service':{'$ref':'#/components/schemas/Service'},'families':{'type':'array','items':obj({'family':{'$ref':'#/components/schemas/Family'},'classes':{'type':'array','items':{'$ref':'#/components/schemas/ClassRoom'}}})}})}}),
 'Branding': obj({'logoFileId':uuid,'coverFileId':uuid,'familyId':uuid,'name':{'type':'string'}}),
 'AdminInput': obj({'fullName':{'type':'string'},'username':{'type':'string'},'baseRole':{'type':'string','enum':['admin','super']},'churchId':uuid,'phone':{'type':'string'}}, ['fullName','username','baseRole']),
 'PrivilegedAccessInput': obj({'granteeUserId':uuid,'churchId':uuid,'scope':{'type':'string'},'reason':{'type':'string'}}, ['granteeUserId','churchId','scope','reason']),
 'FeatureFlagList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/FeatureFlag'}}}),
 'SecurityOverview': obj({'adminsWithoutMfa':{'type':'integer'},'lockedAccounts':{'type':'integer'},'activePrivilegedGrants':{'type':'integer'},'revokedDevices30d':{'type':'integer'}}),
 'ReleaseInput': from_table('app_releases','input'), 'ReleasePatch': from_table('app_releases','patch'),
 'ClientConfig': obj({'minSupportedVersion':{'type':'string'},'latestVersion':{'type':'string'},'securityMinimum':{'type':'boolean','description':'cannot be postponed (D50)'},'features':{'type':'object','additionalProperties':{'type':'boolean'}},'offlineWarnHours':{'type':'integer','default':24},'offlineRestrictDays':{'type':'integer','default':7}}, ['minSupportedVersion']),
 'TokenRuleInput': obj({'activityKey':{'type':'string'},'name':{'type':'string'},'scopeType':{'type':'string','enum':['church','family','class']},'scopeIds':{'type':'array','items':uuid},'requiresApproval':{'type':'boolean'},'firstVersion':{'$ref':'#/components/schemas/TokenRuleVersionInput'}}, ['activityKey','name','scopeType','scopeIds','firstVersion']),
 'TokenRuleList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/TokenRule'}}}),
 'Budget': from_table('budgets','read'),
 'FollowupReview': obj({'outcome':{'type':'string','enum':['ok','visit','escalate']},'note':{'type':'string'}}, ['outcome']),
 'Coordination': obj({'servants':{'type':'array','items':obj({'staffId':uuid,'name':{'type':'string'},'openFollowups':{'type':'integer'},'lastActivity':{'type':'string','format':'date-time'}})}}),
 'ReadingProgressInput': obj({'answer':{'type':'object'},'opId':uuid,'doneAt':{'type':'string','format':'date-time'}}),
 'QuestionStats': obj({'byType':{'type':'object','additionalProperties':{'type':'integer'}},'byDifficulty':{'type':'object','additionalProperties':{'type':'integer'}}}),
 'BibleSourceList': obj({'items':{'type':'array','items':from_table('bible_sources','read')}}),
 'FileRef': obj({'fileId':uuid}, ['fileId']),
 'AttemptStart': obj({'attemptId':uuid,'questions':{'type':'array','items':obj({'questionVersionId':uuid,'type':{'type':'string'},'text':{'type':'string'},'options':{'type':'array','items':{'type':'object'}},'mediaUrl':{'type':'string'}},['questionVersionId','type','text'])},'closesAt':{'type':'string','format':'date-time'}}, ['attemptId','questions','closesAt'], 'No answer keys, explanations or scores are included — offline packages contain the same data (keys never reach devices before close).'),
 'AttemptSubmit': obj({'answers':{'type':'array','items':obj({'questionVersionId':uuid,'answer':{'type':'object'},'answeredAt':{'type':'string','format':'date-time'}},['questionVersionId','answer'])},'submitMode':{'type':'string','enum':['manual','auto','offline']},'opId':uuid}, ['answers']),
 'ResultList': obj({'visibility':{'type':'string','enum':['own','aggregate','named']},'items':{'type':'array','items':obj({'memberId':uuid,'displayName':{'type':'string','description':'first name only on shared screens (D74)'},'score':{'type':'number'},'correct':{'type':'integer'},'rank':{'type':'integer'},'winner':{'type':'boolean'}})},'aggregate':{'type':'object'},'publishedAt':{'type':'string','format':'date-time'}}),
 'LearningSummary': obj({'streakDays':{'type':'integer'},'topics':{'type':'array','items':obj({'topic':{'type':'string'},'accuracy':{'type':'number'}})}}),
 'PracticeInput': obj({'topic':{'type':'string'},'count':{'type':'integer','maximum':30}}),
 'PracticeSession': obj({'sessionKey':{'type':'string'},'questions':{'type':'array','items':{'type':'object'}}}, desc='Practice questions may include answers (practice is unscored and private, D35).'),
 'PracticeAnswers': obj({'sessionKey':{'type':'string'},'answers':{'type':'array','items':obj({'questionId':uuid,'correct':{'type':'boolean'}})},'opId':uuid}, ['sessionKey','answers']),
 'LearningAnalytics': obj({'participation':{'type':'number'},'accuracyByTopic':{'type':'object'},'privacy':{'type':'string','const':'summaries_only'}}),
 'LiveRoomInput': obj({'capacity':{'type':'integer'},'showNames':{'type':'string','enum':['first','count']},'runMode':{'type':'string','enum':['online','lan']}}),
 'LiveJoin': obj({'code':{'type':'string','pattern':r'^\d{6}$'}}, ['code']),
 'LiveSessionTicket': obj({'liveCompetitionId':uuid,'wsUrl':{'type':'string','format':'uri'},'ticket':{'type':'string','description':'single-use, 60 s, bound to user+device'},'state':{'$ref':'#/components/schemas/LiveState'}}, ['liveCompetitionId','wsUrl','ticket']),
 'LiveControl': obj({'action':{'type':'string','enum':['start','pause','resume','skip','end','cancel']},'reason':{'type':'string'},'clientSeq':{'type':'integer'}}, ['action']),
 'LiveState': obj({'phase':{'type':'string','enum':['waiting','countdown','question','reveal','paused','finished','cancelled']},'questionIndex':{'type':'integer'},'questionEndsAt':{'type':'string','format':'date-time','description':'server clock'},'serverTime':{'type':'string','format':'date-time'},'participants':{'type':'integer'},'question':{'type':'object','description':'text and options only; correct option sent only in the reveal phase'},'seq':{'type':'integer'}}, ['phase','serverTime','seq']),
 'TeamList': obj({'items':{'type':'array','items':obj({'id':uuid,'name':{'type':'string'},'color':{'type':'string'},'memberIds':{'type':'array','items':uuid}})}}),
 'LanSessionInput': obj({'hostDeviceId':uuid,'rosterHash':{'type':'string'},'expiresAt':{'type':'string','format':'date-time'}}, ['hostDeviceId']),
 'LanSession': obj({'sessionId':uuid,'sessionKey':{'type':'string','description':'per-session key wrapped for the host device; questions only, no answer key unless the host is authorised to grade'},'roster':{'type':'array','items':{'$ref':'#/components/schemas/PersonOption'}}}),
 'LanUpload': obj({'answers':{'type':'array','items':obj({'memberId':uuid,'deviceId':uuid,'questionIndex':{'type':'integer'},'choice':{'type':'object'},'hostReceivedMs':{'type':'integer'},'signature':{'type':'string'}})},'hostSignature':{'type':'string'}}, ['answers','hostSignature']),
 'LiveServerMessage': obj({'type':{'type':'string','enum':['state','question','reveal','leaderboard','participant_joined','participant_removed','paused','resumed','finished','error','pong']},'seq':{'type':'integer'},'serverTime':{'type':'string','format':'date-time'},'data':{'type':'object'}}, ['type','seq','serverTime']),
 'LiveClientMessage': obj({'type':{'type':'string','enum':['hello','ready','answer','ping','resume']},'clientAnswerId':uuid,'questionIndex':{'type':'integer'},'choice':{'type':'object'},'lastSeq':{'type':'integer'}}, ['type']),
 'ConsentInput': from_table('consent_events','input'),
 'TemplateList': obj({'items':{'type':'array','items':{'$ref':'#/components/schemas/Template'}}}),
 'WebhookPayload': obj({'object':{'type':'string'},'entry':{'type':'array','items':{'type':'object'}}}),
 'UploadRequest': obj({'purpose':{'type':'string','enum':['member_photo','staff_photo','payment_evidence','cover','logo','question_media','import_file']},'mime':{'type':'string','enum':['image/jpeg','image/png','image/webp','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']},'bytes':{'type':'integer','maximum':10485760},'sha256':{'type':'string'},'subjectId':uuid}, ['purpose','mime','bytes','sha256']),
 'UploadTicket': obj({'fileId':uuid,'putUrl':{'type':'string','format':'uri'},'headers':{'type':'object'},'expiresAt':{'type':'string','format':'date-time'}}, ['fileId','putUrl','expiresAt']),
 'SignedUrl': obj({'url':{'type':'string','format':'uri'},'expiresAt':{'type':'string','format':'date-time'}}, ['url','expiresAt']),
 'ImportInput': obj({'source':{'type':'string','enum':['church_db','xlsx_fallback']},'connection':{'type':'string','description':'reference to a read-only source registered by an operator; never credentials in the request'},'fileId':uuid,'mapping':{'type':'object'}}, ['source']),
 'ExportInput': obj({'dataset':{'type':'string'},'fields':{'type':'array','items':{'type':'string'}},'filters':{'type':'object'},'format':{'type':'string','enum':['csv','xlsx','pdf','json']}}, ['dataset','fields','format']),
 'Report': obj({'key':{'type':'string'},'columns':{'type':'array','items':{'type':'string'}},'rows':{'type':'array','items':{'type':'array'}},'generatedAt':{'type':'string','format':'date-time'}}),
 'Dashboard': obj({'cards':{'type':'array','items':obj({'key':{'type':'string'},'value':{'type':'number'},'label':{'type':'string'}})},'tasks':{'type':'array','items':obj({'kind':{'type':'string'},'count':{'type':'integer'},'route':{'type':'string'}})}}),
 'DecisionList': obj({'items':{'type':'array','items':obj({'id':{'type':'string'},'title':{'type':'string'},'status':{'type':'string','enum':['confirmed','proposed','unresolved']},'choice':{'type':'string'}})}}),
})
used = set()
for o in OPS:
    for k in ('req','res'):
        if o[k]: used.add(o[k])
for u in sorted(used):
    if u in S: continue
    if u.endswith('Page') and u[:-4] in S:
        S[u] = obj({'items':{'type':'array','items':{'$ref':f'#/components/schemas/{u[:-4]}'}},'nextCursor':{'type':['string','null']}}, ['items'])
    elif u == 'PersonOptionPage' or u == 'StaffPage':
        pass
missing = [u for u in sorted(used) if u not in S]
alias = {'AuditPage':'AuditEntry','RegistrationPage':'Registration','ExceptionPage':'MemberException','AccountPage':'Account','AttendancePage':'Attendance','LedgerPage':'LedgerEntry','WithdrawalPage':'Withdrawal',
 'ReconciliationPage':'Reconciliation','FollowupPage':'Followup','AbsenceAlertPage':'AbsenceAlert','VisitPage':'Visit','QuestionPage':'Question','CompetitionPage':'Competition','PracticePage':'Practice',
 'NotificationPage':'Notification','ConsentPage':'ConsentEvent','OutboundPage':'Outbound','ImportPage':'ImportRun','ReleasePage':'Release','OrgHistoryPage':'OrgHistory','OfflineReviewPage':'OfflineReview',
 'SyncConflictPage':'SyncConflict','InvitePage':'Invite','AccountClosurePage':'AccountClosure','AttendanceSessionPage':'AttendanceSession','BookingPage':'Booking','ChurchPage':'Church','StaffPage':'Staff','PersonOptionPage':'PersonOption'}
for u in missing:
    if u in alias: S[u] = obj({'items':{'type':'array','items':{'$ref':f'#/components/schemas/{alias[u]}'}},'nextCursor':{'type':['string','null']}}, ['items'])
missing = [u for u in sorted(used) if u not in S]
assert not missing, missing

PARAMS = {
 'churchId': {'name':'churchId','in':'path','required':True,'schema':uuid,'description':'Tenant. Must be one of the caller\'s memberships (403 tenant_mismatch otherwise).'},
 'id': {'name':'id','in':'path','required':True,'schema':uuid},
 'cursor': {'name':'cursor','in':'query','schema':{'type':'string'},'description':'Opaque cursor from nextCursor'},
 'limit': {'name':'limit','in':'query','schema':{'type':'integer','minimum':1,'maximum':200,'default':50}},
 'q': {'name':'q','in':'query','schema':{'type':'string','maxLength':80},'description':'Search; Arabic-normalised (أ/إ/آ، ة/ه، ى/ي، diacritics)'},
 'filter': {'name':'filter','in':'query','style':'deepObject','explode':True,'schema':{'type':'object','additionalProperties':{'type':'string'}},'description':'e.g. filter[classId]=…&filter[status]=active'},
 'sort': {'name':'sort','in':'query','schema':{'type':'string','pattern':r'^-?[a-zA-Z]+(,-?[a-zA-Z]+)*$'}},
 'IdempotencyKey': {'name':'Idempotency-Key','in':'header','required':True,'schema':{'type':'string','format':'uuid'},'description':'UUIDv7 (the outbox opId for offline-capable writes). Same key + same body → stored response; same key + different body → 409.'},
 'IfMatch': {'name':'If-Match','in':'header','required':True,'schema':{'type':'string'},'description':'ETag = row_version; 412 when stale'},
 'DeviceId': {'name':'X-Device-Id','in':'header','required':True,'schema':uuid},
 'AppVersion': {'name':'X-App-Version','in':'header','schema':{'type':'string'}},
}
def resp(code, desc): return {'description':desc,'content':{'application/problem+json':{'schema':{'$ref':'#/components/schemas/Problem'}}}}
RESP = {'BadRequest':resp(400,'Malformed request'),'Unauthorized':resp(401,'Missing/expired token'),'Forbidden':resp(403,'Permission, scope, tenant or offline-restriction denial'),
 'NotFound':resp(404,'Not found or not visible in scope (no existence leak)'),'Conflict':resp(409,'Duplicate operation, idempotency mismatch, business conflict'),
 'PreconditionFailed':resp(412,'row_version changed'),'Unprocessable':resp(422,'Validation failed (errors[] per field)'),'TooMany':resp(429,'Rate limited (Retry-After header)'),
 'UpgradeRequired':resp(426,'Client below minimum supported version')}
paths = {}
for o in OPS:
    pth = o['path']
    params = []
    for pn in re.findall(r'\{(\w+)\}', pth):
        params.append({'$ref':f'#/components/parameters/{pn}'} if pn in ('churchId','id') else {'name':pn,'in':'path','required':True,'schema':(uuid if pn.endswith('Id') else {'type':'string'})})
    if 'P' in o['flags']: params += [{'$ref':'#/components/parameters/'+x} for x in ('cursor','limit','q','filter','sort')]
    if 'I' in o['flags']: params.append({'$ref':'#/components/parameters/IdempotencyKey'})
    if o['method'] == 'patch': params.append({'$ref':'#/components/parameters/IfMatch'})
    if o['perm'] != 'public': params.append({'$ref':'#/components/parameters/DeviceId'})
    d = {'operationId':o['id'],'tags':[o['tag']],'summary':o['summary'],
         'x-permission':o['perm'],'x-offline':('outbox' if 'O' in o['flags'] else ('read-cache' if o['method']=='get' else 'online-only')),
         'x-audited':'A' in o['flags'],'x-step-up-mfa':'S' in o['flags']}
    if params: d['parameters'] = params
    if o['perm'] == 'public': d['security'] = []
    if o['req']: d['requestBody'] = {'required':True,'content':{'application/json':{'schema':{'$ref':f'#/components/schemas/{o["req"]}'}}}}
    ok = '204' if not o['res'] else '201' if o['method']=='post' and o['id'].startswith(('create','register','issue','start','open','record','request')) else '200'
    r = {ok: {'description':'OK'} if ok=='204' else {'description':'OK','content':{'application/json':{'schema':{'$ref':f'#/components/schemas/{o["res"]}'}}}}}
    for c, n in (('400','BadRequest'),('401','Unauthorized'),('403','Forbidden'),('404','NotFound'),('409','Conflict'),('422','Unprocessable'),('426','UpgradeRequired'),('429','TooMany')):
        if o['perm']=='public' and c=='403': continue
        r[c] = {'$ref':f'#/components/responses/{n}'}
    if o['method']=='patch': r['412'] = {'$ref':'#/components/responses/PreconditionFailed'}
    d['responses'] = r
    paths.setdefault(pth, {})[o['method']] = d
paths['/c/{churchId}/live/{id}/ws'] = {'get':{'operationId':'liveWebSocket','tags':['Live'],'summary':'WebSocket upgrade for TOKEN Live (server-authoritative). Messages: LiveClientMessage ⇄ LiveServerMessage.',
 'x-permission':'comp.take (participant) / comp.host (host) / comp.view (screen)','x-offline':'online-only',
 'parameters':[{'$ref':'#/components/parameters/churchId'},{'$ref':'#/components/parameters/id'},{'name':'ticket','in':'query','required':True,'schema':{'type':'string'}}],
 'responses':{'101':{'description':'Switching Protocols'},'401':{'$ref':'#/components/responses/Unauthorized'},'403':{'$ref':'#/components/responses/Forbidden'}}}}
doc = {'openapi':'3.1.0',
 'info':{'title':'TOKEN Production API','version':'1.0.0-draft (0.17.0 engineering readiness)',
   'description':'Contract draft for the TOKEN production backend (NestJS modular monolith). Status: proposal for Product Owner review; NOT implemented. '
     'Generated by tools/production/gen_api.py from api_ops.py and schema.py.\n\n'
     'Conventions: base path /v1; JSON (UTF-8) camelCase; times ISO-8601 UTC; tenant-scoped paths /c/{churchId}; cursor pagination (limit ≤ 200); '
     'errors RFC 9457 application/problem+json with a machine `code`; optimistic concurrency with ETag/If-Match (row_version); every write that can be retried carries Idempotency-Key; '
     'offline-capable writes (x-offline: outbox) are also accepted inside POST /sync/push as signed operations; x-permission names the permission from the 110-permission catalogue, '
     'always evaluated server-side against scope (church → service → family → class → member). Versioning: URL major version (/v1); additive changes only within v1; '
     'breaking changes → /v2 with at least 6 months overlap and a minimum-supported-version gate (GET /app/config).'},
 'servers':[{'url':'https://api.token.example/v1','description':'production (placeholder — no domain purchased)'},{'url':'https://staging-api.token.example/v1','description':'staging (placeholder)'},{'url':'http://localhost:3000/v1','description':'local Docker Compose'}],
 'security':[{'bearerAuth':[]}],
 'tags':[{'name':t} for t in sorted({o['tag'] for o in OPS})],
 'paths':paths,
 'components':{'securitySchemes':{'bearerAuth':{'type':'http','scheme':'bearer','bearerFormat':'JWT','description':'Access token 10 min (EdDSA), audience token-api, claims: sub, sid, did (device), mfa, ver (permission snapshot). Refresh tokens are opaque and rotated.'}},
   'parameters':PARAMS,'responses':RESP,'schemas':dict(sorted(S.items()))}}
class D(yaml.SafeDumper):
    def ignore_aliases(self, data): return True
open(OUT,'w').write('# TOKEN Production API — OpenAPI 3.1 contract draft. GENERATED — edit tools/production/api_ops.py / gen_api.py, not this file.\n' + yaml.dump(doc, Dumper=D, allow_unicode=True, sort_keys=False, width=200))
print(len(OPS)+1, 'operations', len(paths), 'paths', len(S), 'schemas')
