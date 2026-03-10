import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

const levels = [
  {
    number: "1",
    title: "Early Career",
    subtitle: "Foundation Builder",
    price: "$29",
    period: "/month",
    description:
      "For professionals in their first 5 years. Build foundational skills, access curated learning resources, and get matched with mentors who've walked your path.",
    features: [
      "AI-powered mentor matching",
      "Access to learning resource library",
      "Curated Coursera & partner courses",
      "Community forum access",
      "1 mentor session per month (included)",
      "Freelance marketplace profile",
    ],
  },
  {
    number: "2",
    title: "Mid-Level",
    subtitle: "Growth Accelerator",
    price: "$59",
    period: "/month",
    description:
      "For professionals with 5-12 years of experience. Accelerate your growth with advanced resources, priority matching, and expanded mentorship access.",
    features: [
      "Everything in Level 1",
      "Priority AI mentor matching",
      "Advanced leadership courses",
      "2 mentor sessions per month (included)",
      "Featured marketplace listing",
      "Peer mastermind groups",
      "Career transition coaching",
    ],
    highlighted: true,
  },
  {
    number: "3",
    title: "Top-Level",
    subtitle: "Legacy Leader",
    price: "$99",
    period: "/month",
    description:
      "For senior leaders and executives. Refine your legacy, mentor the next generation, and access exclusive C-suite networks across the continent.",
    features: [
      "Everything in Level 2",
      "Executive mentor network",
      "Unlimited included sessions",
      "Private leadership retreats",
      "Become a paid mentor on the platform",
      "Speaking & thought leadership opportunities",
      "White-glove onboarding",
    ],
  },
];

const PathwaysSection = () => {
  return (
    <section id="pathways" className="py-20 md:py-28 section-warm">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="font-display text-3xl md:text-5xl font-bold text-accent mb-4">
            Curated Mentorship Pathways
          </h2>
          <p className="font-body text-sm md:text-base text-foreground/70 sora-regular">
            Your monthly platform for growth. More affordable than one-off sessions, with learning resources, courses, a marketplace, and AI-powered matching built in.
          </p>
        </div>

        {/* Full-width horizontal bands */}
        <div className="flex flex-col gap-6">
          {levels.map((level) => (
            <div
              key={level.number}
              className={`relative rounded-lg border overflow-hidden transition-all ${
                level.highlighted
                  ? "bg-card border-primary shadow-elevated"
                  : "bg-card border-border shadow-card"
              }`}
            >
              <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8 p-8 lg:p-10">
                {/* Large numeral */}
                <div className="shrink-0">
                  <span className="font-display text-7xl lg:text-8xl font-bold text-primary/15">
                    {level.number}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-3 mb-1">
                    <h3 className="font-display text-2xl font-bold text-accent">
                      {level.title}
                    </h3>
                    <span className="font-body text-sm sora-medium text-primary">
                      {level.subtitle}
                    </span>
                  </div>
                  <p className="font-body text-sm text-foreground/70 mb-4 max-w-xl leading-relaxed sora-regular">
                    {level.description}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {level.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 font-body text-sm text-foreground sora-regular">
                        <Check className="h-4 w-4 text-primary shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Price + CTA */}
                <div className="shrink-0 text-center lg:text-right">
                  <div className="mb-4">
                    <span className="font-display text-4xl font-bold text-accent">{level.price}</span>
                    <span className="font-body text-muted-foreground sora-light">{level.period}</span>
                  </div>
                  <Button variant={level.highlighted ? "default" : "secondary"} size="lg" className="font-body sora-semibold">
                    Get Started
                  </Button>
                  <p className="font-body text-xs text-muted-foreground mt-2 sora-light">
                    Cancel anytime
                  </p>
                </div>
              </div>
              {level.highlighted && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs sora-semibold px-4 py-1 rounded-bl-md">
                  Most Popular
                </div>
              )}
            </div>
          ))}
        </div>

        {/* One-off sessions note */}
        <div className="mt-12 text-center bg-card rounded-lg p-8 border border-border shadow-card">
          <h3 className="font-display text-xl font-semibold text-accent mb-2">
            Prefer a One-Off Session?
          </h3>
          <p className="font-body text-sm text-foreground/70 max-w-xl mx-auto mb-4 sora-regular">
            Book a single mentorship session with any mentor for a flat fee. But a monthly pathway gives you more sessions, learning resources, and marketplace access — making it far more valuable long term.
          </p>
          <Button variant="outline" className="font-body sora-semibold">Book a Single Session — from $75</Button>
        </div>
      </div>
    </section>
  );
};

export default PathwaysSection;
