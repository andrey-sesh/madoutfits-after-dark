export function MadLogo({ className = "h-10 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 132 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="MadOutfit's"
    >
      <text
        x="6"
        y="32"
        fill="currentColor"
        fontFamily="Anton, Impact, sans-serif"
        fontSize="32"
        letterSpacing="1.2"
      >
        mad
      </text>
      <text
        x="7"
        y="46"
        fill="currentColor"
        fontFamily="Space Grotesk, sans-serif"
        fontSize="11.5"
        fontWeight="700"
        letterSpacing="0.4"
      >
        madOutfit&apos;s
      </text>
      <path
        d="M84 4C103 8 117 20 118 33C118.6 41 111 49 97 51C106 46 111 39 110 31C109 21 98 13 84 10V4Z"
        fill="currentColor"
      />
      <path
        d="M90 13C101 16 108 23 108.5 31C109 36.5 105 42 98 45"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}