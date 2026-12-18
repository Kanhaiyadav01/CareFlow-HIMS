export function Brand() {
  return (
    <strong className="brand">
      <svg viewBox="0 0 40 40" aria-hidden>
        <path
          fill="currentColor"
          d="M14 2h8c3 0 5 2 5 5v6h6q5 0 5 5v8H26L14 38h-1v-6q0-5-5-5H2v-9q0-5 5-5h6V3Z"
        />
        <path fill="currentColor" d="M14 25h13v9q0 4-4 4H13Z" />
        <path
          fill="none"
          stroke="var(--surface)"
          strokeWidth="2.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          d="M7 21h7l4-8 4 14 4-8h7"
        />
      </svg>
      CareFlow <small>HIMS</small>
    </strong>
  );
}
