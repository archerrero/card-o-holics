export { apolloClient } from './apollo.ts';
export { useTableSocket } from './table-socket.ts';
export { errorText } from './error-message.ts';
export { postJson } from './post-json.ts';
export {
  AcceptFriendDocument,
  AddBotToRoomDocument,
  AddFriendToRoomDocument,
  AdminsDocument,
  ApiInfoDocument,
  AuthOptionsDocument,
  BotsDocument,
  CreateBotDocument,
  CreateRoomDocument,
  DeclineFriendDocument,
  DeleteBotDocument,
  FriendsDocument,
  HeartbeatDocument,
  JoinRoomDocument,
  LeaveRoomDocument,
  MeDocument,
  NoticesDocument,
  OpenSavedRoomDocument,
  RandomizeLeaderDocument,
  RequestFriendByNicknameDocument,
  RequestFriendDocument,
  RoomDocument,
  RoomsDocument,
  SavedRoomsDocument,
  SeeNoticesDocument,
  SetAdminDocument,
  StartRoomDocument,
  UpdateAccountDocument,
  UpdateRoomDocument,
} from './graphql/graphql.ts';
export type { ApiInfoQuery, MeQuery, RoomQuery, RoomsQuery } from './graphql/graphql.ts';
