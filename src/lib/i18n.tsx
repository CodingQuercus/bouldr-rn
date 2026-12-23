import { getLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'sv';
/** What the user picked in Settings. "system" follows the phone. */
export type LangPref = 'system' | Lang;

/** How long a route was a project before it was sent, as it ends a sentence. */
const afterEn = (days: number) => (days === 0 ? 'the same day' : days === 1 ? 'after 1 day' : `after ${days} days`);
const afterSv = (days: number) => (days === 0 ? 'samma dag' : days === 1 ? 'efter 1 dag' : `efter ${days} dagar`);

const en = {
  tabs: { projects: 'Projects', log: 'Log', settings: 'Settings' },
  common: {
    cancel: 'Cancel',
    done: 'Done',
    delete: 'Delete',
    untitled: 'Untitled',
    grade: (g: string) => `Grade ${g}`,
  },
  projects: {
    title: 'Projects',
    /** Follows the number on the summary card: "3 projects". */
    count: (n: number): string => (n === 1 ? 'project' : 'projects'),
    hardest: 'Hardest project',
    /** Read out for the big hold; it opens that route. */
    hardestA11y: (g: string) => `Hardest project: ${g}`,
    sortBy: 'Sort by',
    newest: 'Newest',
    hardestSort: 'Hardest',
    /** Under a project in the list: "15 attempts since Nov 24". */
    meta: (day: string, n: number) => (n === 0 ? `Since ${day}` : `${n === 1 ? '1 attempt' : `${n} attempts`} since ${day}`),
    emptyTitle: 'No projects yet',
    emptyBody: 'Save a route you want to send. A grade is enough. Name, notes and a photo are optional.',
    newRoute: 'New route',
    /** Only on an empty app: fills it with made-up routes to look around. */
    tryExamples: 'Try it with example routes',
    archived: 'Archived',
  },
  archived: {
    title: 'Archived',
    body: 'Projects the gym took down before you sent them. Open one to move it back.',
    empty: 'Nothing archived.',
    meta: (day: string, n: number) => (n === 0 ? `Taken down ${day}` : `Taken down ${day} after ${n === 1 ? '1 attempt' : `${n} attempts`}`),
  },
  log: {
    title: 'Log',
    sends: (n: number): string => (n === 1 ? 'send' : 'sends'),
    hardest: 'Hardest send',
    hardestA11y: (g: string) => `Hardest send: ${g}`,
    /** Read out for the all time / year / month control. */
    period: 'Period',
    allTime: 'All time',
    year: 'Year',
    month: 'Month',
    previous: 'Previous',
    next: 'Next',
    since: (day: string) => `Since ${day}`,
    nothingIn: (label: string, _month: boolean): string => `Nothing sent in ${label}.`,
    /** Under a send in the list: "Sent Dec 11 on attempt 36". */
    meta: (day: string, n: number) => (n === 0 ? `Sent ${day}` : n === 1 ? `Flash on ${day}` : `Sent ${day} on attempt ${n}`),
    emptyTitle: 'No sends yet',
    emptyBody: 'When you mark a project as sent it shows up here, grouped by month.',
    toProjects: 'Go to projects',
    perMonthTitle: 'Sends per month',
    /** Under the chart, when one month has the most sends: "Most in November: 5". */
    mostIn: (month: string, n: number) => `Most in ${month}: ${n}`,
    /** One row of the pyramid, read out: "Grade 6: 3 sent". */
    pyramidRow: (grade: string, sent: number): string => `${grade}: ${sent} sent`,
  },
  undo: {
    action: 'Undo',
    deleted: 'Route deleted',
    archived: 'Route archived',
    movedBack: 'Moved back to projects',
  },
  photo: {
    close: 'Close',
    label: (name: string) => `Photo of ${name}`,
    open: 'Opens the photo in full screen.',
  },
  route: {
    back: 'Back',
    edit: 'Edit',
    addPhoto: 'Add photo',
    /** The line under the title: "Sent Nov 27, added Oct 28". */
    sent: (day: string, added: string | null) => (added ? `Sent ${day}, added ${added}` : `Sent ${day}`),
    /** "Project for 35 days, since Nov 17". */
    project: (day: string, n: number) => (n === 0 ? 'Project since today' : `Project for ${n === 1 ? '1 day' : `${n} days`}, since ${day}`),
    notes: 'Notes',
    markSent: 'Mark as sent',
    moveBack: 'Move back to projects',
    archive: 'Taken down? Archive it',
    archived: (day: string, n: number) => (n === 0 ? `Taken down ${day}` : `Taken down ${day} after ${n === 1 ? '1 day' : `${n} days`}`),
  },
  attempts: {
    title: 'Attempts',
    today: 'Today',
    todayHint: 'Tap + after every go.',
    count: (n: number): string => (n === 1 ? '1 attempt' : `${n} attempts`),
    sessions: (n: number): string => (n === 1 ? 'in 1 session' : `over ${n} sessions`),
    add: 'Add attempt',
    remove: 'Remove attempt',
    empty: 'No attempts yet. A bar shows up for every session you log.',
    perSession: 'Per session',
    flash: 'Flash',
    flashHint: 'Sent on the first try.',
    sentOn: (n: number, days: number) => `Sent on attempt ${n} ${afterEn(days)}.`,
  },
  /** The moment right after Mark as sent. */
  sendMoment: {
    sent: 'Sent!',
    flash: 'Flash!',
    story: (n: number, days: number) => `On attempt ${n} ${afterEn(days)}`,
    firstTry: 'First try',
  },
  form: {
    newTitle: 'New route',
    editTitle: 'Edit route',
    grade: 'Grade',
    gradeError: 'Pick a grade first',
    /** Label for the sent date, only when editing a sent route. */
    sent: 'Sent',
    name: 'Name',
    namePlaceholder: 'E.g. Big volume',
    notes: 'Notes',
    notesPlaceholder: 'Beta, where it is, what makes it hard…',
    photo: 'Photo',
    optional: 'optional',
    takePhoto: 'Take photo',
    choosePhoto: 'Choose photo',
    changePhoto: 'Change',
    retake: 'Retake',
    remove: 'Remove',
    noCameraTitle: 'No camera access',
    noCameraBody: 'Allow camera access for BouldR in Settings to photograph a route.',
    cameraUnavailableTitle: 'Camera not available',
    cameraUnavailableBody: 'Choose a photo from your library instead.',
    libraryErrorTitle: "Couldn't open your photos",
    libraryErrorBody: 'Try again.',
    saveErrorTitle: "Couldn't save",
    saveErrorBody: 'Something went wrong. Try again.',
    saveProject: 'Save as project',
    alreadySent: 'Already sent – save to log',
    saveChanges: 'Save changes',
    /** Asked when leaving the form with changes that aren't saved. */
    discardChanges: 'Discard changes?',
    discardNew: 'Discard this route?',
    keepEditing: 'Keep editing',
    discard: 'Discard',
  },
  settings: {
    title: 'Settings',
    about: "A bouldering log. Save the routes you're working on, mark them as sent and watch your grade grow.",
    version: (v: string) => `Version ${v}`,
    language: 'Language',
    system: 'System',
    systemHint: (name: string) => `Follows the system language (${name}).`,
    appearance: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    appearanceHint: 'Follows the system light or dark mode.',
    grades: 'Grades',
    font: 'Font',
    vScale: 'V-scale',
    gradesHint: 'Font (6B) is used in Europe and the V-scale (V4) in North America. Switching only changes how grades are shown.',
    yourData: 'Your data',
    projects: 'Projects',
    sends: 'Sends',
    archived: 'Archived',
    photos: 'Photos',
    count: (n: number) => String(n),
    localOnly: 'Everything stays on this phone.',
    /** Shown instead of localOnly when there are routes and no recent backup. */
    backupNever: "Not backed up yet. Everything is only on this phone, so a lost phone means a lost log.",
    backupOld: (days: number) => `Last backup ${days} days ago. Export a new one to keep it up to date.`,
    lastExport: 'Last backup',
    never: 'Never',
    backupHint: 'One file with every route, attempt and photo. Save it in Files or a cloud drive, or send it to yourself. Then import it on a new phone.',
    exportBackup: 'Export backup',
    importBackup: 'Import backup',
    exportFailed: "Couldn't export",
    exportFailedBody: 'Something went wrong writing the backup. Nothing was changed.',
    importTitle: 'Replace your routes?',
    importBody: (routes: number, photos: number, day: string) =>
      `The backup from ${day} has ${routes === 1 ? '1 route' : `${routes} routes`} and ${photos === 1 ? '1 photo' : `${photos} photos`}. Everything in the app now is replaced.`,
    importConfirm: 'Replace',
    imported: 'Backup imported',
    importedBody: (n: number) => (n === 1 ? '1 route is back.' : `${n} routes are back.`),
    importFailed: "Couldn't import",
    importFailedBody: 'Something went wrong bringing the backup in. The file may be damaged or the phone full. Nothing was changed.',
    notBackup: 'Not a BouldR backup',
    notBackupBody: "This file can't be read as a backup. Nothing was changed.",
    tooNew: 'Backup from a newer version',
    tooNewBody: 'This backup was made by a newer version of BouldR. Update the app and try again. Nothing was changed.',
    deleteAll: 'Delete all routes',
    deleteAllTitle: 'Delete all routes?',
    deleteAllBody: "All projects, sends and photos will be gone. This can't be undone.",
    deleteAllConfirm: 'Delete everything',
  },
};

export type Strings = typeof en;

const sv: Strings = {
  tabs: { projects: 'Projekt', log: 'Loggbok', settings: 'Inställningar' },
  common: {
    cancel: 'Avbryt',
    done: 'Klar',
    delete: 'Radera',
    untitled: 'Utan namn',
    grade: (g) => `Grad ${g}`,
  },
  projects: {
    title: 'Projekt',
    count: () => 'projekt',
    hardest: 'Svåraste projekt',
    hardestA11y: (g) => `Svåraste projekt: ${g}`,
    sortBy: 'Sortera efter',
    newest: 'Nyast',
    hardestSort: 'Svårast',
    meta: (day, n) => (n === 0 ? `Sedan ${day}` : `${n} försök sedan ${day}`),
    emptyTitle: 'Inga projekt än',
    emptyBody: 'Spara en rutt du vill toppa. En grad räcker. Namn, anteckning och bild är valfria.',
    newRoute: 'Ny rutt',
    tryExamples: 'Prova med exempelrutter',
    archived: 'Arkiverade',
  },
  archived: {
    title: 'Arkiverade',
    body: 'Projekt som skruvades ner innan du toppade dem. Öppna ett för att flytta tillbaka det.',
    empty: 'Inget arkiverat.',
    meta: (day, n) => (n === 0 ? `Nedskruvad ${day}` : `Nedskruvad ${day} efter ${n} försök`),
  },
  log: {
    title: 'Loggbok',
    sends: () => 'toppade',
    hardest: 'Svåraste topp',
    hardestA11y: (g) => `Svåraste topp: ${g}`,
    period: 'Period',
    allTime: 'Totalt',
    year: 'År',
    month: 'Månad',
    previous: 'Föregående',
    next: 'Nästa',
    since: (day) => `Sedan ${day}`,
    nothingIn: (label, month) => (month ? `Inget toppat i ${label}.` : `Inget toppat under ${label}.`),
    meta: (day, n) => (n === 0 ? `Toppad ${day}` : n === 1 ? `Flash ${day}` : `Toppad ${day} på försök ${n}`),
    emptyTitle: 'Inga toppningar än',
    emptyBody: 'När du markerar ett projekt som toppat hamnar det här, sorterat efter månad.',
    toProjects: 'Till projekten',
    perMonthTitle: 'Toppat per månad',
    mostIn: (month, n) => `Flest i ${month}: ${n}`,
    pyramidRow: (grade, sent) => `${grade}: ${sent} toppade`,
  },
  undo: {
    action: 'Ångra',
    deleted: 'Rutten raderad',
    archived: 'Rutten arkiverad',
    movedBack: 'Flyttad tillbaka till projekt',
  },
  photo: {
    close: 'Stäng',
    label: (name) => `Bild på ${name}`,
    open: 'Öppnar bilden i helskärm.',
  },
  route: {
    back: 'Tillbaka',
    edit: 'Redigera',
    addPhoto: 'Lägg till bild',
    sent: (day, added) => (added ? `Toppad ${day}, tillagd ${added}` : `Toppad ${day}`),
    project: (day, n) => (n === 0 ? 'Projekt sedan i dag' : `Projekt i ${n === 1 ? '1 dag' : `${n} dagar`}, sedan ${day}`),
    notes: 'Anteckning',
    markSent: 'Markera som toppad',
    moveBack: 'Flytta tillbaka till projekt',
    archive: 'Nedskruvad? Arkivera den',
    archived: (day, n) => (n === 0 ? `Nedskruvad ${day}` : `Nedskruvad ${day} efter ${n === 1 ? '1 dag' : `${n} dagar`}`),
  },
  attempts: {
    title: 'Försök',
    today: 'I dag',
    todayHint: 'Tryck + efter varje försök.',
    count: (n) => `${n} försök`,
    sessions: (n) => (n === 1 ? 'på 1 pass' : `på ${n} pass`),
    add: 'Lägg till försök',
    remove: 'Ta bort försök',
    empty: 'Inga försök än. Varje pass du loggar blir en stapel.',
    perSession: 'Per pass',
    flash: 'Flash',
    flashHint: 'Toppad på första försöket.',
    sentOn: (n, days) => `Toppad på försök ${n} ${afterSv(days)}.`,
  },
  sendMoment: {
    sent: 'Toppad!',
    flash: 'Flash!',
    story: (n, days) => `På försök ${n} ${afterSv(days)}`,
    firstTry: 'Första försöket',
  },
  form: {
    newTitle: 'Ny rutt',
    editTitle: 'Redigera rutt',
    grade: 'Grad',
    gradeError: 'Välj en grad först',
    sent: 'Toppad',
    name: 'Namn',
    namePlaceholder: 'T.ex. Stora volymen',
    notes: 'Anteckning',
    notesPlaceholder: 'Beta, var den sitter, vad som är svårt…',
    photo: 'Bild',
    optional: 'valfritt',
    takePhoto: 'Ta bild',
    choosePhoto: 'Välj bild',
    changePhoto: 'Byt bild',
    retake: 'Ta ny',
    remove: 'Ta bort',
    noCameraTitle: 'Ingen kamerabehörighet',
    noCameraBody: 'Tillåt kameran för BouldR i Inställningar för att fota en rutt.',
    cameraUnavailableTitle: 'Kameran är inte tillgänglig',
    cameraUnavailableBody: 'Välj en bild från biblioteket i stället.',
    libraryErrorTitle: 'Kunde inte öppna bilderna',
    libraryErrorBody: 'Försök igen.',
    saveErrorTitle: 'Kunde inte spara',
    saveErrorBody: 'Något gick fel. Försök igen.',
    saveProject: 'Spara som projekt',
    alreadySent: 'Redan toppad – spara i loggboken',
    saveChanges: 'Spara ändringar',
    discardChanges: 'Släng ändringarna?',
    discardNew: 'Släng den här rutten?',
    keepEditing: 'Fortsätt redigera',
    discard: 'Släng',
  },
  settings: {
    title: 'Inställningar',
    about: 'En loggbok för bouldering. Spara rutterna du jobbar på, markera dem som toppade och se din grad växa.',
    version: (v) => `Version ${v}`,
    language: 'Språk',
    system: 'System',
    systemHint: (name) => `Följer systemets språk (${name.toLowerCase()}).`,
    appearance: 'Utseende',
    light: 'Ljust',
    dark: 'Mörkt',
    appearanceHint: 'Följer systemets ljusa eller mörka läge.',
    grades: 'Grader',
    font: 'Font',
    vScale: 'V-skala',
    gradesHint: 'Font (6B) används i Europa och V-skalan (V4) i Nordamerika. Att byta ändrar bara hur graderna visas.',
    yourData: 'Din data',
    projects: 'Projekt',
    sends: 'Toppade',
    archived: 'Arkiverade',
    photos: 'Bilder',
    count: (n) => `${n} st`,
    localOnly: 'Allt sparas bara på den här telefonen.',
    backupNever: 'Ingen säkerhetskopia än. Allt finns bara på den här telefonen, så en borttappad telefon betyder en borttappad loggbok.',
    backupOld: (days) => `Senaste säkerhetskopian är ${days} dagar gammal. Exportera en ny så att den är aktuell.`,
    lastExport: 'Senaste säkerhetskopia',
    never: 'Aldrig',
    backupHint: 'En fil med alla rutter, försök och bilder. Spara den i Filer eller i molnet, eller skicka den till dig själv. Importera den sedan på en ny telefon.',
    exportBackup: 'Exportera säkerhetskopia',
    importBackup: 'Importera säkerhetskopia',
    exportFailed: 'Kunde inte exportera',
    exportFailedBody: 'Något gick fel när säkerhetskopian skrevs. Inget har ändrats.',
    importTitle: 'Ersätta dina rutter?',
    importBody: (routes, photos, day) =>
      `Säkerhetskopian från ${day} har ${routes === 1 ? '1 rutt' : `${routes} rutter`} och ${photos === 1 ? '1 bild' : `${photos} bilder`}. Allt som finns i appen nu ersätts.`,
    importConfirm: 'Ersätt',
    imported: 'Säkerhetskopian importerad',
    importedBody: (n) => (n === 1 ? '1 rutt är tillbaka.' : `${n} rutter är tillbaka.`),
    importFailed: 'Kunde inte importera',
    importFailedBody: 'Något gick fel när säkerhetskopian lästes in. Filen kan vara skadad eller telefonen full. Inget har ändrats.',
    notBackup: 'Ingen BouldR-säkerhetskopia',
    notBackupBody: 'Filen går inte att läsa som en säkerhetskopia. Inget har ändrats.',
    tooNew: 'Säkerhetskopia från en nyare version',
    tooNewBody: 'Säkerhetskopian gjordes av en nyare version av BouldR. Uppdatera appen och försök igen. Inget har ändrats.',
    deleteAll: 'Radera alla rutter',
    deleteAllTitle: 'Radera alla rutter?',
    deleteAllBody: 'Alla projekt, toppningar och bilder försvinner. Det går inte att ångra.',
    deleteAllConfirm: 'Radera allt',
  },
};

const strings: Record<Lang, Strings> = { en, sv };

/** Each language's name in its own language, for the picker. */
export const languageNames: Record<Lang, string> = { en: 'English', sv: 'Svenska' };

/** The phone's language if the app has it, otherwise English. */
function systemLang(): Lang {
  for (const locale of getLocales()) {
    if (locale.languageCode === 'sv') return 'sv';
    if (locale.languageCode === 'en') return 'en';
  }
  return 'en';
}

const PREF_KEY = 'bouldr.language';

function readPref(): LangPref {
  try {
    const v = Storage.getItemSync(PREF_KEY);
    return v === 'en' || v === 'sv' ? v : 'system';
  } catch {
    return 'system';
  }
}

type I18n = { t: Strings; lang: Lang; pref: LangPref; systemLang: Lang; setPref(pref: LangPref): void };

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Read synchronously so the first frame is already in the right language.
  const [pref, setPrefState] = useState<LangPref>(readPref);

  const value = useMemo<I18n>(() => {
    const sys = systemLang();
    const lang = pref === 'system' ? sys : pref;
    return {
      t: strings[lang],
      lang,
      pref,
      systemLang: sys,
      setPref(next) {
        setPrefState(next);
        try {
          if (next === 'system') Storage.removeItemSync(PREF_KEY);
          else Storage.setItemSync(PREF_KEY, next);
        } catch {
          // Not saved: the choice still applies until the app restarts.
        }
      },
    };
  }, [pref]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}
