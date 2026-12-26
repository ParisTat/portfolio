// Greek copy. Written to be read, not word for word, and without revealing gender.
// Names, product names, certificate names and tech names stay in English.
import type { Strings } from './en';

export const el: Strings = {
  header: {
    nav: 'Κύριο μενού',
    openMenu: 'Άνοιγμα μενού',
    closeMenu: 'Κλείσιμο μενού',
    lightTheme: 'Φωτεινό θέμα',
    links: {
      projects: 'Έργα',
      stack: 'Τεχνολογίες',
      experience: 'Εμπειρία',
      ai: 'AI',
      contact: 'Επικοινωνία',
    },
  },
  hero: {
    title: 'Full-stack engineer',
    intro:
      'Με λένε Πάρι. Η διπλωματική μου ήταν πάνω στις μαύρες τρύπες. Πλέον εργάζομαι ως full-stack engineer. Ασχολούμαι με όλα, από τις βάσεις δεδομένων ως το\u00a0interface.',
    seeWork: 'Δείτε τη δουλειά μου',
    pause: 'Παύση κίνησης',
    play: 'Έναρξη κίνησης',
    orbs: ['UI', 'API', 'Βάση'],
  },
  cv: 'Λήψη βιογραφικού',
  newTab: 'ανοίγει σε νέα καρτέλα',
  projects: {
    heading: 'Μερικά από τα προσωπικά μου έργα',
    readCaseStudy: 'Διαβάστε τη δομή του',
    live: 'Δείτε το live',
    source: 'Πηγαίος κώδικας',
    forProject: (title) => `για το έργο ${title}`,
    descriptions: {
      'ever-after':
        'Ένας ιστότοπος γάμου που χρησιμοποιήθηκε σε πραγματικό γάμο και μετά έγινε προϊόν: ένα codebase, με ξεχωριστό Firebase project για κάθε πελάτη.',
      'black-holes':
        'Ένας εκπαιδευτικός ιστότοπος στα ελληνικά και στα αγγλικά, που είναι και το θέμα της διπλωματικής μου. Γραμμένος με το χέρι, χωρίς framework.',
      talentpool:
        'Μια εφαρμογή προσλήψεων που φέρνει σε επαφή όσους ψάχνουν δουλειά με εργοδότες, με λογαριασμούς, φίλτρα αναζήτησης και διαχείριση αγγελιών και αιτήσεων. Υπάρχει και ως PWA εφαρμογή.',
    },
  },
  alt: {
    quizCard: 'Σελίδα του quiz που ρωτάει ποια μαύρη τρύπα βρίσκεται στο κέντρο του γαλαξία μας',
    quizStudy: 'Η σελίδα του quiz στον ιστότοπο για τις μαύρες τρύπες',
    talentPool: 'Η αρχική σελίδα του TalentPool με τον τίτλο Find Your Next Opportunity',
  },
  diagram: {
    wideLabel:
      'Οι καλεσμένοι και η σελίδα διαχείρισης περνούν από τους κανόνες ασφαλείας της βάσης πριν φτάσουν στην ξεχωριστή βάση του πελάτη.',
    tallLabel:
      'Οι καλεσμένοι και η σελίδα διαχείρισης περνούν από τους κανόνες ασφαλείας πριν φτάσουν στη βάση δεδομένων.',
    guests: 'Καλεσμένοι',
    guestsNote: 'RSVP, ευχές, φωτογραφίες',
    guestsNoteShort: 'RSVP, ευχές',
    admin: 'Διαχείριση',
    adminNote: 'Το ζευγάρι, με login',
    adminNoteShort: 'Με login',
    rules: 'Κανόνες ασφαλείας',
    rulesNote: 'Κάθε εγγραφή ελέγχεται',
    database: 'Βάση δεδομένων',
    databaseNote: 'Μία ανά πελάτη',
  },
  stack: {
    heading: 'Τι χρησιμοποιώ και πού',
    intro: 'Δίπλα σε κάθε εργαλείο θα δείτε πού το\u00a0χρησιμοποίησα.',
    rows: [
      {
        area: 'Interface',
        tools: 'React, TypeScript, Razor, Vite, Tailwind CSS',
        where: 'Στη δουλειά, Ever After, TalentPool, αυτός ο ιστότοπος',
      },
      { area: 'Server', tools: 'C#, .NET, REST APIs', where: 'Στη δουλειά' },
      {
        area: 'Δεδομένα',
        tools: 'SQL Server, PostgreSQL, Firebase, Supabase',
        where: 'Στη δουλειά, Ever After, TalentPool',
      },
      {
        area: 'Ασφάλεια',
        tools: 'JWT, Keycloak, κανόνες βάσης, Content Security Policy',
        where: 'Στη δουλειά, πρακτική άσκηση, Ever After, αυτός ο ιστότοπος',
      },
      {
        area: 'Testing',
        tools: 'Vitest, Playwright, Firebase emulator',
        where: 'Στη δουλειά, Ever After, αυτός ο ιστότοπος',
      },
      {
        area: 'Deployment',
        tools: 'GitHub Actions, IIS',
        where: 'Στη δουλειά, Ever After, αυτός ο ιστότοπος',
      },
    ],
  },
  work: {
    heading: 'Η περισσότερη δουλειά μου δεν είναι στο GitHub',
    intro:
      'Δουλεύω ως full-stack software engineer σε μια πλατφόρμα μάθησης που χρησιμοποιούν μεγάλες εταιρείες για την εκπαίδευση των ανθρώπων τους. Ακολουθεί μια γενική περιγραφή των αρμοδιοτήτων μου.',
    areas: [
      {
        title: 'Προϊόν',
        text: 'Μετέτρεψα την εφαρμογή των εκπαιδευομένων σε αμιγώς React, έγραψα τα unit tests της και δουλεύω και στο .NET και SQL Server κομμάτι της.',
      },
      {
        title: 'Servers και δεδομένα',
        text: 'Κάνω deploy για αρκετούς πελάτες, θωρακίζω τους servers και μεταφέρω ολόκληρες εφαρμογές, μαζί με τις βάσεις τους, από server σε server.',
      },
      {
        title: 'Αναφορές',
        text: 'Φτιάχνω αναφορές με τα στοιχεία που χρειάζεται κάθε ομάδα, με βάση τη στατιστική και τα εφαρμοσμένα μαθηματικά που σπούδασα.',
      },
      {
        title: 'Πελάτες',
        text: 'Παρουσιάζω την πλατφόρμα σε στελέχη HR, εκπαιδεύω τις ομάδες τους και γράφω τα εγχειρίδια χρήσης.',
      },
    ],
  },
  ai: {
    heading: 'Πώς δουλεύω με AI',
    intro:
      'Χρησιμοποιώ AI σχεδόν σε κάθε βήμα και η ευθύνη για το αποτέλεσμα μένει δική μου. Το setup το έστησα εγώ: ένα ισχυρό μοντέλο σχεδιάζει και κάνει review, μικρότερα μοντέλα κάνουν τη δουλειά και κοινοί κανόνες και skills τα κρατούν συνεπή. Όταν κάτι πάει στραβά, το μάθημα γίνεται νέος κανόνας.',
    steps: [
      {
        step: 'Σχέδιο',
        what: 'Πριν από τον κώδικα, ορίζεται τι σημαίνει «τελείωσε»',
        who: 'Αποφασίζω εγώ',
      },
      {
        step: 'Υλοποίηση',
        what: 'Tests και κώδικας, κάθε task σε δικό του branch',
        who: 'Γράφουν AI agents, καθοδηγώ εγώ',
      },
      {
        step: 'Review',
        what: 'Code review και security review στις αλλαγές',
        who: 'Οι AI agents επισημαίνουν προβλήματα, αποφασίζω εγώ',
      },
      { step: 'Release', what: 'Πρώτα περνούν οι αυτόματοι έλεγχοι', who: 'Εγκρίνω εγώ' },
    ],
    certificates: 'Πιστοποιητικά',
    more: 'Περισσότερα στο LinkedIn',
  },
  activity: {
    heading: 'Τελευταία στο GitHub',
    intro: 'Δημόσια contributions ανά εβδομάδα.',
    chartLabel: (totals) => `Contributions ανά εβδομάδα, από την παλαιότερη: ${totals}`,
  },
  contact: {
    heading: 'Ας μιλήσουμε',
    intro:
      'Ψάχνετε άτομο για full-stack θέση; Στείλτε μου μήνυμα ή ξεκινήστε από το βιογραφικό μου.',
    name: 'Όνομα',
    email: 'Email',
    message: 'Μήνυμα',
    namePlaceholder: 'Το όνομά σας',
    emailPlaceholder: 'you@example.com',
    messagePlaceholder: 'Πώς μπορώ να βοηθήσω;',
    honeypot: 'Αφήστε αυτό το πεδίο κενό',
    nameRequired: 'Γράψτε το όνομά σας.',
    nameTooLong: (max) => `Το όνομα μπορεί να έχει έως ${max} χαρακτήρες.`,
    emailTooLong: (max) => `Το email μπορεί να έχει έως ${max} χαρακτήρες.`,
    emailRequired: 'Γράψτε το email σας.',
    emailInvalid: 'Γράψτε ένα έγκυρο email.',
    messageTooShort: (min) => `Το μήνυμα χρειάζεται τουλάχιστον ${min} χαρακτήρες.`,
    messageTooLong: (max) => `Το μήνυμα μπορεί να έχει έως ${max} χαρακτήρες.`,
    submitError:
      'Κάτι πήγε στραβά και το μήνυμα δεν στάλθηκε. Δοκιμάστε ξανά ή στείλτε μου email από τον σύνδεσμο πιο κάτω.',
    networkError: 'Πρόβλημα δικτύου. Ελέγξτε τη σύνδεσή σας και δοκιμάστε ξανά.',
    send: 'Αποστολή μηνύματος',
    sending: 'Αποστολή...',
    sendingStatus: 'Το μήνυμά σας στέλνεται…',
    sent: 'Ευχαριστώ! Το μήνυμά σας στάλθηκε.',
    tip: 'Συμβουλή: αν η φόρμα δεν λειτουργεί, μπορείτε να',
    emailMe: 'μου στείλετε email απευθείας',
    mailSubject: 'Επικοινωνία από τον ιστότοπο',
    mailBody: 'Στάλθηκε μέσω του ιστότοπού μου',
  },
  footer: {
    rights: 'Με την επιφύλαξη παντός δικαιώματος.',
    profile: (name) => `Προφίλ στο ${name} (ανοίγει σε νέα καρτέλα)`,
  },
  backToTop: 'Επιστροφή στην κορυφή',
  caseStudy: {
    bar: 'Μελέτη περίπτωσης',
    allProjects: 'Όλα τα έργα',
    problem: 'Το πρόβλημα',
    role: 'Ο ρόλος μου',
    decisions: 'Οι αποφάσεις και το κόστος τους',
    tradeoff: 'Trade-off',
    stack: 'Tech stack',
    result: 'Το αποτέλεσμα',
    next: 'Τι θα έκανα στη συνέχεια',
    links: 'Σύνδεσμοι',
    nextProject: (title) => `Επόμενο: ${title}`,
    contactMe: 'Στείλτε μου μήνυμα',
  },
};
