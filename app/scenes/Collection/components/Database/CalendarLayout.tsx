import {
  addDays,
  addMonths,
  format as formatDate,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { observer } from "mobx-react";
import { BackIcon, CalendarIcon, NextIcon, PlusIcon } from "outline-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { ellipsis, hover, s } from "@shared/styles";
import { PropertyType } from "@shared/types";
import { dateLocale, toISODate } from "@shared/utils/date";
import type Document from "~/models/Document";
import Button from "~/components/Button";
import { useDropRef } from "~/components/DragAndDrop";
import NudeButton from "~/components/NudeButton";
import { usePropertySchema } from "~/components/Properties/usePropertySchema";
import {
  type DragObject,
  useDragDocument,
} from "~/components/Sidebar/hooks/useDragAndDrop";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import useUserLocale from "~/hooks/useUserLocale";
import { documentPath } from "~/utils/routeHelpers";
import { EmptyView } from "../EmptyView";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";
import type { LayoutProps } from "./types";

const DAYS_SHOWN = 42;

/** Shows documents on a month calendar, on the day of a date property. */
export const CalendarLayout = observer(function CalendarLayout({
  collection,
  database,
  documents,
  onCreate,
}: LayoutProps) {
  const { t } = useTranslation();
  const can = usePolicy(collection);
  const { add } = usePropertySchema(collection);
  const locale = dateLocale(useUserLocale());
  const [month, setMonth] = useState(() => startOfMonth(new Date()));

  const property = database.dateProperty;

  if (!property) {
    return (
      <EmptyView
        icon={<CalendarIcon />}
        title={t("Plan pages on a calendar")}
        description={t(
          "Add a date, such as a deadline or a release, to show each page on its day."
        )}
      >
        {can.update && (
          <Button onClick={() => add(PropertyType.Date)}>
            {t("Add a date")}
          </Button>
        )}
      </EmptyView>
    );
  }

  const first = startOfWeek(month, { locale });
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(first, i));
  const byDay = new Map<string, Document[]>();
  for (const document of documents) {
    const value = document.properties[property.id];
    if (typeof value === "string") {
      byDay.set(value, [...(byDay.get(value) ?? []), document]);
    }
  }

  const agenda = days.filter(
    (day) => isSameMonth(day, month) && byDay.has(toISODate(day))
  );

  return (
    <>
      <MonthBar>
        <MonthName aria-live="polite">
          {formatDate(month, "LLLL yyyy", { locale })}
        </MonthName>
        <Button
          onClick={() => setMonth(startOfMonth(new Date()))}
          neutral
          borderOnHover
        >
          {t("Today")}
        </Button>
        <NudeButton
          aria-label={t("Previous month")}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <BackIcon />
        </NudeButton>
        <NudeButton
          aria-label={t("Next month")}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <NextIcon />
        </NudeButton>
      </MonthBar>
      <Grid>
        {days.slice(0, 7).map((day) => (
          <Weekday key={day.getDay()}>
            {formatDate(day, "EEE", { locale })}
          </Weekday>
        ))}
        {days.map((day) => {
          const date = toISODate(day);
          return (
            <Day
              key={date}
              date={date}
              label={formatDate(day, "PPP", { locale })}
              isOutside={!isSameMonth(day, month)}
              propertyId={property.id}
              collectionId={collection.id}
              documents={byDay.get(date) ?? []}
              onCreate={onCreate}
            />
          );
        })}
      </Grid>
      <Agenda>
        {agenda.length ? (
          agenda.map((day) => (
            <li key={day.getTime()}>
              <AgendaDate>{formatDate(day, "EEE, PP", { locale })}</AgendaDate>
              {byDay.get(toISODate(day))?.map((document) => (
                <Entry key={document.id} document={document} />
              ))}
            </li>
          ))
        ) : (
          <AgendaDate as="li">{t("No pages this month")}</AgendaDate>
        )}
      </Agenda>
    </>
  );
});

type DayProps = {
  /** The day as an ISO date. */
  date: string;
  /** The day in words, for assistive technology. */
  label: string;
  /** Whether the day is in the month before or after. */
  isOutside: boolean;
  propertyId: string;
  collectionId: string;
  documents: Document[];
  onCreate: LayoutProps["onCreate"];
};

const Day = observer(function Day({
  date,
  label,
  isOutside,
  propertyId,
  collectionId,
  documents,
  onCreate,
}: DayProps) {
  const { t } = useTranslation();
  const store = useStores();

  const [{ isOver }, dropRef] = useDropRef<DragObject, { isOver: boolean }>({
    accept: "document",
    canDrop: (item) => {
      const document = store.documents.get(item.id);
      return (
        !!document &&
        document.collectionId === collectionId &&
        !!store.policies.abilities(document.id).update
      );
    },
    drop: async (item) => {
      try {
        await store.documents.get(item.id)?.saveProperty(propertyId, date);
      } catch (_err) {
        toast.error(t("Couldn’t save the change. Try again?"));
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver() && !!monitor.canDrop(),
    }),
  });

  return (
    <DayCell
      ref={dropRef}
      role="group"
      aria-label={label}
      $isOutside={isOutside}
      $isOver={isOver}
    >
      <DayBar>
        {onCreate && (
          <AddButton
            aria-label={t("New page on {{ date }}", { date: label })}
            onClick={() => onCreate({ [propertyId]: date })}
          >
            <PlusIcon size={18} />
          </AddButton>
        )}
        <DayNumber $isToday={date === toISODate(new Date())}>
          {Number(date.slice(-2))}
        </DayNumber>
      </DayBar>
      {documents.length > 0 && <Dot aria-hidden />}
      <Entries>
        {documents.map((document) => (
          <Entry key={document.id} document={document} />
        ))}
      </Entries>
    </DayCell>
  );
});

const Entry = observer(function Entry({ document }: { document: Document }) {
  const [{ isDragging }, dragRef] = useDragDocument(
    document.asNavigationNode,
    0,
    document
  );

  return (
    <EntryLink
      ref={dragRef}
      to={documentPath(document)}
      $isDragging={isDragging}
    >
      {document.icon && (
        <Icon
          value={document.icon}
          color={document.color ?? undefined}
          initial={document.initial}
          size={18}
        />
      )}
      <EntryTitle>{document.displayTitle}</EntryTitle>
    </EntryLink>
  );
});

const MonthBar = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
  color: ${s("textTertiary")};
`;

const MonthName = styled.h2`
  flex-grow: 1;
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: ${s("text")};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-top: 1px solid ${s("divider")};
  border-inline-start: 1px solid ${s("divider")};
`;

const Weekday = styled.div`
  padding: 4px 8px;
  border-inline-end: 1px solid ${s("divider")};
  border-bottom: 1px solid ${s("divider")};
  font-size: 12px;
  text-align: end;
  color: ${s("textTertiary")};

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    padding: 4px 0;
    text-align: center;
  }
`;

const AddButton = styled(NudeButton)`
  opacity: 0;

  &:focus-visible {
    opacity: 1;
  }
`;

const Entries = styled.div``;

const DayCell = styled.div<{ $isOutside: boolean; $isOver: boolean }>`
  min-height: 112px;
  padding: 4px;
  border-inline-end: 1px solid ${s("divider")};
  border-bottom: 1px solid ${s("divider")};
  background: ${(props) =>
    props.$isOver
      ? props.theme.listItemHoverBackground
      : props.$isOutside
        ? props.theme.sidebarBackground
        : "none"};

  &:${hover} ${AddButton} {
    opacity: 1;
  }

  /* titles do not fit in a narrow day, the list below the month has them */
  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    min-height: 48px;
    padding: 4px 2px;

    ${AddButton}, ${Entries} {
      display: none;
    }
  }
`;

const Dot = styled.span`
  display: none;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    display: block;
    width: 6px;
    height: 6px;
    margin: 0 auto;
    border-radius: 50%;
    background: ${s("accent")};
  }
`;

const Agenda = styled.ul`
  display: none;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    display: block;
  }
`;

const AgendaDate = styled.div`
  margin: 12px 0 6px;
  font-size: 13px;
  font-weight: 500;
  color: ${s("textTertiary")};
`;

const DayBar = styled.div`
  display: flex;
  align-items: center;
  height: 24px;
  margin-bottom: 4px;
  color: ${s("textTertiary")};

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    justify-content: center;
  }
`;

const DayNumber = styled.span<{ $isToday: boolean }>`
  min-width: 24px;
  margin-inline-start: auto;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    margin-inline-start: 0;
  }

  border-radius: 12px;
  font-size: 13px;
  line-height: 24px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: ${(props) =>
    props.$isToday ? props.theme.accentText : props.theme.textSecondary};
  background: ${(props) => (props.$isToday ? props.theme.accent : "none")};
`;

const EntryLink = styled(Link)<{ $isDragging: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  margin-bottom: 4px;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  color: ${s("text")};
  background: ${(props) =>
    props.theme.isDark ? props.theme.backgroundSecondary : "#FFFFFF"};
  box-shadow:
    0 0 0 1px ${s("divider")},
    0 1px 2px rgb(15 15 15 / 5%);
  opacity: ${(props) => (props.$isDragging ? 0.4 : 1)};

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    height: 44px;
    padding: 0 12px;
    font-size: 15px;
  }
`;

const EntryTitle = styled.span`
  ${ellipsis()}
`;
