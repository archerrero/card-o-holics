import { Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { panelSx } from './panel-sx.ts';

type SectionPanelProps = {
  title: string;
  eyebrow?: ReactNode;
  description?: string;
  action?: ReactNode;
  heading?: 'page' | 'section';
  fill?: boolean;
  fit?: boolean;
  children: ReactNode;
};

const titleVariant = {
  page: 'h4',
  section: 'h5',
} as const;

export function SectionPanel({
  title,
  eyebrow,
  description,
  action,
  heading = 'page',
  fill = false,
  fit = false,
  children,
}: SectionPanelProps) {
  const isSection = heading === 'section';

  return (
    <Paper
      component="section"
      elevation={0}
      sx={{
        ...panelSx,
        p: fill
          ? { xs: 1.5, sm: 2, md: 2.5 }
          : isSection
            ? { xs: 2, sm: 2.5 }
            : { xs: 2.5, sm: 4 },
        height: isSection ? '100%' : undefined,
        ...(fill
          ? {
              display: 'flex',
              flex: 1,
              flexDirection: 'column',
              width: '100%',
              minWidth: 0,
            }
          : {}),
        ...(fit
          ? {
              minHeight: 0,
              overflow: 'hidden',
            }
          : {}),
      }}
    >
      {eyebrow ? (
        <Typography
          variant="overline"
          component="div"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexShrink: 0,
            mb: 0.5,
            color: 'primary.main',
            letterSpacing: '0.16em',
          }}
        >
          {eyebrow}
        </Typography>
      ) : null}
      <Stack
        direction="row"
        spacing={2}
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          minWidth: 0,
          mb: description ? 0.75 : fill ? { xs: 1.25, md: 2 } : 2.25,
        }}
      >
        <Typography
          variant={titleVariant[heading]}
          component="h2"
          sx={{
            minWidth: 0,
            ...(fill ? { fontSize: { xs: '1.35rem', sm: '1.75rem' } } : {}),
          }}
        >
          {title}
        </Typography>
        {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
      </Stack>
      {description ? (
        <Typography color="text.secondary" sx={{ mb: 2, flexShrink: 0 }}>
          {description}
        </Typography>
      ) : null}
      {fill ? (
        <Box
          sx={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            minWidth: 0,
            minHeight: fit ? 0 : undefined,
            overflow: fit ? 'hidden' : undefined,
          }}
        >
          {children}
        </Box>
      ) : (
        children
      )}
    </Paper>
  );
}
