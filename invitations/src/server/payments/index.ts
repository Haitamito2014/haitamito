import { cmiProvider } from "./cmi";
import { manualProvider } from "./manual";
import type { PaymentProvider } from "./types";

const providers: PaymentProvider[] = [cmiProvider, manualProvider];

export const enabledProviders = () => providers.filter((p) => p.isEnabled());
export const getProvider = (id: string) => providers.find((p) => p.id === id);
