const BRANDS = [
  "NIKE",
  "ADIDAS",
  "PUMA",
  "NEW BALANCE",
  "REEBOK",
  "UNDER ARMOUR",
  "ASICS",
  "JORDAN",
];

export function BrandMarquee() {
  return (
    <section className="border-y border-border bg-surface py-8">
      <div className="relative overflow-hidden">
        <div className="flex w-max animate-marquee">
          {Array.from({ length: 2 }).map((_, b) => (
            <div key={b} className="flex shrink-0">
              {BRANDS.map((brand) => (
                <span
                  key={brand + b}
                  className="font-display mx-10 text-3xl text-muted/40 transition-colors hover:text-accent"
                >
                  {brand}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
