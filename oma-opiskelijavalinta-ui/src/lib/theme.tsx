import { ophColors } from '@opetushallitus/oph-design-system';
import {
  styled as muiStyled,
  type Theme,
  type ThemeOptions,
} from '@mui/material/styles';
import { shouldForwardProp } from '@mui/system/createStyled';

export { ophColors } from '@opetushallitus/oph-design-system';

const withTransientProps = (propName: string) =>
  // Emotion doesn't support transient props by default so add support manually
  shouldForwardProp(propName) && !propName.startsWith('$');

export const styled: typeof muiStyled = (
  tag: Parameters<typeof muiStyled>[0],
  options: Parameters<typeof muiStyled>[1] = {},
) => {
  return muiStyled(tag, {
    shouldForwardProp: (propName: string) =>
      (!options.shouldForwardProp || options.shouldForwardProp(propName)) &&
      withTransientProps(propName),
    ...options,
  });
};

export const greenBadgeBackground = '#E2FAE4';
export const redBadgeBackground = '#EECFC5';
export const yellowBadgeBackground = '#FAE6A8';

export const DEFAULT_BOX_BORDER = `2px solid ${ophColors.grey100}`;

export const notDesktop = (theme: Theme) => theme.breakpoints.down('md');

export const THEME_OVERRIDES: ThemeOptions = {
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': {
            outline: `2px solid ${ophColors.black}`,
            outlineOffset: '2px',
          },
        },
      },
    },
    MuiDialog: {
      defaultProps: {
        fullWidth: true,
      },
      styleOverrides: {
        paper: ({ theme }) => ({
          minHeight: '200px',
          borderRadius: '2px',
          boxShadow: '2px 2px 8px 0px rgba(0,0,0,0.17)',
          padding: theme.spacing(3),
          margin: '0 auto',
          [notDesktop(theme)]: {
            width: 'calc(100% - 20px)',
          },
        }),
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: theme.spacing(0, 0, 2, 0),
        }),
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: 0,
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: theme.spacing(2, 0, 0, 0),
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        label: ({ theme }) => ({
          padding: theme.spacing(0, 0, 0, 0),
        }),
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          padding: '8px 10px',
          color: ophColors.grey900,
          lineHeight: '18px',
          '& .MuiTypography-root': {
            color: ophColors.grey900,
          },
        },
        head: {
          whiteSpace: 'nowrap',
        },
      },
    },
  },
};
