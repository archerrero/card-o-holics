import { Button, Chip, Stack } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useAccount } from '@entities/account';
import { FriendRow } from '@entities/friend';
import { SectionPanel } from '@shared/ui';
import { useOnlineFriends } from '../model/use-online-friends.ts';
import { homeListSx } from './home-list-sx.ts';
import { LoadableBody } from './loadable-body.tsx';

export function OnlineFriendsSection() {
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const friends = useOnlineFriends();
  const onlineCount =
    friends.status === 'ready'
      ? friends.items.filter((friend) => friend.online).length
      : null;

  return (
    <SectionPanel
      heading="section"
      title="Friends"
      description="Who’s around, and who you can pull into a game."
      action={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button component={RouterLink} to="/friends" size="small">
            All friends
          </Button>
          {onlineCount === null ? null : (
            <Chip
              size="small"
              color="secondary"
              label={onlineCount === 1 ? '1 online' : `${onlineCount} online`}
            />
          )}
        </Stack>
      }
    >
      <LoadableBody
        state={friends}
        loadingLabel="Loading friends"
        empty={
          signedIn
            ? 'No friends yet. Add someone from a table.'
            : 'Sign in to see your friends.'
        }
      >
        {(items) => (
          <Stack component="ul" spacing={1.75} sx={homeListSx}>
            {items.map((friend) => (
              <FriendRow key={friend.id} friend={friend} />
            ))}
          </Stack>
        )}
      </LoadableBody>
    </SectionPanel>
  );
}
