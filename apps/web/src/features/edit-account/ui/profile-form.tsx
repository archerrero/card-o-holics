import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Avatar,
  Button,
  Stack,
  TextField,
} from '@mui/material';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { Account } from '@entities/account';
import { errorText, UpdateAccountDocument } from '@shared/api';
import { SectionPanel } from '@shared/ui';
import { avatarDataUrl } from '../model/avatar-file.ts';

type ProfileFormProps = {
  account: Account;
  onSaved: () => Promise<unknown>;
};

type Fields = {
  source: string;
  nickname: string;
  bio: string;
  avatarUrl: string | null;
};

export function ProfileForm({ account, onSaved }: ProfileFormProps) {
  const source = sourceOf(account);
  const [fields, setFields] = useState<Fields>(() => fieldsOf(account));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [updateAccount, update] = useMutation(UpdateAccountDocument);

  if (fields.source !== source) {
    setFields(fieldsOf(account));
  }

  const dirty =
    fields.nickname !== account.nickname ||
    fields.bio !== (account.bio ?? '') ||
    fields.avatarUrl !== account.avatarUrl;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save().catch((caught: unknown) => {
      setError(errorText(caught, 'Could not save your profile'));
    });
  }

  async function save() {
    const nickname = fields.nickname.trim().replace(/\s+/g, ' ');

    if (nickname.length < 2) {
      setError(
        'Nicknames are 2–24 letters, numbers, spaces, apostrophes, or hyphens.',
      );
      return;
    }

    setError(null);
    setNotice(null);

    try {
      await updateAccount({
        variables: {
          input: {
            nickname,
            bio: fields.bio.trim() === '' ? null : fields.bio.trim(),
            avatarUrl: fields.avatarUrl,
          },
        },
      });
      await onSaved();
      setNotice('Saved.');
    } catch (caught: unknown) {
      setError(errorText(caught, 'Could not save your profile'));
    }
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    readPhoto(file).catch((caught: unknown) => {
      setError(errorText(caught, 'Could not read that image.'));
    });
  }

  async function readPhoto(file: File) {
    const avatarUrl = await avatarDataUrl(file);
    setFields((current) => ({ ...current, avatarUrl }));
    setError(null);
    setNotice(null);
  }

  return (
    <SectionPanel
      heading="section"
      title="Profile"
      description="This is how you show up at the table."
    >
      <Stack
        component="form"
        spacing={2}
        onSubmit={handleSubmit}
        sx={{ alignItems: 'flex-start' }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Avatar
            src={avatarSrc(fields.avatarUrl)}
            alt={fields.nickname || account.nickname}
            sx={{
              width: 96,
              height: 96,
              fontSize: '1.75rem',
              fontWeight: 650,
              bgcolor: 'rgba(255, 90, 54, 0.12)',
              color: 'primary.main',
            }}
          >
            {initials(fields.nickname || account.nickname)}
          </Avatar>
          <Stack spacing={0.5}>
            <Button component="label" variant="outlined" size="small">
              Change photo
              <input
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={choosePhoto}
              />
            </Button>
            {fields.avatarUrl ? (
              <Button
                type="button"
                size="small"
                onClick={() => {
                  setFields((current) => ({ ...current, avatarUrl: null }));
                  setNotice(null);
                }}
              >
                Remove photo
              </Button>
            ) : null}
          </Stack>
        </Stack>
        <TextField
          label="Nickname"
          name="nickname"
          autoComplete="nickname"
          value={fields.nickname}
          onChange={(event) => {
            const nickname = event.target.value;
            setFields((current) => ({ ...current, nickname }));
            setNotice(null);
          }}
          slotProps={{ htmlInput: { maxLength: 24 } }}
          fullWidth
        />
        <TextField
          label="Bio"
          name="bio"
          value={fields.bio}
          onChange={(event) => {
            const bio = event.target.value;
            setFields((current) => ({ ...current, bio }));
            setNotice(null);
          }}
          placeholder="A line friends see at the table"
          slotProps={{ htmlInput: { maxLength: 160 } }}
          multiline
          minRows={2}
          fullWidth
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        <Button
          type="submit"
          variant="contained"
          disabled={!dirty || update.loading}
        >
          Save profile
        </Button>
      </Stack>
    </SectionPanel>
  );
}

function sourceOf(account: Account): string {
  return `${account.nickname}\0${account.bio ?? ''}\0${account.avatarUrl ?? ''}`;
}

function fieldsOf(account: Account): Fields {
  return {
    source: sourceOf(account),
    nickname: account.nickname,
    bio: account.bio ?? '',
    avatarUrl: account.avatarUrl,
  };
}

function initials(nickname: string): string {
  const letters = nickname
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('');

  return letters.toLocaleUpperCase() || '?';
}

function avatarSrc(url: string | null): string | undefined {
  if (!url) {
    return undefined;
  }

  if (url.startsWith('data:image/')) {
    return url;
  }

  if (/^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com\//i.test(url)) {
    return url;
  }

  return undefined;
}
