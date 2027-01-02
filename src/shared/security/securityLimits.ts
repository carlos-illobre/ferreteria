// The security configuration file (RF-CF-17, ADR-0049 §6): every number that, weakened, puts access or data at
// risk, each with its name and what it is for. Never editable from Administración nor stored in param: it changes
// by PR and reaches every server with the deploy, so it has no minimum or maximum. Server and screens read the same
// entry; a module of src/modules/ gets it from the host. The business settings with a security floor (backups,
// activity) stay in Administración, but their minimum and maximum live here. Never secrets, hosts nor addresses.
// Classes of each number: docs/analisis/inventario-de-numeros.md.
const kib = 1024;
const mib = 1024 * kib;

export const securityLimits = {
  // RF-US-02, RF-US-09: seconds the computer's QR lasts unread, and as many more once read, for the fingerprint;
  // RF-US-29: the same for its QR to confirm who acts.
  computerCodeSeconds: 60,
  // ADR-0043 §5: live QR codes one network may hold, so nobody without session uses up everyone's.
  computerCodesPerNetwork: 10,
  // ADR-0043 §5: live QR codes in all, so the memory stays bounded without session.
  computerCodesInAll: 1000,
  // RF-US-29, ADR-0047 §8: live QR codes to confirm who acts that one account may hold, over all its computers; one more
  // ends the oldest, so a stolen session cannot pile them up.
  confirmCodesPerAccount: 5,
  // RF-US-02: fingerprint challenges one QR code may have waiting, for a few phones asking at once; one more drops the
  // oldest, so nobody fills the memory with them.
  challengesPerCode: 5,
  // ADR-0031 §8: failed sign-in attempts from one IP before the sign-in routes refuse it.
  signInFailures: 10,
  // ADR-0031 §8: minutes of the window those failed attempts are counted in.
  signInFailureMinutes: 15,
  // RF-US-05: days the phone's session (and its cookie) lasts.
  phoneSessionDays: 30,
  // RF-US-09: days the server keeps a computer's session at most.
  computerSessionDays: 7,
  // RF-US-05, RF-US-09: minutes the server's clock may be corrected backwards without ending the sessions opened, or the
  // phones unlocked, just before; with more left than they last, they are of a clock that was ahead, and end.
  clockToleranceMinutes: 5,
  // RF-US-29, ADR-0047 §8: minutes a confirmation of who acts lets this session change power.
  confirmationMinutes: 5,
  // RF-US-33: minutes after signing in with Google in which a session may register a fingerprint.
  freshProofMinutes: 10,
  // ADR-0031 §3: minutes a fingerprint challenge waits for its answer.
  passkeyChallengeMinutes: 5,
  // Minutes to come back from Google when signing in (the state cookie).
  googleReturnMinutes: 10,

  // ADR-0043 §5: bytes of an ordinary request.
  requestBytes: 100 * kib,
  // ADR-0028 §6, S5 SRV-5: letters of an Idempotency-Key (the screens send UUIDs, 36) and answers kept per account
  // for 24 h (past them the oldest goes), so no account fills the disk with keys.
  idempotencyKeyLength: 64,
  idempotencyKeysPerUser: 2000,
  // ADR-0026, ADR-0043 §5: bytes of a photo, already shrunk to WebP.
  photoBytes: 5 * mib,
  // ADR-0025, ADR-0043 §5: bytes of a sheet, .xlsx, .xls or .csv.
  sheetBytes: 20 * mib,
  // RNF-30: bytes an .xlsx may unpack to, against a zip bomb.
  sheetUnzippedBytes: 50 * mib,
  // RNF-30: times its own size an .xlsx may unpack to.
  sheetUnzippedRatio: 100,
  // RNF-30: megabytes of memory the sheet reader may use (the container has 768 MB).
  sheetReaderMb: 256,
  // RNF-30: seconds the sheet reader may take.
  sheetReaderSeconds: 30,
  // RNF-30, ADR-0067 §5: megabytes the second program that opens a sheet may use: never while the first one runs, and the server needs the
  // rest of its 768. A list of 50,000 products in 10 columns takes less.
  otherReaderMb: 500,
  // RNF-30: bytes of what it answers (that same list: 9 MB).
  otherReaderBytes: 32 * mib,
  // RNF-30, RNF-20: rows a file may have, over all its sheets.
  sheetRows: 100_000,
  // RNF-30: sheets a file may have.
  sheetTabs: 100,
  // RNF-30: cells a file may have, over all its sheets, the empty ones between two filled too (50,000 products in 15
  // columns are 750,000).
  sheetCells: 2_000_000,
  // RNF-30: letters of all the cells of a file together (50,000 products in 15 columns are about 8 million): the same
  // text repeated takes little in the file and a lot once read.
  sheetLetters: 20_000_000,
  // RNF-30, ADR-0059 §6: columns of a sheet that is opened to be seen.
  sheetColumns: 200,
  // RNF-30, ADR-0059 §6: letters shown of one cell; the rest is cut.
  sheetCellLetters: 1000,
  // RNF-30, RF-VP-25: products of a row of a sheet that is opened to be seen, side by side.
  sheetRowProducts: 10,
  // RNF-20, RF-VP-09: rows over the header of a sheet that is opened to be seen: they are all drawn, over the ones that
  // scroll. A header further down is not known.
  sheetRowsOverHead: 50,
  // RNF-30: sheets one account may have waiting to be read, over all its devices: they are read one at a time, so nobody
  // keeps the rest waiting behind theirs.
  sheetsPerAccount: 3,
  // RF-LP-02, RF-LP-17: rows of each sheet that the anonymized sample in the public issue keeps.
  publicSampleRows: 50,

  // RF-PN-13, RF-PN-19: bytes of a process diagram (.bpmn), as it arrives and as it is stored.
  diagramBytes: 512 * kib,
  // RF-PN-13: elements of a process diagram (nodes, flows, participant, lanes, annotations and their links).
  diagramElements: 1000,
  // RF-PN-13, RNF-27: bytes every diagram and every earlier version take together; each backup copy carries them
  // (S6 DEP-5, ADR-0048).
  diagramsTotalBytes: 25 * mib,
  // RF-PN-13, S6 SRV-2: diagrams there may be at once, so the list Procesos reads stays small.
  diagramsMax: 500,

  // RNF-30, S11 SRV-1: what anyone who signs in may save without a permission, by account and hour, so nobody fills the
  // disk nor the backups: each kind of save of Configuración (preferences, shortcuts), the reports sent and their captures.
  savesPerAccountHour: 120,
  reportsPerAccountHour: 20,
  // RF-EM-05: the comments it writes, and how many a report takes.
  commentsPerAccountHour: 60,
  commentsPerReport: 200,
  capturesPerReport: 20,
  capturesPerAccountHour: 40,
  // Each weighs up to photoBytes: by the hour alone, an account could still save almost 5 GB a day.
  capturesPerAccountDay: 100,
  // S11 SRV-1: the same for the fingerprints an account puts (to unlock, confirm, let a computer in) or registers.
  fingerprintsPerAccount: 20,
  // S11 SRV-6: minutes those are counted in; the screen says «Esperá unos minutos», so never more than a few.
  fingerprintMinutes: 10,

  // RF-US-26: roles in the whole system.
  roles: 100,
  // RF-US-26: roles one person may have.
  rolesPerPerson: 50,
  // RF-VE-17, RNF-30: texts of the notebook remembered with their product; past them, the ones used longest ago are forgotten.
  paperTextsKept: 5000,
  // RF-GE-19, RNF-30: photos one account may pass from its phone to its computer in an hour (one every 12 seconds): nothing is
  // saved, but each one is up to photoBytes in the server's memory.
  phonePhotosPerAccountHour: 300,
  // RNF-30, ADR-0034 §6: photos one account may have read by the AI in an hour, of each kind of document: a day's papers loaded
  // together are some dozens, one a minute.
  photoReadingsPerAccountHour: 60,
  // RNF-30, ADR-0049 §3.5: times an hour one account may have a service's key tested, by each way (loading it, changing the model or the
  // project): a few tries to get it right, never to guess one.
  keyTestsPerAccountHour: 10,
  // RF-LP-24, RNF-30: prices one account may say are wrong in an hour.
  priceDoubtsPerAccountHour: 60,
  // RF-AN-07, ADR-0052 §5: reports of screen errors one account may send in an hour; past it they are not kept and the
  // account opens «Demasiados reportes de errores desde una cuenta».
  screenErrorsPerAccountHour: 20,
  // RF-AN-07: different new screen errors a day; the next ones add to «Otros errores de pantalla».
  newScreenErrorsPerDay: 50,
  // RF-AN-07, S5 SRV-4: of those, the ones one account may bring; past it the account also opens «Demasiados reportes de
  // errores desde una cuenta», so nobody uses up everyone's.
  newScreenErrorsPerAccountDay: 10,
  // RF-AN-07, ADR-0043 §5: bytes of a report of a screen error.
  screenErrorBytes: 4 * kib,
  // RF-AN-05, RF-AU-11, ADR-0052 §4 to §6: times an hour that one server error, one kind of suspicious request
  // of an account or its refused reports are written in Anomalías; past it nothing is, so a flood neither fills the database nor slows the server.
  anomalyRecordsPerHour: 60,
  // RF-AU-11, S5 SRV-2: the same for every suspicious request of an account together; the first of each kind is written
  // all the same.
  accountRecordsPerHour: 600,
  // S5 UI-1, ADR-0052 §6: seconds after losing a permission in which an action that needed it, already on its way, is
  // refused without accusing anyone; longer would hide who keeps trying.
  lostPermissionSeconds: 60,
  // S4 SRV-10, RF-AU-01: entries an hour one account may leave in Actividad for actions that changed nothing (refused,
  // cancelled); past it they are only counted in Anomalías. What changes something is always written.
  auditEmptyPerHour: 60,
  // ADR-0047 §9: days a notice of «Avisos por permiso» shows; shorter would hide what a stolen session did.
  noticeDays: 7,
  // RF-CF-27: days before a service's key expires in which its anomaly opens and comes up again; fewer, and it could
  // expire with nobody told.
  secretExpiryNoticeDays: { first: 30, last: 7 },
  // RF-AU-06, RNF-15: days before the server's clock an action's Acted-At may be (the week the shop's internet may be
  // down, and a day of margin); earlier, the audit keeps no device time.
  deviceTimeDaysBefore: 8,
  // RF-AU-06, RNF-15: minutes after the server's clock an action's Acted-At may be (a device clock a bit ahead).
  deviceTimeMinutesAfter: 5,

  // ADR-0060 §3, RF-SC-16: days the key of a sign-in opens what a device kept without internet; later, a person decides.
  offlineKeyDays: 30,
  // ADR-0060 §5: undecided operations one account may have waiting for a review; past them the device keeps the next ones.
  offlineOpenReviews: 200,
  // ADR-0060 §5, RNF-30: entries one account may send in an hour (a whole day of sales, many times over).
  offlineEntriesPerHour: 1000,
  // ADR-0060 §5: days the keys, what arrived with them and the decided reviews are kept; shorter than offlineKeyDays, a key
  // would go while it can still be used.
  offlineKeptDays: 180,

  // ADR-0048 §8: the backup settings of Administración may only move within these bounds, so a stolen session
  // with backups.settings cannot leave the system without copies. One entry per setting, each { min, max }.
  backupSettings: {
    // Hours between copies within the shop's hours (the most data that can be lost).
    everyHours: { min: 1, max: 8 },
    // Minutes after closing for the closing copy.
    closingCopyMinutes: { min: 0, max: 120 },
    // Frequent copies kept.
    frequentKept: { min: 0, max: 48 },
    // Daily copies kept.
    dailyKept: { min: 1, max: 60 },
    // Weekly copies kept.
    weeklyKept: { min: 0, max: 52 },
    // Monthly copies kept.
    monthlyKept: { min: 0, max: 120 },
    // Years each annual copy is kept: at least 10 in production, the legal ones; tests may keep none.
    annualYears: { min: { production: 10, tests: 0 }, max: 30 },
    // Days of notice before an annual copy is deleted.
    annualNoticeDays: { min: 7, max: 90 },
    // Copies made by hand kept.
    manualKept: { min: 0, max: 20 },
    // Days between restore tests: at least one a month.
    restoreTestDays: { min: 1, max: 30 },
    // Minutes after closing for the restore test (after the closing copy).
    restoreTestMinutes: { min: 15, max: 600 },
    // Minutes to be working again (RTO): the restore test warns past them.
    restoreTestWarnMinutes: { min: 5, max: 240 },
    // Days between two full copies with the incremental ones on: with the full one lost, as many are lost.
    fullEveryDays: { min: 1, max: 30 },
    // Free space on the server needed to build a copy, in %.
    freeSpacePct: { min: 5, max: 50 },
    // Change of a copy's size that warns, in %.
    sizeChangePct: { min: 10, max: 500 },
  },
  // ADR-0048 §10, §12: bytes a copy may decompress to when it is tested or restored, so a bad .db.gz cannot fill the
  // server's disk (the database at 10 years is ~1.4 GB).
  restoreDatabaseBytes: 4096 * mib,
  // RF-CF-32 ADR-0048 §17: minutes each copy may spend sending the files that go with it; the rest go with the next one.
  backupFilesMinutes: 30,
  // RF-CF-33 ADR-0048 §20: minutes a copy ready to recover waits for its confirmation; what it says would be lost gets old.
  recoverReadyMinutes: 30,
  // RF-CF-33: seconds nothing can be saved while it is put in place: what was being saved ends, and the copy of now goes to
  // the Google Drives; past them it goes on, since the database of now stays on the server.
  recoverRestSeconds: 15,
  recoverCopySeconds: 60,
  // ADR-0048 §3.1: minutes the state of «Conectar Google Drive» lasts; one alive longer is easier to reuse.
  driveConnectStateMinutes: 10,
  // RF-CF-31 ADR-0048 §16: Google Drives the copies go to at most; each one more is another account with every datum of
  // the business. One more needs its secret file too (backend/app/secretFiles.ts).
  backupDrives: 3,
  // ADR-0062 §2: the same for «Conectar el Gmail del negocio».
  mailConnectStateMinutes: 10,
  // RF-CR-11: mails a day, under Gmail's own limit (500): it stops a mistake or a stolen session.
  mailsPerDay: 100,
  // ADR-0062 §3: seconds Google may take with a mail; past them nobody knows whether it went out.
  mailSeconds: 20,
  // RF-CR-07: bytes of a mail's attachment (it grows a third on its way, and Gmail takes 25 MB).
  mailAttachmentBytes: 10 * mib,
  // RF-RS-68, ADR-0063: days the link of a receipt opens it.
  receiptLinkDays: 30,
  // RF-RS-68, ADR-0063: random bytes of a link's token (160 bits): nobody guesses one.
  receiptTokenBytes: 20,
  // RF-RS-67, ADR-0063: seconds the QR that links an employee's phone waits to be read, once; minutes to put the fingerprint after it, or
  // when opening a receipt.
  phoneCodeSeconds: 120,
  phoneAnswerMinutes: 5,
  // RF-RS-67, ADR-0063: phones an employee may have linked: the one in use and a new one.
  phonesPerEmployee: 2,
  // RF-RS-70, ADR-0063: what one network may ask of the page of the receipts, whatever it ends in, in so many minutes.
  receiptPagePerNetwork: 60,
  receiptPageMinutes: 15,
  // ADR-0063: QRs to link a phone, and phones that read one, waiting at once; past them the oldest goes, so the memory stays bounded.
  receiptPageWaiting: 1000,
  // ADR-0048 §6, §8: the closing copy runs every day; with no day open in the shop's hours there is no closing time,
  // and it runs (and the restore test counts from) this time of Argentina.
  backupClosingFallbackTime: { hour: 23, minute: 0 },
  // ADR-0049 §3.1: the last characters shown of a loaded key of the photos, to tell which one it is; none of a key shorter than so
  // many, which they would help to guess.
  photoKeyEnding: { shown: 4, keyAtLeast: 20 },
  // S5 SRV-6: after the copies' timer fails (the database locked), the minutes until it tries again.
  backupTimerRetryMinutes: 5,
  // RF-CF-09, RNF-33: the least minutes that must really pass between two copies (or two tests) of the timer, whatever
  // asked for them; twice as many each time that happens again in a row, up to a day: a timer that went mad never fills
  // Drive nor pushes the good copies out.
  backupFloorMinutes: 30,

  // RNF-33: days without a jump the server's clock must have gone before anything kept for longer is deleted by its age: one
  // gone ahead would delete it for good before its time.
  clockKnownDays: 30,

  // RF-AU-16: the activity settings of Administración may only move within these bounds, so a stolen session with
  // audit.manage cannot erase the record nor stop checking it.
  auditSettings: {
    // RF-AU-15: years the activity is kept.
    years: { min: 2, max: 10 },
    // RF-AU-13: days between checks of the whole chain.
    chainCheckDays: { min: 1, max: 30 },
  },
} as const;
