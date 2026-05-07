import { useTranslations } from "next-intl";
import Link from "next/link";

export function Hero() {
  const t = useTranslations("landing.hero");
  return (
    <section className="container mx-auto py-20 text-center">
      <h1 className="text-5xl font-bold mb-6">{t("title")}</h1>
      <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
        {t("subtitle")}
      </p>
      <Link
        href="/calculator"
        className="inline-block px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90"
      >
        {t("cta")} →
      </Link>
    </section>
  );
}
