import { IconTitleWrapper } from "@shared/components/Icon";
import { first } from "es-toolkit/compat";
import { Suspense, useCallback } from "react";
import styled from "styled-components";
import { breakpoint } from "@shared/styles/breakpoint";
import { CollectionValidation } from "@shared/validations";
import { isRTL } from "@shared/utils/rtl";
import Heading from "~/components/Heading";
import ContentEditable from "~/components/ContentEditable";
import CollectionIcon from "~/components/Icons/CollectionIcon";
import type Collection from "~/models/Collection";
import { colorPalette } from "@shared/constants";
import usePolicy from "~/hooks/usePolicy";
import { observer } from "mobx-react";
import lazyWithRetry from "@shared/utils/lazyWithRetry";

const iconSize = 60;

const IconPicker = lazyWithRetry(() => import("~/components/IconPicker"));

type Props = {
  /** The collection for which to render a header */
  collection: Collection;
  /** Whether the header is in editing mode */
  isEditing?: boolean;
};

export const Header = observer(function Header_({
  collection,
  isEditing,
}: Props) {
  const can = usePolicy(collection);
  const canEdit = can.update && isEditing;
  const handleIconChange = useCallback(
    (icon: string | null, color: string | null) =>
      collection?.save({ icon, color }),
    [collection]
  );

  const handleTitleChange = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (trimmed.length > 0 && trimmed !== collection.name) {
        void collection.save({ name: trimmed });
      }
    },
    [collection]
  );

  const fallbackIcon = collection ? (
    <CollectionIcon collection={collection} size={iconSize} expanded />
  ) : null;

  const dir = isRTL(collection.displayName) ? "rtl" : "ltr";

  return (
    <StyledHeading dir={dir}>
      <HeaderIcon dir={dir}>
        {canEdit ? (
          <Suspense fallback={fallbackIcon}>
            <IconPicker
              icon={collection.icon ?? "collection"}
              color={collection.color ?? (first(colorPalette) as string)}
              initial={collection.initial}
              size={iconSize}
              popoverPosition="bottom-start"
              onChange={handleIconChange}
              borderOnHover
            >
              {fallbackIcon}
            </IconPicker>
          </Suspense>
        ) : (
          fallbackIcon
        )}
      </HeaderIcon>
      {canEdit ? (
        <ContentEditable
          value={collection.name}
          onChange={handleTitleChange}
          maxLength={CollectionValidation.maxNameLength}
          dir="auto"
        />
      ) : (
        collection.displayName
      )}
    </StyledHeading>
  );
});

// Sits above the title and aligned to its start edge, at every screen size.
const HeaderIcon = styled(IconTitleWrapper)`
  position: static;
  width: ${iconSize}px;
  height: ${iconSize}px;
  margin-inline-start: -4px;
  transform: none;

  /* drawn icons have space around them, line the shape up with the title */
  &:has(svg) {
    margin-inline-start: -11px;
  }
`;

const StyledHeading = styled(Heading)`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  position: relative;
  font-size: 40px;
  font-weight: 700;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;

  ${breakpoint("mobile", "tablet")`
    &:has(> ${HeaderIcon}) {
      margin-top: 20px;
    }
    font-size: 32px;
  `};
`;
