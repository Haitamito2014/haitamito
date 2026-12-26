"use client";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { TemplateProps } from "./types";

/** Chargement séparé : un invité ne télécharge que son modèle. */
export const templateComponents: Record<string, ComponentType<TemplateProps>> = {
  zellige: dynamic(() => import("./zellige/Template")),
  "ivoire-or": dynamic(() => import("./ivoire-or/Template")),
  floral: dynamic(() => import("./floral/Template")),
  "noir-blanc": dynamic(() => import("./noir-blanc/Template")),
};
