import { useTranslations } from "next-intl";

export function ValueProps() {
  const t = useTranslations("landing.value");
  const items = [
    { icon: "💰", key: "compare" },
    { icon: "📊", key: "neutral" },
    { icon: "🔄", key: "fresh" },
  ];
  return (
    <section className="container mx-auto py-16 grid md:grid-cols-3 gap-8">
      {items.map((item) => (
        <div key={item.key} className="text-center">
          <div className="text-4xl mb-3">{item.icon}</div>
          <h3 className="text-xl font-semibold mb-2">{t(`${item.key}.title`)}</h3>
          <p className="text-muted-foreground">{t(`${item.key}.body`)}</p>
        </div>
      ))}
    </section>
  );
}
