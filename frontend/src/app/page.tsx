"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useAuth, useUser, UserButton } from "@clerk/nextjs";
import { motion } from "framer-motion";
import {
  Brain,
  Mic,
  Eye,
  LineChart,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Play,
  History,
  User
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const Typewriter = ({
  text,
  speed = 30,
  start = false,
  onComplete
}: {
  text: string;
  speed?: number;
  start?: boolean;
  onComplete?: () => void;
}) => {
  const [currentText, setCurrentText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!start) return;

    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setCurrentText((prev) => prev + text[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, speed);
      return () => clearTimeout(timeout);
    } else {
      if (onComplete) onComplete();
    }
  }, [currentIndex, start, text, speed, onComplete]);

  return <span>{currentText}</span>;
};

export default function LandingPage() {
  const { userId, isLoaded } = useAuth();
  const [demoStep, setDemoStep] = useState(0); // 0: Question, 1: Answer, 2: Feedback

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 selection:bg-indigo-500/30">
      {/* A. Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <div className="p-1.5 bg-indigo-500/10 rounded-lg">
              <Brain className="w-6 h-6 text-indigo-400" />
            </div>
            <span className="bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              InterviewCoach.ai
            </span>
          </div>

          <div className="flex items-center gap-4">
            {!isLoaded ? (
              <div className="w-20 h-9 bg-slate-800/50 rounded animate-pulse" />
            ) : userId ? (
              <>
                <Button variant="default" className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" asChild>
                  <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
                <UserButton afterSignOutUrl="/" />
              </>
            ) : (
              <>
                <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800" asChild>
                  <Link href="/sign-in">Sign In</Link>
                </Button>
                <Button className="bg-white text-slate-950 hover:bg-slate-200" asChild>
                  <Link href="/sign-up">Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-16 px-6">
        {/* B. Hero Section */}
        <section className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center mb-24 isolator">
          {/* Global Hero Background Animation */}
          <div className="absolute inset-0 flex items-center justify-center -z-10 overflow-hidden pointer-events-none">
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                rotate: [0, 90, 0],
                opacity: [0.2, 0.4, 0.2]
              }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              className="w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[120px] absolute -top-1/2 -left-1/4 mix-blend-screen"
            />
            <motion.div
              animate={{
                scale: [1.1, 1, 1.1],
                rotate: [0, -90, 0],
                opacity: [0.2, 0.4, 0.2],
                x: [0, 100, 0],
                y: [0, -100, 0]
              }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              className="w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[100px] absolute top-0 -right-1/4 mix-blend-screen"
            />
            <motion.div
              animate={{
                scale: [0.9, 1.1, 0.9],
                opacity: [0.1, 0.3, 0.1],
              }}
              transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
              className="w-[700px] h-[700px] bg-emerald-500/10 rounded-full blur-[130px] absolute -bottom-1/2 left-1/3 mix-blend-screen"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-8 relative z-10"
          >
            <Badge variant="outline" className="border-indigo-500/30 text-indigo-300 bg-indigo-500/10 px-4 py-1.5 rounded-full backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 mr-2 inline-block text-amber-300" />
              Powered by Llama 3 & MediaPipe
            </Badge>

            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight">
              Master Your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
                Technical Interview
              </span>
            </h1>

            <p className="text-xl text-slate-400 max-w-lg leading-relaxed">
              Real-time AI feedback on your code knowledge, speech clarity, and body language. Practice like it's the real thing.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <Button size="lg" className="h-14 px-8 text-lg bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-500/20 rounded-full" asChild>
                <Link href={userId ? "/dashboard" : "/sign-up"}>
                  {userId ? "Resume Practicing" : "Start Practicing Free"}
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>

            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95, rotateY: 10 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="relative lg:h-[600px] flex items-center justify-center perspective-1000"
          >
            {/* Visual: "Tilt Card" Mockup */}
            <motion.div
              style={{ transformStyle: "preserve-3d" }}
              initial={{ rotateY: 10, rotateX: 5 }}
              animate={{ rotateY: [10, 5, 10], rotateX: [5, 2, 5] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-full max-w-lg bg-slate-950/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-3xl flex flex-col"
            >
              {/* Mock UI Header */}
              <div className="shrink-0 w-full h-12 bg-slate-950/50 backdrop-blur border-b border-white/5 flex items-center px-4 gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
                </div>
              </div>

              {/* Mock UI Content */}
              <div className="p-4 pt-4 space-y-3 flex-1 flex flex-col min-h-0">
                {/* Mock Video Feed */}
                <div className="relative w-full h-64 bg-slate-800 rounded-xl overflow-hidden border border-slate-700/50 flex items-center justify-center group/video shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-purple-500/10" />

                  {/* Mock Avatar */}
                  <div className="relative z-10 w-24 h-24 rounded-full bg-slate-700/50 flex items-center justify-center border border-white/10 shadow-xl backdrop-blur-sm group-hover/video:scale-110 transition-transform duration-500">
                    <User className="w-12 h-12 text-slate-400" />
                  </div>

                  <div className="absolute bottom-3 left-3 flex gap-2">
                    <Badge className="bg-black/40 text-green-400 border-none backdrop-blur px-2 py-0.5 text-[10px]">Eye: 98%</Badge>
                    <Badge className="bg-black/40 text-blue-400 border-none backdrop-blur px-2 py-0.5 text-[10px]">Mic: On</Badge>
                  </div>
                </div>

                {/* Mock Chat */}
                <div className="space-y-2 flex-1 flex flex-col overflow-hidden">
                  {/* AI Turn */}
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0 border border-indigo-500/30">
                      <Brain className="w-3 h-3 text-indigo-400" />
                    </div>
                    <div className="space-y-0.5 w-full">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider">AI</span>
                      </div>
                      <div className="p-2 bg-slate-800/50 rounded-r-lg rounded-bl-lg border border-white/5 text-[11px] text-slate-300 shadow-sm leading-snug">
                        <Typewriter
                          text="Could you explain the difference between useMemo and useCallback?"
                          start={true}
                          speed={30}
                          onComplete={() => setDemoStep(s => Math.max(s, 1))}
                        />
                      </div>
                    </div>
                  </div>

                  {/* User Turn */}
                  {demoStep >= 1 && (
                    <div className="flex gap-2 flex-row-reverse animate-in fade-in slide-in-from-bottom-2 duration-500">
                      <div className="w-6 h-6 rounded-lg bg-slate-700/50 flex items-center justify-center shrink-0 border border-slate-600/50">
                        <User className="w-3 h-3 text-slate-300" />
                      </div>
                      <div className="space-y-0.5 text-right w-full">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">You</span>
                        </div>
                        <div className="p-2 bg-indigo-600/20 rounded-l-lg rounded-br-lg border border-indigo-500/20 text-[11px] text-indigo-100 shadow-sm text-left leading-snug">
                          <Typewriter
                            text="`useMemo` caches the value, `useCallback` caches the function instance."
                            start={demoStep >= 1}
                            speed={20}
                            onComplete={() => setDemoStep(s => Math.max(s, 2))}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Feedback */}
                {demoStep >= 2 && (
                  <div className="mt-2 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg animate-in zoom-in-95 duration-500 shrink-0">
                    <div className="text-[9px] font-semibold text-emerald-400 mb-0.5 flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" /> Feedback
                    </div>
                    <p className="text-[10px] text-emerald-200/80 leading-snug">
                      <Typewriter
                        text={`"Correct. Concise and accurate distinction."`}
                        start={demoStep >= 2}
                        speed={10}
                      />
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </section>



        {/* C. How It Works - Pipeline */}
        <section className="mb-32">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold">How it Works</h2>
            <p className="text-slate-400">Transform your preparation in 3 simple steps.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <WorkflowCard
              icon={<Mic className="w-8 h-8 text-blue-400" />}
              title="1. Record Answer"
              desc="Respond to real-world technical questions. Our secure environment captures your audio and video."
            />
            <WorkflowCard
              icon={<Brain className="w-8 h-8 text-purple-400" />}
              title="2. AI Analysis"
              desc="Groq & MediaPipe analyze your response instantly for technical accuracy, filler words, and gaze."
            />
            <WorkflowCard
              icon={<LineChart className="w-8 h-8 text-emerald-400" />}
              title="3. Get Feedback"
              desc="Receive a detailed score and actionable tips to improve before your next interview."
            />
          </div>
        </section>

        {/* D. Features Grid (Bento) */}
        <section className="max-w-6xl mx-auto mb-32 px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">
              Everything you need to succeed
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[250px]">
            {/* Feature 1: Vision (Large) */}
            <Card className="md:col-span-2 bg-slate-900/50 border-slate-800 overflow-hidden relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardHeader>
                <div className="mb-2 p-3 bg-slate-800 w-fit rounded-lg"><Eye className="w-6 h-6 text-emerald-400" /></div>
                <CardTitle className="text-2xl text-slate-100">Real-Time Vision Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400 max-w-md">
                  Our AI tracks your eye contact and head posture in real-time, helping you build confidence and non-verbal charisma that interviewers love.
                </p>
                <div className="absolute right-0 bottom-0 w-1/3 h-full bg-gradient-to-l from-emerald-500/10 to-transparent pointer-events-none" />
              </CardContent>
            </Card>

            {/* Feature 2: Audio */}
            <Card className="bg-slate-900/50 border-slate-800 group hover:border-blue-500/30 transition-colors">
              <CardHeader>
                <div className="mb-2 p-3 bg-slate-800 w-fit rounded-lg"><Mic className="w-6 h-6 text-blue-400" /></div>
                <CardTitle className="text-xl text-slate-100">Speech Clarity</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400 text-sm">
                  Detects filler words ("um", "like") and measures your speaking pace.
                </p>
              </CardContent>
            </Card>

            {/* Feature 3: Logic */}
            <Card className="bg-slate-900/50 border-slate-800 group hover:border-purple-500/30 transition-colors">
              <CardHeader>
                <div className="mb-2 p-3 bg-slate-800 w-fit rounded-lg"><Brain className="w-6 h-6 text-purple-400" /></div>
                <CardTitle className="text-xl text-slate-100">Technical Deep Dives</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400 text-sm">
                  Powered by Llama 3 70B, we validate your code logic and system design trade-offs.
                </p>
              </CardContent>
            </Card>

            {/* Feature 4: History */}
            <Card className="md:col-span-2 bg-slate-900/50 border-slate-800 overflow-hidden relative group">
              <div className="absolute inset-0 bg-gradient-to-bl from-pink-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <CardHeader>
                <div className="mb-2 p-3 bg-slate-800 w-fit rounded-lg"><LineChart className="w-6 h-6 text-pink-400" /></div>
                <CardTitle className="text-2xl text-slate-100">Track Your Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-400 max-w-md">
                  Visualize your improvement over time. See your scores rise as you practice more questions across different topics.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>




        {/* E. Tech Stack Strip */}
        <section className="py-12 border-t border-slate-800/50 mb-1">
          <div className="text-center text-sm font-semibold text-slate-500 uppercase tracking-widest mb-5">
            Built with Modern Tech
          </div>
          <div className="flex flex-wrap justify-center gap-x-12 gap-y-10 items-center opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
            {/* Next.js */}
            <div className="flex items-center gap-2 group">
              <svg role="img" viewBox="0 0 24 24" className="w-6 h-6 fill-slate-300 group-hover:fill-white transition-colors" xmlns="http://www.w3.org/2000/svg"><path d="M11.5725 0c-.1763 0-.3098.0013-.3584.0067-.0516.0053-.2159.021-.3636.0328-3.4088.3073-6.6017 2.1463-8.624 4.9728C1.1004 6.584.3802 8.3666.1082 10.255c-.0962.659-.108.8537-.108 1.7474s.012 1.0884.108 1.7476c.652 4.506 3.8591 8.2919 8.2087 9.6945.7789.2511 1.6.4223 2.5337.5255.3636.04 1.9354.04 2.299 0 1.6117-.1783 2.9772-.577 4.3237-1.2643.2065-.1056.2464-.1337.2183-.1573-.0188-.0139-.8987-1.1938-1.9543-2.62l-1.919-2.592-2.4047-3.5583c-1.3231-1.9564-2.4117-3.556-2.4211-3.556-.0094-.0026-.0187 1.5787-.0235 3.509-.0067 3.3802-.0093 3.5162-.0516 3.596-.061.115-.108.1618-.2064.2134-.075.0374-.1408.0445-.495.0445h-.406l-.1078-.068a.4383.4383 0 01-.1572-.1712l-.0493-.1056.0053-4.703.0067-4.7054.0726-.0915c.0376-.0493.1174-.1125.1736-.143.0962-.047.1338-.0517.5396-.0517.4787 0 .5584.0187.6827.1547.0353.0377 1.3373 1.9987 2.895 4.3608a10760.433 10760.433 0 004.7344 7.1706l1.9002 2.8782.096-.0633c.8518-.5536 1.7525-1.3418 2.4657-2.1627 1.5179-1.7429 2.4963-3.868 2.8247-6.134.0961-.6591.1078-.854.1078-1.7475 0-.8937-.012-1.0884-.1078-1.7476-.6522-4.506-3.8592-8.2919-8.2087-9.6945-.7672-.2487-1.5836-.42-2.4985-.5232-.169-.0176-1.0835-.0366-1.6123-.037zm4.0685 7.217c.3473 0 .4082.0053.4857.047.1127.0562.204.1642.237.2767.0186.061.0234 1.3653.0186 4.3044l-.0067 4.2175-.7436-1.14-.7461-1.14v-3.066c0-1.982.0093-3.0963.0234-3.1502.0375-.1313.1196-.2346.2323-.2955.0961-.0494.1313-.054.4997-.054z" /></svg>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">Next.js 14</span>
            </div>

            {/* FastAPI */}
            <div className="flex items-center gap-2 group">
              <svg role="img" viewBox="0 0 24 24" className="w-6 h-6 fill-slate-300 group-hover:fill-[#009688] transition-colors" xmlns="http://www.w3.org/2000/svg"><path d="M12 0C5.375 0 0 5.375 0 12c0 6.627 5.375 12 12 12 6.626 0 12-5.373 12-12 0-6.625-5.373-12-12-12zm-.624 21.62v-7.528H7.19L13.203 2.38v7.528h4.029L11.376 21.62z" /></svg>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">FastAPI</span>
            </div>

            {/* Supabase */}
            <div className="flex items-center gap-2 group">
              <svg role="img" viewBox="0 0 24 24" className="w-6 h-6 fill-slate-300 group-hover:fill-[#3ECF8E] transition-colors" xmlns="http://www.w3.org/2000/svg"><path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z" /></svg>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">Supabase</span>
            </div>

            {/* Clerk */}
            <div className="flex items-center gap-2 group">
              <svg role="img" viewBox="0 0 24 24" className="w-6 h-6 fill-slate-300 group-hover:fill-[#6C47FF] transition-colors" xmlns="http://www.w3.org/2000/svg"><path d="m21.47 20.829-2.881-2.881a.572.572 0 0 0-.7-.084 6.854 6.854 0 0 1-7.081 0 .576.576 0 0 0-.7.084l-2.881 2.881a.576.576 0 0 0-.103.69.57.57 0 0 0 .166.186 12 12 0 0 0 14.113 0 .58.58 0 0 0 .239-.423.576.576 0 0 0-.172-.453Zm.002-17.668-2.88 2.88a.569.569 0 0 1-.701.084A6.857 6.857 0 0 0 8.724 8.08a6.862 6.862 0 0 0-1.222 3.692 6.86 6.86 0 0 0 .978 3.764.573.573 0 0 1-.083.699l-2.881 2.88a.567.567 0 0 1-.864-.063A11.993 11.993 0 0 1 6.771 2.7a11.99 11.99 0 0 1 14.637-.405.566.566 0 0 1 .232.418.57.57 0 0 1-.168.448Zm-7.118 12.261a3.427 3.427 0 1 0 0-6.854 3.427 3.427 0 0 0 0 6.854Z" /></svg>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">Clerk Auth</span>
            </div>

            {/* Groq AI */}
            <div className="flex items-center gap-2 group">
              <div className="p-0.5 rounded bg-slate-800/50 border border-slate-700 group-hover:border-orange-500/50 transition-colors">
                <span className="font-black text-xs px-1 text-slate-300 group-hover:text-orange-400">GROQ</span>
              </div>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">Groq AI</span>
            </div>

            {/* MediaPipe (Google Logo) */}
            <div className="flex items-center gap-2 group">
              <svg role="img" viewBox="0 0 24 24" className="w-6 h-6 fill-slate-300 group-hover:fill-[#4285F4] transition-colors" xmlns="http://www.w3.org/2000/svg"><title>Google</title><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" /></svg>
              <span className="text-lg font-bold text-slate-300 group-hover:text-white transition-colors">MediaPipe</span>
            </div>
          </div>
        </section>

      </main>

      {/* F. Footer */}
      <footer className="py-8 border-t border-slate-800 bg-slate-950 text-center text-sm text-slate-500">
        <div className="flex justify-center gap-6 mb-4">
          <Link href="https://github.com/sundram556" className="hover:text-indigo-400 transition-colors">GitHub</Link>
          <Link href="https://www.linkedin.com/in/sundram-kumar-561392318/" className="hover:text-indigo-400 transition-colors">LinkedIn</Link>
        </div>
        <p>© 2026 InterviewCoach AI. All rights reserved.</p>
      </footer>
    </div >
  );
}

function WorkflowCard({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-2xl bg-slate-900/30 border border-white/5 hover:bg-slate-900/50 transition-colors">
      <div className="p-4 bg-slate-950 rounded-full border border-slate-800 shadow-xl">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-100">{title}</h3>
      <p className="text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}
