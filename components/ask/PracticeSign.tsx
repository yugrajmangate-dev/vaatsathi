// Original illustration of a generic metro direction sign, for the labelled practice mode.
// Not a copy of any real Pune Metro sign.
export default function PracticeSign({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label="Practice sign: Platform towards Maan on the left, Lift on the right">
      <rect width="320" height="180" rx="10" fill="#0e1a2b" />
      <rect y="0" width="320" height="10" rx="4" fill="#ff2e88" />
      <g fill="#fff" fontFamily="var(--font-latin), var(--font-deva), sans-serif" fontWeight="700">
        <text x="20" y="62" fontSize="40">←</text>
        <text x="70" y="52" fontSize="18">Platform 1</text>
        <text x="70" y="76" fontSize="16">माणकडे · Towards Maan</text>
        <line x1="16" y1="100" x2="304" y2="100" stroke="#ffffff40" strokeWidth="2" />
        <text x="20" y="140" fontSize="20">लिफ्ट · Lift</text>
        <text x="20" y="164" fontSize="13" fill="#ffffffb0">लिफ़्ट</text>
        <text x="262" y="152" fontSize="44">→</text>
      </g>
    </svg>
  );
}

export const PRACTICE_ANSWERS = {
  en: {
    transcript: "Where is the lift?",
    nextStep: "Turn right and follow the arrow to the Lift sign.",
    answer: "The sign shows the lift to the right. The left arrow goes to Platform 1 towards Maan.",
  },
  mr: {
    transcript: "लिफ्ट कुठे आहे?",
    nextStep: "उजवीकडे वळा आणि 'लिफ्ट' फलकाच्या बाणानुसार जा.",
    answer: "फलकावर लिफ्ट उजवीकडे दाखवली आहे. डावीकडचा बाण माणकडे जाणाऱ्या फलाट १ कडे जातो.",
  },
  hi: {
    transcript: "लिफ़्ट कहाँ है?",
    nextStep: "दाईं ओर मुड़ें और 'लिफ़्ट' बोर्ड के तीर के साथ जाएँ.",
    answer: "बोर्ड पर लिफ़्ट दाईं ओर दिखाई गई है. बायाँ तीर माण की ओर प्लेटफ़ॉर्म 1 पर जाता है.",
  },
} as const;
