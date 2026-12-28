import { IconTitleWrapper } from "@shared/components/Icon";
import { first } from "es-toolkit/compat";
import { Suspense, useCallback } from "react";
import styled from "styled-components";
import { breakpoint } from "@shared/styles/breakpoint";
import { CollectionValidation } from "@shared/validations";
import { isRTL } from "@shared/utils/rtl";
import ContentEditable from "~/components/ContentEditable";
import CollectionIcon from "~/components/Icons/CollectionIcon";
import type Collection from "~/models/Collection";
import { colorPalette } from "@shared/constants";
import usePolicy from "~/hooks/usePolicy";
import { observer } from "mobx-react";
import { s } from "@shared/styles";
import { CollectionMeta } from "./CollectionMeta";
import lazyWithRetry from "@shared/utils/lazyWithRetry";

const iconSize = 40;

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
    <Wrapper dir={dir}>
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
      <Text>
        <CollectionMeta collection={collection} />
        <Title>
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
        </Title>
      </Text>
    </Wrapper>
  );
});

// A tile beside the title, at every screen size.
const HeaderIcon = styled(IconTitleWrapper)`
  position: static;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  border-radius: 14px;
  background: ${s("backgroundSecondary")};
  transform: none;

  ${breakpoint("mobile", "tablet")`
    width: 60px;
    height: 60px;
  `};
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  line-height: 36px;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
  color: ${s("text")};
`;

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 24px 0 20px;

  ${breakpoint("mobile", "tablet")`
    gap: 12px;
    margin: 12px 0;
  `};
`;
