export interface LessonSection {
  heading: string;
  body: string;
  code?: string;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizQuestion {
  prompt: string;
  context: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}

export interface PracticeExercise {
  title: string;
  prompt: string;
  starterCode: string;
  reflection: string;
  hint: string;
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
}
