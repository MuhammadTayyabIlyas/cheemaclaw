import type { GatewayRpcOpts } from "../../cli/gateway-rpc.js";

export type SwarmCommonOpts = GatewayRpcOpts & {
  json?: boolean;
  wait?: boolean;
};

export type SwarmSpawnOpts = SwarmCommonOpts & {
  role?: string;
  model?: string;
};

export type SwarmParallelOpts = SwarmCommonOpts & {
  role?: string;
};

export type SwarmTeamOpts = SwarmCommonOpts & {
  list?: boolean;
};
