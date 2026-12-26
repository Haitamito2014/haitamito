import type { Lang } from "@/lib/dates";
import type { EventTypeId } from "@/lib/schema";

export type Bilingual = Record<Lang, string>;

export interface EventData {
  id: string;
  type: EventTypeId;
  title: Bilingual;
  date: string;
  time: string;
  /** Instant UTC en ms, calculé par le serveur. */
  epoch: number;
  venue: Bilingual;
  address: string;
  mapsUrl: string;
}

export interface InvitationData {
  templateId: string;
  locales: Lang[];
  name1: Bilingual;
  name2: Bilingual;
  message: Bilingual;
  photoUrl: string | null;
  musicUrl: string | null;
  events: EventData[];
  rsvp: { companions: boolean; maxGuests: number; children: boolean; perEvent: boolean };
}

/** live : invités ; preview : filigrane ; demo : modèle public. */
export type ViewMode = "live" | "preview" | "demo";

export interface TemplateConfig {
  id: string;
  name: Bilingual;
  description: Bilingual;
  /** Variables CSS consommées par les blocs communs. */
  theme: {
    paper: string;
    ink: string;
    muted: string;
    accent: string;
    onAccent: string;
    line: string;
    envelope: string;
    envelopeDark: string;
    seal: string;
  };
  /** Image de partage WhatsApp. */
  og: { fontFile: string; fontName: string; background: string; ink: string; accent: string };
}

export interface TemplateProps {
  data: InvitationData;
  lang: Lang;
  /** Nom affiché dans la langue courante, avec repli sur l'autre. */
  names: [string, string];
  message: string;
  /** Blocs communs déjà branchés ; le modèle choisit leur place et leur décor. */
  countdown: React.ReactNode;
  programme: React.ReactNode;
  rsvp: React.ReactNode;
}
