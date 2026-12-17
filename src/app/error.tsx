"use client";
export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="skeleton">
      <h2>Unable to load the workspace</h2>
      <button onClick={reset}>Retry</button>
    </main>
  );
}
