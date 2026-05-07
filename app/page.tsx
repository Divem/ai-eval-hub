import { Hero } from "@/components/landing/hero";
import { ValueProps } from "@/components/landing/value-props";
import { VendorsGrid } from "@/components/landing/vendors-grid";
import { CTA } from "@/components/landing/cta";

export default function LandingPage() {
  return (
    <main>
      <Hero />
      <ValueProps />
      <VendorsGrid />
      <CTA />
    </main>
  );
}
