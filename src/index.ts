import { MyAIAgent } from "./agent";

export { MyAIAgent };

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const id = env.MY_AI_AGENT.idFromName("main");
    const stub = env.MY_AI_AGENT.get(id);
    return stub.fetch(request);
  },
};
