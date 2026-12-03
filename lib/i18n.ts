import type { Language } from './types';

export interface TranslationDict {
  dir: 'ltr' | 'rtl';
  navSprint: string;
  navSprintShort: string;
  navBacklog: string;
  navRoadmap: string;
  navTeam: string;
  navSettings: string;
  roleLead: string;
  btnFilter: string;
  btnNewTask: string;
  btnNewShort: string;
  btnSave: string;
  btnSaveShort: string;
  btnCancel: string;
  btnCreate: string;
  btnPost: string;
  colBacklog: string;
  colTodo: string;
  colProgress: string;
  colReview: string;
  colDone: string;
  tagUrgent: string;
  tagBug: string;
  tagVerified: string;
  tagReady: string;
  tagStandard: string;
  tagNeedsTriage: string;
  // Active Sprint
  sprintTitle: string;
  sprintSubtitlePrefix: string;
  sprintSubtitleSuffix: string;
  sprintProgressLabel: string;
  sprintProgressBasisLabel: string;
  progressPtsShort: string;
  progressTasksShort: string;
  progressPtsUnit: string;
  progressTasksUnit: string;
  // Backlog Grooming
  backlogTitle: string;
  mReady: string;
  mEstimate: string;
  mCapacity: string;
  mUnassigned: string;
  queueTitle: string;
  tabAll: string;
  tabUnestimated: string;
  tabReady: string;
  upcomingTitle: string;
  committedLoad: string;
  addToSprint25: string;
  estimateAction: string;
  // Sprint Planning
  planningTitle: string;
  goalLabel: string;
  capacityLabel: string;
  startSprint: string;
  sprintStarted: string;
  committedTitle: string;
  candidatesTitle: string;
  teamCapTitle: string;
  commitAction: string;
  removeAction: string;
  // Team
  teamTitle: string;
  mContrib: string;
  mProgress: string;
  mReview: string;
  mDone: string;
  tableTitle: string;
  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  secCadence: string;
  secFocus: string;
  secDanger: string;
  btnArchive: string;
  lblDuration: string;
  lblCapacity: string;
  lblRequireEst: string;
  lblAutoArchive: string;
  lblStandup: string;
  lblBlocker: string;
  lblMute: string;
  // Modal & Drawer
  modalTitle: string;
  lblTitle: string;
  lblDesc: string;
  lblStatus: string;
  lblSignal: string;
  lblAssignee: string;
  lblEstimate: string;
  lblSprint: string;
  secDesc: string;
  secChecklist: string;
  secActivity: string;
  unassigned: string;
  unscoped: string;
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    dir: 'ltr',
    navSprint: 'Active sprint',
    navSprintShort: 'Sprint',
    navBacklog: 'Backlog',
    navRoadmap: 'Roadmap',
    navTeam: 'Team',
    navSettings: 'Settings',
    roleLead: 'Engineering Lead',
    btnFilter: 'Filter',
    btnNewTask: 'New task',
    btnNewShort: 'New',
    btnSave: 'Save changes',
    btnSaveShort: 'Save',
    btnCancel: 'Cancel',
    btnCreate: 'Create task',
    btnPost: 'Post',
    colBacklog: 'Backlog',
    colTodo: 'To do',
    colProgress: 'In progress',
    colReview: 'Review',
    colDone: 'Done',
    tagUrgent: 'Urgent',
    tagBug: 'Bug',
    tagVerified: 'Verified',
    tagReady: 'Ready',
    tagStandard: 'Standard',
    tagNeedsTriage: 'Needs triage',
    sprintTitle: 'Sprint 24: Core Updates',
    sprintSubtitlePrefix: 'tasks in sprint',
    sprintSubtitleSuffix: 'Ends Dec 12',
    sprintProgressLabel: 'Sprint 24 completion',
    sprintProgressBasisLabel: 'Completion metric',
    progressPtsShort: 'Pts',
    progressTasksShort: 'Tasks',
    progressPtsUnit: 'pts',
    progressTasksUnit: 'tasks',
    backlogTitle: 'Backlog grooming',
    mReady: 'Ready for sprint',
    mEstimate: 'Needs estimate',
    mCapacity: 'Sprint 25 capacity',
    mUnassigned: 'Unassigned',
    queueTitle: 'Backlog queue',
    tabAll: 'All',
    tabUnestimated: 'Unestimated',
    tabReady: 'Ready',
    upcomingTitle: 'Sprint 25 · Upcoming',
    committedLoad: 'Committed load',
    addToSprint25: 'Add to Sprint 25',
    estimateAction: 'Estimate',
    planningTitle: 'Sprint 25 planning',
    goalLabel: 'Sprint 25 goal',
    capacityLabel: 'Capacity',
    startSprint: 'Start Sprint 25',
    sprintStarted: 'Sprint 25 active',
    committedTitle: 'Committed to Sprint 25',
    candidatesTitle: 'Ready in backlog',
    teamCapTitle: 'Team capacity',
    commitAction: 'Commit',
    removeAction: 'Remove',
    teamTitle: 'Team workload',
    mContrib: 'Active contributors',
    mProgress: 'In progress',
    mReview: 'Awaiting review',
    mDone: 'Sprint 24 completed',
    tableTitle: 'Workload & delivery output',
    settingsTitle: 'Workspace settings',
    settingsSubtitle: 'Sprint Blitz · Core Engineering',
    secCadence: 'Sprint cadence & estimation',
    secFocus: 'Notifications & focus',
    secDanger: 'Danger zone',
    btnArchive: 'Archive workspace',
    lblDuration: 'Sprint duration',
    lblCapacity: 'Default team capacity',
    lblRequireEst: 'Require estimate before sprint commit',
    lblAutoArchive: 'Auto-archive completed tasks',
    lblStandup: 'Daily standup digest',
    lblBlocker: 'Urgent blocker alerts',
    lblMute: 'Mute unassigned backlog updates',
    modalTitle: 'New task',
    lblTitle: 'Task title',
    lblDesc: 'Description',
    lblStatus: 'Status',
    lblSignal: 'Signal',
    lblAssignee: 'Assignee',
    lblEstimate: 'Estimate',
    lblSprint: 'Sprint',
    secDesc: 'Description',
    secChecklist: 'Checklist',
    secActivity: 'Activity',
    unassigned: 'Unassigned',
    unscoped: 'Unscoped',
  },
  fr: {
    dir: 'ltr',
    navSprint: 'Sprint actif',
    navSprintShort: 'Sprint',
    navBacklog: 'Backlog',
    navRoadmap: 'Feuille de route',
    navTeam: 'Équipe',
    navSettings: 'Paramètres',
    roleLead: 'Responsable ingénierie',
    btnFilter: 'Filtrer',
    btnNewTask: 'Nouvelle tâche',
    btnNewShort: 'Nouveau',
    btnSave: 'Enregistrer',
    btnSaveShort: 'Enregistrer',
    btnCancel: 'Annuler',
    btnCreate: 'Créer la tâche',
    btnPost: 'Publier',
    colBacklog: 'Backlog',
    colTodo: 'À faire',
    colProgress: 'En cours',
    colReview: 'Revue',
    colDone: 'Terminé',
    tagUrgent: 'Urgent',
    tagBug: 'Bogue',
    tagVerified: 'Vérifié',
    tagReady: 'Prête',
    tagStandard: 'Standard',
    tagNeedsTriage: 'À trier',
    sprintTitle: 'Sprint 24 : Mises à jour',
    sprintSubtitlePrefix: 'tâches dans le sprint',
    sprintSubtitleSuffix: 'Fin le 12 déc.',
    sprintProgressLabel: 'Avancement Sprint 24',
    sprintProgressBasisLabel: 'Base de calcul',
    progressPtsShort: 'Pts',
    progressTasksShort: 'Tâches',
    progressPtsUnit: 'pts',
    progressTasksUnit: 'tâches',
    backlogTitle: 'Affinage du backlog',
    mReady: 'Prêtes pour sprint',
    mEstimate: 'À estimer',
    mCapacity: 'Capacité Sprint 25',
    mUnassigned: 'Non assignées',
    queueTitle: 'File du backlog',
    tabAll: 'Tout',
    tabUnestimated: 'Non estimées',
    tabReady: 'Prêtes',
    upcomingTitle: 'Sprint 25 · À venir',
    committedLoad: 'Charge engagée',
    addToSprint25: 'Ajouter au Sprint 25',
    estimateAction: 'Estimer',
    planningTitle: 'Planification Sprint 25',
    goalLabel: 'Objectif Sprint 25',
    capacityLabel: 'Capacité',
    startSprint: 'Démarrer Sprint 25',
    sprintStarted: 'Sprint 25 actif',
    committedTitle: 'Engagées dans Sprint 25',
    candidatesTitle: 'Prêtes dans le backlog',
    teamCapTitle: 'Capacité équipe',
    commitAction: 'Engager',
    removeAction: 'Retirer',
    teamTitle: 'Charge de l’équipe',
    mContrib: 'Contributeurs actifs',
    mProgress: 'En cours',
    mReview: 'En revue',
    mDone: 'Terminées (Sprint 24)',
    tableTitle: 'Charge et livrables',
    settingsTitle: 'Paramètres de l’espace',
    settingsSubtitle: 'Sprint Blitz · Ingénierie principale',
    secCadence: 'Cadence et estimation',
    secFocus: 'Notifications et concentration',
    secDanger: 'Zone de danger',
    btnArchive: 'Archiver l’espace',
    lblDuration: 'Durée du sprint',
    lblCapacity: 'Capacité par défaut',
    lblRequireEst: 'Estimation requise avant engagement',
    lblAutoArchive: 'Archiver les tâches terminées',
    lblStandup: 'Résumé quotidien',
    lblBlocker: 'Alertes bloquants urgents',
    lblMute: 'Couper les mises à jour non assignées',
    modalTitle: 'Nouvelle tâche',
    lblTitle: 'Titre de la tâche',
    lblDesc: 'Description',
    lblStatus: 'Statut',
    lblSignal: 'Signal',
    lblAssignee: 'Assigné à',
    lblEstimate: 'Estimation',
    lblSprint: 'Sprint',
    secDesc: 'Description',
    secChecklist: 'Liste de contrôle',
    secActivity: 'Activité',
    unassigned: 'Non assigné',
    unscoped: 'Non estimé',
  },
  ar: {
    dir: 'rtl',
    navSprint: 'السبرنت النشط',
    navSprintShort: 'السبرنت',
    navBacklog: 'قائمة الانتظار',
    navRoadmap: 'خارطة الطريق',
    navTeam: 'الفريق',
    navSettings: 'الإعدادات',
    roleLead: 'قائدة الهندسة',
    btnFilter: 'تصفية',
    btnNewTask: 'مهمة جديدة',
    btnNewShort: 'جديد',
    btnSave: 'حفظ التغييرات',
    btnSaveShort: 'حفظ',
    btnCancel: 'إلغاء',
    btnCreate: 'إنشاء مهمة',
    btnPost: 'نشر',
    colBacklog: 'الانتظار',
    colTodo: 'للتنفيذ',
    colProgress: 'قيد العمل',
    colReview: 'مراجعة',
    colDone: 'مكتمل',
    tagUrgent: 'عاجل',
    tagBug: 'خلل',
    tagVerified: 'مُتحقق',
    tagReady: 'جاهز',
    tagStandard: 'عادي',
    tagNeedsTriage: 'يحتاج فرزاً',
    sprintTitle: 'سبرنت ٢٤: التحديثات الأساسية',
    sprintSubtitlePrefix: 'مهمة في السبرنت',
    sprintSubtitleSuffix: 'ينتهي ١٢ ديسمبر',
    sprintProgressLabel: 'تقدم سبرنت ٢٤',
    sprintProgressBasisLabel: 'مقياس الإنجاز',
    progressPtsShort: 'نقاط',
    progressTasksShort: 'مهام',
    progressPtsUnit: 'نقطة',
    progressTasksUnit: 'مهمة',
    backlogTitle: 'تهيئة قائمة الانتظار',
    mReady: 'جاهز للسبرنت',
    mEstimate: 'يحتاج تقديراً',
    mCapacity: 'سعة سبرنت ٢٥',
    mUnassigned: 'غير معين',
    queueTitle: 'قائمة الانتظار',
    tabAll: 'الكل',
    tabUnestimated: 'غير مقدّر',
    tabReady: 'جاهز',
    upcomingTitle: 'سبرنت ٢٥ · القادم',
    committedLoad: 'الحمل الملتزم',
    addToSprint25: 'إضافة لسبرنت ٢٥',
    estimateAction: 'تقدير',
    planningTitle: 'تخطيط سبرنت ٢٥',
    goalLabel: 'هدف سبرنت ٢٥',
    capacityLabel: 'السعة',
    startSprint: 'بدء سبرنت ٢٥',
    sprintStarted: 'سبرنت ٢٥ نشط',
    committedTitle: 'المهام الملتزمة بسبرنت ٢٥',
    candidatesTitle: 'جاهزة في الانتظار',
    teamCapTitle: 'سعة الفريق',
    commitAction: 'التزام',
    removeAction: 'إزالة',
    teamTitle: 'عبء عمل الفريق',
    mContrib: 'المساهمون النشطون',
    mProgress: 'قيد العمل',
    mReview: 'بانتظار المراجعة',
    mDone: 'مكتمل (سبرنت ٢٤)',
    tableTitle: 'توزيع العمل والإنجاز',
    settingsTitle: 'إعدادات مساحة العمل',
    settingsSubtitle: 'سبرنت بليتز · الهندسة الأساسية',
    secCadence: 'إيقاع السبرنت والتقدير',
    secFocus: 'الإشعارات والتركيز',
    secDanger: 'منطقة الخطر',
    btnArchive: 'أرشفة المساحة',
    lblDuration: 'مدة السبرنت',
    lblCapacity: 'السعة الافتراضية للفريق',
    lblRequireEst: 'إلزام التقدير قبل الالتزام بالسبرنت',
    lblAutoArchive: 'أرشفة المهام المكتملة تلقائياً',
    lblStandup: 'ملخص الوقوف اليومي',
    lblBlocker: 'تنبيهات العوائق العاجلة',
    lblMute: 'كتم تحديثات المهام غير المعينة',
    modalTitle: 'مهمة جديدة',
    lblTitle: 'عنوان المهمة',
    lblDesc: 'الوصف',
    lblStatus: 'الحالة',
    lblSignal: 'الأولوية',
    lblAssignee: 'المسؤول',
    lblEstimate: 'التقدير',
    lblSprint: 'السبرنت',
    secDesc: 'الوصف',
    secChecklist: 'قائمة المهام',
    secActivity: 'النشاط',
    unassigned: 'غير معين',
    unscoped: 'غير مقدّر',
  },
};
