import "server-only";
import { sha256 } from "@/lib/crypto";
import { hashSalt } from "@/lib/env";
import { clientIp, ipPrefix } from "@/lib/http";
import { isLikelyBot, sessionHashInput } from "@/domains/telemetry/attribution";

/** Privacy-safe request fingerprint: daily-salted session hash + bot flag + IP prefix (never raw IP). */
export function requestIdentity(req: Request) {
  const ip = clientIp(req);
  const prefix = ipPrefix(ip);
  const ua = req.headers.get("user-agent") ?? "";
  return {
    ip,
    prefix,
    sessionHash: sha256(sessionHashInput(hashSalt(), prefix, ua)),
    isBot: isLikelyBot(ua, req.headers),
  };
}
