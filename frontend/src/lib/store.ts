import { create } from "zustand";

export type ReportCard = {
  feedbackId?: string;
  score: number;
  feedback: string;
  missingKeywords: string[];
  sentiment: "Confident" | "Neutral" | "Nervous";
  transcript: string;
  eyeContactPercent: number;
};

type InterviewState = {
  topic: string;
  interviewId: string;
  questionText: string;
  report: ReportCard | null;
  history: { role: "interviewer" | "candidate"; content: string }[];
  setTopic: (topic: string) => void;
  startInterview: (topic: string) => void;
  setQuestionText: (q: string) => void;
  setReport: (r: ReportCard | null) => void;
  addToHistory: (role: "interviewer" | "candidate", content: string) => void;
  setInterviewId: (id: string) => void;
};

export const useInterviewStore = create<InterviewState>((set) => ({
  topic: "",
  interviewId: "",
  questionText: "",
  report: null,
  history: [],
  setTopic: (topic) => set({ topic }),
  startInterview: (topic) =>
    set({
      topic,
      interviewId: "",
      report: null,
      history: [],
    }),
  setQuestionText: (q) => set({ questionText: q }),
  setReport: (r) => set({ report: r }),
  addToHistory: (role, content) =>
    set((state) => ({ history: [...state.history, { role, content }] })),
  setInterviewId: (id) => set({ interviewId: id }),
}));
