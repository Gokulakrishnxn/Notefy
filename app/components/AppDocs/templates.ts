import {
  PropertyColor,
  PropertyType,
  type PropertyDefinition,
  type PropertyValues,
} from "@shared/types";

export type AppDocTemplate = {
  /** A stable identifier, also the id of the matching "Type" option. */
  id: string;
  /** The title of a page made from the template. */
  title: string;
  /** What the template is for, in a few words. */
  description: string;
  /** The emoji shown for the template and its pages. */
  icon: string;
  /** The color of the matching "Type" option. */
  color: PropertyColor;
  /** The content of the page, as Markdown. */
  text: string;
};

/** Ready-made pages for documenting an app, in the order of an app space. */
export const appDocTemplates: AppDocTemplate[] = [
  {
    id: "overview",
    title: "App overview",
    description: "What the app does, who it is for and where to find it",
    icon: "🏠",
    color: PropertyColor.Gray,
    text: `:::info
Start here. Keep this page short and link to the details.
:::

## What it does

*Describe the app in two or three sentences.*

## Who it is for

*Name the main groups of users and what each of them needs.*

## Key facts

| Item | Details |
|----|----|
| Owner |  |
| Current version |  |
| Production URL |  |
| Repository |  |
| Support contact |  |

## Main features

- *Feature and the problem it solves*

## Related links

- *Designs, dashboards and tickets*
`,
  },
  {
    id: "requirements",
    title: "Product requirements",
    description: "Goals, user stories and what is out of scope",
    icon: "🎯",
    color: PropertyColor.Purple,
    text: `## Problem

*What is hard for users today, and how do we know?*

## Goals

- *The outcome we want, and how we will measure it*

## User stories

| As a | I want to | So that | Priority |
|----|----|----|----|
|  |  |  | Must have |
|  |  |  | Should have |

## Acceptance criteria

- [ ] *A result that can be checked*

## Out of scope

- *What we decided not to do now*

## Open questions

- [ ] *Question, and who can answer it*
`,
  },
  {
    id: "architecture",
    title: "Architecture",
    description: "Components, data flow and dependencies",
    icon: "🏗️",
    color: PropertyColor.Blue,
    text: `## Summary

*How the parts of the app fit together.*

## Diagram

\`\`\`mermaidjs
flowchart LR
  User --> App[Web app]
  App --> API
  API --> DB[(Database)]
  API --> Queue
\`\`\`

## Components

| Component | Responsibility | Technology | Owner |
|----|----|----|----|
|  |  |  |  |

## Data

*What is stored, where, and for how long.*

## External services

| Service | Used for | What happens when it is down |
|----|----|----|
|  |  |  |

## Security

*How people sign in, and how data is protected.*
`,
  },
  {
    id: "api",
    title: "API reference",
    description: "Endpoints, parameters, responses and errors",
    icon: "🔌",
    color: PropertyColor.Orange,
    text: `## Basics

| Item | Value |
|----|----|
| Base URL | \`https://api.example.com/v1\` |
| Format | JSON |
| Authentication | Bearer token |

## Create an item

\`POST /items\`

| Parameter | Type | Required | Description |
|----|----|----|----|
| \`name\` | string | Yes | The name of the item |

**Request**

\`\`\`bash
curl -X POST https://api.example.com/v1/items \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "Example" }'
\`\`\`

**Response**

\`\`\`json
{ "id": "item_123", "name": "Example" }
\`\`\`

## Errors

| Status | Meaning | What to do |
|----|----|----|
| 400 | The request is not valid | Check the parameters |
| 401 | The token is missing or expired | Sign in again |
| 429 | Too many requests | Wait, then try again |
`,
  },
  {
    id: "decision",
    title: "Decision record",
    description: "What was decided, why, and the alternatives",
    icon: "⚖️",
    color: PropertyColor.Yellow,
    text: `## Context

*What made this decision necessary?*

## Decision

:::tip
*State the decision in one sentence.*
:::

## Options considered

| Option | Benefits | Drawbacks |
|----|----|----|
|  |  |  |
|  |  |  |

## Consequences

- *What becomes easier, and what becomes harder*
`,
  },
  {
    id: "guide",
    title: "How-to guide",
    description: "Steps that help someone finish a task",
    icon: "📘",
    color: PropertyColor.Green,
    text: `*Say what the reader will be able to do at the end.*

## Before you start

- [ ] *Access, tools or settings that are needed*

## Steps

1. *First step*
2. *Second step*
3. *Third step*

## Check that it worked

*What the reader should see.*

## If something goes wrong

| What you see | Likely cause | Fix |
|----|----|----|
|  |  |  |
`,
  },
  {
    id: "runbook",
    title: "Runbook",
    description: "Deploy, roll back and respond to incidents",
    icon: "🚨",
    color: PropertyColor.Red,
    text: `:::warning
For people on call. Check each step again after every incident.
:::

## Contacts

| Role | Person | How to reach |
|----|----|----|
| On call |  |  |
| Escalation |  |  |

## Deploy

1. *Step*

## Roll back

1. *Step*

## Common alerts

| Alert | Meaning | First action |
|----|----|----|
|  |  |  |

## After an incident

- [ ] Write down what happened and when
- [ ] Agree on follow-up work and owners
`,
  },
  {
    id: "release",
    title: "Release notes",
    description: "What is new, improved and fixed in a version",
    icon: "📦",
    color: PropertyColor.Pink,
    text: `## Version 1.0.0

*Release date*

### New

- *What people can do now*

### Improved

- *What works better*

### Fixed

- *What no longer goes wrong*

### Action needed

- *What people must do before or after they update*
`,
  },
  {
    id: "meeting",
    title: "Meeting notes",
    description: "Agenda, decisions and action items",
    icon: "📝",
    color: PropertyColor.Brown,
    text: `**Date:**

**People:**

## Agenda

1. *Topic*

## Notes

*What was discussed*

## Decisions

- *What was agreed*

## Action items

- [ ] *Task, who does it and by when*
`,
  },
];

/** The templates that an app space does not start with. */
const notInSpace = ["meeting"];

/** The templates that a new app space starts with a page for. */
export const appSpaceTemplates = appDocTemplates.filter(
  ({ id }) => !notInSpace.includes(id)
);

const TYPE_ID = "type";
const STATUS_ID = "status";
const DRAFT_ID = "draft";

/** The properties that a new app space defines. */
export const appSpaceSchema: PropertyDefinition[] = [
  {
    id: STATUS_ID,
    name: "Status",
    type: PropertyType.Status,
    options: [
      { id: DRAFT_ID, name: "Draft", color: PropertyColor.Gray },
      { id: "review", name: "In review", color: PropertyColor.Orange },
      { id: "approved", name: "Approved", color: PropertyColor.Green },
      { id: "outdated", name: "Outdated", color: PropertyColor.Red },
    ],
  },
  {
    id: TYPE_ID,
    name: "Type",
    type: PropertyType.Select,
    options: appDocTemplates.map(({ id, title, color }) => ({
      id,
      name: title,
      color,
    })),
  },
  { id: "owner", name: "Owner", type: PropertyType.Person },
  { id: "review-by", name: "Review by", type: PropertyType.Date },
];

/**
 * Get the property values that a page made from a template starts with. Only
 * values that the collection has an option for are included.
 *
 * @param template the template.
 * @param schema the properties that the collection defines.
 * @returns the property values.
 */
export function initialProperties(
  template: AppDocTemplate,
  schema: PropertyDefinition[]
): PropertyValues {
  const values: PropertyValues = {};
  const wanted = { [TYPE_ID]: template.id, [STATUS_ID]: DRAFT_ID };

  for (const [propertyId, optionId] of Object.entries(wanted)) {
    const property = schema.find(({ id }) => id === propertyId);
    if (property?.options?.some(({ id }) => id === optionId)) {
      values[propertyId] = optionId;
    }
  }
  return values;
}
