/**
 * Purpose: Shared content block for the Help Center — Key contacts, Helpful information, Help desk (FAQs + mailto).
 * DB tables: help_contacts, help_articles, help_faqs
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Phone, MessageCircle, LifeBuoy, BookOpen, Users } from "lucide-react";

type Contact = { id: string; name: string; role: string | null; email: string | null; phone: string | null; whatsapp: string | null; notes: string | null };
type Article = { id: string; title: string; body: string; category: string | null };
type Faq = { id: string; question: string; answer: string; category: string | null };

const FALLBACK_SUPPORT_EMAIL = "support@becauseshecan.com";

const HelpContent = ({ compact = false }: { compact?: boolean }) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      supabase.from("help_contacts").select("*").eq("is_active", true).order("sort_order").order("name"),
      supabase.from("help_articles").select("*").eq("is_active", true).order("sort_order").order("title"),
      supabase.from("help_faqs").select("*").eq("is_active", true).order("sort_order").order("question"),
    ]).then(([c, a, f]) => {
      if (!mounted) return;
      setContacts((c.data as Contact[]) || []);
      setArticles((a.data as Article[]) || []);
      setFaqs((f.data as Faq[]) || []);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  const supportEmail = contacts.find((c) => c.email)?.email || FALLBACK_SUPPORT_EMAIL;

  return (
    <div className={compact ? "space-y-6" : "space-y-10"}>
      {/* Key contacts */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-bold">Key contacts</h2>
        </div>
        {loading ? (
          <p className="font-body text-sm text-muted-foreground">Loading…</p>
        ) : contacts.length === 0 ? (
          <p className="font-body text-sm text-muted-foreground">No contacts available yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {contacts.map((c) => (
              <Card key={c.id} className="shadow-card">
                <CardContent className="p-4 space-y-1">
                  <p className="font-body font-semibold">{c.name}</p>
                  {c.role && <p className="font-body text-xs text-muted-foreground">{c.role}</p>}
                  {c.notes && <p className="font-body text-sm mt-1">{c.notes}</p>}
                  <div className="flex flex-wrap gap-3 pt-2 text-sm font-body">
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                        <Mail className="h-3.5 w-3.5" />{c.email}
                      </a>
                    )}
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                        <Phone className="h-3.5 w-3.5" />{c.phone}
                      </a>
                    )}
                    {c.whatsapp && (
                      <a
                        href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`}
                        target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />WhatsApp
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Helpful information */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-bold">Helpful information</h2>
        </div>
        {loading ? (
          <p className="font-body text-sm text-muted-foreground">Loading…</p>
        ) : articles.length === 0 ? (
          <p className="font-body text-sm text-muted-foreground">No articles yet.</p>
        ) : (
          <Accordion type="multiple" className="w-full">
            {articles.map((a) => (
              <AccordionItem key={a.id} value={a.id}>
                <AccordionTrigger className="font-body text-left">
                  <span>
                    {a.title}
                    {a.category && (
                      <span className="ml-2 text-xs text-muted-foreground font-normal">· {a.category}</span>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="font-body text-sm whitespace-pre-wrap leading-relaxed text-foreground/80">
                    {a.body}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </section>

      {/* Help desk */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <LifeBuoy className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-bold">Help desk</h2>
        </div>
        {loading ? (
          <p className="font-body text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            {faqs.length > 0 && (
              <Accordion type="multiple" className="w-full mb-4">
                {faqs.map((f) => (
                  <AccordionItem key={f.id} value={f.id}>
                    <AccordionTrigger className="font-body text-left">{f.question}</AccordionTrigger>
                    <AccordionContent>
                      <div className="font-body text-sm whitespace-pre-wrap leading-relaxed text-foreground/80">
                        {f.answer}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
            <Card className="shadow-card bg-muted/40">
              <CardContent className="p-4 space-y-2">
                <p className="font-body text-sm">
                  Can't find what you're looking for? Reach our support team directly.
                </p>
                <a
                  href={`mailto:${supportEmail}?subject=Ascendency%20help%20request`}
                  className="inline-flex items-center gap-2 font-body text-sm font-semibold text-primary hover:underline"
                >
                  <Mail className="h-4 w-4" />
                  {supportEmail}
                </a>
              </CardContent>
            </Card>
          </>
        )}
      </section>
    </div>
  );
};

export default HelpContent;