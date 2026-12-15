import { useMutation, useQuery } from '@apollo/client/react';
import { Button, Chip } from '@mui/material';
import {
  AcceptFriendDocument,
  errorText,
  FriendsDocument,
  RequestFriendDocument,
} from '@shared/api';
import { notify, notifyError } from '@shared/ui';

type AddFriendButtonProps = {
  userId: string;
  viewerId: string;
};

export function AddFriendButton({ userId, viewerId }: AddFriendButtonProps) {
  const board = useQuery(FriendsDocument, {
    skip: userId === viewerId,
    fetchPolicy: 'cache-and-network',
  });
  const [requestFriend, request] = useMutation(RequestFriendDocument);
  const [acceptFriend, accept] = useMutation(AcceptFriendDocument);

  if (userId === viewerId) {
    return null;
  }

  const friends = board.data?.friends;
  const already = friends?.friends.some((person) => person.id === userId);
  const asked = friends?.outgoing.some((person) => person.id === userId);
  const incoming = friends?.incoming.some((item) => item.person.id === userId);

  if (already) {
    return <Chip size="small" label="Friends" />;
  }

  if (asked) {
    return <Chip size="small" variant="outlined" label="Requested" />;
  }

  if (incoming) {
    return (
      <Button
        size="small"
        variant="contained"
        disabled={accept.loading}
        onClick={() => {
          acceptFriend({
            variables: { userId },
            refetchQueries: [FriendsDocument],
          })
            .then(() => {
              notify('You’re friends now.');
            })
            .catch((caught: unknown) => {
              notifyError(errorText(caught, 'Could not accept that request'));
            });
        }}
      >
        Accept
      </Button>
    );
  }

  return (
    <Button
      size="small"
      variant="outlined"
      disabled={request.loading || board.loading}
      onClick={() => {
        requestFriend({
          variables: { userId },
          refetchQueries: [FriendsDocument],
        })
          .then(() => {
            notify('Friend request sent.');
          })
          .catch((caught: unknown) => {
            notifyError(errorText(caught, 'Could not send that request'));
          });
      }}
    >
      Add friend
    </Button>
  );
}
