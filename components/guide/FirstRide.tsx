"use client";

import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

// General metro etiquette only: no station-specific facts, fares or timings (never invent them).
const STEPS: Record<Lang, [string, string][]> = {
  en: [
    ["Ticket", "Buy a ticket or QR at the counter or machine. Ask staff if unsure."],
    ["Gate", "Tap or scan your ticket at the entry gate. Keep it until you exit."],
    ["Platform", "Check the direction sign: towards Maan or towards District Court."],
    ["Wait", "Stand behind the yellow line. Let people get off first."],
    ["Ride", "Listen for your station announcement. VaatSathi can tell you how many stops."],
    ["Exit", "Follow exit signs. Photograph a sign and ask VaatSathi if you are lost."],
  ],
  mr: [
    ["तिकीट", "काउंटर किंवा मशीनवरून तिकीट किंवा QR घ्या. शंका असल्यास कर्मचाऱ्यांना विचारा."],
    ["गेट", "प्रवेश गेटवर तिकीट टॅप किंवा स्कॅन करा. बाहेर पडेपर्यंत ते जपून ठेवा."],
    ["फलाट", "दिशा फलक पाहा: माणकडे की जिल्हा न्यायालयाकडे."],
    ["थांबा", "पिवळ्या रेषेच्या मागे उभे राहा. आधी उतरणाऱ्यांना उतरू द्या."],
    ["प्रवास", "तुमच्या स्टेशनची घोषणा ऐका. किती स्टेशने आहेत ते वाटसाथी सांगेल."],
    ["बाहेर", "निर्गमन फलक पाहा. हरवल्यास फलकाचा फोटो काढून वाटसाथीला विचारा."],
  ],
  hi: [
    ["टिकट", "काउंटर या मशीन से टिकट या QR लें. शक हो तो कर्मचारियों से पूछें."],
    ["गेट", "एंट्री गेट पर टिकट टैप या स्कैन करें. बाहर निकलने तक संभालकर रखें."],
    ["प्लेटफ़ॉर्म", "दिशा बोर्ड देखें: माण की ओर या ज़िला न्यायालय की ओर."],
    ["इंतज़ार", "पीली लाइन के पीछे खड़े रहें. पहले उतरने वालों को उतरने दें."],
    ["सफ़र", "अपने स्टेशन की घोषणा सुनें. कितने स्टेशन हैं, वाटसाथी बताएगा."],
    ["बाहर", "एग्ज़िट बोर्ड देखें. भटक जाएँ तो बोर्ड की फ़ोटो लेकर वाटसाथी से पूछें."],
  ],
};

export default function FirstRide({ lang, simple }: { lang: Lang; simple: boolean }) {
  return (
    <section aria-labelledby="guide-title" className="flex flex-col gap-4">
      <h2 id="guide-title" className={`font-extrabold tracking-tight ${simple ? "text-3xl" : "text-2xl"}`}>
        {t(lang, "guideTitle")}
      </h2>
      <ol className="flex flex-col">
        {STEPS[lang].map(([title, body], i) => (
          <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STEPS[lang].length - 1 && (
              <span aria-hidden="true" className="absolute top-10 bottom-0 left-[19px] w-1.5 bg-pink/40" />
            )}
            <span
              aria-hidden="true"
              className="relative flex size-10 shrink-0 items-center justify-center rounded-full border-4 border-pink bg-bg font-mono font-bold text-pink"
            >
              {i + 1}
            </span>
            <div lang={lang} className="pt-1">
              <p className={`font-extrabold ${simple ? "text-2xl" : "text-lg"}`}>{title}</p>
              <p className={`leading-relaxed text-muted ${simple ? "text-xl" : ""}`}>{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
