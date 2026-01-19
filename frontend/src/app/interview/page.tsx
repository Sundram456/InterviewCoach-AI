"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Webcam from "react-webcam";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  Brain,
  Eye,
  Mic,
  ChevronLeft,
  Volume2,
  Send,
  Loader2,
  StopCircle,
  MessageSquare,
  AlertTriangle
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { API_BASE_URL } from "@/lib/api";
import { getStarterQuestion } from "@/lib/questionBank";
import { useInterviewStore } from "@/lib/store";
import { useEyeTracker } from "@/lib/useEyeTracker";
import { useTTS } from "@/lib/useTTS";

import { Suspense } from "react";

function InterviewContent() {
  const { getToken } = useAuth();
  const { user, isLoaded } = useUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress ?? "";

  const params = useSearchParams();
  const topicFromUrl = params.get("topic") ?? "React JS";

  // --- SETUP STATE ---
  const [setupComplete, setSetupComplete] = useState(false);
  const [roleInput, setRoleInput] = useState(topicFromUrl);
  const [durationInput, setDurationInput] = useState("Short");
  const [experienceInput, setExperienceInput] = useState("Mid-Level");

  const webcamRef = useRef<Webcam>(null);

  const {
    interviewId,
    startInterview,
    questionText,
    setQuestionText,
    setInterviewId,
    history,
    addToHistory
  } = useInterviewStore();

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mic selection
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  const question = useMemo(() => getStarterQuestion(topicFromUrl), [topicFromUrl]);
  // Only show question if setup is complete, otherwise empty to prevent TTS/UI flicker
  const currentQuestion = setupComplete ? (questionText && questionText.trim() !== "" ? questionText : getStarterQuestion(roleInput)) : "";

  // TTS Hook - Using empty string to prevent auto-speak effect.
  // We control speech imperatively to ensure onEnd callbacks work for the loop.
  const tts = useTTS("");

  // Auto-scroll chat
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [history, isProcessing]);

  // Init - REMOVED premature useEffect
  // We now wait for the Setup Flow to trigger startInterview & setQuestionText
  // useEffect(() => {
  //   if (!interviewId) startInterview(topicFromUrl);
  //   setQuestionText(question);
  // }, [interviewId, question, setQuestionText, startInterview, topicFromUrl]);

  // Device List
  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = devs.filter((d) => d.kind === "audioinput");
        setDevices(audioInputs);
        if (audioInputs.length > 0 && !selectedDeviceId) setSelectedDeviceId(audioInputs[0].deviceId);
      } catch (e) {
        console.error("Failed to list devices", e);
      }
    };
    fetchDevices();
  }, []); // Run once

  const [isWebcamReady, setIsWebcamReady] = useState(false);

  const getVideoElement = useCallback(() => (webcamRef.current as any)?.video ?? null, []);
  const locateFaceMeshFile = useCallback((file: string) => `/mediapipe/face_mesh/${file}`, []);

  const eye = useEyeTracker({
    enabled: isWebcamReady,
    sampleIntervalMs: 200,
    getVideoElement,
    locateFile: locateFaceMeshFile,
  });

  const eyeContactPercent = eye.eyeContactPercent;

  // --- RECORDING LOGIC ---

  async function startRecording() {
    setError(null);
    eye.reset();

    if (!isLoaded) return;

    // Stop TTS if still going (shouldn't happen if triggered by onEnd, but safety first)
    tts.stop();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
      });
      mediaStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = handleSubmitAnswer; // Chain to submit

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);
    } catch (e) {
      console.error(e);
      setError("Could not access microphone.");
    }
  }

  function stopRecording() {
    const r = mediaRecorderRef.current;
    if (r && r.state === "recording") {
      r.stop(); // Triggers onstop -> handleSubmitAnswer
    }
    setIsRecording(false);
  }



  const handleSubmitAnswer = async () => {
    setIsProcessing(true);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
        mediaStreamRef.current = null;
      }

      const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
      if (blob.size < 500) {
        // Too short, maybe silent. Just restart conversation or warn?
        // specific logic can be added here.
        console.warn("Audio too short");
      }

      const file = new File([blob], "answer.webm", { type: "audio/webm" });

      // Optimistic UI: Add "Thinking..." placeholder?
      // Actually, we'll just show the loader state.

      const form = new FormData();
      form.append("user_email", userEmail);
      form.append("topic", roleInput); // Send ROLE as topic
      form.append("experience_level", experienceInput);
      form.append("duration", durationInput);
      if (interviewId) form.append("interview_id", interviewId);
      form.append("question_text", currentQuestion);
      form.append("conversation_history", JSON.stringify(history));
      form.append("eye_contact_percent", String(eyeContactPercent));
      form.append("audio", file);

      const token = await getToken();
      if (!token) throw new Error("No auth token");

      const res = await fetch(`${API_BASE_URL}/analyze_answer`, {
        method: "POST",
        body: form,
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });

      if (!res.ok) throw new Error("Analysis failed");

      const data = await res.json();

      // Update State
      if (data.interview_id && !interviewId) setInterviewId(data.interview_id);

      // Add to history
      addToHistory("interviewer", currentQuestion);
      addToHistory("candidate", data.transcript);

      // Next Turn
      if (data.next_question) {
        const fullResponse = `${data.reaction || "Okay."} ${data.next_question}`;
        setQuestionText(data.next_question);

        // AUTO-LOOP: Speak -> Wait -> Record
        setTimeout(() => {
          tts.speak(fullResponse, () => {
            // Start recording after AI finishes speaking
            startRecording();
          });
        }, 500);
      }

    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- CONTROLS ---

  const handleManualStart = () => {
    // First turn manually started
    tts.speak(currentQuestion, () => startRecording());
  };

  if (!setupComplete) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center p-4 font-sans text-slate-50">
        <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-500/30">
              <Brain className="w-8 h-8 text-indigo-400" />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
              Interview Setup
            </h1>
            <p className="text-slate-400 text-sm mt-2">Configure your AI interviewer context.</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Target Role / Topic</label>
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/50"
                placeholder="e.g. Senior React Developer"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Experience Level</label>
              <select
                value={experienceInput}
                onChange={(e) => setExperienceInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
              >
                <option>Intern / Junior</option>
                <option>Mid-Level</option>
                <option>Senior</option>
                <option>Staff / Principal</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Duration</label>
              <select
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none"
              >
                <option>Short (Quick Check)</option>
                <option>Medium (Standard)</option>
                <option>Long (Deep Dive)</option>
              </select>
            </div>

            <Button
              size="lg"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl h-12 shadow-lg shadow-indigo-500/20 font-medium"
              onClick={() => {
                const name = user?.firstName || "Candidate";
                const starterQ = getStarterQuestion(roleInput);
                const greeting = `Hello ${name}. I see you want to practice for a ${roleInput} role. Let's begin. ${starterQ}`;

                setQuestionText(greeting);
                setSetupComplete(true);
                startInterview(roleInput);

                // Manually trigger first TTS -> Recording Loop
                // Small delay to allow UI to transition
                setTimeout(() => {
                  tts.speak(greeting, () => startRecording());
                }, 500);
              }}
            >
              Start Interview
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-slate-950 text-slate-50 flex flex-col md:flex-row overflow-hidden font-sans">
      {/* LEFT: Webcam Area (Focus) */}
      <div className="relative flex-1 bg-slate-950 flex flex-col items-center justify-center p-6 gap-6">
        {/* Webcam Container - Dynamic Border for Multi-Face */}
        <div className={`relative w-full max-w-4xl aspect-video bg-slate-900 rounded-3xl overflow-hidden shadow-2xl transition-all duration-500
          ${eye.faceCount > 1
            ? "border-2 border-red-500 shadow-[0_0_50px_-10px_rgba(239,68,68,0.5)] ring-4 ring-red-900/20"
            : "border border-slate-800 ring-1 ring-white/5 shadow-black/50"
          }`}>
          <Webcam
            ref={webcamRef}
            audio={false}
            className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1]"
            onUserMedia={() => setIsWebcamReady(true)}
            onUserMediaError={(err) => console.error("Webcam failed:", err)}
          />

          {/* Top Bar Overlays */}
          <div className="absolute top-6 left-6 flex gap-3 z-10">
            <Badge variant="outline" className={`backdrop-blur-md border-0 px-3 py-1.5 gap-2 text-sm font-medium ${eye.gaze === "center" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
              }`}>
              <Eye className="w-4 h-4" /> {eye.gaze === "center" ? "Eye Contact: Good" : "Face Camera"}
            </Badge>

            {/* Multiple Faces Warning Badge (restored, less intrusive) */}
            {eye.faceCount > 1 && (
              <Badge variant="destructive" className="animate-pulse px-3 py-1.5 gap-2 text-sm font-bold bg-red-600/90 backdrop-blur-md shadow-lg shadow-red-900/50 border border-red-400/50">
                <AlertTriangle className="w-4 h-4 text-white" /> Multiple People
              </Badge>
            )}

            {/* Tracking Error */}
            {eye.error && (
              <Badge variant="destructive" className="px-3 py-1.5 gap-2 text-xs font-mono bg-orange-600/80 backdrop-blur-md">
                Tracker: {eye.error}
              </Badge>
            )}

            {isRecording && <Badge className="bg-red-500 animate-pulse">REC</Badge>}

            {/* General Check Error */}
            {error && (
              <Badge variant="destructive" className="px-3 py-1.5 gap-2 text-sm font-bold bg-red-600 border-2 border-white shadow-xl animate-bounce">
                Error: {error}
              </Badge>
            )}
          </div>

          {/* Speaking / Listening Visuals */}
          <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-slate-950/90 to-transparent flex flex-col items-center text-center">
            <h2 className="text-xl md:text-2xl font-medium text-white drop-shadow-md mb-2 max-w-2xl leading-snug">
              {tts.isSpeaking ? "AI is speaking..." : isRecording ? "Listening to you..." : isProcessing ? "Thinking..." : "Ready"}
            </h2>
            {tts.isSpeaking && (
              <div className="flex gap-1 h-8 items-end">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="w-1.5 bg-indigo-400 rounded-full animate-pulse" style={{ height: `${40 + Math.random() * 60}%`, animationDelay: `${i * 0.1}s` }} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          {!isRecording && !isProcessing && !tts.isSpeaking && (
            <Button size="lg" className="rounded-full px-8 h-12 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25" onClick={handleManualStart}>
              <Mic className="w-5 h-5 mr-2" /> Start / Resume Interview
            </Button>
          )}

          {isRecording && (
            <Button size="lg" variant="destructive" className="rounded-full px-8 h-12 shadow-lg shadow-red-500/25 animate-pulse" onClick={stopRecording}>
              <StopCircle className="w-5 h-5 mr-2" /> I'm Done Speaking
            </Button>
          )}

          <Button variant="outline" className="rounded-full h-12 border-slate-700 hover:bg-slate-800" asChild>
            <Link href="/dashboard">End Interview</Link>
          </Button>
        </div>
      </div>

      {/* RIGHT: Chat Interaction Panel */}
      <div className="hidden md:flex flex-col w-[400px] border-l border-slate-800/50 bg-slate-900/60 backdrop-blur-xl z-20">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <span className="font-semibold text-slate-200 flex items-center gap-2">
            <Brain className="w-4 h-4 text-indigo-400" /> Interview Chat
          </span>
          <Badge variant="secondary" className="bg-slate-800 text-xs">Llama 3 Active</Badge>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-6">
            {/* Intro */}
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 border border-indigo-500/30">
                <Brain className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl rounded-tl-none p-3 text-sm text-slate-300">
                Hello! I'm your AI interviewer for today. We'll be discussing <strong>{roleInput}</strong>. Let's get started.
              </div>
            </div>

            {history.map((turn, i) => (
              <div key={i} className={`flex gap-3 ${turn.role === "candidate" ? "flex-row-reverse" : ""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border 
                  ${turn.role === "candidate"
                    ? "bg-slate-700/50 border-slate-600"
                    : "bg-indigo-500/20 border-indigo-500/30"
                  }`}>
                  {turn.role === "candidate"
                    ? <div className="text-xs font-bold text-slate-400">ME</div>
                    : <Brain className="w-4 h-4 text-indigo-400" />
                  }
                </div>
                <div className={`p-3 text-sm rounded-2xl max-w-[80%] 
                  ${turn.role === "candidate"
                    ? "bg-indigo-600/10 border border-indigo-500/20 text-indigo-100 rounded-tr-none"
                    : "bg-slate-800/50 border border-slate-700/50 text-slate-300 rounded-tl-none"
                  }`}>
                  {turn.content}
                </div>
              </div>
            ))}

            {/* Current AI Question (Pending answer) */}
            {/* Current AI Question (Pending answer) */}
            {currentQuestion && history.length > 0 && history[history.length - 1].content !== currentQuestion && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 border border-indigo-500/30">
                  <Brain className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl rounded-tl-none p-3 text-sm text-slate-300 animate-in fade-in">
                  {currentQuestion}
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="flex gap-3 flex-row-reverse">
                <div className="bg-slate-800/50 rounded-2xl rounded-tr-none p-3 text-sm text-slate-400 flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" /> Processing...
                </div>
              </div>
            )}

            <div ref={scrollRef} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-slate-800 bg-slate-900/80">
          <div className="text-xs text-center text-slate-500">
            {isRecording ? "Listening..." : "Waiting for response..."}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense fallback={
      <div className="h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Interview...
      </div>
    }>
      <InterviewContent />
    </Suspense>
  );
}
