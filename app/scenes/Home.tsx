import { observer } from "mobx-react";
import { HomeIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { Switch, Route, Redirect, useRouteMatch } from "react-router-dom";
import styled from "styled-components";
import { s } from "@shared/styles";
import { Action } from "~/components/Actions";
import { AppDocsStart } from "~/components/AppDocs";
import Empty from "~/components/Empty";
import Heading from "~/components/Heading";
import LanguagePrompt from "~/components/LanguagePrompt";
import PaginatedDocumentList from "~/components/PaginatedDocumentList";
import PinnedDocuments from "~/components/PinnedDocuments";
import { RecentDocuments } from "~/components/RecentDocuments";
import { ResizingHeightContainer } from "~/components/ResizingHeightContainer";
import Scene from "~/components/Scene";
import { Tab, Tabs } from "~/components/Tabs";
import useCurrentUser from "~/hooks/useCurrentUser";
import { usePinnedDocuments } from "~/hooks/usePinnedDocuments";
import usePersistedState from "~/hooks/usePersistedState";
import useStores from "~/hooks/useStores";
import NewDocumentMenu from "~/menus/NewDocumentMenu";

enum HomeTab {
  Updated = "",
  Popular = "popular",
  Edited = "edited",
}

function Home() {
  const { documents, ui } = useStores();
  const user = useCurrentUser();
  const { t } = useTranslation();
  const userId = user?.id;
  const { pins, count } = usePinnedDocuments("home");
  const [homeTab, setHomeTab] = usePersistedState<HomeTab>(
    "home-tab",
    HomeTab.Updated,
    {
      listen: false,
    }
  );

  const hour = new Date().getHours();
  const name = user.name.split(" ")[0];
  const greeting =
    hour < 5 || hour >= 18
      ? t("Good evening, {{ name }}", { name })
      : hour < 12
        ? t("Good morning, {{ name }}", { name })
        : t("Good afternoon, {{ name }}", { name });

  // When landing on the index the last viewed tab is restored, the tabs are
  // hidden until the redirect resolves so that the active indicator does not
  // animate across from the first tab on mount.
  const isIndex = !!useRouteMatch({ path: "/home", exact: true });
  const redirectTo =
    isIndex && (homeTab === HomeTab.Popular || homeTab === HomeTab.Edited)
      ? `/home/${homeTab}`
      : undefined;

  const recentlyUpdated = (
    <PaginatedDocumentList
      key="recent"
      documents={documents.recentlyUpdated}
      fetch={documents.fetchRecentlyUpdated}
      empty={
        <Empty>{t("Documents with recent activity will appear here")}</Empty>
      }
      showCollection
    />
  );

  return (
    <Scene
      icon={<HomeIcon />}
      title={t("Home")}
      actions={
        <Action>
          <NewDocumentMenu />
        </Action>
      }
    >
      <ResizingHeightContainer>
        {!ui.languagePromptDismissed && <LanguagePrompt key="language" />}
      </ResizingHeightContainer>
      <Greeting>{greeting}</Greeting>
      <AppDocsStart />
      <RecentDocuments documents={documents.recentlyViewed} />
      <PinnedDocuments
        pins={pins}
        placeholderCount={count}
        collapseKey="home"
      />
      <Documents>
        {!redirectTo && (
          <Tabs>
            <Tab to="/home" exact onClick={() => setHomeTab(HomeTab.Updated)}>
              {t("Recently updated")}
            </Tab>
            <Tab
              to="/home/popular"
              exact
              onClick={() => setHomeTab(HomeTab.Popular)}
            >
              {t("Popular")}
            </Tab>
            <Tab to="/home/edited" onClick={() => setHomeTab(HomeTab.Edited)}>
              {t("Edited by me")}
            </Tab>
          </Tabs>
        )}
        <Switch>
          <Route path="/home" exact>
            {redirectTo ? <Redirect to={redirectTo} /> : recentlyUpdated}
          </Route>
          <Redirect from="/home/recent" to="/home" />
          <Route path="/home/popular">
            <PaginatedDocumentList
              key="popular"
              documents={documents.popular}
              fetch={documents.fetchPopular}
              empty={
                <Empty>
                  {t("Documents with recent activity will appear here")}
                </Empty>
              }
              showCollection
            />
          </Route>
          <Redirect from="/home/created" to="/home/edited" />
          <Route path="/home/edited">
            <PaginatedDocumentList
              key="edited"
              documents={documents.editedByUser(userId)}
              fetch={documents.fetchOwned}
              options={{
                filters: [{ field: "userId", operator: "eq", value: userId }],
              }}
              empty={<Empty>{t("You haven’t edited any documents yet")}</Empty>}
              showCollection
            />
          </Route>
          <Route path="/home">{recentlyUpdated}</Route>
        </Switch>
      </Documents>
    </Scene>
  );
}

const Greeting = styled(Heading)`
  justify-content: center;
  margin-bottom: 1em;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  text-align: center;
`;

const Documents = styled.div`
  position: relative;
  background: ${s("background")};
`;

export default observer(Home);
