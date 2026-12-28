import { observer } from "mobx-react";
import { GlobeIcon } from "outline-icons";
import { Suspense, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type Document from "~/models/Document";
import Button from "~/components/Button";
import { ShareIcon } from "~/components/Icons/ShareIcon";
import Tooltip from "~/components/Tooltip";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "~/components/primitives/Popover";
import useMobile from "~/hooks/useMobile";
import useClickIntent from "~/hooks/useClickIntent";
import useShareDataLoader from "~/hooks/useShareDataLoader";
import useStores from "~/hooks/useStores";
import { preventDefault } from "~/utils/events";
import lazyWithRetry from "@shared/utils/lazyWithRetry";

const SharePopover = lazyWithRetry(
  () => import("~/components/Sharing/Document/SharePopover")
);

type Props = {
  /** Document being shared */
  document: Document;
};

function ShareButton({ document }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { shares } = useStores();
  const isMobile = useMobile();
  const share = shares.getByDocumentId(document.id);
  const sharedParent = shares.getByDocumentParents(document);
  const domain = share?.domain || sharedParent?.domain;
  const { preload, loading, reset } = useShareDataLoader({ document });

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      setOpen(isOpen);
      if (isOpen) {
        preload();
      } else {
        reset();
      }
    },
    [preload, reset]
  );

  const handleIntent = useCallback(() => {
    preload();
    void SharePopover.preload();
  }, [preload]);
  const {
    ref: intentRef,
    handleMouseEnter,
    handleMouseLeave,
  } = useClickIntent(handleIntent, { predict: true });

  const closePopover = useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  if (isMobile) {
    return null;
  }

  const label = domain ? `${t("Share")} · ${domain}` : t("Share");

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip content={label} side="bottom">
        <PopoverTrigger>
          <Button
            ref={intentRef}
            icon={document.isPubliclyShared ? <GlobeIcon /> : <ShareIcon />}
            aria-label={label}
            neutral
            borderOnHover
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        aria-label={t("Share")}
        width={400}
        minHeight={175}
        side="bottom"
        align="end"
        onEscapeKeyDown={preventDefault}
      >
        <Suspense fallback={null}>
          <SharePopover
            document={document}
            onRequestClose={closePopover}
            visible={open}
            loading={loading}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}

export default observer(ShareButton);
