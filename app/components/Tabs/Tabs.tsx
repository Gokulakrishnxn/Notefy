import { uniqueId } from "es-toolkit/compat";
import { LayoutGroup } from "framer-motion";
import { transparentize } from "polished";
import * as React from "react";
import { useLocation } from "react-router-dom";
import styled from "styled-components";
import { s } from "@shared/styles";
import { useStuckAttribute } from "~/hooks/useStuckAttribute";
import useWindowSize from "~/hooks/useWindowSize";

/** The container width in pixels below which the controls move below the tabs. */
export const TABS_WRAP_WIDTH = 1060;

/** Width of the fade over tabs that do not fit. */
const FadeWidth = 50;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 16px;
`;

const NavWrapper = styled.div`
  position: relative;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
`;

/** Holds the controls of a tab bar. */
export const TabsActions = styled.div`
  display: flex;
  flex: 1 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: 0;
  max-width: 100%;

  /* the controls get their own line below the tabs */
  @container (max-width: ${TABS_WRAP_WIDTH}px) {
    flex: 1 1 100%;
    margin-bottom: 8px;
  }

  &:empty {
    display: none;
  }
`;

const Nav = styled.nav<{ $shadowVisible?: boolean }>`
  margin: 8px 0;
  padding: 4px 0;
  overflow-y: auto;
  white-space: nowrap;

  -ms-overflow-style: none;
  scrollbar-width: none;

  & > * + * {
    margin-inline-start: 2px;
  }

  &::-webkit-scrollbar {
    display: none;
  }

  &:after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: ${FadeWidth}px;
    height: 100%;
    pointer-events: none;
    background: ${(props) =>
      props.$shadowVisible
        ? `linear-gradient(
      90deg,
      ${transparentize(1, props.theme.background)} 0%,
      ${props.theme.background} 100%
    )`
        : `transparent`};
  }
`;

// When sticky we need extra background coverage around the sides otherwise
// items that scroll past can "stick out" the sides of the heading
/** Offset from the top of the viewport at which the tab bar sticks. */
const StickyTop = 44;

const Sticky = styled.div`
  position: sticky;
  top: ${StickyTop}px;
  margin: 0 -8px;
  padding: 0 8px;
  background: ${s("background")};
  z-index: 1;

  /* two lines of controls would cover too much of a small screen */
  &[data-has-actions] {
    @container (max-width: 640px) {
      position: relative;
      top: 0;
    }
  }
`;

export const Separator = styled.span`
  border-left: 1px solid ${s("divider")};
  position: relative;
  top: 2px;
  margin-top: 6px;
`;

type Props = {
  children?: React.ReactNode;
};

type TabsProps = Props & {
  /** Controls shown at the end of the tab bar, or below it when space is tight. */
  actions?: React.ReactNode;
};

/**
 * Namespaces the shared layout animation of the tabs it contains, so that
 * multiple tab bars on screen at once don't share the "active-tab" layoutId and
 * animate between each other. Only needed when composing `Tab` outside of `Tabs`.
 */
export const TabsGroup: React.FC<Props> = ({ children }: Props) => {
  const layoutGroupId = React.useMemo(() => uniqueId("tabs-"), []);
  return <LayoutGroup id={layoutGroupId}>{children}</LayoutGroup>;
};

export const Tabs: React.FC<TabsProps> = ({ children, actions }: TabsProps) => {
  const ref = React.useRef<HTMLElement>(null);
  const stickyRef = React.useRef<HTMLDivElement>(null);
  const [shadowVisible, setShadow] = React.useState(false);
  const { width } = useWindowSize();
  const { pathname } = useLocation();

  const updateShadows = React.useCallback(() => {
    const c = ref.current;
    if (!c) {
      return;
    }
    const scrollLeft = c.scrollLeft;
    const wrapperWidth = c.scrollWidth - c.clientWidth;
    const fade = !!(wrapperWidth - scrollLeft !== 0);

    if (fade !== shadowVisible) {
      setShadow(fade);
    }
  }, [shadowVisible]);

  React.useEffect(() => {
    updateShadows();
  }, [width, updateShadows]);

  // Keep the selected tab in view when the tabs do not fit.
  React.useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector("[aria-current='page']");
    if (!nav || !active) {
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    if (rect.left < navRect.left) {
      nav.scrollLeft += rect.left - navRect.left - FadeWidth;
    } else if (rect.right > navRect.right - FadeWidth) {
      nav.scrollLeft += rect.right - navRect.right + FadeWidth;
    }
  }, [pathname, width]);

  useStuckAttribute(stickyRef, StickyTop);

  return (
    <TabsGroup>
      <Sticky ref={stickyRef} data-has-actions={actions ? "" : undefined}>
        <Row>
          <NavWrapper>
            <Nav
              ref={ref}
              onScroll={updateShadows}
              $shadowVisible={shadowVisible}
            >
              {children}
            </Nav>
          </NavWrapper>
          {actions}
        </Row>
      </Sticky>
    </TabsGroup>
  );
};
