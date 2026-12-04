import { Navbar } from '@/components/shared/Navbar';
import { Hero } from '@/components/landing/Hero';
import { StatsBar } from '@/components/landing/StatsBar';
import { Problem } from '@/components/landing/Problem';
import { Features } from '@/components/landing/Features';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { Differentiator } from '@/components/landing/Differentiator';
import { CTA } from '@/components/landing/CTA';
import { Footer } from '@/components/shared/Footer';
import { PixelDivider } from '@/components/landing/PixelDivider';
import { PixelTransition } from '@/components/landing/PixelTransition';
import { PixelSignature } from '@/components/landing/PixelSignature';

export default function Home() {
  return (
    <div className="min-h-screen relative">
      <div className="pixel-grid-overlay" />
      <Navbar />
      <main className="relative z-[2]">
        <Hero />
        <PixelTransition />
        <PixelDivider variant="wave" color="var(--scene-aurora)" />
        <Problem />
        <PixelDivider variant="flow" color="var(--scene-ice)" speed={0.8} />
        <StatsBar />
        <PixelDivider variant="drift" color="var(--accent)" speed={0.6} />
        <Features />
        <PixelDivider variant="wave" color="var(--scene-teal)" speed={1.2} />
        <HowItWorks />
        <PixelDivider variant="flow" color="var(--accent)" />
        <Differentiator />
        <PixelDivider variant="drift" color="var(--accent)" speed={0.7} />
        <CTA />
        <PixelSignature />
      </main>
      <Footer />
    </div>
  );
}
