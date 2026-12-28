import type { TFunction } from "i18next";
import { EnvFileEnvironment } from "@shared/types";

/**
 * Returns the environments in the order that they are shown, with their names.
 *
 * @param t the translation function.
 * @returns the environments.
 */
export function getEnvironments(t: TFunction) {
  return [
    { value: EnvFileEnvironment.Development, label: t("Development") },
    { value: EnvFileEnvironment.Preview, label: t("Preview") },
    { value: EnvFileEnvironment.Staging, label: t("Staging") },
    { value: EnvFileEnvironment.Production, label: t("Production") },
    { value: EnvFileEnvironment.Other, label: t("Other") },
  ];
}
