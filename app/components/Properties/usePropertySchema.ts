import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { PropertyDefinition, PropertyType } from "@shared/types";
import type Collection from "~/models/Collection";
import { createProperty, moveProperty } from "./utils";

/**
 * Functions that change the properties a collection defines.
 *
 * @param collection the collection to change, nothing is saved when undefined.
 * @returns functions to add, update, remove and move a property.
 */
export function usePropertySchema(collection: Collection | undefined) {
  const { t } = useTranslation();

  const save = useCallback(
    async (propertySchema: PropertyDefinition[]) => {
      try {
        await collection?.save({ propertySchema });
      } catch (_err) {
        toast.error(t("Couldn’t save the change. Try again?"));
      }
    },
    [collection, t]
  );

  const add = useCallback(
    (type: PropertyType) => {
      const existing = collection?.propertySchema ?? [];
      return save([...existing, createProperty(type, existing, t)]);
    },
    [collection, save, t]
  );

  const update = useCallback(
    (property: PropertyDefinition) =>
      save(
        (collection?.propertySchema ?? []).map((existing) =>
          existing.id === property.id ? property : existing
        )
      ),
    [collection, save]
  );

  const remove = useCallback(
    (id: string) =>
      save(
        (collection?.propertySchema ?? []).filter(
          (existing) => existing.id !== id
        )
      ),
    [collection, save]
  );

  const move = useCallback(
    (id: string, targetId: string) =>
      save(moveProperty(collection?.propertySchema ?? [], id, targetId)),
    [collection, save]
  );

  return { add, update, remove, move };
}
