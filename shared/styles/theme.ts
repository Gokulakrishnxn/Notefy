import { darken, lighten, mix, saturate, transparentize } from "polished";
import type { DefaultTheme, Colors } from "styled-components";
import { breakpoints } from "./breakpoint";

const defaultColors: Colors = {
  transparent: "transparent",
  almostBlack: "#2C2B28",
  lightBlack: "#37352F",
  almostWhite: "#E3E2E0",
  veryDarkBlue: "#202020",
  slate: "#787671",
  slateLight: "#E3E2DF",
  slateDark: "#55534E",
  smoke: "#F7F6F3",
  smokeLight: "#FBFAF9",
  smokeDark: "#ECEBE8",
  white: "#FFFFFF",
  white05: "rgba(255, 255, 255, 0.05)",
  white10: "rgba(255, 255, 255, 0.1)",
  white50: "rgba(255, 255, 255, 0.5)",
  white75: "rgba(255, 255, 255, 0.75)",
  black: "#000",
  black05: "rgba(0, 0, 0, 0.05)",
  black10: "rgba(0, 0, 0, 0.1)",
  black50: "rgba(0, 0, 0, 0.50)",
  black75: "rgba(0, 0, 0, 0.75)",
  accent: "#1F7AD6",
  yellow: "#EDBA07",
  warmGrey: "#F3F2EF",
  danger: "#D44C47",
  warning: "#D9730D",
  success: "#448361",
  info: "#a0d3e8",
  brand: {
    red: "#FF5C80",
    pink: "#FF4DFA",
    purple: "#9E5CF7",
    blue: "#3633FF",
    marine: "#2BC2FF",
    dusk: "#2930FF",
    green: "#3ad984",
    yellow: "#F5BE31",
  },
};

/** The narrowest the content of a sidebar can be, excluding its padding. */
const sidebarMinWidth = 224;

const sidebarPadding = 16;

const spacing = {
  sidebarWidth: 248,
  sidebarRightWidth: 300,
  sidebarCollapsedWidth: 16,
  sidebarMinWidth,
  sidebarMaxWidth: 500,
  /** The narrowest a sidebar can be resized to, including its padding. */
  sidebarResizeMinWidth: sidebarMinWidth + sidebarPadding,
};

const buildBaseTheme = (input: Partial<Colors>) => {
  const colors = {
    ...defaultColors,
    ...input,
  };

  return {
    fontFamily:
      "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontFamilyMono:
      "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace",
    fontFamilyEmoji:
      "Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Segoe UI, Twemoji Mozilla, Noto Color Emoji, Android Emoji",
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    accentText: colors.white,
    selected: colors.accent,
    textHighlight: "#FDEA9B",
    textHighlightForeground: colors.almostBlack,
    commentMarkBackground: transparentize(0.5, colors.brand.marine),
    commentedImageOutlineDark: colors.brand.marine,
    commentedImageOutlineLight: transparentize(0.7, colors.brand.marine),
    code: colors.lightBlack,
    codeComment: "#008000",
    codePunctuation: "#393a34",
    codeNumber: "#0550ae",
    codeProperty: "#ff0000",
    codeTag: "#800000",
    codeClassName: "#00578a",
    codeString: "#a31515",
    codeSelector: "#800000",
    codeAttrName: "#ff0000",
    codeAttrValue: colors.lightBlack,
    codeEntity: "#ff0000",
    codeKeyword: "#00009f",
    codeFunction: "#393A34",
    codeStatement: "#ff0000",
    codePlaceholder: "#3d8fd1",
    codeInserted: "#0550ae",
    codeImportant: "#e90e90",
    codeConstant: "#0550ae",
    codeParameter: colors.lightBlack,
    codeOperator: "#393a34",
    noticeInfoBackground: colors.slate,
    noticeInfoText: saturate(0.1, mix(0.5, colors.slate, colors.almostBlack)),
    noticeTipBackground: colors.brand.blue,
    noticeTipText: saturate(
      0.1,
      mix(0.5, colors.brand.blue, colors.almostBlack)
    ),
    noticeWarningBackground: colors.warning,
    noticeWarningText: saturate(
      0.1,
      mix(0.5, colors.warning, colors.almostBlack)
    ),
    noticeSuccessBackground: colors.brand.green,
    noticeSuccessText: saturate(
      0.1,
      mix(0.5, colors.brand.green, colors.almostBlack)
    ),
    tableSelectedBackground: transparentize(0.9, colors.accent),
    breakpoints,
    ...colors,
    ...spacing,
  };
};

export const buildLightTheme = (input: Partial<Colors>): DefaultTheme => {
  const colors = buildBaseTheme(input);

  return {
    ...colors,
    isDark: false,
    background: colors.white,
    backgroundSecondary: colors.warmGrey,
    backgroundTertiary: "#E6E4E0",
    backgroundQuaternary: darken(0.05, "#E6E4E0"),
    link: colors.accent,
    cursor: colors.almostBlack,
    text: colors.almostBlack,
    textSecondary: colors.slateDark,
    textTertiary: colors.slate,
    textDiffInserted: colors.almostBlack,
    textDiffInsertedBackground: "rgba(18, 138, 41, 0.16)",
    textDiffDeleted: colors.slateDark,
    textDiffDeletedBackground: "rgba(255, 180, 173, 0.25)",
    placeholder: "#AAA8A3",
    sidebarBackground: "#F8F8F7",
    sidebarHoverBackground: "#EFEEEC",
    sidebarActiveBackground: "#E9E8E5",
    sidebarControlHoverBackground: "rgb(55 53 47 / 9%)",
    sidebarDraftBorder: "#D3D1CB",
    sidebarText: "#5F5E5B",
    backdrop: "rgba(0, 0, 0, 0.2)",
    shadow: "rgba(0, 0, 0, 0.2)",

    modalBackdrop: "rgba(15, 15, 15, 0.4)",
    modalBackground: colors.white,
    modalShadow:
      "0 0 0 1px rgb(15 15 15 / 5%), 0 5px 10px rgb(15 15 15 / 8%), 0 24px 48px rgb(15 15 15 / 16%)",

    menuItemSelected: colors.warmGrey,
    menuBackground: colors.white,
    menuShadow:
      "0 0 0 1px rgb(15 15 15 / 6%), 0 3px 6px rgb(15 15 15 / 6%), 0 12px 28px rgb(15 15 15 / 12%)",
    divider: "#EAE9E6",
    titleBarDivider: "#EAE9E6",
    inputBorder: colors.slateLight,
    inputBorderFocused: colors.slate,
    inputBackground: colors.warmGrey,
    listItemHoverBackground: colors.warmGrey,
    mentionBackground: colors.warmGrey,
    mentionHoverBackground: "#E6E4E0",
    tableSelected: colors.accent,
    buttonNeutralBackground: colors.white,
    buttonNeutralHoverBackground: colors.warmGrey,
    buttonNeutralText: colors.almostBlack,
    buttonNeutralBorder: "#DFDDD9",
    tooltipBackground: "#1F1E1C",
    tooltipText: colors.white,
    toastBackground: colors.white,
    toastText: colors.almostBlack,
    quote: colors.lightBlack,
    codeBackground: colors.smoke,
    codeBorder: colors.smoke,
    embedBorder: colors.slateLight,
    horizontalRule: colors.smokeDark,
    progressBarBackground: colors.slateLight,
    scrollbarBackground: colors.smoke,
    scrollbarThumb: darken(0.15, colors.smokeDark),
  };
};

export const buildDarkTheme = (input: Partial<Colors>): DefaultTheme => {
  const colors = buildBaseTheme(input);

  return {
    ...colors,
    isDark: true,
    background: "#191919",
    backgroundSecondary: "#252525",
    backgroundTertiary: "#313130",
    backgroundQuaternary: lighten(0.1, "#313130"),
    link: "#529CEA",
    text: colors.almostWhite,
    cursor: colors.almostWhite,
    textSecondary: "#ABA9A4",
    textTertiary: "#8E8C87",
    textDiffInserted: colors.almostWhite,
    textDiffInsertedBackground: "rgba(63,185,80,0.25)",
    textDiffDeleted: darken(0.1, colors.almostWhite),
    textDiffDeletedBackground: "rgba(248,81,73,0.15)",
    placeholder: "#64625E",
    sidebarBackground: colors.veryDarkBlue,
    sidebarHoverBackground: lighten(0.05, colors.veryDarkBlue),
    sidebarActiveBackground: lighten(0.09, colors.veryDarkBlue),
    sidebarControlHoverBackground: colors.white10,
    sidebarDraftBorder: lighten(0.2, colors.veryDarkBlue),
    sidebarText: "#A09E99",
    backdrop: "rgba(0, 0, 0, 0.5)",
    shadow: "rgba(0, 0, 0, 0.6)",

    modalBackdrop: colors.black50,
    modalBackground: "#252525",
    modalShadow:
      "0 0 0 1px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.3), 0 2px 4px rgba(0, 0, 0, 0.08)",

    menuItemSelected: "#333332",
    menuBackground: "#252525",
    menuShadow:
      "0 0 0 1px rgb(255 255 255 / 9%), 0 8px 16px rgba(0, 0, 0, 0.3), 0 2px 4px rgba(0, 0, 0, 0.08)",
    divider: "#2F2F2E",
    titleBarDivider: "#2F2F2E",
    inputBorder: "#3D3C3A",
    inputBorderFocused: colors.slate,
    inputBackground: "#2A2A29",
    listItemHoverBackground: "#252524",
    mentionBackground: lighten(0.09, colors.veryDarkBlue),
    mentionHoverBackground: lighten(0.15, colors.veryDarkBlue),
    tableSelected: colors.accent,
    buttonNeutralBackground: "#202020",
    buttonNeutralHoverBackground: lighten(0.09, colors.veryDarkBlue),
    buttonNeutralText: colors.white,
    buttonNeutralBorder: "#3D3C3A",
    tooltipBackground: colors.white,
    tooltipText: colors.lightBlack,
    toastBackground: "#2C2C2B",
    toastText: colors.almostWhite,
    quote: colors.almostWhite,
    code: colors.almostWhite,
    codeBackground: "#242423",
    codeBorder: "#242423",
    codeComment: "#6a9955",
    codePunctuation: "#b3b3b3",
    codeProperty: "#b5cea8",
    codeNumber: "#b5cea8",
    codeTag: "#b5cea8",
    codeOperator: "#d4d4d4",
    codeConstant: "#9cdcfe",
    codeParameter: "#9cdcfe",
    codeSelector: "#ce9178",
    codeEntity: "#d4d4d4",
    codeStatement: "#d16969",
    codeInserted: "#b5cea8",
    codeString: "#ce9178",
    codeKeyword: "#569Cd6",
    codeFunction: "#dcdcaa",
    codeClassName: "#4ec9b0",
    codeImportant: "#569Cd6",
    codeAttrName: "#9cdcfe",
    codeAttrValue: "#ce9178",
    embedBorder: colors.black50,
    horizontalRule: "#2F2F2E",
    noticeInfoText: mix(0.5, colors.slate, colors.white),
    noticeTipText: mix(0.5, colors.brand.blue, colors.white),
    noticeWarningText: mix(0.5, colors.warning, colors.white),
    noticeSuccessText: mix(0.5, colors.brand.green, colors.white),
    progressBarBackground: colors.slate,
    scrollbarBackground: "transparent",
    scrollbarThumb: "#474644",
  };
};

export const buildPitchBlackTheme = (input: Partial<Colors>) => {
  const colors = buildDarkTheme(input);

  return {
    ...colors,
    background: colors.black,
    codeBackground: "#1C1C1B",
  };
};

export const light = buildLightTheme(defaultColors);

export default light as DefaultTheme;
