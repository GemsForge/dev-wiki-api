export interface LessonSection {
  heading: string;
  body: string;
  code?: string;
  copyable?: boolean;
}

export interface QuizOption {
  id: string;
  text: string;
  explanation?: string;
}

export interface QuizQuestion {
  prompt: string;
  context: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}

export interface LessonContext {
  fileName?: string;
  label?: string;
  heading?: string;
  topLabel?: string;
  language?: string;
  icon?: string;
  description?: string;
  practiceFileName?: string;
  lessonHeading?: string;
}

export interface PracticeExercise {
  title: string;
  prompt: string;
  starterCode: string;
  reflection: string;
  hint: string;
  answerKey?: string;
  answerKeyItems?: string[];
}

export interface WikiTopic {
  slug: string;
  stackKey: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  sections: LessonSection[];
  quiz: QuizQuestion;
  exercise: PracticeExercise;
  quizQuestions?: QuizQuestion[];
  context?: LessonContext;
}

export interface WikiConceptSummary {
  id: string;
  title: string;
  summary: string;
  category: string;
  order: number;
  stackKeys: string[];
  hasExamples: boolean;
  guideAvailability?: ConceptGuideAvailability[];
}

export interface ConceptGuideAvailability {
  stackKey: string;
  status: 'available' | 'planned';
  topicSlug?: string;
}

export interface ConceptExample {
  id: string;
  stackKeys: string[];
  language: string;
  scenario: string;
  caption: string;
  code: string;
}

export interface ConceptSection {
  heading: string;
  explanation: string;
  scenario?: string;
}

export interface WikiConcept {
  schemaVersion: number;
  id: string;
  title: string;
  summary: string;
  category: string;
  order: number;
  readTimeMinutes: number;
  sections: ConceptSection[];
  examples: ConceptExample[];
  relatedConcepts: string[];
  guideAvailability?: ConceptGuideAvailability[];
  plainExplanation?: string;
  goDeeper?: ConceptDeeperLayer;
  scenario?: string;
  deck?: ConceptDeck;
  checks?: ConceptCheck[];
}

export interface MatchItem {
  id: string;
  stackKey: string;
  fileName: string;
  snippet?: string | null;
}

export interface MatchJob {
  id: string;
  description: string;
  /** The map part that does this job (API 1.2). Without it, the check is answered from a list. */
  partId?: string | null;
}

export interface MatchAnswer {
  itemId: string;
  jobId: string;
  explanation: string;
}

export interface MatchCheck {
  type: 'match';
  id: string;
  prompt: string;
  items: MatchItem[];
  jobs: MatchJob[];
  answers: MatchAnswer[];
}

export interface PlaceItOption {
  partId: string;
  isCorrect: boolean;
  explanation: string;
}

export interface PlaceItCheck {
  type: 'place-it';
  id: string;
  prompt: string;
  behavior: string;
  projectType: string;
  options: PlaceItOption[];
}

export type ConceptCheck = MatchCheck | PlaceItCheck;

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CardLocation {
  stackKey: string;
  location: string;
  fileName?: string | null;
}

export interface ConceptCard {
  id: string;
  number: number;
  rarity: CardRarity;
  question: string;
  answer: string;
  flowSteps: string[];
  whereYoullFindIt: CardLocation[];
}

export interface ConceptDeck {
  schemaVersion: number;
  conceptId: string;
  cards: ConceptCard[];
}

export interface ConceptStackDifference {
  stackKey: string;
  note: string;
}

export interface ConceptDeeperLayer {
  tradeOffs: string[];
  stackDifferences: ConceptStackDifference[];
}

export interface StackOption {
  key: string;
  label: string;
  category: string;
}
