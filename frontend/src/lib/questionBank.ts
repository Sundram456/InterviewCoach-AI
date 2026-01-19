export function getStarterQuestion(topic: string): string {
  const t = topic.toLowerCase();
  if (t.includes("react")) return "Explain React hooks and why they exist.";
  if (t.includes("javascript")) return "Explain event loop and microtasks.";
  if (t.includes("python")) return "Explain Python generators with an example.";
  return `Explain the fundamentals of ${topic}.`;
}
