import { education, experience, person, projects, skills, type Job, type Project, type Skill } from "./portfolio";
import { navigation, type NavigationId } from "./site";

export type Language = "en" | "km";

const english = {
  tagline: `${person.role} building interfaces piece by piece.`,
  facts: person.facts as readonly string[],
  summary: person.summary as string,
  navigation: Object.fromEntries(navigation.map(({ id, label }) => [id, label])) as Record<NavigationId, string>,
  projects: projects as readonly Project[],
  skills: skills as readonly Skill[],
  jobs: experience,
  education: education as { degree: string; school: string; period: string },
  text: {
    viewResume: "View résumé",
    seeProjects: "See projects",
    about: "About me",
    yearsLabel: "years in front-end development",
    projectsLabel: "projects you can explore here",
    contactTitle: "Let’s build something",
    contactBefore: "Email me at ",
    contactAfter: ", or read my résumé first.",
    emailMe: "Email me",
    copyEmail: "Copy email",
    emailCopied: "Email copied",
    copyFailed: "Couldn’t copy",
    resume: "Résumé",
    nameCard: "Name card",
    guidelines: "Brand guidelines",
    skip: "Skip to content",
    newTab: "(opens in a new tab)",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    otherLanguage: "ប្តូរទៅភាសាខ្មែរ",
    otherLanguageShort: "ខ្មែរ",
    classic: "Classic",
    newVersion: "New",
    classicName: "Classic version",
    newName: "New version",
    visit: "Visit live site",
    openProject: "Open project",
    close: "Close project",
    role: "My role",
    tools: "Built with",
    result: "Result",
    onComputer: "On a computer",
    onPhone: "On a phone",
    homePage: (name: string) => `${name} home page`,
    homePageOnPhone: (name: string) => `${name} home page on a phone`,
    logo: (name: string) => `${name} logo`,
    previous: "Previous project",
    next: "Next project",
    otherProjects: "Other projects",
    dragHint: "Drag or tap the 3D screen",
    spinHint: "Spin the logo",
    stepHint: "Tap a 3D step",
    breakHint: "or tap the logo to break it",
    nameLabel: "Write your name with the tiles",
    namePlaceholder: "Your name",
    shake: "Shake off the snow",
    shakeNow: "Now shake your phone",
    shakeOff: "Motion is off. Tap the snow instead.",
    hello: "Hello",
  },
};

export type Content = typeof english;

const projectsInKhmer: Record<string, Pick<Project, "summary" | "details">> = {
  "pathmazing-academy": {
    summary:
      "ចូលរួមកម្មវិធីបណ្តុះបណ្តាលរបស់យើង ដើម្បីពង្រឹងជំនាញសម្រាប់អនាគត ពង្រីកបណ្តាញទំនាក់ទំនងការងារ និងបង្កើនតម្លៃរបស់អ្នកនៅក្នុងទីផ្សារការងារ។",
    details: "យើងផ្តល់ជូនលើសពីការបណ្តុះបណ្តាលវិជ្ជាជីវៈ។ យើងនៅទីនេះដើម្បីជួយអ្នកឱ្យក្លាយជាមនុស្សដ៏ល្អបំផុតដែលអ្នកអាចធ្វើបាន។",
  },
  "vip-sports": {
    summary:
      "ច្រកចូល VIP ដែលផ្តល់សិទ្ធិពិសេសដល់អ្នកគាំទ្រកីឡា ដើម្បីចូលរួមព្រឹត្តិការណ៍កីឡារបស់ NOCC ព្រឹត្តិការណ៍ក្រៅពីកីឡា និងព្រឹត្តិការណ៍សហការផ្សេងៗទៀត។",
  },
  "stars-landing": {
    summary:
      "STARS របស់ Pathmazing គឺជាកម្មវិធីលើកកម្ពស់ការចូលរួមរបស់បុគ្គលិក ដែលមានឯកទេសខាង gamification និងដំណោះស្រាយធនធានមនុស្ស ក្នុងគោលបំណងលើកកម្ពស់បទពិសោធន៍របស់បុគ្គលិកនៅក្នុងសហគ្រាស។",
  },
  "gms-tms": {
    summary:
      "GMS (ប្រព័ន្ធគ្រប់គ្រងការប្រកួត) គ្រប់គ្រងការចុះឈ្មោះតាមឈ្មោះ និងតាមចំនួន សម្រាប់ប្រទេសទាំង ១១ ដែលបានចូលរួមការប្រកួតកីឡាស៊ីហ្គេមលើកទី ៣២។ TMS (ប្រព័ន្ធគ្រប់គ្រងសំបុត្រ) គ្រប់គ្រងសំបុត្រសម្រាប់កីឡាគ្រប់ប្រភេទ។",
    details:
      "GMS ក៏គ្រប់គ្រងម្ហូបអាហារ ការដឹកជញ្ជូន ការត្រួតពិនិត្យកាត ការចុះឈ្មោះទទួលស្គាល់ ការមកដល់ និងការចាកចេញ ព្រមទាំងកិច្ចការផ្សេងៗទៀត។",
  },
  bquest: {
    summary:
      "BQuest គឺជាឧបករណ៍រៀបចំផែនការមរតកដោយខ្លួនឯង៖ វិធីឌីជីថលដើម្បីធានាថា អ្វីដែលអ្នកឱ្យតម្លៃនឹងទៅដល់ដៃមនុស្សត្រឹមត្រូវតាមផ្លូវច្បាប់ បន្ទាប់ពីអ្នកលែងមានវត្តមាន។",
    details:
      "អ្នកអាចកត់ត្រាទ្រព្យសម្បត្តិរបស់អ្នកក្នុងកន្លែងរក្សាទុកឌីជីថលដែលមានសុវត្ថិភាព ដែលធ្វើបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិនូវសេចក្តីសង្ខេបមរតក លិខិតបំណងប្រាថ្នា បណ្តាំមរតក ឬសេចក្តីប្រកាសបរធនបាលកិច្ចរបស់អ្នក។ អ្នកអាចកែប្រែវាបានគ្រប់ពេល។ ក្រោយមក BQuest បានក្លាយជា COVET។",
  },
  khmercare: {
    summary: "វេទិកាប្រមូលមូលនិធិពីសាធារណជនដំបូងគេនៅកម្ពុជា។ ជួយគាំទ្រសកម្មភាពក្នុងស្រុក និងមនុស្សដែលអ្នកស្រឡាញ់ ទាំងជិតទាំងឆ្ងាយ។",
    details: "KhmerCare គឺជាប្រព័ន្ធដែលគួរឱ្យទុកចិត្ត និងមានតម្លាភាពពេញលេញ បង្កើតឡើងដើម្បីងាយស្រួលជួយដល់ជីវិតមនុស្សបានភ្លាមៗ។",
  },
  "stars-portal": {
    summary:
      "ឧបករណ៍ធនធានមនុស្សដែលបង្កើនការចូលរួមរបស់បុគ្គលិក តាមរយៈការទទួលស្គាល់ទាន់ពេលវេលា។ កម្មវិធីរង្វាន់របស់វាទទួលស្គាល់ និងលើកទឹកចិត្តបុគ្គលិកដោយផ្តល់ “Stars” ដូចជាកម្មវិធីសន្សំពិន្ទុ។",
    details:
      "ជាទូទៅ Stars ត្រូវបានផ្តល់ដោយអ្នកគ្រប់គ្រង ប៉ុន្តែបុគ្គលិកផ្សេងទៀតក៏អាចផ្តល់បានដែរ ដូចជាការវាយតម្លៃ 360 ដឺក្រេ។ បុគ្គលិកអាចប្រើ Stars របស់ខ្លួនដើម្បីដេញថ្លៃ ឬប្តូរយករង្វាន់ពីបញ្ជីរង្វាន់។",
  },
};

const skillsInKhmer: Record<Skill["id"], Pick<Skill, "focus" | "description">> = {
  react: { focus: "Framework ចម្បង", description: "ជម្រើសដំបូងរបស់ខ្ញុំ ដែលបានប្រើក្នុងគម្រោងជាច្រើន។" },
  vue: { focus: "ការងារអតិថិជន", description: "បានប្រើក្នុងគម្រោងមួយសម្រាប់អតិថិជនអាមេរិក។" },
  angular: { focus: "ការថែទាំ", description: "បានប្រើដើម្បីថែទាំកម្មវិធីវេបដែលមានស្រាប់។" },
};

/** In the order of `experience`. */
const jobsInKhmer: Pick<Job, "period" | "roles">[] = [
  {
    period: "កញ្ញា 2019 ដល់មីនា 2025",
    roles: [
      "កម្មសិក្សាការី",
      "អ្នកអភិវឌ្ឍវេបសាយកម្រិតដំបូង",
      "អ្នកអភិវឌ្ឍវេបសាយជាន់ខ្ពស់",
      "អ្នកដឹកនាំការអភិវឌ្ឍវេបសាយ",
    ],
  },
  { period: "មេសា 2025 ដល់បច្ចុប្បន្ន", roles: ["អ្នកអភិវឌ្ឍ front-end ជាន់ខ្ពស់"] },
];

const khmer: Content = {
  tagline: "អ្នកអភិវឌ្ឍ front-end ជាន់ខ្ពស់ ដែលបង្កើតវេបសាយម្តងមួយផ្នែកៗ។",
  facts: ["7+ ឆ្នាំ", "React និង Next.js", "ភ្នំពេញ"],
  summary:
    "អ្នកអភិវឌ្ឍវេបសាយដ៏ល្អិតល្អន់ ដែលមានបទពិសោធន៍ front-end ជាង 7 ឆ្នាំ និងស្រឡាញ់ការរចនាវេបសាយដែលសមស្របនឹងគ្រប់ទំហំអេក្រង់។",
  navigation: { home: "ដើម", projects: "គម្រោង", about: "អំពីខ្ញុំ", contact: "ទំនាក់ទំនង" },
  projects: projects.map((project) => ({ ...project, ...projectsInKhmer[project.id] })),
  skills: skills.map((skill) => ({ ...skill, ...skillsInKhmer[skill.id] })),
  jobs: experience.map((job, index) => ({ ...job, ...jobsInKhmer[index] })),
  education: {
    degree: "បរិញ្ញាបត្រវិទ្យាសាស្ត្រកុំព្យូទ័រ",
    school: "សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ",
    period: "2014 ដល់ 2018",
  },
  text: {
    viewResume: "មើលប្រវត្តិរូប",
    seeProjects: "មើលគម្រោង",
    about: "អំពីខ្ញុំ",
    yearsLabel: "ឆ្នាំក្នុងការអភិវឌ្ឍ front-end",
    projectsLabel: "គម្រោងដែលអ្នកអាចមើលនៅទីនេះ",
    contactTitle: "តោះបង្កើតអ្វីមួយជាមួយគ្នា",
    contactBefore: "ផ្ញើអ៊ីមែលមកខ្ញុំតាម ",
    contactAfter: " ឬអានប្រវត្តិរូបរបស់ខ្ញុំជាមុនសិន។",
    emailMe: "ផ្ញើអ៊ីមែល",
    copyEmail: "ចម្លងអ៊ីមែល",
    emailCopied: "បានចម្លង",
    copyFailed: "មិនអាចចម្លងបាន",
    resume: "ប្រវត្តិរូប",
    nameCard: "នាមប័ណ្ណ",
    guidelines: "ការណែនាំអំពីម៉ាក",
    skip: "រំលងទៅមាតិកា",
    newTab: "(បើកក្នុងផ្ទាំងថ្មី)",
    toLight: "ប្តូរទៅពន្លឺភ្លឺ",
    toDark: "ប្តូរទៅពន្លឺងងឹត",
    otherLanguage: "EN, switch to English",
    otherLanguageShort: "EN",
    classic: "ដើម",
    newVersion: "ថ្មី",
    classicName: "កំណែដើម",
    newName: "កំណែថ្មី",
    visit: "ចូលមើលវេបសាយ",
    openProject: "បើកគម្រោង",
    close: "បិទគម្រោង",
    role: "តួនាទីរបស់ខ្ញុំ",
    tools: "បង្កើតដោយប្រើ",
    result: "លទ្ធផល",
    onComputer: "លើកុំព្យូទ័រ",
    onPhone: "លើទូរស័ព្ទ",
    homePage: (name) => `ទំព័រដើមរបស់ ${name}`,
    homePageOnPhone: (name) => `ទំព័រដើមរបស់ ${name} លើទូរស័ព្ទ`,
    logo: (name) => `និមិត្តសញ្ញារបស់ ${name}`,
    previous: "គម្រោងមុន",
    next: "គម្រោងបន្ទាប់",
    otherProjects: "គម្រោងផ្សេងទៀត",
    dragHint: "អូស ឬចុចលើអេក្រង់ 3D",
    spinHint: "បង្វិលនិមិត្តសញ្ញា",
    stepHint: "ចុចលើជណ្តើរ 3D",
    breakHint: "ឬចុចលើនិមិត្តសញ្ញាដើម្បីបំបែកវា",
    nameLabel: "សរសេរឈ្មោះអ្នកដោយប្រើដុំ 3D",
    namePlaceholder: "ឈ្មោះរបស់អ្នក",
    shake: "រលាស់ព្រិលចេញ",
    shakeNow: "ឥឡូវសូមអង្រួនទូរស័ព្ទរបស់អ្នក",
    shakeOff: "ចលនាត្រូវបានបិទ។ សូមចុចលើព្រិលជំនួសវិញ។",
    hello: "សួស្តី",
  },
};

export const content: Record<Language, Content> = { en: english, km: khmer };
