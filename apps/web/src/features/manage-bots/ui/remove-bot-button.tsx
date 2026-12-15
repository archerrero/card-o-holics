import { useMutation } from '@apollo/client/react';
import { IconButton } from '@mui/material';
import { BotsDocument, DeleteBotDocument, errorText } from '@shared/api';
import { notify, notifyError } from '@shared/ui';

type RemoveBotButtonProps = {
  userId: string;
  nickname: string;
  onRemoved?: () => Promise<unknown>;
};

export function RemoveBotButton({
  userId,
  nickname,
  onRemoved,
}: RemoveBotButtonProps) {
  const [deleteBot, mutation] = useMutation(DeleteBotDocument);

  function remove() {
    deleteBot({
      variables: { userId },
      refetchQueries: [BotsDocument],
    })
      .then(() => onRemoved?.() ?? Promise.resolve())
      .then(() => {
        notify(`${nickname} was removed.`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not remove that AI player'));
      });
  }

  return (
    <IconButton
      aria-label={`Remove ${nickname}`}
      onClick={remove}
      disabled={mutation.loading}
      sx={{
        position: 'absolute',
        top: 4,
        right: 4,
        width: 28,
        height: 28,
        color: 'text.secondary',
        fontSize: '1.25rem',
        lineHeight: 1,
      }}
    >
      ×
    </IconButton>
  );
}
