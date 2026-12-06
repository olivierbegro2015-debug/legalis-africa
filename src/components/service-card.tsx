import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Scale,
  FileText,
  ChartNoAxesCombined,
  Calculator,
  ShieldCheck,
  Users,
  Building2,
  BriefcaseBusiness,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { services, formatPrice } from "@/lib/catalog";
const icons = {
  scale: Scale,
  file: FileText,
  chart: ChartNoAxesCombined,
  calculator: Calculator,
  shield: ShieldCheck,
  users: Users,
  building: Building2,
  briefcase: BriefcaseBusiness,
};
export function ServiceCard({ service }: { service: (typeof services)[number] }) {
  const Icon = icons[service.icon];
  return (
    <article className="service-card">
      <div className="service-icon">
        <Icon size={23} />
      </div>
      <div className="desk">{service.desk}</div>
      <h3>{service.title}</h3>
      <p>{service.description}</p>
      <div className="service-bottom">
        <span>{formatPrice(service.price)}</span>
        <Button variant="ghost" size="icon" asChild>
          <Link
            to="/services/$slug"
            params={{ slug: service.slug }}
            aria-label={`Découvrir ${service.title}`}
          >
            <ArrowUpRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
