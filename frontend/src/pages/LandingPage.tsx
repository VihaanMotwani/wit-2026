import { MorphingText } from "@/components/ui/morphing-text"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Globe,
  Move,
  Eye,
  Monitor,
  Gamepad2,
  Video,
  ArrowRight,
  Accessibility,
  Sparkles,
} from "lucide-react"

const Logo = ({ className }: { className?: string }) => (
  <img src="/logo.png" alt="" className={className} />
)

const MORPH_TEXTS = [
  "Voice",
  "Vision",
  "Touch",
  "Gesture",
  "Audio",
  "Haptics",
]

const FEATURES = [
  {
    icon: Globe,
    tag: "Browser Agent",
    title: "AbleLayer Navigate",
    description:
      "An intelligent browser assistant that completes web tasks through voice or text commands. Fill forms, book appointments, pay bills — hands-free. Context-aware DOM understanding, step-by-step confirmation, risk detection before financial submissions, and guided form filling.",
    supports: ["Motor impairments", "Low vision", "Non-verbal users", "Cognitive load"],
    link: "http://localhost:5173",
  },
  {
    icon: Move,
    tag: "Head-Controlled Browser",
    title: "NodOS",
    description:
      "A hands-free browsing system where head movement controls the cursor. Dwell-to-click, snap-to interactive elements, adjustable sensitivity, on-screen keyboard with predictive text, optional blink-based confirmation, and tremor stabilization filter.",
    supports: ["Quadriplegic users", "Tremor conditions", "Limited hand mobility", "Temporary injury"],
  },
  {
    icon: Eye,
    tag: "Chrome Extension",
    title: "ClearView",
    description:
      "A UI transformation engine that converts any webpage into an accessible layout. High contrast themes, large target buttons, simplified layouts, read-aloud mode, font and spacing controls, color blindness modes, and distraction reduction.",
    supports: ["Elderly users", "Low vision", "ADHD / cognitive overload", "Dyslexia"],
  },
  {
    icon: Monitor,
    tag: "Desktop Agent",
    title: "AbleLayer Core",
    description:
      "An OS-level assistant for navigating apps, files, and system settings. Voice app launching, file search, desktop simplification mode, large tile launcher, screen explanation, emergency shortcuts, and offline command support.",
    supports: ["Motor disabilities", "Elderly users", "Cognitive support", "Offline scenarios"],
  },
  {
    icon: Gamepad2,
    tag: "Inclusive Gaming",
    title: "AblePlay",
    description:
      "Adaptive multiplayer and offline games built for mixed-ability participation. Voice-controlled and head-controlled games, adjustable difficulty, turn-based accessible mode, multiplayer with mixed input modes, and progress tracking.",
    supports: ["Social inclusion", "Confidence building", "Cognitive reinforcement"],
  },
  {
    icon: Video,
    tag: "Video Call + ASL",
    title: "AbleConnect",
    description:
      "An adaptive video communication system with real-time ASL translation. Live ASL-to-text, text-to-speech, live captions, gesture detection overlay, adjustable subtitles, visual cue notifications, and audio-to-text transcription.",
    supports: ["Deaf users", "Hard of hearing", "Non-verbal users", "Mixed-ability conversations"],
  },
]

const STATS = [
  { value: "6", label: "Core Modules" },
  { value: "6+", label: "Input Modes" },
  { value: "WCAG 2.2", label: "AA Compliant" },
  { value: "Offline", label: "Ready" },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2 focus:rounded-md focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 h-16" aria-label="Main navigation">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight">AbleLayer</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="#features"
              className="hidden sm:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 rounded-sm px-2 py-1"
            >
              Features
            </a>
            <a
              href="http://localhost:5173"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
              aria-label="Launch the Browser Assistant"
            >
              Launch Assistant
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden" aria-labelledby="hero-heading">
          <div className="mx-auto max-w-4xl px-6 pt-24 pb-20 text-center sm:pt-32 sm:pb-28">
            <img src="/logo.png" alt="AbleLayer logo" className="mx-auto mb-8 h-24 w-24 sm:h-28 sm:w-28" />

            <Badge variant="secondary" className="mb-6 text-xs font-medium tracking-wide uppercase">
              <Accessibility className="mr-1.5 h-3 w-3" aria-hidden="true" />
              Multi-Ability Interaction Layer
            </Badge>

            <h1 id="hero-heading" className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1] mb-6">
              The web, powered by
            </h1>

            <MorphingText
              texts={MORPH_TEXTS}
              className="h-16 sm:h-20 lg:h-24 text-primary"
            />

            <p className="mx-auto mt-8 max-w-2xl text-lg text-muted-foreground leading-relaxed sm:text-xl">
              <strong className="text-foreground">AbleLayer</strong> adapts digital systems to human ability. Voice, vision, gesture, and touch working together — so the web works for everyone.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                className="rounded-full px-8 text-base font-semibold h-12 min-w-[200px]"
                asChild
              >
                <a href="http://localhost:5173">
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
                  Try AbleLayer Navigate
                </a>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="rounded-full px-8 text-base font-semibold h-12 min-w-[200px]"
                asChild
              >
                <a href="#features">
                  Explore All Features
                </a>
              </Button>
            </div>
          </div>

          <div
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-primary/5 blur-3xl"
            aria-hidden="true"
          />
        </section>

        {/* Stats */}
        <section aria-label="Key metrics" className="border-y border-border/50 bg-muted/30">
          <div className="mx-auto max-w-4xl px-6 py-8">
            <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {STATS.map((stat) => (
                <div key={stat.label} className="text-center">
                  <dt className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{stat.label}</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-tight">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <Separator />

        {/* Features */}
        <section id="features" className="scroll-mt-20" aria-labelledby="features-heading">
          <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
            <div className="text-center mb-16">
              <h2 id="features-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                6 modules. Every barrier covered.
              </h2>
              <p className="mt-4 text-muted-foreground text-lg max-w-2xl mx-auto">
                Not one tool. A full platform that adapts across vision, motor, hearing, and cognitive barriers — online and offline, individually and socially.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                const inner = (
                  <article
                    key={feature.title}
                    className="group flex flex-col rounded-xl border border-border/60 bg-card p-6 transition-colors hover:border-border hover:bg-accent/30 focus-within:ring-2 focus-within:ring-ring"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="inline-flex items-center justify-center rounded-lg bg-muted p-2.5">
                        <Icon className="h-5 w-5 text-foreground" aria-hidden="true" />
                      </div>
                      <Badge variant="outline" className="text-[10px] font-medium uppercase tracking-wider">{feature.tag}</Badge>
                    </div>
                    <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
                      {feature.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {feature.supports.map((s) => (
                        <span key={s} className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </article>
                )

                if (feature.link) {
                  return (
                    <a key={feature.title} href={feature.link} className="no-underline text-inherit">
                      {inner}
                    </a>
                  )
                }
                return <div key={feature.title}>{inner}</div>
              })}
            </div>
          </div>
        </section>

        <Separator />

        {/* Why multimodal */}
        <section aria-labelledby="multimodal-heading" className="bg-muted/20">
          <div className="mx-auto max-w-4xl px-6 py-20 sm:py-28">
            <h2 id="multimodal-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl text-center mb-12">
              Truly multimodal
            </h2>
            <div className="grid gap-8 sm:grid-cols-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Input Modes</h3>
                <ul className="space-y-1.5 text-sm text-foreground">
                  <li>Voice</li>
                  <li>Text</li>
                  <li>Head movement</li>
                  <li>Blink / dwell</li>
                  <li>Touch</li>
                  <li>Keyboard</li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Output Modes</h3>
                <ul className="space-y-1.5 text-sm text-foreground">
                  <li>Visual simplification</li>
                  <li>Audio narration</li>
                  <li>Text captions</li>
                  <li>Step-by-step overlays</li>
                  <li>Color adaptation</li>
                  <li>Large UI targets</li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Cognitive Modes</h3>
                <ul className="space-y-1.5 text-sm text-foreground">
                  <li>Guided mode</li>
                  <li>Simplified mode</li>
                  <li>One-step mode</li>
                  <li>Risk-confirmation mode</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* CTA */}
        <section aria-labelledby="cta-heading" className="relative overflow-hidden">
          <div className="mx-auto max-w-3xl px-6 py-20 sm:py-28 text-center">
            <h2 id="cta-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl mb-4">
              Experience it now
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">
              Launch the Browser Assistant and control the web with your voice. No setup, no friction — just speak.
            </p>
            <Button
              size="lg"
              className="rounded-full px-10 text-base font-semibold h-12"
              asChild
            >
              <a href="http://localhost:5173">
                Launch AbleLayer Navigate
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </div>
          <div
            className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-[400px] w-[600px] rounded-full bg-primary/5 blur-3xl"
            aria-hidden="true"
          />
        </section>
      </main>

      <footer className="border-t border-border/50 py-8" role="contentinfo">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Logo className="h-5 w-5" />
            <span className="font-semibold text-foreground">AbleLayer</span>
          </div>
          <p>A Multi-Ability Interaction Layer that adapts digital systems to human ability.</p>
        </div>
      </footer>
    </div>
  )
}
