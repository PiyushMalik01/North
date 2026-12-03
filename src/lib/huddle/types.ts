/** Shared DTOs for the huddle API - used by both route handlers and the frontend. */

export interface HuddleUser {
  id: string;
  name: string;
  /** Social points; set on post and comment authors and on the signed-in user. */
  points?: number;
}

/** The caller: the public user plus the college they set on their profile. */
export interface MeDTO extends HuddleUser {
  college: string | null;
  points: number;
  awardsLeftToday: number;
}

export interface CommunityDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  college: string | null;
  owned: boolean;
  memberCount: number;
  postCount: number;
  joined: boolean;
}

export type AwardKind = 'HELPFUL' | 'CLEAR' | 'KIND';
export interface AwardCount {
  kind: AwardKind;
  count: number;
}
export interface AwardInfo {
  awards: AwardCount[];
  myAward: AwardKind | null;
}

export interface PostDTO {
  id: string;
  title: string;
  body: string;
  score: number;
  myVote: number; // -1 | 0 | 1
  createdAt: string;
  author: HuddleUser;
  community: { slug: string; name: string };
  commentCount: number;
  awards: AwardCount[];
  myAward: AwardKind | null;
}

export interface CommentDTO {
  id: string;
  body: string;
  score: number;
  myVote: number;
  createdAt: string;
  author: HuddleUser;
  parentId: string | null;
  replies: CommentDTO[];
  awards: AwardCount[];
  myAward: AwardKind | null;
}

export interface ThreadDTO {
  id: string;
  type: 'DM' | 'GROUP';
  title: string;
  lastMessageAt: string;
  preview: string | null;
  unread: boolean;
  participants: HuddleUser[];
  /** The caller started this group, so ownership passes on when they leave. */
  owned: boolean;
  /** The other person in a direct chat. */
  otherUserId: string | null;
}

export interface MessageDTO {
  id: string;
  body: string;
  senderId: string;
  senderName: string;
  createdAt: string;
  clientId?: string | null;
  pending?: boolean; // client-only: optimistic message not yet confirmed
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PersonDTO extends HuddleUser {
  college: string | null;
}

// --- Hubs ---

/** One sharing member's week. A member who keeps progress private has none of these keys. */
export interface HubWeekDTO {
  xp: number;
  streak: number;
  lessons: number;
  testsPassed: number;
  activeToday: boolean;
}

export type HubMemberDTO = { id: string; name: string; isOwner: boolean } & (
  | ({ shares: true } & HubWeekDTO)
  | { shares: false }
);

export interface HubBoardDTO {
  members: HubMemberDTO[];
  team: { xp: number; testsPassed: number; sharing: number; total: number };
}
