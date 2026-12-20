export const ENVELOPE_COUNT = 10;
export const ENVELOPE_NUMBERS = Array.from({ length: ENVELOPE_COUNT }, (_, i) => i + 1);

export type AssignmentMode = "fixed" | "random";
export type PlayStatus = "choosing" | "eliminating" | "deciding" | "finished";

export type GameEvent =
  | { t: number; type: "choose"; number: number; auto?: boolean }
  | { t: number; type: "eliminate"; number: number; idea: string; auto?: boolean }
  | { t: number; type: "offer"; pair: [string, string] }
  | { t: number; type: "decide"; swapped: boolean; finalNumber: number; idea: string; auto?: boolean };

export interface Game {
  id: string;
  owner_id: string;
  title: string;
  message: string | null;
  ideas: string[];
  assignment_mode: AssignmentMode;
  choose_seconds: number;
  swap_seconds: number;
  created_at: string;
  updated_at: string;
}

/** Game details that are safe to send to a player. Never includes ideas. */
export interface PublicGame {
  id: string;
  title: string;
  message: string | null;
  chooseSeconds: number;
  swapSeconds: number;
  hostName: string;
}

export interface Play {
  id: string;
  game_id: string;
  player_id: string;
  status: PlayStatus;
  chosen_number: number | null;
  eliminated: number[];
  final_pair: string[] | null;
  swapped: boolean | null;
  final_number: number | null;
  result_idea: string | null;
  other_idea: string | null;
  events: GameEvent[];
  step: number;
  started_at: string;
  finished_at: string | null;
}

/** What the player's browser is allowed to know about their play. */
export interface PlayerView {
  playId: string;
  status: PlayStatus;
  chosenNumber: number | null;
  eliminated: { number: number; idea: string }[];
  finalPair: [string, string] | null;
  result: { idea: string; otherIdea: string; swapped: boolean; finalNumber: number } | null;
}

/** Everything needed to render the result card and the replay video. */
export interface ReplayData {
  gameTitle: string;
  hostName: string;
  playerName: string;
  startedAt: string;
  finishedAt: string | null;
  events: GameEvent[];
  result: { idea: string; otherIdea: string; swapped: boolean; finalNumber: number } | null;
}
