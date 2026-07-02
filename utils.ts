import { createDefine } from "fresh";

export interface State {
  playerId: string;
}

export const define = createDefine<State>();
