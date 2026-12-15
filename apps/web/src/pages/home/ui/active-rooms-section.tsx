import { Chip, Stack } from '@mui/material';
import { RoomCard, type Room } from '@entities/room';
import { SectionPanel } from '@shared/ui';
import { useActiveRooms } from '../model/use-active-rooms.ts';
import { homeListSx } from './home-list-sx.ts';
import { LoadableBody } from './loadable-body.tsx';

type ActiveRoomsSectionProps = {
  onSitDown: (room: Room) => void;
};

export function ActiveRoomsSection({ onSitDown }: ActiveRoomsSectionProps) {
  const rooms = useActiveRooms();
  const openCount = rooms.status === 'ready' ? rooms.items.length : null;

  return (
    <SectionPanel
      heading="section"
      title="Active rooms"
      description="Tables you can join."
      action={
        openCount === null ? undefined : (
          <Chip size="small" variant="outlined" label={`${openCount} open`} />
        )
      }
    >
      <LoadableBody
        state={rooms}
        loadingLabel="Loading active rooms"
        empty="No open rooms right now."
      >
        {(items) => (
          <Stack component="ul" spacing={1.25} sx={homeListSx}>
            {items.map((room) => (
              <RoomCard key={room.id} room={room} onSitDown={onSitDown} />
            ))}
          </Stack>
        )}
      </LoadableBody>
    </SectionPanel>
  );
}
