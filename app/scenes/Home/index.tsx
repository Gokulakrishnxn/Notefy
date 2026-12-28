import { observer } from "mobx-react";
import { CollapsedIcon, HomeIcon, SearchIcon } from "outline-icons";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { ellipsis, hover, s } from "@shared/styles";
import { toError } from "@shared/utils/error";
import { Action } from "~/components/Actions";
import Button from "~/components/Button";
import CenteredContent from "~/components/CenteredContent";
import LanguagePrompt from "~/components/LanguagePrompt";
import PinnedDocuments from "~/components/PinnedDocuments";
import { ResizingHeightContainer } from "~/components/ResizingHeightContainer";
import Scene from "~/components/Scene";
import useCurrentTeam from "~/hooks/useCurrentTeam";
import useCurrentUser from "~/hooks/useCurrentUser";
import { usePinnedDocuments } from "~/hooks/usePinnedDocuments";
import useStores from "~/hooks/useStores";
import NewDocumentMenu from "~/menus/NewDocumentMenu";
import Logger from "~/utils/Logger";
import { documentPath, searchPath } from "~/utils/routeHelpers";
import { HomeCollections } from "./components/HomeCollections";
import { LatestDocuments } from "./components/LatestDocuments";
import { StartTiles } from "./components/StartTiles";

function Home() {
  const { documents, ui } = useStores();
  const user = useCurrentUser();
  const team = useCurrentTeam();
  const { t } = useTranslation();
  const { pins, count } = usePinnedDocuments("home");
  const lastViewed = documents.recentlyViewed.at(0);

  useEffect(() => {
    documents
      .fetchRecentlyViewed()
      .catch((err) => Logger.error("Failed to load documents", toError(err)));
  }, [documents]);

  const hour = new Date().getHours();
  const name = user.name.split(" ")[0];
  const greeting =
    hour < 5 || hour >= 18
      ? t("Good evening, {{ name }}", { name })
      : hour < 12
        ? t("Good morning, {{ name }}", { name })
        : t("Good afternoon, {{ name }}", { name });

  return (
    <Scene
      icon={<HomeIcon />}
      title={t("Home")}
      centered={false}
      actions={
        <Action>
          <NewDocumentMenu />
        </Action>
      }
    >
      <CenteredContent maxWidth="970px" withStickyHeader>
        <ResizingHeightContainer>
          {!ui.languagePromptDismissed && <LanguagePrompt key="language" />}
        </ResizingHeightContainer>
        <Resume>
          {lastViewed && (
            <ResumeLink
              to={{
                pathname: documentPath(lastViewed),
                state: { title: lastViewed.displayTitle },
              }}
            >
              <Tag>{t("Continue")}</Tag>
              <span>{lastViewed.displayTitle}</span>
              <Chevron size={20} />
            </ResumeLink>
          )}
        </Resume>
        <Intro>
          <div>
            <Workspace>{team.name}</Workspace>
            <Greeting>{greeting}</Greeting>
          </div>
          <Find>
            <span>{t("Looking for something?")}</span>
            <Button as={Link} to={searchPath()} icon={<SearchIcon />} neutral>
              {t("Search")}
            </Button>
          </Find>
        </Intro>
        <StartTiles />
        <PinnedDocuments
          pins={pins}
          placeholderCount={count}
          collapseKey="home"
        />
        <Columns>
          <LatestDocuments />
          <HomeCollections />
        </Columns>
      </CenteredContent>
    </Scene>
  );
}

const Resume = styled.div`
  min-height: 36px;
  margin: 16px 0 32px;

  @container (max-width: 760px) {
    margin: 8px 0 24px;
  }
`;

const ResumeLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(100%, 420px);
  height: 36px;
  padding: 0 8px 0 6px;
  border: 1px solid ${s("divider")};
  border-radius: 18px;
  font-size: 14px;
  font-weight: 500;
  color: ${s("text")};

  > span:last-of-type {
    ${ellipsis()}
  }

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("listItemHoverBackground")};
  }
`;

const Tag = styled.span`
  flex-shrink: 0;
  padding: 0 10px;
  border-radius: 12px;
  font-size: 12px;
  line-height: 24px;
  color: ${s("background")};
  background: ${s("text")};
`;

const Chevron = styled(CollapsedIcon)`
  flex-shrink: 0;
  transform: rotate(-90deg);

  [dir="rtl"] & {
    transform: rotate(90deg);
  }
`;

const Intro = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
`;

const Workspace = styled.p`
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: ${s("textTertiary")};
`;

const Greeting = styled.h1`
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  line-height: 36px;
  letter-spacing: -0.02em;
  text-wrap: balance;
  color: ${s("text")};
`;

const Find = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 500;

  @container (max-width: 760px) {
    display: none;
  }
`;

const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 40px;
  align-items: start;

  @container (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
`;

export default observer(Home);
