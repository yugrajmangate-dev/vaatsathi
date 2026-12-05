# VaatSathi UI and 3D design spec

Spec only; built on 5 Dec in Google AI Studio. Goal: the most memorable demo in the room **without risking the working core**. 3D has a function (choosing the station), not just decoration.

## 1. Visual language

| Token | Value | Use | Contrast on `bg` |
|---|---|---|---|
| `bg` | `#0B0B12` | Page background | — |
| `surface` | `#14141F` | Cards (glass: surface at 70 % + 12 px backdrop blur) | — |
| `border` | `#2A2A3A` | Card borders | — |
| `text` | `#F5F5F7` | Body text | 18.0 : 1 |
| `muted` | `#A1A1B5` | Secondary text | 7.7 : 1 |
| `pink` | `#FF2E88` | The line, primary buttons, focus | 5.6 : 1 |
| `cyan` | `#22D3EE` | Secondary accent, "you are here" | 10.8 : 1 |

- On pink buttons use **`#0B0B12` text** (5.6 : 1). White on pink is 3.5 : 1 and fails WCAG AA for body text.
- Body text ≥ 16 px (Simple View ≥ 20 px). Touch targets ≥ 44 × 44 px. Visible focus ring (2 px cyan outline, 2 px offset).
- Fonts: Noto Sans Devanagari (covers Latin + Devanagari). Original artwork only: **no Pune Metro, Maha-Metro, PMRDA or Google logos or official map art.**

## 2. Screens

### A. Home: choose your station
- Top bar: VaatSathi wordmark · language chips **मराठी / हिंदी / English** · **Simple View** toggle (always visible).
- **3D mode (default if WebGL works):** "The Pink Line" hero (section 5). Tap a station → camera flies to it → glass card slides up: station name in 3 languages, "Not open yet" badge if `isOpen=false`, button **I'm here, ask VaatSathi**.
- **Simple View:** a vertical list of the 23 stations in order, big rows, closed stations greyed with "Not open yet". Tap = choose.
- The chosen station stays pinned at the top of the Ask screen ("You are at: Wakad Chowk · वाकड चौक").

### B. Ask
- Huge round **mic** button (≥ 96 px): press and hold to record (max 15 s), live waveform ring while recording, release to send.
- **Camera** button: opens the phone camera (`<input type="file" accept="image/*" capture="environment">`). Thumbnail with a scan-line sweep animation while Gemini reads it; "Remove photo" link.
- **Text** field: "Or type your question" + Send.
- Privacy line under the buttons: "Photos and voice are sent to Google Gemini to answer you. Nothing is stored by VaatSathi."

### C. Answer card
- "You asked: …" (`transcript`, small).
- **Next step** in very large type (`nextStep`). Then `answer` in normal size.
- **Listen again** button. The answer auto-plays once.
- "What the sign says" (`signReading`), collapsible.
- If `confidence = low`: a cyan note "Not sure. Please ask station staff."
- If `needsLastMile`: **Last mile** chips: Walk / Bus / Auto → open Google Maps directions from the station to `destination` in a new tab. Gemini's `suggestedMode` chip is highlighted, with `lastMileTip` above the chips.

### D. States (every screen has one visible state at all times; never a blank screen)

| State | What the user sees | Spoken / screen-reader text |
|---|---|---|
| `idle` | Mic, camera, text field enabled | — |
| `recording` | Mic pulses, waveform ring, timer 0–15 s | "Recording" |
| `uploading` | Progress bar, photo scan-line | "Sending" |
| `thinking` | Pink line "train" animation along a progress bar | "Preparing your answer" |
| `answer` | Answer card | The next step is announced (`aria-live="polite"`) |
| `retrying` | Amber bar "Network weak, retrying…" (one automatic retry after a 20 s timeout) | Same text |
| `error` | Red card "Something went wrong. Try again." + Retry button; typed question kept | Same text |
| `offline` | Grey bar "You're offline"; Ask buttons disabled; station list still works | Same text |

## 3. Component tree

```text
App
├── TopBar (Wordmark, LanguageChips, SimpleViewToggle)
├── StationPicker
│   ├── PinkLine3D            (lazy-loaded; only in 3D mode)
│   │   ├── LineTube, StationNode ×23, Train, CameraRig
│   │   └── StationCard       (glass card, "I'm here")
│   └── StationList           (Simple View, and fallback when 3D is off)
├── AskPanel
│   ├── CurrentStationBadge
│   ├── MicButton (WaveformRing)
│   ├── PhotoButton (Thumbnail, ScanLine)
│   ├── TextAsk
│   └── StatusBar (state from section 2D)
└── AnswerCard
    ├── Transcript, NextStep, AnswerText, ListenButton
    ├── SignReading (collapsible)
    └── LastMileChips (Walk / Bus / Auto)
```

## 4. Accessibility (our track; must be visible in the demo)

- Simple View: no 3D, ≥ 20 px text, maximum contrast, one column, big buttons.
- Respect `prefers-reduced-motion`: no camera drift, no fly-to, no pulsing; Simple View can be the default.
- Everything reachable by keyboard and screen reader: real `<button>`s with labels in the current language, `aria-live="polite"` on the answer, `<html lang>` switches with the UI language (`mr`, `hi`, `en`).
- Spoken answers by default; directions phrased step by step ("take the stairs on your left, then walk straight").
- Never rely on colour alone (closed stations: grey **and** "Not open yet" text).

### UI labels (native speaker on the team: please check मराठी and हिंदी)

| Key | English | मराठी | हिंदी |
|---|---|---|---|
| chooseStation | Choose your station | तुमचे स्टेशन निवडा | अपना स्टेशन चुनें |
| imHere | I'm here, ask VaatSathi | मी इथे आहे, वाटसाथीला विचारा | मैं यहाँ हूँ, वाटसाथी से पूछें |
| youAreAt | You are at | तुम्ही येथे आहात | आप यहाँ हैं |
| notOpenYet | Not open yet | अजून सुरू नाही | अभी शुरू नहीं |
| holdToSpeak | Hold to speak | बोलण्यासाठी दाबून ठेवा | बोलने के लिए दबाकर रखें |
| takePhoto | Photo of a sign | फलकाचा फोटो | बोर्ड की फ़ोटो |
| removePhoto | Remove photo | फोटो काढून टाका | फ़ोटो हटाएँ |
| typeQuestion | Or type your question | किंवा तुमचा प्रश्न लिहा | या अपना सवाल लिखें |
| send | Send | पाठवा | भेजें |
| recording | Recording | रेकॉर्डिंग चालू आहे | रिकॉर्डिंग चालू है |
| sending | Sending | पाठवत आहे | भेजा जा रहा है |
| thinking | Preparing your answer | उत्तर तयार होत आहे | जवाब तैयार हो रहा है |
| youAsked | You asked | तुम्ही विचारले | आपने पूछा |
| nextStep | Your next step | तुमची पुढची पायरी | आपका अगला कदम |
| listenAgain | Listen again | पुन्हा ऐका | फिर से सुनें |
| signSays | What the sign says | फलकावर काय लिहिले आहे | बोर्ड पर क्या लिखा है |
| notSure | Not sure. Please ask station staff. | खात्री नाही. कृपया स्टेशन कर्मचाऱ्यांना विचारा. | पक्का नहीं पता. कृपया स्टेशन कर्मचारियों से पूछें. |
| lastMile | Last mile | स्टेशनपासून पुढे | स्टेशन से आगे |
| walk | Walk | चालत | पैदल |
| bus | Bus | बस | बस |
| auto | Auto | रिक्षा | ऑटो |
| opensMaps | Opens Google Maps | Google Maps मध्ये उघडते | Google Maps में खुलता है |
| simpleView | Simple View | सोपे दृश्य | सरल दृश्य |
| view3d | 3D View | 3D दृश्य | 3D दृश्य |
| retrying | Network weak, retrying… | नेटवर्क कमकुवत आहे, पुन्हा प्रयत्न करत आहे… | नेटवर्क कमज़ोर है, फिर से कोशिश हो रही है… |
| error | Something went wrong. Try again. | काहीतरी चुकले. पुन्हा प्रयत्न करा. | कुछ गड़बड़ हुई. फिर से कोशिश करें. |
| retry | Try again | पुन्हा प्रयत्न करा | फिर से कोशिश करें |
| offline | You're offline | तुम्ही ऑफलाइन आहात | आप ऑफ़लाइन हैं |
| privacy | Photos and voice are sent to Google Gemini to answer you. Nothing is stored by VaatSathi. | उत्तर देण्यासाठी फोटो आणि आवाज Google Gemini कडे पाठवले जातात. वाटसाथी काहीही साठवत नाही. | जवाब देने के लिए फ़ोटो और आवाज़ Google Gemini को भेजे जाते हैं. वाटसाथी कुछ भी सेव नहीं करता. |

## 5. 3D hero: "The Pink Line" (three.js via @react-three/fiber + drei)

- **Stage:** dark night background (`bg`), soft fog, slow idle camera drift (off with reduced motion).
- **Line:** a glowing magenta tube (`TubeGeometry` along a `CatmullRomCurve3`) through the 23 station positions, projected from lat/lng (`x = (lng − lng₀) · cos(lat₀)`, `z = −(lat − lat₀)`, normalised to about 20 units wide).
- **Stations:** low-poly spheres, pulsing emissive pink; closed stations grey and not pulsing. Labels (Marathi + English) via drei `<Html>` only for the selected and the two neighbouring stations, so the screen stays readable.
- **Train:** a small capsule gliding along the curve on a loop.
- **Interaction:** tap a station → camera flies to it (~0.8 s), the node grows, the StationCard slides up. Drag to orbit (limited angles), pinch to zoom on mobile.
- **Bloom:** subtle, only if it holds 30 FPS; skip it otherwise.

### Performance budget and fallback
- First meaningful paint without waiting for 3D: lazy-load the scene; show the Simple View list until it is ready.
- Device pixel ratio capped at 1.5; no external models or textures; low-poly geometry only.
- **Auto-fallback to Simple View** if WebGL is unavailable or FPS stays under 30 for 2 seconds.
- **Timebox on 5 Dec:** 12:10 to a **hard stop at 12:20** (`BUILD_PROMPTS_CLAUDE_CODE.md` P4). If it isn't smooth on a mid-range Android phone by then, ship Simple View as the default and keep 3D behind an "Explore in 3D" button.
