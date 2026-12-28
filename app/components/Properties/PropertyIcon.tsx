import {
  BulletedListIcon,
  CalendarIcon,
  CheckboxIcon,
  CollapsedIcon,
  HashtagIcon,
  LinkIcon,
  TableOfContentsIcon,
  UserIcon,
} from "outline-icons";
import { PropertyType } from "@shared/types";
import { StatusIcon } from "./StatusIcon";

type Props = {
  /** The type of the property. */
  type: PropertyType;
  /** The size of the icon in pixels. */
  size?: number;
};

/** The icon that represents a type of property. */
export function PropertyIcon({ type, size = 20 }: Props) {
  switch (type) {
    case PropertyType.Text:
      return <TableOfContentsIcon size={size} />;
    case PropertyType.Number:
      return <HashtagIcon size={size} />;
    case PropertyType.Status:
      return <StatusIcon size={size} />;
    case PropertyType.Select:
      return <CollapsedIcon size={size} />;
    case PropertyType.MultiSelect:
      return <BulletedListIcon size={size} />;
    case PropertyType.Date:
      return <CalendarIcon size={size} />;
    case PropertyType.Checkbox:
      return <CheckboxIcon size={size} checked />;
    case PropertyType.Url:
      return <LinkIcon size={size} />;
    case PropertyType.Person:
      return <UserIcon size={size} />;
  }
}
