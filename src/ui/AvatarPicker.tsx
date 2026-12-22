import { Box, ButtonBase, Tooltip } from '@mui/material';
import { Avatar } from './avatars/Avatar';
import { CHARACTERS } from './avatars/characters';
import { useT } from './i18n';

export function AvatarPicker({
  value,
  onChange,
  size = 56,
  disabled = [],
}: {
  value: string;
  onChange: (id: string) => void;
  size?: number;
  disabled?: string[];
}) {
  const { character } = useT();
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }} role="radiogroup" aria-label="character">
      {CHARACTERS.map((base) => {
        const c = character(base.id);
        const selected = c.id === value;
        return (
          <Tooltip key={c.id} title={`${c.name} — ${c.title}`}>
            <span>
              <ButtonBase
                role="radio"
                aria-checked={selected}
                aria-label={c.name}
                data-testid={`avatar-${c.id}`}
                disabled={disabled.includes(c.id) && !selected}
                onClick={() => onChange(c.id)}
                sx={{
                  borderRadius: '50%',
                  overflow: 'hidden',
                  outline: selected ? '3px solid' : '2px solid transparent',
                  outlineColor: selected ? 'secondary.main' : 'transparent',
                  opacity: disabled.includes(c.id) && !selected ? 0.35 : 1,
                  transition: 'transform .15s',
                  '&:hover': { transform: 'scale(1.08)' },
                }}
              >
                <Avatar id={c.id} size={size} expression={selected ? 'happy' : 'neutral'} />
              </ButtonBase>
            </span>
          </Tooltip>
        );
      })}
    </Box>
  );
}
